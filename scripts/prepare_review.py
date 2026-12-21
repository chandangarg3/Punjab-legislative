"""Build private review packets for the registered official reports, never public data."""
import csv
import hashlib
import json
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# The order is specific to the English tables checked in these editions.
COLUMNS = ("starred_listed", "answered", "not_put", "postponed", "rule38", "supplementaries")
NUMBER = re.compile(r"^(\*?)(\d{3,4})\s*([.H])\s*(?=[\u0a00-\u0a7f])")
# Preserve the extracted, sometimes corrupted, reference line in the private packet.
REFERENCE = re.compile(r"^[\u0a00-\u0a7f ]{1,36}(?:ਸ਼|ਸ਼)ਨ ਨੰ(?:ਬਰ)?:? *(\d{3,4})[*\uf02a]*$")
SPEAKER = re.compile(r"^[\u0a00-\u0a7f][^:]{2,74}:")
# Limit speaker detection to forms found in the registered editions. Questions
# and tables often contain a colon after an instruction or a column label.
REPLY_PREFIX = re.compile(r"^(?:ਸਰਦ|ਸਰ ਾ|ਸ਼|ਡਾਕ|ਿਾਕ|ਸਥਾ|ਥਦ|ਵਦ|ਵਿੱ|ਖੇਤ|ਸਵੱ|ਸਰੀ|ਸ਼|ਸਦ|ਸੰ ਸ|ਜਵਾਬ:)")
END = ("MATTERS RAISED DURING ZERO HOUR", "FELICITATING ALL WOMEN")


def read_bulletin(text, source):
    """Keep literal dashes distinct from zero, and omitted columns distinct from both."""
    day = date.fromisoformat(source["sitting_date"])
    header = " ".join(text.split())
    if not re.search(rf"\b0?{day.day}(?:st|nd|rd|th) {day:%B}, {day.year}\b", header):
        raise ValueError("Unexpected bulletin date")
    if not re.search(rf"BULLETIN No\.\s*{source['sitting']}\b", header):
        raise ValueError("Unexpected bulletin number")
    if source.get("kind") == "session_resume":
        if not re.search(r"Starred: Total No. Answered Not Put Postponed Answered Number.*Rule 38", header):
            raise ValueError("Unexpected session bulletin layout")
        rows = re.findall(r"Paper (\d+(?: (?:\d+|[-–—])){5}) \(b\) Unstarred: (\d+) ", header)
        if len(rows) != 1:
            raise ValueError("Ambiguous session bulletin")
        return dict(zip(COLUMNS, rows[0][0].split(), strict=True), unstarred=rows[0][1])
    if not re.search(r"Starred Questions.*?Answered Not (?:put )?Postponed Answered.*?supplementaries",
                     header, re.I):
        raise ValueError("Unrecognised disposition table")
    rows = re.findall(r"^[ \t]*(\d+(?:[ \t]+(?:\d+|[-–—])){5})[ \t]*$", text, re.M)
    if len(rows) != 1:
        raise ValueError("Ambiguous disposition table")
    raw = dict(zip(COLUMNS, rows[0].split(), strict=True))
    other = re.findall(r"Unstarred Questions:\s*(\d+)", header, re.I)
    if len(other) > 1:
        raise ValueError("Ambiguous unstarred count")
    raw["unstarred"] = other[0] if other else None
    return raw


def anchors(lines, kind, *, flag_missing_star=False):
    """Yield numbered blocks inside a question section. Never match dates or table prices."""
    current = None
    star_page = None
    for page, line, value in lines:
        if value.startswith(END):
            break
        if value == "UNSTARRED QUESTIONS AND ANSWERS":
            kind = "unstarred"
            current = None
        if not value:
            continue
        if value == "*":
            star_page = page
            continue
        match = NUMBER.match(value)
        reference = REFERENCE.fullmatch(value)
        single_star = star_page == page
        star_page = None
        if match or reference:
            marked = bool(match and (match[1] or single_star))
            missing_star = match and not marked and kind == "starred"
            if (missing_star and not flag_missing_star) or (marked and kind == "unstarred"):
                raise ValueError(f"Question type conflict on PDF page {page}")
            current = dict(question_type=kind, question_number=match[2] if match else reference[1],
                           pdf_page=page, line=line, heading=value, reference_only=bool(reference),
                           response_pdf_page=None, response_line=None, response_heading=None,
                           flags=[])
            if match and match[3] != ".":
                current["flags"].append("check_number_glyph")
            if missing_star:
                current["flags"].append("star_absent_in_starred_section")
            if single_star:
                current["flags"].append("separate_star")
            yield current
        elif current and not current["reference_only"] and not current["response_line"]:
            if value.startswith("STARRED QUESTIONS AND ANSWERS ("):
                current["flags"].append("resumed_exchange")
            if "ਮਾਈਕ ਤੋਂ" in value:
                current["flags"].append("interruption")
                continue
            if SPEAKER.match(value) and REPLY_PREFIX.match(value):
                current.update(response_pdf_page=page, response_line=line, response_heading=value)


def excerpts(row, pages, boundary):
    """Private text for triage only. Keep line numbers, original glyphs and gaps."""
    if row["reference_only"] or not row["response_line"]:
        return
    start = row["pdf_page"], row["line"]
    reply = row["response_pdf_page"], row["response_line"]
    question, answer = [], []
    for n in range(start[0], min(boundary[0], len(pages)) + 1):
        for i, raw in enumerate(pages[n - 1]["text"].splitlines(), 1):
            pos = n, i
            line = raw.strip()
            if pos < start or pos >= boundary or not line or "Punjab Vidhan Sabha" in line:
                continue
            if line.startswith(END) or "For Unstarred Question" in line or "For Starred Question" in line:
                continue
            if pos < reply:
                if "interruption" not in row["flags"] or not question:
                    question.append(dict(pdf_page=n, line=i, raw=raw))
                continue
            if pos > reply and (SPEAKER.match(line) or re.fullmatch("[-_]{3,}", line)
                                or line.startswith(("UNSTARRED QUESTION", "WRITTEN ANSWER") + END)):
                row.update(question_fragment=question, reply_fragment=answer)
                return
            answer.append(dict(pdf_page=n, line=i, raw=raw))
    row.update(question_fragment=question, reply_fragment=answer)


def collect(blocks, pages, last):
    for i, row in enumerate(blocks):
        after = blocks[i + 1] if i + 1 < len(blocks) else None
        boundary = (after["pdf_page"], after["line"]) if after else (last + 1, 1)
        excerpts(row, pages, boundary)


def merge(main, annexure):
    index = {}
    for row in main:
        key = row["question_type"], row["question_number"]
        if key in index:
            raise ValueError(f"Duplicate question {key}")
        index[key] = row
    for row in annexure:
        key = row["question_type"], row["question_number"]
        prior = index.get(key)
        if not prior or not prior["reference_only"] or row["reference_only"]:
            raise ValueError(f"Unmatched or repeated annexure {key}")
        row.update(reference_pdf_page=prior["pdf_page"], reference_line=prior["line"])
        row["flags"].append("check_annexure")
        index[key] = row
    return list(index.values())


def reconcile(rows, table):
    results = {}
    for kind, column in [("starred", "starred_listed"), ("unstarred", "unstarred")]:
        group = [r for r in rows if r["question_type"] == kind]
        expected = int(table[column]) if table[column] is not None else None
        results[kind] = {
            "numbered_entries": len(group), "bulletin": expected,
            "difference": len(group) - expected if expected is not None else None,
            "reference_only": sum(r["reference_only"] for r in group),
            "possible_replies": sum(r["response_pdf_page"] is not None for r in group)
        }
    return results


def prepare(source, pages):
    sections = source["sections"]
    bulletin = sections["bulletin"]["pdf_page"]
    table = read_bulletin(pages[bulletin - 1]["text"], source)

    if source["kind"] == "session_resume":
        return dict(source=source, bulletin_cells=table, reconciliation=None,
                    review_status="pending", records=[])
    start = sections["starred"]["pdf_page"]
    offset = start - sections["starred"]["printed_page"]

    def lines(first, last):
        for n in range(first, last + 1):
            text = pages[n - 1]["text"]
            unnumbered = sections.get("annexure") == {"pdf_page": n, "printed_page": None}
            prefix = r"\s*Punjab Vidhan Sabha\s+ANNEXURE" if unnumbered else rf"\s*{n - offset}\s+Punjab Vidhan Sabha"
            if not re.match(prefix, text):
                raise ValueError(f"Check printed page at PDF page {n}")
            for line, value in enumerate(text.splitlines(), 1):
                yield n, line, value.strip()

    # Stop at the next business heading, even when it shares a page with a reply.
    end = next((p["pdf_page"] for p in pages[start - 1:bulletin - 1]
                if any(line.strip().startswith(END) for line in p["text"].splitlines())), None)
    if end is None:
        raise ValueError("End of Question Hour needs inspection")
    main = list(anchors(lines(start, end), "starred", flag_missing_star=True))
    annexure = []
    if "annexure" in sections:
        n = sections["annexure"]["pdf_page"]
        text = pages[n - 1]["text"]
        kind = "unstarred" if "UNSTARRED QUESTION" in text else "starred"
        annexure = list(anchors(lines(n, n), kind))
        if not annexure:
            raise ValueError("Inspect annexure manually")
    collect(main, pages, end)
    if annexure:
        collect(annexure, pages, n)
    rows = merge(main, annexure)
    for r in rows:
        r.update(id=f"pb-{source['assembly']}-{source['sitting_date']}-{r['question_type']}-{r['question_number']}",
                 printed_page=r["pdf_page"] - offset, review_status="pending", reuse_status="unknown",
                 editorial_status="pending", question_text=None, answer_text=None)
        if "reference_pdf_page" in r and sections["annexure"]["printed_page"] is None:
            r["printed_page"] = None
        if r["response_pdf_page"] is None:
            r["flags"].append("reference_only" if r["reference_only"] else "locate_response")
        else:
            r["response_printed_page"] = None if r["printed_page"] is None else r["response_pdf_page"] - offset
        if ("rule38" in sections and r["pdf_page"] >= sections["rule38"]["pdf_page"]
                and r["question_type"] == "starred" and "reference_pdf_page" not in r):
            r["flags"].append("check_rule38_heading")
    return dict(source=source, bulletin_cells=table, reconciliation=reconcile(rows, table),
                review_status="pending", records=rows)


def packet(source, root):
    sha = source["sha256"]
    acquisition = json.loads((root / "raw" / f"{sha}.json").read_text())
    if (acquisition["sha256"] != sha or acquisition["url"] != source["url"]
            or hashlib.sha256((root / "raw" / f"{sha}.pdf").read_bytes()).hexdigest() != sha):
        raise ValueError("Acquisition mismatch")
    pages = json.loads((root / "staging" / f"{sha}.json").read_text())
    if len(pages) != source["page_count"] or any(
        p["source_sha256"] != sha or p["pdf_page"] != n for n, p in enumerate(pages, 1)
    ):
        raise ValueError("Wrong or incomplete set of pages")
    source = dict(source, retrieved_at=acquisition["retrieved_at"])
    if source["kind"] == "unedited_debate":
        if __package__:
            from .unedited import prepare as unedited
        else:
            from unedited import prepare as unedited
        return unedited(source, pages)
    return prepare(source, pages)


def main():
    out = ROOT / "private" / "review"
    out.mkdir(parents=True, exist_ok=True)
    for source in json.loads((ROOT / "data/sources.json").read_text()):
        if source["kind"] == "unedited_debate" and "starred" not in source["sections"]:
            continue
        if source["kind"] not in {"debate_with_bulletin", "session_resume", "unedited_debate"}:
            continue
        result = packet(source, ROOT)
        base = out / source["id"]
        base.with_suffix(".json").write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8")
        # Export pointers only. Keep the raw language layer in the private JSON and staging files.
        with base.with_suffix(".csv").open("w", newline="", encoding="utf-8-sig") as f:
            writer = csv.writer(f)
            writer.writerow(["id", "type", "number", "printed_page", "source", "line",
                             "possible_response", "response_line", "reference", "flags",
                             "sha256", "review_status", "reuse_status", "editorial_status"])
            for r in result["records"]:
                def link(key):
                    return f"{source['url']}#page={r[key]}" if r.get(key) else ""
                writer.writerow([r["id"], r["question_type"], r["question_number"], r["printed_page"],
                                 link("pdf_page"), r["line"], link("response_pdf_page"), r["response_line"],
                                 link("reference_pdf_page"), ", ".join(r["flags"]), source["sha256"],
                                 r["review_status"], r["reuse_status"], r["editorial_status"]])
        print(source["sitting_date"], result["reconciliation"])


if __name__ == "__main__":
    main()
