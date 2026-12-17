"""Run all release checks without downloading or publishing anything."""
import json
from pathlib import Path
from validate import validate as questions
from validate_sittings import validate as sittings
ROOT=Path(__file__).resolve().parents[1]
def main():
    errors=[]
    for name,check in (("questions",questions),("sittings",sittings)):
        rows=json.loads((ROOT/"data"/(name+".json")).read_text(encoding="utf-8"))
        errors.extend(name+": "+e for e in check(rows))
        print(name, len(rows) if isinstance(rows,list) else "invalid", "records")
    for e in errors: print(e)
    print("Structural checks only; empty datasets are not launch readiness.")
    return bool(errors)
if __name__=="__main__": raise SystemExit(main())
