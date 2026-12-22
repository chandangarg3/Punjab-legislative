"""Optional local PDF text reader. Verify Mozilla's published package before using any asset."""
import argparse
import base64
import hashlib
import io
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VERSION = "6.5.438"
PACKAGE = "pdfjs-dist-" + VERSION + ".tgz"
INTEGRITY = "vg8Pw1x+AFKy4AMDvhuWl5cOYV8d698UoEANoFFhc79hqXDnZQqnOXoxw3HG907WHOg1JYOvLhP756boddFxpA=="


def components(blob):
    if hashlib.sha512(blob).digest() != base64.b64decode(INTEGRITY):
        raise ValueError("Unexpected PDF.js package")
    with tarfile.open(fileobj=io.BytesIO(blob), mode="r:gz") as archive:
        return {name.split("/")[-1]: archive.extractfile("package/" + name).read()
                for name in ("build/pdf.min.mjs", "build/pdf.worker.min.mjs", "LICENSE")}


def local_routes(root=ROOT):
    path = root / "private" / PACKAGE
    if not path.is_file():
        return {}
    assets = components(path.read_bytes())
    for src in ("reader.html", "reader.mjs", "reader.css"):
        data = (root / "web" / src).read_bytes().replace(b"pdfjs/", b"")
        for name in (b"index.html", b"questions.html", b"mark.svg", b"library.css"):
            data = data.replace(name, b"/web/" + name)
        assets["index.html" if src == "reader.html" else src] = data
    assets["receipts.mjs"] = (root / "web" / "receipts.mjs").read_bytes()
    return {"/review/local/" + name: content for name, content in assets.items()}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("package", type=Path)
    args = parser.parse_args()
    payload = args.package.read_bytes()
    components(payload)
    (ROOT / "private").mkdir(exist_ok=True)
    (ROOT / "private" / PACKAGE).write_bytes(payload)
    print("Verified PDF.js", VERSION)
