"""Local page-by-page candidate extraction using pdftotext; not verified text."""
import pathlib, subprocess, json
ROOT=pathlib.Path(__file__).resolve().parents[1]
def main():
    out=ROOT/"staging"
    out.mkdir(exist_ok=True)
    for pdf in sorted((ROOT/"raw").glob("*.pdf")):
        result=subprocess.run(["pdftotext","-layout","-enc","UTF-8",str(pdf),"-"],capture_output=True,check=True)
        pages=result.stdout.decode("utf-8").split("\f")
        if pages and not pages[-1].strip(): pages.pop()
        rows=[dict(source_sha256=pdf.stem,pdf_page=i+1,text=text,review_status="pending") for i,text in enumerate(pages)]
        (out/(pdf.stem+".json")).write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding="utf-8")
        print(pdf.name,len(rows),"candidate pages")
if __name__=="__main__": main()
