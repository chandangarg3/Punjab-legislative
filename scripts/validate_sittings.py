"""Validate separately reviewed sitting-level bulletin data; never infer counts from the question archive."""
import datetime, json, pathlib, sys
from urllib.parse import urlparse
COUNTS = ("starred_listed","answered","not_put","postponed","rule38","supplementaries","unstarred")
def validate(rows, public=True):
    if not isinstance(rows,list): return ["Expected a list"]
    errors, seen = [], set()
    for i,r in enumerate(rows):
        def err(msg): errors.append(f"Row {i+1}: {msg}")
        if not isinstance(r,dict): err("Expected object"); continue
        key=r.get("sitting_date")
        try:
            if datetime.date.fromisoformat(key).isoformat()!=key: raise ValueError()
            if key in seen: err("Duplicate sitting")
            seen.add(key)
        except (TypeError,ValueError): err("Invalid date")
        if any(type(r.get(k)) is not int or r[k]<0 for k in COUNTS):
            err("Counts must be nonnegative integers")
        elif r["starred_listed"]!=sum(r[k] for k in ("answered","not_put","postponed","rule38")):
            err("Starred dispositions do not reconcile")
        try:
            u=urlparse(r["source_url"])
            if u.scheme!="https" or u.hostname!="cms.neva.gov.in" or u.username or u.password: raise ValueError()
        except (KeyError,TypeError,ValueError,AttributeError): err("Invalid source URL")
        if type(r.get("pdf_page")) is not int or r["pdf_page"]<1: err("Invalid PDF page")
        if public and (r.get("review_status")!="verified" or r.get("reuse_status")!="permitted"):
            err("Publication gate failed")
    return errors
if __name__=="__main__":
    path=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else pathlib.Path(__file__).resolve().parents[1]/"data/sittings.json"
    errors=validate(json.loads(path.read_text(encoding="utf-8")))
    print("\n".join(errors) if errors else "Sitting validation passed: structural checks only")
    sys.exit(bool(errors))
