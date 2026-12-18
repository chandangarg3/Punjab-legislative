"""Minimal development server. Serve an explicit list, never the repository root."""
import argparse
import json
import mimetypes
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

if __package__:
    from .check_release import ROOT, main as check
else:
    from check_release import ROOT, main as check

PUBLIC = {"web/" + name for name in ("index.html", "assembly.svg", "mark.svg", "library.js", "library.css",
                                     "gate.js", "records.js", "archive.html", "archive.css", "archive.js",
                                     "questions.html", "sittings.html")}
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


def review_index(history=None):
    """Page pointers and optional draft labels for the owner. Never serve source text."""
    winners = {m["seat"]: m for m in (history or {}).get("members", []) if m["year"] == 2022}
    items = []
    path = ROOT / "private/subjects.json"
    subjects = json.loads(path.read_text()) if path.exists() else {}
    tables = []
    for path in sorted((ROOT / "private/review").glob("bulletin-*.json")):
        packet = json.loads(path.read_text())
        source = packet["source"]
        tables.append(dict(source_id=source["id"], sha256=source["sha256"],
                           cells=packet["bulletin_cells"]))
        for row in packet["records"]:
            draft = subjects.get(row["id"], {})
            if draft.get("sha256") != source["sha256"]:
                draft = {}
            candidate = winners.get(draft.get("seat2022")) if source["assembly"] == 16 else None
            items.append(dict(candidate=candidate, portfolio=draft.get("portfolio"),
                              subject=draft.get("title"), category=draft.get("category"),
                              source_id=source["id"], sha256=source["sha256"],
                              **{k: row.get(k) for k in (
                                  "id", "question_type", "question_number", "pdf_page", "printed_page",
                                  "reference_pdf_page", "response_pdf_page", "flags")}))
    return json.dumps(items).encode(), json.dumps(tables).encode()


def routes(with_review=False, scan_id=None):
    if scan_id is not None and not with_review:
        raise ValueError("Scan access requires --review")
    if check():
        raise ValueError("Validation failed")
    files = {"/" + key: (ROOT / key).read_bytes() for key in PUBLIC}
    if with_review:
        files["/review/index.html"] = (ROOT / "scripts/review.html").read_bytes()
        history = review_history()
        files["/review/history.json"] = json.dumps(history).encode()
        files["/review/pages.json"], files["/review/tables.json"] = review_index(history)
        for key in ("/web/questions.html", "/web/sittings.html", "/web/archive.html"):
            files[key] = files[key].replace(b"<body ", b'<body data-private="true" ')
        if scan_id is not None:
            if __package__:
                from .scan import review_files
            else:
                from scan import review_files
            files.update(review_files(scan_id))
            target = b'<div id="advisory" role="status"></div>'
            files["/web/archive.html"] = files["/web/archive.html"].replace(
                target, target + b'<p><a href="/review/scan/">Open the scanned report</a>'
                b' &middot; Private review</p>')
    return files


class Handler(BaseHTTPRequestHandler):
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
        server.serve_forever()
