"""Build an owner-only annotated scan packet. No imports into the release registry."""
import argparse
import csv
import hashlib
import io
import json
import os
import re
import subprocess
import tempfile
import zipfile
from datetime import date, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / "private/scans"
SEAT_ID = re.compile(r"(?<!\w)([0-9]{1,3})\s*[-–—]\s*(?=[a-zA-Z])")


def load_notes(notes, digest, count):
    if notes["sha256"] != digest:
        raise ValueError("Annotations belong to a different PDF edition")
    if not count:
        raise ValueError("Empty PDF")
    for tab in ("members", "offices", "sections"):
        for row in notes.get(tab, []):
            if not 1 <= row["page"] <= row.get("end", row["page"]) <= count:
                raise ValueError("Outside the scan")
    rows = notes.get("members", [])
    if len({r["seat"] for r in rows}) != len(rows) or len({r["serial"] for r in rows}) != len(rows):
        raise ValueError("Duplicate directory entry")
    for row in rows:
        if ("y_start" in row or "y_end" in row) and not (
                0 <= row.get("y_start", -1) < row.get("y_end", 2) <= 1):
            raise ValueError("Bad row position")
        if row["occupancy"] not in {"member", "vacant"} or (
                row["occupancy"] == "vacant" and (row["member"] or row["party"])):
            raise ValueError("Check vacancy")


def benchmark(pages, members):
    """Compare (PDF page, seat number) sets. This checks neither names nor attribution."""
    targets = {(row["page"], row["seat"]) for row in members}
    relevant = {page for page, _ in targets}
    found = {}
    for page in pages:
        n = page["page"]
        if n in relevant:
            for model, text in page["readings"].items():
                found.setdefault(model, set()).update((n, int(i)) for i in SEAT_ID.findall(text))
    if found:
        found["Combined"] = set.union(*found.values())
    return [{"method": method, "found": len(matches & targets), "extra": len(matches - targets),
             "expected": len(targets)} for method, matches in found.items()]


def csv_bytes(rows):
    def safe(cell):
        if isinstance(cell, str) and re.match(r"^\s*[=+@-]|^[\t\r\n]", cell):
            return "'" + cell
        return cell
    buf = io.StringIO(newline="")
    if rows:
        keys = list(dict.fromkeys(k for row in rows for k in row))
        writer = csv.DictWriter(buf, fieldnames=keys)
        writer.writerow({k: safe(k) for k in keys})
        for row in rows:
            writer.writerow({k: safe(v) for k, v in row.items()})
    return buf.getvalue().encode("utf-8-sig")


def export(data):
    """Only structured values are inserted in the template. Escape script end tags."""
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    html = (ROOT / "scripts/scan.html").read_text(encoding="utf-8").replace("__SCAN_DATA__", payload.replace("<", r"\u003c"))
    files = {"index.html": html.encode(), "records.json": payload.encode()}
    lines = ["Draft machine readings. Consult the scan before citing.", data["sha256"]]
    for page in data["pages"]:
        method, text = next(iter(page["readings"].items()))
        lines += ["", f'--- PDF p. {page["page"]} | {method} ---', text.strip() or "[No text detected]"]
    files["transcript.txt"] = "\n".join(lines).encode()
    for tab in ("members", "offices", "sections", "pages"):
        records = []
        for item in data[tab]:
            n = item["page"]
            fields = {k: v for k, v in item.items() if k not in ("readings", "printed", "page")}
            records.append(dict(sitting_date=data.get("date"), pdf_page=n,
                                printed_page=data["pages"][n - 1]["printed"], **fields,
                                source_sha256=data["sha256"], review_status="pending"))
        if records:
            files[tab + ".csv"] = csv_bytes(records)
    return files


def review_files(scan_id, folder=FOLDER):
    """Serve a fixed set of assets only after an explicit review-mode opt-in."""
    if not re.fullmatch(r"[a-f0-9]{64}", scan_id):
        raise ValueError("Expected a SHA-256 digest")
    path = folder / scan_id
    metadata = json.loads((path / "records.json").read_text(encoding="utf-8"))
    if metadata["sha256"] != scan_id:
        raise ValueError("Incorrect scan identity")
    files = export(metadata)
    for i in range(1, len(metadata["pages"]) + 1):
        image = (path / f"{i}.jpg").read_bytes()
        if not image.startswith(b"\xff\xd8\xff"):
            raise ValueError("Invalid page image")
        files[f"{i}.jpg"] = image
    archive = io.BytesIO()
    with zipfile.ZipFile(archive, "w") as z:
        for name, body in files.items():
            z.writestr(name, body, compress_type=zipfile.ZIP_STORED if name.endswith(".jpg")
                       else zipfile.ZIP_DEFLATED)
    files["packet.zip"] = archive.getvalue()
    return {"/review/scan/" + name: body for name, body in files.items()}


def read_download(folder):
    """Verify a single Windows download locally. Catalogue order determines page IDs."""
    with (folder / "receipt.csv").open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream, strict=True)
        rows = list(reader)
    fields = {"ID", "Date", "Assembly", "Pages", "Bytes", "SHA256", "RetrievedUTC", "Source"}
    if (len(rows) != 1 or len(reader.fieldnames) != len(fields) or
            set(rows[0]) != fields or not all(rows[0].values())):
        raise ValueError("Expected a single complete downloader receipt")
    row = rows[0]
    key, term = row["ID"], row["Assembly"]
    if not re.fullmatch("[1-9][0-9]{0,8}", key) or not re.fullmatch("[1-9][0-9]?", term):
        raise ValueError("Invalid document or Assembly number")
    pdf = folder / (key + ".pdf")
    url = "https://punjabassembly.gov.in/DigitizationApllication/api/VSSearch/pdf/" + pdf.name
    if row["Source"] != url or row["Bytes"] != str(pdf.stat().st_size):
        raise ValueError("Unexpected PDF URL or file size")
    day = date.fromisoformat(row["Date"])
    if day.isoformat() != row["Date"] or not row["RetrievedUTC"].endswith("Z"):
        raise ValueError("Invalid receipt date or UTC timestamp")
    datetime.fromisoformat(row["RetrievedUTC"][:-1] + "+00:00")
    book = json.loads((folder / "source.json").read_text(encoding="utf-8-sig"))
    months = "January February March April May June July August September October November December".split()
    title = f"{day.day:02} {months[day.month-1]}, {day.year}"
    suffix = "th" if term in ("11", "12", "13") else {"1": "st", "2": "nd", "3": "rd"}.get(term[-1], "th")
    if (not isinstance(book, dict) or str(book.get("id")) != key or
            str(book.get("title")).strip() != title or str(book.get("year")) != str(day.year) or
            book.get("bookDate") != day.strftime("%d-%m-%Y") or
            book.get("assemblyName") != term + suffix + " Punjab Legislative Assembly"):
        raise ValueError("Catalogue and receipt disagree about the sitting")
    ids = [v.strip() for v in str(book.get("bookpages")).split(",")]
    if (str(len(ids)) != row["Pages"] or len(set(ids)) != len(ids) or
            any(not re.fullmatch("[1-9][0-9]*", value) for value in ids)):
        raise ValueError("Check catalogue page IDs against the receipt")
    return pdf, dict(sha256=row["SHA256"].lower(), date=row["Date"], assembly=int(term),
                     document_id=key, source_url=url, retrieved_utc=row["RetrievedUTC"]), ids


def build(pdf, notes_path=None, lang=None, tessdata=None):
    receipt, ids = {}, []
    if pdf.is_dir():
        pdf, receipt, ids = read_download(pdf)
    digest = hashlib.sha256(pdf.read_bytes()).hexdigest()
    if receipt and digest != receipt["sha256"]:
        raise ValueError("PDF checksum differs from the receipt")
    notes = json.loads(notes_path.read_text(encoding="utf-8")) if notes_path else {"sha256": digest}
    if any(k in notes and notes[k] != v for k, v in receipt.items()):
        raise ValueError("Annotations conflict with the receipt")
    if notes_path and "sha256" not in notes:
        raise ValueError("Annotations need a PDF checksum")
    notes.update(receipt)
    native = subprocess.check_output(["pdftotext", "-layout", "-enc", "UTF-8", str(pdf), "-"]).decode().split("\f")
    if native and not native[-1].strip():
        native.pop()
    if ids and len(ids) != len(native):
        raise ValueError("PDF page count differs from the catalogue")
    load_notes(notes, digest, len(native))
    sections = notes.get("sections", [])
    pages = []
    FOLDER.mkdir(exist_ok=True, parents=True)
    destination = FOLDER / digest
    with tempfile.TemporaryDirectory(dir=FOLDER) as temp:
        prefix = Path(temp) / "scan"
        subprocess.run(["pdftoppm", "-r", "144", "-gray", "-jpeg", "-jpegopt", "quality=88",
                        str(pdf), str(prefix)], check=True)
        images = sorted(Path(temp).glob("scan-*.jpg"), key=lambda p: int(p.stem.split("-")[-1]))
        if len(images) != len(native):
            raise ValueError("Mismatched image and text page counts")
        readings = notes.pop("readings", {})
        for n, (img, text) in enumerate(zip(images, native, strict=True), 1):
            alternate = readings.get(str(n), {})
            if lang:
                command = ["tesseract", str(img), "stdout", "-l", lang, "--psm", "6"]
                if tessdata:
                    command.extend(["--tessdata-dir", str(tessdata)])
                alternate["Local OCR · " + lang] = subprocess.check_output(
                    command, env=dict(os.environ, OMP_THREAD_LIMIT="1")).decode()
            relevant = [r for r in sections if r["page"] <= n <= r.get("end", r["page"])]
            pages.append(dict(page=n, printed=notes.get("printed", {}).get(str(n)),
                              title=" / ".join(r["title"] for r in relevant),
                              pa=" / ".join(r.get("pa", "") for r in relevant),
                              readings={**alternate, "Embedded": text}))
            if ids:
                pages[-1].update(document_id=receipt["document_id"], catalogue_page_id=ids[n-1])
            img.rename(Path(temp) / f"{n}.jpg")
        data = dict(notes, source_file=pdf.name, pages=pages, members=notes.get("members", []),
                    offices=notes.get("offices", []), sections=sections, review_status="pending",
                    reuse_status="unconfirmed", benchmark=benchmark(pages, notes.get("members", [])))
        payload = export(data)["records.json"]
        (Path(temp) / "records.json").write_bytes(payload)
        if destination.exists():
            if (destination / "records.json").read_bytes() != payload:
                raise ValueError("An earlier packet exists. Move it to a backup before replacing it.")
        else:
            Path(temp).rename(destination)
    print(digest, len(pages), "pages")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("pdf", type=Path, help="Single PDF or a Windows report folder with receipt.csv and source.json")
    p.add_argument("--notes", type=Path, help="Private annotations bound to this edition")
    p.add_argument("--ocr", help="Optional installed Tesseract languages, e.g. pan+eng")
    p.add_argument("--tessdata", type=Path)
    args = p.parse_args()
    build(args.pdf.absolute(), args.notes, args.ocr, args.tessdata)
