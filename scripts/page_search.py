"""Private, in-memory search over local working copies. Return document and page pointers only."""
import argparse
import hashlib
import json
import os
import re
import subprocess
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STOP = ("ANNOUNCEMENT BY THE SECRETARY", "MATTERS RAISED DURING ZERO HOUR",
        "FELICITATING ALL WOMEN ON WOMEN'S DAY")


def page_set(source, pages):
    """Include the page where business changes, plus a separately located annexure."""
    start = source["sections"]["starred"]["pdf_page"]
    end = next((n for n, row in enumerate(pages, 1) if n >= start and any(
        line.strip().startswith(STOP) for line in row["text"].splitlines())), None)
    if not end:
        raise ValueError("No boundary for question pages")
    result = set(range(start, end + 1))
    if "annexure" in source["sections"]:
        result.add(source["sections"]["annexure"]["pdf_page"])
    if not 1 <= min(result) <= max(result) <= source["page_count"]:
        raise ValueError("Invalid page range")
    return sorted(result)


def sources(root, *, all_reports=False):
    for s in json.loads((root / "data/sources.json").read_text()):
        if "sha256" not in s or (not all_reports and "starred" not in s.get("sections", {})):
            continue
        digest = s["sha256"]
        staged = root / "staging" / (digest + ".json")
        if not staged.exists():
            continue
        pages = json.loads(staged.read_text())
        if len(pages) != s["page_count"] or any(
                (p["source_sha256"], p["pdf_page"]) != (digest, n) for n, p in enumerate(pages, 1)):
            raise ValueError("Staged edition or ordering mismatch")
        yield s, pages, page_set(s, pages) if "starred" in s.get("sections", {}) else []


def prepare(source, numbers, model_dir):
    """Optional offline recognition with PyMuPDF, Tesseract and an installed Punjabi model."""
    import fitz
    sha = source["sha256"]
    pdf = ROOT / "raw" / (sha + ".pdf")
    if hashlib.sha256(pdf.read_bytes()).hexdigest() != sha:
        raise ValueError("Different source PDF")
    model = hashlib.sha256((model_dir / "pan.traineddata").read_bytes()).hexdigest()
    engine = subprocess.check_output(["tesseract", "--version"], text=True).splitlines()[0]
    out = ROOT / "private/page-ocr" / sha
    out.mkdir(exist_ok=True, parents=True)
    with fitz.open(pdf) as document:
        for n in numbers:
            target = out / f"{n}.json"
            if target.exists():
                prior = json.loads(target.read_text())
                if (prior["model"], prior["sha256"], prior["pdf_page"], prior["engine"]) != (model, sha, n, engine):
                    raise ValueError("Back up readings for the other model or edition first")
                continue
            image = document[n-1].get_pixmap(dpi=240, colorspace=fitz.csGRAY)
            command = ["tesseract", "stdin", "stdout", "--tessdata-dir", str(model_dir),
                       "-l", "pan", "--psm", "6", "--dpi", "240", "-c", "tessedit_create_tsv=1"]
            output = subprocess.run(command, input=image.tobytes("png"), capture_output=True,
                                    env=dict(os.environ, OMP_THREAD_LIMIT="1"), check=True)
            lines = {}
            for raw in output.stdout.decode().splitlines()[1:]:
                cols = raw.split("\t", 11)
                if len(cols) != 12 or cols[0] != "5" or not cols[11].strip():
                    continue
                y, h = int(cols[7]), int(cols[9])
                line = lines.setdefault(tuple(cols[1:5]), dict(y=1000, b=0, words=[]))
                line["y"] = min(line["y"], round(y * 1000 / image.height))
                line["b"] = max(line["b"], round((y + h) * 1000 / image.height))
                line["words"].append(cols[11].strip())
            if not lines:
                raise ValueError(f"Check empty OCR page {n}")
            record = dict(sha256=sha, pdf_page=n, engine=engine, model=model, language="pan", dpi=240, psm=6,
                          lines=[dict(y=l["y"], b=l["b"], text=" ".join(l["words"])) for l in lines.values()])
            target.write_text(json.dumps(record, ensure_ascii=False))


def tokens(text):
    normalized = unicodedata.normalize("NFC", text.casefold()).translate(
        str.maketrans("੦੧੨੩੪੫੬੭੮੯", "0123456789"))
    return set(re.findall(r"[a-z0-9\u0a01-\u0a75]+", normalized))


def index(root=ROOT, *, all_reports=False):
    result = []
    for source, pages, selected in sources(root, all_reports=all_reports):
        digest = source["sha256"]
        for n, page in enumerate(pages, 1):
            if not all_reports and n not in selected:
                continue
            path = root / "private/page-ocr" / digest / f"{n}.json"
            terms = tokens(page["text"])
            if path.exists():
                reading = json.loads(path.read_text())
                if (reading["sha256"], reading["pdf_page"]) != (digest, n):
                    raise ValueError("Incorrect reading identity")
                terms.update(tokens(" ".join(l["text"] for l in reading["lines"])))
            if terms:
                result.append((dict(source_id=source["id"], sha256=digest, pdf_page=n,
                                    ocr=path.exists(), question_section=n in selected), terms))
    return result


def legislation(root):
    path = root / "private/history.json"
    result = []
    if not path.exists():
        return result
    for doc in json.loads(path.read_text())["acts"]:
        digest = doc["sha256"]
        if not re.fullmatch("[0-9a-f]{64}", digest):
            raise ValueError("Invalid Act identity")
        data_path = root / "private/act-pages" / (digest + ".json")
        if not data_path.exists():
            continue
        data = json.loads(data_path.read_text())
        if data["sha256"] != digest or data["url"] != doc["url"]:
            raise ValueError("Act edition mismatch")
        supplement = data_path.with_suffix(".ocr")
        second = json.loads(supplement.read_text()) if supplement.exists() else {}
        for n, page in enumerate(data["pages"], 1):
            alt = second.get(str(n), "")
            terms = tokens(page).union(tokens(alt))
            if terms:
                result.append((dict(sha256=digest, pdf_page=n, ocr=bool(alt)), terms))
    return result


def collections(root=ROOT):
    reports = index(root, all_reports=True)
    return {"questions": [(p, words) for p, words in reports if p["question_section"]],
            "reports": reports, "acts": legislation(root)}


def find(entries, query):
    if not isinstance(query, str) or len(query) > 160:
        raise ValueError("Invalid query")
    terms = tokens(query)
    return [pointer for pointer, available in entries if terms <= available and (terms or not query.strip())]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--tessdata", type=Path, help="Optional local directory containing pan.traineddata")
    args = parser.parse_args()
    if args.tessdata:
        for source, _, numbers in sources(ROOT):
            prepare(source, numbers, args.tessdata)
    for name, rows in collections().items():
        print(name, len(rows), "pages,", sum(p["ocr"] for p, _ in rows), "with a second reading")
