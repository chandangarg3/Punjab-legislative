"""Extract provisional pointers from the registered unedited debates. Never infer a bulletin."""
import re

HEADING = re.compile(r"^\*\s*(\d{4})([.]?)(?=\s|[\u0a00-\u0a7f])")
MENTION = re.compile(r"^[\u0a00-\u0a7f ]{1,20}ਵਾਲਾ [\u0a00-\u0a7f ]{1,22}[.:]? *\*?(\d{4})$")
RESPONSE = re.compile(r"^(?:ਸਰਦਾਰ|ਸ਼ਰੀ|ਸ਼੍ਿੀ|ਸ਼੍ਰੀ|ਸ਼ਿੀ|ਸਰੀ|ਸ਼ਰੀ|ਸ਼ਰ|ਸ੍|ਡਾਕਟਰ|ਖੇਤੀਬਾੜੀ|ਸਵੱ ਤ|ਸਦਹਾਤੀ)[^:]{1,100}:")
STOP = ("ANNOUNCEMENT BY THE SECRETARY", "MATTERS RAISED DURING ZERO HOUR")


def numbered(pages, source):
    """Require an explicit opening, starred heading, end of business and page sequence."""
    start = source["sections"]["starred"]["pdf_page"]
    rule = source["sections"]["rule38"]["pdf_page"]
    active = False
    current = None
    entries = []
    seen = set()
    for n, page in enumerate(pages[start - 1:], start):
        lines = page["text"].splitlines()
        if str(n) not in [s.strip() for s in lines[:6] + lines[-5:]]:
            raise ValueError(f"Printed pagination changed on page {n}")
        for i, raw in enumerate(lines, 1):
            line = raw.strip()
            if line == "STARRED QUESTIONS AND ANSWERS":
                active = True
            if not active:
                continue
            if line.startswith(STOP):
                if n < rule or not entries:
                    raise ValueError("Premature stop")
                for item in entries:
                    if not item["response_pdf_page"] and not item["reference_only"]:
                        item["flags"].append("locate_response")
                return entries
            if line.startswith("UNSTARRED QUESTION"):
                raise ValueError("New question section needs separate review")
            match, reference = HEADING.match(line), MENTION.match(line)
            if not (match or reference):
                if (current and not current["reference_only"] and not current["response_line"]
                        and RESPONSE.match(line)):
                    current.update(response_pdf_page=n, response_line=i, response_heading=line)
                continue
            number = (match or reference)[1]
            if number in seen:
                raise ValueError("Duplicate starred number in one edition")
            seen.add(number)
            flags = ["unedited"]
            if reference:
                flags.append("reference_only")
            if match and not match[2]:
                flags.append("check_number_glyph")
            if n >= rule:
                flags.append("check_rule38_heading")
            current = dict(id=f"pb-{source['assembly']}-{source['sitting_date']}-starred-{number}",
                           question_type="starred", question_number=number, pdf_page=n, printed_page=n,
                           line=i, heading=line, reference_only=bool(reference), response_line=None,
                           response_pdf_page=None, response_heading=None, flags=flags, review_status="pending",
                           reuse_status="unknown", editorial_status="pending", question_text=None, answer_text=None)
            entries.append(current)
    raise ValueError("No safe end of Question Hour")


def prepare(source, pages):
    if source["kind"] != "unedited_debate" or source["edition"] != "unedited":
        raise ValueError("Expected an unedited debate")
    records = numbered(pages, source)
    return dict(source=source, records=records, bulletin_cells=None, reconciliation=None, review_status="pending")
