"""Validate public question records. Run from any directory."""
import json
import re
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

REQUIRED = {"id", "assembly", "sitting_date", "question_number", "question_type", "question_text", "answer_text", "source_url", "source_page", "review_status", "reuse_status"}

def validate(rows):
    errors = []
    seen = set()
    if not isinstance(rows, list):
        return ["Dataset must be an array"]
    for i, row in enumerate(rows):
        if not isinstance(row, dict):
            errors.append(f"{i}: expected object")
            continue
        missing = REQUIRED - row.keys()
        if missing:
            errors.append(f"{i}: missing {sorted(missing)}")
            continue
        for key in ("id", "question_number", "question_text"):
            if not isinstance(row[key], str) or not row[key].strip():
                errors.append(f"{i}: invalid {key}")
        if isinstance(row["id"], str):
            if row["id"] in seen:
                errors.append(f"{i}: duplicate id")
            seen.add(row["id"])
        try:
            date.fromisoformat(row["sitting_date"])
            if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", row["sitting_date"]):
                raise ValueError()
        except (ValueError, TypeError):
            errors.append(f"{i}: invalid sitting date")
        if row["assembly"] != 16:
            errors.append(f"{i}: outside initial assembly scope")
        if row["question_type"] not in ("starred", "unstarred"):
            errors.append(f"{i}: invalid question type")
        if row["answer_text"] is not None and not isinstance(row["answer_text"], str):
            errors.append(f"{i}: invalid answer")
        try:
            url = urlparse(row["source_url"])
            if url.scheme != "https" or not url.hostname:
                raise ValueError()
        except (ValueError, TypeError, AttributeError):
            errors.append(f"{i}: invalid source URL")
        if type(row["source_page"]) is not int or row["source_page"] < 1:
            errors.append(f"{i}: invalid source page")
        if row["review_status"] != "verified" or row["reuse_status"] != "permitted":
            errors.append(f"{i}: publication gate failed")
    return errors

if __name__ == "__main__":
    path = Path(__file__).resolve().parents[1] / "data/questions.json"
    rows = json.loads(path.read_text(encoding="utf-8"))
    errors = validate(rows)
    for error in errors:
        print(error)
    if not errors:
        print(f"Validated {len(rows)} records; structural checks only.")
    raise SystemExit(bool(errors))
