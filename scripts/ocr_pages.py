"""Optional second reading of a page range. Never replace the native extraction."""
import argparse
import hashlib
import json
import os
import subprocess
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def distance(reference, reading):
    """Levenshtein distance in NFC code points, folding whitespace including line wraps."""
    def clean(text):
        return unicodedata.normalize("NFC", " ".join(text.split()))

    source, target = map(clean, (reference, reading))
    previous = list(range(len(target) + 1))
    for i, a in enumerate(source, 1):
        current = [i]
        for j, b in enumerate(target, 1):
            current.append(min(previous[j] + 1, current[-1] + 1, previous[j - 1] + (a != b)))
        previous = current
    return previous[-1], len(source)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source_id")
    parser.add_argument("first", type=int)
    parser.add_argument("last", type=int)
    parser.add_argument("--tessdata", type=Path, required=True, help="Directory containing pan.traineddata")
    args = parser.parse_args()
    docs = json.loads((ROOT / "data/sources.json").read_text())
    doc = next(d for d in docs if d["id"] == args.source_id)
    sha = doc["sha256"]
    pdf = ROOT / "raw" / (sha + ".pdf")
    if hashlib.sha256(pdf.read_bytes()).hexdigest() != sha or not 1 <= args.first <= args.last <= doc["page_count"]:
        parser.error("Wrong edition or invalid page range")
    model = hashlib.sha256((args.tessdata / "pan.traineddata").read_bytes()).hexdigest()
    engine = subprocess.check_output(["tesseract", "--version"], text=True).splitlines()[0]
    out = ROOT / "staging" / "ocr" / sha / model
    out.mkdir(parents=True, exist_ok=True)
    for page in range(args.first, args.last + 1):
        image = subprocess.run(["pdftoppm", "-f", str(page), "-l", str(page), "-singlefile",
                                "-r", "260", "-png", str(pdf)], capture_output=True, check=True)
        result = subprocess.run(["tesseract", "stdin", "stdout", "--tessdata-dir", str(args.tessdata),
                                 "-l", "pan", "--psm", "6"], input=image.stdout, capture_output=True,
                                check=True, env=dict(os.environ, OMP_THREAD_LIMIT="1"))
        record = dict(source_sha256=sha, model_sha256=model, pdf_page=page, language="pan",
                      engine=engine, dpi=260, psm=6, text=result.stdout.decode(), review_status="pending")
        (out / f"{page}.json").write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding="utf-8")
        print("OCR candidate", page, flush=True)


if __name__ == "__main__":
    main()
