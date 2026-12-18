"""Make a local page inventory of historical legislation. Never send the text to the preview."""
import argparse
import os
import re
import hashlib
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def sparse(text):
    return len(re.findall(r"[a-zA-Z\u0a00-\u0a7f]{2,}", text)) < 12


def supplement(path, dest, pages):
    import fitz
    output = dest.with_suffix(".ocr")
    saved = json.loads(output.read_text()) if output.exists() else {}
    with fitz.open(path) as pdf:
        if len(pdf) != len(pages):
            raise ValueError("Page count mismatch")
        for n, text in enumerate(pages, 1):
            if not sparse(text) or str(n) in saved:
                continue
            pix = pdf[n-1].get_pixmap(dpi=195, colorspace=fitz.csGRAY)
            result = subprocess.run(["tesseract", "stdin", "stdout", "-l", "eng", "--dpi", "195", "--psm", "6"],
                                    input=pix.tobytes("png"), capture_output=True, check=True, timeout=65,
                                    env=dict(os.environ, OMP_THREAD_LIMIT="1"))
            saved[str(n)] = result.stdout.decode().strip()
            tmp = output.with_suffix(".partial")
            tmp.write_text(json.dumps(saved, ensure_ascii=False))
            tmp.replace(output)
            print(dest.stem[:8], n, len(saved[str(n)]), flush=True)


def extract(root=ROOT, ocr=False):
    base = root / "private"
    history = json.loads((base / "history.json").read_text())
    manifest = json.loads((base / "history-inputs.json").read_text())
    inputs = {(r["sha256"], r["url"]): key for key, r in manifest.items() if key.endswith(".pdf")}
    out = base / "act-pages"
    out.mkdir(exist_ok=True)
    for act in history["acts"]:
        sha = act["sha256"]
        path = (base / "history-input" / inputs[sha, act["url"]]).resolve()
        if not path.is_relative_to((base / "history-input").resolve()) or hashlib.sha256(path.read_bytes()).hexdigest() != sha:
            raise ValueError("Check the edition of the Act")
        dest = out / (sha + ".json")
        if dest.exists():
            cached = json.loads(dest.read_text())
            if cached["sha256"] != sha or cached["url"] != act["url"]:
                raise ValueError("Cached edition mismatch")
            if ocr:
                supplement(path, dest, cached["pages"])
            continue
        body = subprocess.run(["pdftotext", "-layout", "-enc", "UTF-8", str(path), "-"],
                              check=True, capture_output=True, timeout=65).stdout.decode()
        pages = body.split("\f")
        if pages and not pages[-1].strip():
            pages.pop()
        if not pages:
            raise ValueError("Missing page sequence")
        dest.write_text(json.dumps(dict(url=act["url"], sha256=sha, pages=pages), ensure_ascii=False))
        if ocr:
            supplement(path, dest, pages)
        print(act["year"], sha[:8], len(pages), sum(len(p.strip()) < 55 for p in pages), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ocr", action="store_true", help="Read sparse pages with English Tesseract")
    extract(ocr=parser.parse_args().ocr)
