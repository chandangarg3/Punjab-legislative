"""Acquire registered official PDFs locally; never publish raw files."""
import datetime, hashlib, json, pathlib, urllib.request, urllib.parse
ROOT = pathlib.Path(__file__).resolve().parents[1]
HOSTS = {"cms.neva.gov.in","www.pvs.neva.gov.in","punjabassembly.gov.in"}
def allowed(url):
    u = urllib.parse.urlparse(url)
    return u.scheme == "https" and u.hostname in HOSTS and not u.username and not u.password
class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not allowed(newurl): raise ValueError("Unapproved redirect")
        return super().redirect_request(req, fp, code, msg, headers, newurl)
def main():
    out = ROOT / "raw"
    out.mkdir(exist_ok=True)
    opener = urllib.request.build_opener(SafeRedirect())
    for s in json.loads((ROOT / "data/sources.json").read_text()):
        url = s["url"]
        if not url.lower().endswith(".pdf"): continue
        if not allowed(url): raise ValueError("Unapproved URL")
        limit = 100 * 1024 * 1024
        with opener.open(url, timeout=60) as response:
            data = response.read(limit+1)
        if len(data)>limit or not data.startswith(b"%PDF-"): raise ValueError("Invalid PDF")
        sha = hashlib.sha256(data).hexdigest()
        (out / (sha+".pdf")).write_bytes(data)
        (out / (sha+".json")).write_text(json.dumps(dict(s,sha256=sha,retrieved_at=datetime.datetime.now(datetime.timezone.utc).isoformat()),indent=2),encoding="utf-8")
        print(s["id"],sha)
if __name__=="__main__": main()
