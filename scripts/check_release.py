"""Check public files together, without acquiring any material or publishing."""
import json
import re
from datetime import date
from pathlib import Path

if __package__:
    from .validate import validate as questions
    from .validate_sittings import validate as sittings
else:
    from validate import validate as questions
    from validate_sittings import validate as sittings

ROOT = Path(__file__).resolve().parents[1]
OFFICIAL = re.compile(r"https://cms\.neva\.gov\.in/NeVA/PB/FileStructures/Notices/[0-9a-f-]{36}\.pdf")


def page_number(n, maximum):
    return type(n) is int and 0 < n <= maximum


def registry_errors(sources):
    if not isinstance(sources, list):
        return ["Expected source array"]
    errors, ids, urls = [], set(), set()
    for i, src in enumerate(sources):
        try:
            key, url = src["id"], src["url"]
            if not isinstance(key, str) or not key or key in ids or url in urls:
                raise ValueError
            ids.add(key)
            urls.add(url)
            if src["kind"] == "portal":
                continue
            if not OFFICIAL.fullmatch(url) or not re.fullmatch("[a-f0-9]{64}", src["sha256"]):
                raise ValueError
            date.fromisoformat(src["links_checked_on"])
            date.fromisoformat(src["sitting_date"])
            pages = src["page_count"]
            editions = {"debate": "official_report", "debate_with_bulletin": "official_report",
                        "session_resume": "session_report", "session_digest": "session_report",
                        "daily_bulletin": "punjabi_bulletin", "english_bulletin": "english_bulletin",
                        "unedited_debate": "unedited"}
            if (type(pages) is not int or src["assembly"] not in range(12, 17) or not src["sections"]
                    or src["edition"] != editions[src["kind"]]):
                raise ValueError
            for key, pos in src["sections"].items():
                if not page_number(pos["pdf_page"], pages):
                    raise ValueError
                if pos["printed_page"] is None:
                    if src["edition"] == "official_report" and key != "annexure":
                        raise ValueError
                elif not page_number(pos["printed_page"], pages):
                    raise ValueError
            if "bulletins" in src:
                if src["kind"] != "session_digest" or not isinstance(src["bulletins"], list) or not src["bulletins"]:
                    raise ValueError
                last_page, last_day = 0, date.min
                for number, item in enumerate(src["bulletins"], 1):
                    first, last = item["pdf_page"], item["last_pdf_page"]
                    day = date.fromisoformat(item["sitting_date"])
                    if (not page_number(first, pages) or not page_number(last, pages) or
                            not page_number(item["printed_page"], pages) or item["sitting"] != number or
                            not last_page < first <= last or day <= last_day):
                        raise ValueError
                    last_page, last_day = last, day
                if last_day.isoformat() != src["sitting_date"]:
                    raise ValueError
            if "bulletin" in src["sections"] or src["kind"] == "debate_with_bulletin":
                if src["sections"]["bulletin"]["pdf_page"] != src["bulletin_pdf_page"]:
                    raise ValueError
        except (ValueError, KeyError, TypeError, AttributeError):
            errors.append(f"Invalid or duplicate source at index {i}")
    return errors


def release_errors(name, rows, sources):
    """Call after structural validation. A status flag alone is insufficient."""
    by_url = {s["url"]: s for s in sources if s["kind"] != "portal"}
    errors, seen = [], set()
    for i, row in enumerate(rows):
        src = by_url.get(row["source_url"])
        if (not src or src["kind"] != "debate_with_bulletin" or src["edition"] != "official_report"
                or src["reuse_status"] != "permitted" or src["assembly"] != 16
                or row.get("source_sha256") != src["sha256"] or row["sitting_date"] != src["sitting_date"]
                or row.get("editorial_status") != "approved"
                or not all(isinstance(row.get(k), str) and row[k].strip()
                           for k in ("reuse_evidence", "approval_ref"))):
            errors.append(f"{i}: check source, permission evidence and editorial approval")
            continue
        if name == "sittings":
            if row["pdf_page"] != src["bulletin_pdf_page"]:
                errors.append(f"{i}: wrong bulletin page")
        else:
            if not page_number(row["source_page"], src["page_count"]):
                errors.append(f"{i}: page out of range")
            key = (row["sitting_date"], row["question_type"], row["question_number"].strip())
            if key in seen:
                errors.append(f"{i}: duplicate question in sitting")
            seen.add(key)
    return errors


def main():
    def load(name):
        return json.loads((ROOT / "data" / f"{name}.json").read_text(encoding="utf-8"))
    sources = load("sources")
    errors = registry_errors(sources)
    valid_registry = not errors
    for name, check in (("questions", questions), ("sittings", sittings)):
        rows = load(name)
        issues = check(rows)
        if not issues and valid_registry:
            issues.extend(release_errors(name, rows, sources))
        errors.extend(name + ": " + e for e in issues)
        print(name, len(rows) if isinstance(rows, list) else "invalid", "records")
    for e in errors:
        print(e)
    print("Structural checks only. Empty datasets do not establish launch readiness.")
    return bool(errors)


if __name__ == "__main__":
    raise SystemExit(main())
