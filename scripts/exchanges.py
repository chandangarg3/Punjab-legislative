"""Index provisional question and opening reply spans locally. Serve pointers only."""
import argparse
import json
import re
import unicodedata
from collections import defaultdict

if __package__:
    from . import page_search as pages
    from .prepare_review import REPLY_PREFIX, SPEAKER
else:
    import page_search as pages
    from prepare_review import REPLY_PREFIX, SPEAKER

SECTION = ("WRITTEN ANSWERS", "UNSTARRED QUESTION", "STARRED QUESTION",
           "For Starred Question", "For Unstarred Question") + pages.STOP
SEPARATOR = re.compile(r"[-_.–—]{3,}")
FIELDS = ("question", "reply")


def is_turn(text):
    # A table heading or an instruction ending with ':' is not a new speaker.
    return bool(re.match(r"Mr\. (?:Deputy )?Speaker\s*:", text)
                or SPEAKER.match(text) and (REPLY_PREFIX.match(text) or text.startswith((
                    "ਮਾਣਯੋ", "ਮੰ ਤਰੀ", "ਮਿੰ ਤਰੀ", "ਰਾਣਾ ", "ਵਪਿੰ ਸੀਪਲ", "ਸਪਰੂੰ ਸੀਪਲ", "ਪਿੋਫੈਸਰ",
                    "ਪਰੋਫੈਸਰ", "ਪ੍ਰੋਫੈਸਰ", "ਪ੍ਰਿੰਸੀਪਲ", "ਸਪੀਕਰ"))))


def grams(line):
    compact = re.sub(r"[^\u0a01-\u0a75a-z0-9]", "", unicodedata.normalize("NFC", line.lower()))
    return {compact[i:i+3] for i in range(len(compact)-2)}


def align(native, reading):
    """Supplement a line only when its best same-page match is distinctive."""
    keys = [(i, grams(s)) for i, s in enumerate(native, 1) if s.strip()]
    extra = defaultdict(list)
    for line in reading:
        query = grams(line["text"])
        if len(query) < 6:
            continue
        scores = sorted(((2*len(query & g)/(len(query)+len(g)), i) for i, g in keys), reverse=True)
        if scores and scores[0][0] >= .48 and (len(scores) == 1 or scores[0][0]-scores[1][0] >= .12):
            extra[scores[0][1]].append(line["text"])
    return extra


def spans(packet, lines):
    """Fence each block at the next physical heading, including annexure references."""
    marks = {}
    for r in packet["records"]:
        start = (r["pdf_page"], r["line"])
        if start in marks or lines.get(start) != r["heading"]:
            raise ValueError("Question heading mismatch")
        marks[start] = r
        if r.get("reference_pdf_page"):
            ref = (r["reference_pdf_page"], r["reference_line"])
            if ref in marks or ref not in lines or r["question_number"] not in lines[ref]:
                raise ValueError("Annexure reference mismatch")
            marks[ref] = None
    # A page break can replace the divider. Trim isolated titles immediately
    # before another numbered heading on a new page.
    for n, i in marks:
        if 1 < i <= 8:
            before = [(n, j) for j in range(1, i) if lines.get((n, j))
                      and not lines[n, j].isdigit() and "vidhan sabha" not in lines[n, j].lower()
                      and not lines[n, j].lower().startswith("unedited version")]
            if before and len(before) <= 2 and not any(pos in marks for pos in before):
                for pos in before:
                    if ":" not in lines[pos] and not lines[pos].endswith(("।", "?", ".")):
                        lines[pos] = ""
    parts = {}
    active = None
    field = None
    reply = None
    for pos, text in sorted(lines.items()):
        if pos in marks:
            active = marks[pos]
            if not active or active["reference_only"] or not active["response_line"]:
                active = None
                continue
            reply = (active["response_pdf_page"], active["response_line"])
            if pos >= reply or lines.get(reply) != active["response_heading"]:
                raise ValueError("Reply heading mismatch")
            parts[active["id"]] = {name: [] for name in FIELDS}
            field = "question"
        elif not active or not text:
            continue
        elif pos == reply:
            field = "reply"
        elif text.startswith(pages.STOP):
            active = None
            continue
        elif field and (is_turn(text) or text.startswith(SECTION) or SEPARATOR.fullmatch(text)):
            field = None
        if (not field or 'punjab vidhan sabha' in text.lower() or text.lower().startswith('unedited version')
                or (text.isdigit() and len(text) <= 3 and pos[1] <= 5)
                or re.match(r"^\d{4}\s*/[a-zA-Z]", text) or text == "*"):
            continue
        parts[active["id"]][field].append(pos)
    if any(not block[k] for block in parts.values() for k in FIELDS):
        raise ValueError("Empty question or reply span")
    return parts


def build(root=pages.ROOT, *, save=False):
    index = {}
    for source, content, selected in pages.sources(root):
        base = root / "private"
        path = base / "review" / (source["id"] + ".json")
        if not path.exists():
            continue
        packet = json.loads(path.read_text())
        if any(packet["source"][k] != source[k] for k in ("sha256", "id", "sitting_date", "url")):
            raise ValueError("Source mismatch")
        lines = {(n, i): s.strip() for n in selected
                 for i, s in enumerate(content[n-1]["text"].splitlines(), 1)}
        blocks = spans(packet, lines)
        overlays = {}
        needed = {n for item in blocks.values() for coords in item.values() for n, _ in coords}
        for n in needed:
            cache = base / "page-ocr" / source["sha256"] / f"{n}.json"
            if cache.exists():
                ocr = json.loads(cache.read_text())
                if (ocr["sha256"], ocr["pdf_page"]) != (source["sha256"], n):
                    raise ValueError("OCR identity mismatch")
                aligned = align(content[n-1]["text"].splitlines(), ocr["lines"])
                overlays.update({(n, i): values for i, values in aligned.items()})
        extracts = []
        for key, fields in blocks.items():
            if key in index:
                raise ValueError("Duplicate entry")
            entry = dict(id=key, sha256=source["sha256"], review_status="pending")
            index[key] = {}
            for field, positions in fields.items():
                terms = defaultdict(set)
                entry[field] = []
                for n, i in positions:
                    native = lines[n, i]
                    readings = overlays.get((n, i), [])
                    terms[n].update(pages.tokens(" ".join([native, *readings])))
                    if save:
                        entry[field].append(dict(pdf_page=n, line=i, native=native, alternate=readings))
                index[key][field] = dict(terms)
            extracts.append(entry)
        if save:
            dest = base / "exchanges"
            dest.mkdir(exist_ok=True)
            (dest / path.name).write_text(json.dumps(extracts, ensure_ascii=False, indent=2))
    return index


def find(index, term, scope):
    if scope not in (*FIELDS, "both") or not isinstance(term, str) or len(term) > 160:
        raise ValueError("Invalid field search")
    words = pages.tokens(term)
    if not words:
        return []
    results = []
    for key, fields in index.items():
        hits = {}
        for field in (FIELDS if scope == "both" else (scope,)):
            available = fields[field]
            if words <= set().union(*available.values()):
                hits[field] = sorted(n for n, group in available.items() if words & group)
        if hits:
            results.append(dict(id=key, matches=hits))
    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--save", action="store_true", help="Write local machine readings under private/exchanges")
    records = build(save=parser.parse_args().save)
    print(len(records), "provisional pairs")
