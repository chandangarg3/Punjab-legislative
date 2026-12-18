"""Private scan workflow, using only synthetic fixtures."""
import csv
import io
import json
import tempfile
import unittest
import zipfile
from pathlib import Path

from scripts import preview, scan


DIGEST = "a" * 64
ROW = dict(seat=11, page=1, serial=1, occupancy="member", member="A", party="X")


class ScanTests(unittest.TestCase):
    def test_validate_edition_and_page_ranges(self):
        with self.assertRaises(ValueError):
            scan.load_notes({"sha256": "b" * 64}, DIGEST, 2)
        for section in (dict(page=0), dict(page=1, end=3), dict(page=2, end=1)):
            with self.assertRaises(ValueError):
                scan.load_notes(dict(sha256=DIGEST, sections=[section]), DIGEST, 2)

    def test_validate_directory(self):
        def validate(*members):
            scan.load_notes(dict(sha256=DIGEST, members=members), DIGEST, 3)

        validate(ROW, dict(ROW, member="", party="", serial=2, seat=2, occupancy="vacant"))
        with self.assertRaises(ValueError):
            validate(ROW, dict(ROW, serial=2))
        with self.assertRaises(ValueError):
            validate(ROW, dict(ROW, seat=2))
        with self.assertRaises(ValueError):
            validate(dict(ROW, occupancy="vacant"))
        with self.assertRaises(ValueError):
            validate(dict(ROW, y_start=.3, y_end=.2))

    def test_score_counts_unique_seats_on_correct_pages_only(self):
        pages = [dict(page=1, readings={"x": "11-X 11-X 2–Y", "y": ""}),
                 dict(page=2, readings={"x": "", "y": "2-Y"}),
                 dict(page=3, readings={"x": "19-Unrelated"})]
        result = scan.benchmark(pages, [ROW, dict(seat=2, page=2)])
        self.assertEqual([(r["found"], r["extra"]) for r in result], [(1, 1), (1, 0), (2, 1)])

    def test_opt_in_only(self):
        with self.assertRaises(ValueError):
            preview.routes(False, DIGEST)
        for review in (True, False):
            files = preview.routes(review)
            self.assertFalse(any(p.startswith("/review/scan/") for p in files))
            self.assertNotIn(b"/review/scan/", files["/web/archive.html"])
        with self.assertRaises(ValueError):
            scan.review_files("../private")

    def test_private_exports(self):
        attack = "</script><script>alert(1)</script>"
        data = dict(sha256=DIGEST, members=[dict(ROW, member=" =X")], offices=[], sections=[],
                    pages=[dict(page=1, printed="i", readings={"Embedded": attack})])
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            sub = root / DIGEST
            sub.mkdir()
            (sub / "other.pdf").write_bytes(b"private")
            (sub / "records.json").write_text(json.dumps(data))
            (sub / "1.jpg").write_bytes(b"\xff\xd8\xff")
            files = scan.review_files(DIGEST, root)
            with zipfile.ZipFile(io.BytesIO(files["/review/scan/packet.zip"])) as z:
                self.assertEqual(set(z.namelist()), {"members.csv", "pages.csv", "records.json",
                                                     "index.html", "transcript.txt", "1.jpg"})
                self.assertNotIn(attack.encode(), z.read("index.html"))
                self.assertIn(attack.encode(), z.read("transcript.txt"))
                self.assertEqual(json.loads(z.read("records.json")), data)
                row = next(csv.DictReader(io.StringIO(z.read("members.csv").decode("utf-8-sig"))))
                self.assertEqual(row["member"], "' =X")
                self.assertEqual(row["review_status"], "pending")
                self.assertEqual(row["source_sha256"], DIGEST)
