"""Regression checks using synthetic fixtures, without network or private material."""
import csv
import gzip
import io
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from scripts.history import Acts, Tables, YEARS, admitted, number, profile_pages, roster, session_rows
from scripts.prepare_review import anchors, read_bulletin
from scripts import preview


class HistoryTests(unittest.TestCase):
    def test_missing_is_not_zero(self):
        for cell in ("", "-", "—", "–"):
            self.assertIsNone(number(cell))
        self.assertEqual(number("00"), 0)
        with self.assertRaises(ValueError):
            number("n/a")

    def test_distinct_measures(self):
        html = b"""<table><tr><th>Session</th><th>Starred Accepted</th><th>Unstarred Accepted</th>
                 <th>Orally Answered</th></tr><tr><td>1st Session (2024)</td>
                 <td>4</td><td>-</td><td>0</td></tr></table>"""
        row, = session_rows(Tables(html), 16)
        self.assertEqual((row["starred"], row["unstarred"], row["answered"]), (4, None, 0))
        with self.assertRaises(ValueError):
            list(session_rows(Tables(html.replace(b"1st", b"2nd")), 16))

    def test_assembly_figures_separate(self):
        table = ("FIGURES RELATING TO QUESTIONS No. of Starred Questions Admitted 02 "
                 "No. of Unstarred Questions Admitted Nil")
        self.assertEqual(admitted(table), {"starred": 2, "unstarred": 0})
        for bad in (table + " " + table, table.replace("Nil", "-")):
            with self.assertRaises(ValueError):
                admitted(bad)

    def test_profile_requires_unique_complete_seat_set(self):
        text = "\f".join(f"{n} - Constituency - 2022" for n in range(1, 118))
        self.assertEqual(profile_pages(text)[117], 117)
        for bad in (text + "\f1 - Another seat - 2022", text.split("\f", 1)[1]):
            with self.assertRaises(ValueError):
                profile_pages(bad)

    def test_elections_require_all_seats_and_independent_beas_source(self):
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(["State_Name", "Assembly_No", "Year", "Poll_No", "Position", "Constituency_No",
                         "Constituency_Name", "Candidate", "Party", "DelimID"])
        for term, year in enumerate(YEARS, 12):
            for i in range(1, 118):
                if year == 2007 and i == 12:
                    continue
                writer.writerow(["Punjab", term, year, 0, 1, i, "BEAS" if i == 12 else "Town",
                                 "Example", "IND", 3 if year < 2012 else 4])
        writer.writerow(["Punjab", 16, 2022, 1, 1, 1, "Town", "By-election", "IND", 4])
        data = gzip.compress(buf.getvalue().encode())
        pages = {i: i for i in range(1, 118)}
        with self.assertRaises(ValueError):
            roster(data, pages, b"")
        evidence = b"Manjinder Singh Kang won the Beas assembly seat"
        result = roster(data, pages, evidence)
        self.assertEqual(len(result), 585)
        self.assertFalse(any(v["name"] == "By-election" for v in result))
        self.assertEqual(sum(bool(v["profile"]) for v in result), 117)
        writer.writerow(["Punjab", 16, 2022, 0, 1, 1, "Town", "Duplicate", "IND", 4])
        with self.assertRaises(ValueError):
            roster(gzip.compress(buf.getvalue().encode()), pages, evidence)

    def test_act_catalogue_scope_and_quoting(self):
        html = b"""<a href="https://example.org/fake.pdf" title="Other"></a>
            <a href="/files/bills_acts/acts_states/punjab/2002/A B.pdf" title="A &amp; B"></a>"""
        acts = Acts(html).items
        self.assertEqual(list(acts.values()), ["A & B"])
        self.assertTrue(next(iter(acts)).endswith("A%20B.pdf"))
        with self.assertRaises(ValueError):
            Acts(html.replace(b"A B.pdf", b"../A.pdf"))

    def test_compact_bulletin(self):
        src = dict(sitting_date="2018-12-14", sitting=2, kind="session_resume")
        cells = read_bulletin("BULLETIN No. 2 14th December, 2018 Starred: Total No. Answered "
                              "Not Put Postponed Answered Number Rule 38 Paper 5 1 2 2 - 7 "
                              "(b) Unstarred: 03 Next business", src)
        self.assertEqual((cells["unstarred"], cells["rule38"]), ("03", "-"))

    def test_markers_never_silently_inferred(self):
        rows = list(anchors([(1, 1, "*"), (1, 2, "123. ਸਵਾਲ")], "starred"))
        self.assertIn("separate_star", rows[0]["flags"])
        with self.assertRaises(ValueError):
            list(anchors([(1, 1, "*"), (2, 1, "123. ਸਵਾਲ")], "starred"))
        provisional = list(anchors([(1, 1, "456. ਸਵਾਲ")], "starred", flag_missing_star=True))
        self.assertIn("star_absent_in_starred_section", provisional[0]["flags"])

    def test_private_projection(self):
        with TemporaryDirectory() as tmp, patch.object(preview, "ROOT", Path(tmp)):
            root = Path(tmp) / "private"
            root.mkdir()
            self.assertEqual(preview.review_history(), {})
            history = {k: [dict.fromkeys(fields)] for k, fields in preview.HISTORY_FIELDS.items()}
            history["members"][0].update(year=2022, seat=1, raw="omit")
            history["sessions"][0]["supplement"] = dict(starred=1, unstarred=2, url="", sha256="", raw="omit")
            (root / "history.json").write_text(json.dumps(history))
            self.assertNotIn("omit", json.dumps(preview.review_history()))

    def test_public_archive_is_isolated(self):
        files = preview.routes(False)
        self.assertIn("/web/archive.html", files)
        self.assertNotIn("/review/history.json", files)
        self.assertNotIn(b"data-private", files["/web/archive.html"])


if __name__ == "__main__":
    unittest.main()
