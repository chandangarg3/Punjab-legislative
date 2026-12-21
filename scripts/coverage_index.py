"""Owner-only comparison of indexed entries, sitting evidence and session totals."""
from collections import defaultdict

# An adjournment names a planned sitting. It does not establish that it was held.
LEADS = (("source-2026-03-10", 145, "2026-03-11"),)


def inventory(sources, entries, history, leads=LEADS):
    registry = {s["id"]: s for s in sources if s.get("assembly") == 16}
    sessions = {}
    days = defaultdict(dict)
    for source in registry.values():
        number = source["session"]
        sessions.setdefault(number, {})
        if source.get("bulletins"):
            for b in source["bulletins"]:
                days[number].setdefault(b["sitting_date"], []).append(
                    dict(id=source["id"], edition="bulletin", page=b["pdf_page"]))
        else:
            days[number].setdefault(source["sitting_date"], []).append(
                dict(id=source["id"], edition=source["edition"], page=source.get("bulletin_pdf_page", 1)))
    scheduled = {}
    for source_id, page, day in leads:
        if source_id not in registry:
            continue
        source = registry[source_id]
        if day <= source["sitting_date"] or not 1 <= page <= source["page_count"]:
            raise ValueError("Invalid adjournment pointer")
        number = source["session"]
        if day not in days[number]:
            days[number][day] = []
            scheduled[number, day] = dict(id=source_id, page=page)
    for session in history.get("sessions", []):
        if session["term"] == 16:
            sessions[session["session"]] = session
    by_day = defaultdict(list)
    for entry in entries:
        source = registry.get(entry["source_id"])
        if source:
            if source["sha256"] != entry["sha256"]:
                raise ValueError("Coverage edition mismatch")
            by_day[source["session"], source["sitting_date"]].append(entry)
    result = []
    for number, ref in sorted(sessions.items(), reverse=True):
        rows = []
        unique = set()
        for day, evidence in sorted(days[number].items()):
            group = by_day[number, day]
            unique.update((r["question_type"], r["question_number"]) for r in group)
            rows.append(dict(day=day, evidence=evidence, scheduled=scheduled.get((number, day)),
                             starred=sum(r["question_type"] == "starred" for r in group),
                             unstarred=sum(r["question_type"] == "unstarred" for r in group),
                             links=sum(bool(r["response_pdf_page"]) for r in group),
                             references=sum("reference_only" in r["flags"] for r in group)))
        result.append(dict(session=number, year=ref.get("year") or rows[0]["day"][:4],
                           accepted_starred=ref.get("starred"), accepted_unstarred=ref.get("unstarred"),
                           oral=ref.get("answered"), url=ref.get("url"), days=rows, distinct=len(unique)))
    return result


def export(records, sources):
    registry = {s["id"]: s["url"] for s in sources}
    for session in records:
        for day in session["days"] or [None]:
            status = "no_indexed_documents"
            urls = []
            if day:
                count = day["starred"] + day["unstarred"]
                status = "indexed" if count else ("scheduled_only" if day["scheduled"] else "document_only")
                for item in day["evidence"] or [day["scheduled"]]:
                    urls.append(registry[item["id"]] + "#page=" + str(item["page"]))
            row = dict(assembly=16, session=session["session"], year=session["year"],
                       date=day["day"] if day else None, coverage=status, evidence=" | ".join(urls),
                       session_source=session["url"])
            for key in ("starred", "unstarred", "links", "references"):
                row[key] = day[key] if status == "indexed" else None
            yield row
