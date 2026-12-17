"""Acquire registered documents locally, keeping the first retrieval of each edition."""
import datetime
import hashlib
import json
import pathlib
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
LIMIT = 100 * 1024 * 1024
HOSTS = {"cms.neva.gov.in", "www.pvs.neva.gov.in", "punjabassembly.gov.in"}


def allowed(url):
    try:
        u = urllib.parse.urlsplit(url)
        return u.scheme == "https" and u.netloc in HOSTS and not u.fragment
    except (ValueError, TypeError, AttributeError):
        return False


class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not allowed(newurl):
            raise ValueError("Unapproved redirect")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def acquire(source, out, opener):
    url = source["url"]
    if not allowed(url):
        raise ValueError("Unapproved URL")
    with opener.open(url, timeout=60) as response:
        data = response.read(LIMIT + 1)
        final_url = response.geturl()
    if not allowed(final_url) or len(data) > LIMIT or not data.startswith(b"%PDF-"):
        raise ValueError("Invalid PDF or final URL")
    sha = hashlib.sha256(data).hexdigest()
    if source.get("sha256", sha) != sha:
        raise ValueError(f"Edition changed to {sha}. Recheck pagination before updating registry.")
    pdf, metadata = out / (sha + ".pdf"), out / (sha + ".json")
    if pdf.exists() and pdf.read_bytes() != data:
        raise ValueError("Local file does not match its digest")
    if metadata.exists() and json.loads(metadata.read_text())["url"] != url:
        raise ValueError("Existing acquisition has a different source")
    if not pdf.exists():
        pdf.write_bytes(data)
    if not metadata.exists():
        record = dict(source, sha256=sha, final_url=final_url,
                      retrieved_at=datetime.datetime.now(datetime.timezone.utc).isoformat())
        metadata.write_text(json.dumps(record, indent=2), encoding="utf-8")
    return sha


def main():
    out = ROOT / "raw"
    out.mkdir(exist_ok=True)
    opener = urllib.request.build_opener(SafeRedirect())
    failed = False
    for source in json.loads((ROOT / "data/sources.json").read_text()):
        if not source["url"].lower().endswith(".pdf"):
            continue
        try:
            print(source["id"], acquire(source, out, opener))
        except (ValueError, OSError, urllib.error.URLError) as exc:
            print(source["id"], exc, file=sys.stderr)
            failed = True
    return failed


if __name__ == "__main__":
    raise SystemExit(main())
