"""Build a local historical research index. No write path to public records."""
import csv
import gzip
import hashlib
import io
import json
import re
import subprocess
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "private" / "history-input"
BASE = "https://prsindia.org"
SESSIONS = {
    15: BASE + "/legislatures/states/functioning-of-15th-punjab-assembly-2017-2022",
    16: BASE + "/legislatures/states/16th-punjab-legislative-assembly-2022-present",
}
TCPD = "https://github.com/tcpd/tcpd-ld-data-archive/blob/main/downloads/Punjab/Punjab_AE.csv.gz"
CSV = "https://raw.githubusercontent.com/tcpd/tcpd-ld-data-archive/main/downloads/Punjab/Punjab_AE.csv.gz"
BEAS = "https://in.rediff.com/news/report/punpoll/20070314.htm"
BOOK = "https://cms.neva.gov.in/NeVA/PB/FileStructures/Notices/abe54cbd-3d10-408a-bf29-121d8913c189.pdf"
YEARS = (2002, 2007, 2012, 2017, 2022)
LIMIT = 100 * 1024 * 1024


def sha(data):
    return hashlib.sha256(data).hexdigest()


class Cache:
    def __init__(self, root):
        self.root = root
        self.files = {}

    def read(self, key, url, digest=None):
        path = self.root / key
        if not path.exists():
            path.parent.mkdir(exist_ok=True, parents=True)
            time.sleep(.5)
            with urllib.request.urlopen(url, timeout=65) as response:
                if urllib.parse.urlsplit(response.url).netloc != urllib.parse.urlsplit(url).netloc:
                    raise ValueError("Unexpected download location")
                content = response.read(LIMIT + 1)
            if not content or len(content) > LIMIT:
                raise ValueError(f"Unexpected size for {key}")
            path.write_bytes(content)
        data = path.read_bytes()
        if digest and sha(data) != digest:
            raise ValueError(f"Recheck the source edition for {key}")
        self.files[key] = dict(url=url, sha256=sha(data),
                               retrieved=datetime.fromtimestamp(path.stat().st_mtime, timezone.utc).isoformat())
        return data


class Tables(HTMLParser):
    """Read the source tables, keeping blank cells distinct from literal zero."""
    def __init__(self, data):
        super().__init__()
        self.tables, self.cell = [], None
        self.feed(data.decode("utf-8"))

    def handle_starttag(self, tag, attrs):
        if tag == "table":
            self.tables.append([])
        elif tag == "tr":
            self.tables[-1].append([])
        elif tag in {"td", "th"}:
            self.cell = []

    def handle_data(self, data):
        if self.cell is not None:
            self.cell.append(data)

    def handle_endtag(self, tag):
        if tag in {"td", "th"}:
            self.tables[-1][-1].append(" ".join("".join(self.cell).split()))
            self.cell = None

    def find(self, column):
        matches = [t for t in self.tables if t and column in t[0]]
        if len(matches) != 1:
            raise ValueError(f"Missing or ambiguous table for {column}")
        header, *body = matches[0]
        # A single notes cell spans the first two sessions of the 15th Assembly.
        if (header[-1] == "Notes" and body[1][0] == "2nd Session (2017)"
                and len(body[1]) == len(header) - 1 and not any(body[1][1:])):
            body[1].append(body[0][-1])
        return [dict(zip(header, row, strict=True)) for row in body]


def number(value):
    if value in {"", "-", "–", "—"}:
        return None
    if not value.isdecimal():
        raise ValueError("Non-numeric cell")
    return int(value)


def session_rows(tables, term):
    previous = term == 15
    starred = "Starred Questions" if previous else "Starred Accepted"
    for i, row in enumerate(tables.find(starred), 1):
        label = row["Session"]
        if int(re.match(r"\d+", label)[0]) != i:
            raise ValueError("Unexpected session sequence")
        yield dict(term=term, session=i, year=int(re.search(r"20\d\d", label)[0]), label=label,
                   starred=number(row[starred]),
                   unstarred=number(row["Unstarred Questions" if previous else "Unstarred Accepted"]),
                   answered=number(row["Answered" if previous else "Orally Answered"]),
                   supplementary=number(row.get("No. of Supplementary", "")),
                   rule38=number(row.get("Answered Under Rule 38", "")),
                   not_put=number(row.get("Not Put", "")), postponed=number(row.get("Postponed", "")),
                   url=SESSIONS[term])


def bill_rows(tables):
    for row in tables.find("Bill Title"):
        start, end = [datetime.strptime(row[k], "%d/%m/%Y").date() for k in ("Introduced", "Passed")]
        yield dict(term=15, year=start.year, title=row["Bill Title"], introduced=start.isoformat(),
                   passed=end.isoformat(), serial=int(row["S.No."]), url=SESSIONS[15])


def profile_pages(text):
    pages = {}
    for page, raw in enumerate(text.split("\f"), 1):
        match = re.search(r"\b(\d{1,3})\s*[-–]\s*.{2,44}?\s*[-–]\s*2022\b", " ".join(raw.split())[:165])
        if match:
            seat = int(match[1])
            if seat in pages:
                raise ValueError("Duplicate profile")
            pages[seat] = page
    if set(pages) != set(range(1, 118)):
        raise ValueError("Incomplete profile index")
    return pages


def roster(data, pages, beas):
    seats = {}
    for row in csv.DictReader(io.StringIO(gzip.decompress(data).decode("utf-8-sig"))):
        year, seat = int(row["Year"]), int(row["Constituency_No"])
        if year not in YEARS or row["Poll_No"] != "0" or row["Position"] != "1":
            continue
        term = YEARS.index(year) + 12
        if (int(row["Assembly_No"]) != term or row["State_Name"] != "Punjab"
                or (year, seat) in seats or not row["Candidate"].strip()
                or not row["Constituency_Name"].strip()):
            raise ValueError("Unexpected election record")
        seats[year, seat] = dict(year=year, term=term, seat=seat, place=row["Constituency_Name"].strip(),
                                name=row["Candidate"].strip(), party=row["Party"].strip(),
                                delim=int(row["DelimID"]), url=TCPD,
                                profile=BOOK + "#page=" + str(pages[seat]) if year == 2022 else None)
    if set(seats) != {(y, i) for y in YEARS for i in range(1, 118)} - {(2007, 12)}:
        raise ValueError("Review changed election coverage")
    if (seats[2002, 12]["place"].upper() != "BEAS"
            or not re.search(rb"Manjinder Singh Kang.{0,40}won the Beas assembly seat", beas, re.S)):
        raise ValueError("Review deferred Beas poll")
    seats[2007, 12] = dict(year=2007, term=13, seat=12, place="BEAS", name="Manjinder Singh Kang",
                           party="SAD", delim=3, url=BEAS, profile=None)
    return [seats[key] for key in sorted(seats)]


class Acts(HTMLParser):
    def __init__(self, data):
        super().__init__()
        self.items = {}
        self.feed(data.decode("utf-8"))

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        path = a.get("href", "")
        if tag == "a" and path.lower().startswith("/files/bills_acts/acts_states/punjab/"):
            if ".." in path or not path.lower().endswith(".pdf"):
                raise ValueError("Unexpected Act link")
            url = BASE + urllib.parse.quote(path, safe="/%,()+")
            self.items[url] = a["title"].strip()


def act_rows(cache, years):
    seen = set()
    for year in years:
        src = f"{BASE}/acts/states?state=Punjab&year={year}"
        data = cache.read(f"year/{year}", src)
        if b"Acts States" not in data or b'data-page="' in data:
            raise ValueError(f"Check results and pagination for {year}")
        for url, title in Acts(data).items.items():
            if url in seen:
                raise ValueError("Duplicate Act URL")
            seen.add(url)
            pdf = cache.read("actpdf/" + sha(url.encode()) + ".pdf", url)
            if not pdf.startswith(b"%PDF-"):
                raise ValueError(f"Check the document for {title}")
            yield dict(year=year, title=title, url=url, listing=src, sha256=sha(pdf))


def admitted(text):
    header = " ".join(text.split())
    if "FIGURES RELATING TO QUESTIONS" not in header:
        raise ValueError("Missing admissions table")
    out = {}
    for key in ("Starred", "Unstarred"):
        cells = re.findall(rf"No\. of {key} Questions Admitted (\d+|Nil)\b", header)
        if len(cells) != 1:
            raise ValueError("Check admission figures")
        out[key.lower()] = 0 if cells[0] == "Nil" else int(cells[0])
    return out


def supplement(sessions, cache):
    # Admission, listing and oral answer counts have different denominators.
    registry = json.loads((ROOT / "data/sources.json").read_text())
    recorded = {(r["term"], r["session"]) for r in sessions}
    for d in registry:
        if d["kind"] == "portal" or (d["assembly"], d["session"]) in recorded:
            continue
        sessions.append(dict(term=d["assembly"], session=d["session"], year=int(d["sitting_date"][:4]),
                             label=f"Session {d['session']}", starred=None, unstarred=None, answered=None,
                             supplementary=None, rule38=None, not_put=None, postponed=None, url=d["url"]))
        recorded.add((d["assembly"], d["session"]))
    sessions.sort(key=lambda r: (r["term"], r["session"]))
    reports = {(d["assembly"], d["session"]): (d["url"], d["sha256"], d["sections"]["figures"]["pdf_page"])
               for d in registry if "figures" in d.get("sections", {})}
    reports[16, 9] = ("https://cms.neva.gov.in/NeVA/PB/FileStructures/Notices/eaa90131-dbe5-4649-8536-b0c4776431f6.pdf",
                      "785f59f9a066761c873b22bd1ae0af700d5346070c3152ebc349dc4eaaf90913", 50)
    for row in sessions:
        report = reports.get((row["term"], row["session"]))
        row["supplement"] = None
        if report:
            url, digest, page = report
            pdf = cache.read(url.split("/")[-1][:8] + ".pdf", url, digest)
            text = subprocess.check_output(["pdftotext", "-layout", "-f", str(page), "-l", str(page),
                                            "-", "-"], input=pdf).decode()
            row["supplement"] = dict(admitted(text), url=f"{url}#page={page}", sha256=digest)


def main():
    c = Cache(CACHE)
    c.read("abe54cbd.pdf", BOOK, "b37b5392592d0184f526887d9fdde71002a8e1722b2ca198cd2a08a275265fd6")
    text = subprocess.check_output(["pdftotext", "-layout", str(CACHE / "abe54cbd.pdf"), "-"]).decode()
    people = roster(c.read("PB.gz", CSV, "f73cd5976db68b82d1406072301b5ec9aa88d9c873e8b7056aaab037cc6677b1"),
                    profile_pages(text), c.read("beas2", BEAS))
    tables = {a: Tables(c.read("prs" + ("15" if a == 15 else ""), url)) for a, url in SESSIONS.items()}
    sessions = [row for term, table in tables.items() for row in session_rows(table, term)]
    supplement(sessions, c)
    bills = list(bill_rows(tables[15]))
    acts = list(act_rows(c, range(2002, 2027)))
    # Gazette facsimile in the university's mandatory disclosures, printed page 141.
    url = "https://www.chitkara.edu.in/online/wp-content/uploads/2023/07/Chitkara-University-Act-2010_compressed-1.pdf"
    pdf = c.read("chit.pdf", url, "31d18b1c65df387a6954788f9254cfe42cfb6bdd2aa026b1b787f7ac27d44d84")
    acts.append(dict(year=2010, title="The Chitkara University Act, 2010", url=url, listing=None, sha256=sha(pdf)))
    if len(bills) != 117 or len(sessions) != 29 or len(acts) != 135:
        raise ValueError("Source coverage changed, review the new snapshot before importing")
    result = dict(members=people, sessions=sessions, bills=bills, acts=acts)
    for name, data in (("history-inputs", c.files), ("history", result)):
        (ROOT / "private" / (name + ".json")).write_text(json.dumps(data, ensure_ascii=False, indent=2))
    print({k: len(rows) for k, rows in result.items()})


if __name__ == "__main__":
    main()
