"""Minimal development server. Serve an explicit list, never the repository root."""
import argparse
import json
import mimetypes
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

if __package__:
    from . import inventory, page_search, local_batch, exchanges, coverage_index
    from .scan import csv_bytes, review_files
    from .check_release import ROOT, main as check
else:
    import coverage_index
    import inventory
    import exchanges
    import local_batch
    from scan import csv_bytes, review_files
    import page_search
    from check_release import ROOT, main as check

PUBLIC = {"web/" + name for name in ("index.html", "assembly.svg", "mark.svg", "library.js", "library.css",
                                     "gate.js", "records.js", "archive.html", "archive.css", "archive.js",
                                     "questions.html", "sittings.html", "finder.js", "finder.css",
                                     "reader.html", "reader.css", "reader.mjs", "receipts.mjs",
                                     "members.html", "members.mjs", "members.css", "elections.mjs",
                                     "name-search.mjs", "portfolios.mjs", "question-index.mjs", "pdfjs/LICENSE", "pdfjs/pdf.min.mjs",
                                     "pdfjs/pdf.worker.min.mjs")}
PUBLIC.update(("data/questions.json", "data/sittings.json", "data/sources.json"))


HISTORY_FIELDS = {
    "members": ("term", "year", "seat", "name", "place", "party", "delim", "url", "profile"),
    "sessions": ("term", "session", "year", "label", "starred", "unstarred", "answered",
                 "supplementary", "rule38", "not_put", "postponed", "url", "supplement"),
    "bills": ("term", "year", "title", "introduced", "passed", "serial", "url"),
    "acts": ("year", "title", "url", "listing", "sha256"),
}


def review_history():
    path = ROOT / "private/history.json"
    if not path.exists():
        return {}
    data = json.loads(path.read_text())
    history = {name: [{key: row[key] for key in fields} for row in data[name]]
               for name, fields in HISTORY_FIELDS.items()}
    for session in history["sessions"]:
        extra = session["supplement"]
        if extra is not None:
            session["supplement"] = {k: extra[k] for k in ("starred", "unstarred", "url", "sha256")}
    return history


def draft_fields(source, draft, winners):
    if draft.get("sha256") != source["sha256"]:
        draft = {}
    page = draft.get("evidence_page")
    note = draft.get("note")
    if note is not None and (type(page) is not int or not 1 <= page <= source["page_count"] or
                             not isinstance(note, list) or len(note) != 2 or
                             not all(isinstance(t, str) and t.strip() for t in note)):
        raise ValueError("Check the note and its evidence page")
    respondent = draft.get("respondent")
    if respondent is not None and (not isinstance(respondent, list) or len(respondent) != 2 or
                                   not all(isinstance(t, str) and t.strip() for t in respondent)):
        raise ValueError("Invalid reply name")
    schemes = draft.get("schemes", [])
    if not isinstance(schemes, list):
        raise ValueError("Expected scheme list")
    for tag in schemes:
        if (not isinstance(tag, dict) or set(tag) != {"label", "field", "pdf_page"} or
                tag["field"] not in ("question", "reply") or type(tag["pdf_page"]) is not int or
                not 1 <= tag["pdf_page"] <= source["page_count"] or not isinstance(tag["label"], list) or
                len(tag["label"]) != 2 or not all(isinstance(t, str) and t.strip() for t in tag["label"])):
            raise ValueError("Check scheme label and evidence")
    seats = winners if source["assembly"] == 16 else {}
    return dict(schemes=schemes, respondent=respondent, candidate=seats.get(draft.get("seat2022")), named=draft.get("named"),
                co_candidates=[seats[v] for v in draft.get("also", []) if v in seats],
                portfolio=draft.get("portfolio"), subject=draft.get("title"), category=draft.get("category"),
                note=note, evidence_page=page, disposition=draft.get("disposition"))


def review_index(history=None):
    """Page pointers and optional draft labels for the owner. Never serve source text."""
    winners = {m["seat"]: m for m in (history or {}).get("members", []) if m["year"] == 2022}
    items = []
    path = ROOT / "private/subjects.json"
    subjects = json.loads(path.read_text()) if path.exists() else {}
    tables = []
    seen = set()
    for source in json.loads((ROOT / "data/sources.json").read_text()):
        if source["kind"] == "unedited_debate" and "starred" not in source["sections"]:
            continue
        if source["kind"] not in {"debate_with_bulletin", "session_resume", "unedited_debate"}:
            continue
        path = ROOT / "private/review" / (source["id"] + ".json")
        if not path.exists():
            continue
        packet = json.loads(path.read_text())
        if any(packet["source"][field] != source[field] for field in ("id", "sha256", "url", "sitting_date")):
            raise ValueError("Review packet edition mismatch")
        if source["kind"] != "unedited_debate":
            tables.append(dict(source_id=source["id"], sha256=source["sha256"],
                               cells=packet["bulletin_cells"]))
        for row in packet["records"]:
            if row["id"] in seen:
                raise ValueError("Duplicate review entry")
            seen.add(row["id"])
            items.append(dict(**draft_fields(source, subjects.get(row["id"], {}), winners),
                              source_id=source["id"], sha256=source["sha256"],
                              **{k: row.get(k) for k in (
                                  "id", "question_type", "question_number", "pdf_page", "printed_page",
                                  "reference_pdf_page", "response_pdf_page", "flags")}))
    return json.dumps(items).encode(), json.dumps(tables).encode()


def index_csv(items, sources):
    """A private, portable index. Export draft labels and pointers only."""
    registry = {s["id"]: s for s in sources}
    rows = []
    for item in items:
        src = registry[item["source_id"]]
        if src["sha256"] != item["sha256"]:
            raise ValueError("Stale review record")
        candidate = item.get("candidate") or {}
        co = item.get("co_candidates") or []
        row = dict(id=item["id"], review_status="pending", assembly=src["assembly"], session=src["session"],
                   date=src["sitting_date"], edition=src["edition"], kind=item["question_type"],
                   number=item["question_number"], category=item.get("category"),
                   candidate_2022=candidate.get("name"), party_2022=candidate.get("party"), constituency_2022=candidate.get("place"),
                   co_candidates_2022=" | ".join(person["name"] for person in co),
                   disposition=item.get("disposition"), flags=" | ".join(item.get("flags") or []),
                   printed_page=item.get("printed_page"), source=src["url"], sha256=src["sha256"])
        tags = item.get("schemes", [])
        for i, lang in enumerate(("en", "pa")):
            row["scheme_draft_" + lang] = " | ".join(t["label"][i] for t in tags)
        row["scheme_evidence"] = " | ".join(
            f"{t['field']} {src['url']}#page={t['pdf_page']}" for t in tags)
        for key in ("subject", "portfolio", "named", "respondent", "note"):
            row[key + "_en"], row[key + "_pa"] = item.get(key) or ("", "")
        for label, key in (("entry", "pdf_page"), ("reference", "reference_pdf_page"),
                           ("possible_reply", "response_pdf_page"), ("note", "evidence_page")):
            page = item.get(key)
            if page is not None and (type(page) is not int or not 1 <= page <= src["page_count"]):
                raise ValueError("Page outside this source")
            row[label + "_pdf_page"] = page
            row[label + "_url"] = src["url"] + f"#page={page}" if page else ""
        rows.append(row)
    return csv_bytes(rows)


def routes(with_review=False, scan_id=None):
    if scan_id is not None and not with_review:
        raise ValueError("Scan access requires --review")
    if check():
        raise ValueError("Validation failed")
    files = {"/" + key: (ROOT / key).read_bytes() for key in PUBLIC}
    files["/web/inventory.html"] = inventory.build()
    if with_review:
        files["/review/index.html"] = (ROOT / "scripts/review.html").read_bytes()
        history = review_history()
        files["/review/history.json"] = json.dumps(history).encode()
        files["/review/pages.json"], files["/review/tables.json"] = review_index(history)
        items = json.loads(files["/review/pages.json"])
        sources = json.loads(files["/data/sources.json"])
        files["/review/question-index.csv"] = index_csv(items, sources)
        coverage = coverage_index.inventory(sources, items, history)
        files["/review/coverage.json"] = json.dumps(coverage).encode()
        files["/review/coverage.csv"] = csv_bytes(list(coverage_index.export(coverage, sources)))
        for key in ("/web/questions.html", "/web/sittings.html", "/web/archive.html"):
            files[key] = files[key].replace(b"<body ", b'<body data-private="true" ')
        for name in ("research.js", "research.css"):
            files["/review/" + name] = (ROOT / "scripts" / name).read_bytes()
        files["/web/questions.html"] = files["/web/questions.html"].replace(
            b'<script src="records.js"', b'<link rel="stylesheet" href="/review/research.css">'
            b'<script src="/review/research.js" defer></script><script src="records.js"')
        local = local_batch.local_routes(ROOT)
        if local:
            files.update(local)
            files["/web/questions.html"] = files["/web/questions.html"].replace(
                b"<body ", b'<body data-local-reader="true" ')
        if scan_id is not None:
            files.update(review_files(scan_id))
            target = b'<div id="advisory" role="status"></div>'
            files["/web/archive.html"] = files["/web/archive.html"].replace(
                target, target + b'<p><a href="/review/scan/">Open the scanned report</a>'
                b' &middot; Private review</p>')
    return files


def check_tag_pages(items, index):
    for item in items:
        for tag in item.get("schemes", []):
            if tag["pdf_page"] not in index.get(item["id"], {}).get(tag["field"], {}):
                raise ValueError("Scheme tag does not match the cited field in " + item["id"])


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if self.path not in ("/review/search", "/review/exchanges") or not hasattr(self.server, "search_index"):
            self.send_error(404)
            return
        try:
            size = int(self.headers.get("Content-Length", "-1"))
            if not 0 < size <= 1024 or self.headers.get_content_type() != "application/json":
                raise ValueError()
            query = json.loads(self.rfile.read(size))
            if not isinstance(query, dict):
                raise ValueError("Expected object")
            if self.path == "/review/exchanges":
                matches = exchanges.find(self.server.exchanges, query.get("term"), query.get("field"))
            elif query.get("collection") in ("questions", "reports", "acts"):
                matches = page_search.find(self.server.search_index[query["collection"]], query.get("term"))
            else:
                raise ValueError("Unknown collection")
        except (ValueError, UnicodeError):
            self.send_error(400)
            return
        payload = json.dumps(matches, separators=(",", ":")).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        path = urlsplit(self.path).path
        if path in ("/", "/web", "/review"):
            self.send_response(302)
            self.send_header("Location", "/review/" if path == "/review" else "/web/")
            self.end_headers()
            return
        if path.endswith("/"):
            path += "index.html"
        body = self.server.files.get(path)
        if body is None:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", mimetypes.guess_type(path)[0] or "application/octet-stream")
        self.send_header("Content-Length", str(len(body)))
        if path.startswith("/review/local/"):
            self.send_header("Content-Security-Policy",
                             "default-src 'none'; script-src 'self'; worker-src 'self'; img-src 'self'; "
                             "style-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; "
                             "frame-ancestors 'none'")
        if path.endswith((".zip", ".csv", ".txt")):
            self.send_header("Content-Disposition", 'attachment; filename="' + path.split("/")[-1] + '"')
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Robots-Tag", "noindex, nofollow")
        self.send_header("Referrer-Policy", "no-referrer")
        self.end_headers()
        if self.command == "GET":
            self.wfile.write(body)

    do_HEAD = do_GET


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bind", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=3000)
    parser.add_argument("--review", action="store_true", help="Include local review pointers for the owner")
    parser.add_argument("--scan", help="Serve one annotated scan by its SHA-256 digest with --review")
    args = parser.parse_args()
    if args.scan is not None and not args.review:
        parser.error("--scan requires --review on a private server")
    with ThreadingHTTPServer((args.bind, args.port), Handler) as server:
        server.files = routes(args.review, args.scan)
        if args.review:
            server.search_index = page_search.collections()
            server.exchanges = exchanges.build()
            check_tag_pages(json.loads(server.files["/review/pages.json"]), server.exchanges)
        server.serve_forever()
