"""Synthetic Windows folder imports. No downloads or real report data."""
import csv
import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts import scan


class ImportTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name)
        self.pdf = self.path / "42.pdf"
        self.pdf.write_bytes(b"synthetic")
        self.receipt = dict(ID="42", Date="2005-05-04", Assembly="12", Pages="2", Bytes="9",
                            SHA256=hashlib.sha256(b"synthetic").hexdigest().upper(),
                            RetrievedUTC="2020-09-01T14:44:03.4567890Z",
                            Source="https://punjabassembly.gov.in/DigitizationApllication/api/VSSearch/pdf/42.pdf")
        self.book = dict(id=42, title="04 May, 2005", assemblyName="12th Punjab Legislative Assembly",
                         year="2005", bookDate="04-05-2005", bookpages="392,287")
        self.save()

    def save(self, receipt=None, book=None, copies=1):
        with (self.path / "receipt.csv").open("w", encoding="utf-8-sig", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=self.receipt, quoting=csv.QUOTE_ALL)
            writer.writeheader()
            writer.writerows([dict(self.receipt, **(receipt or {}))] * copies)
        (self.path / "source.json").write_text(json.dumps(dict(self.book, **(book or {}))), encoding="utf-8-sig")

    def test_page_order_and_exports(self):
        def render(cmd, check):
            for n in (1, 2):
                Path(cmd[-1] + f"-{n}.jpg").write_bytes(b"\xff\xd8\xff")

        folder = self.path / "scans"
        with patch.object(scan, "FOLDER", folder), patch.object(scan.subprocess, "run", render), \
                patch.object(scan.subprocess, "check_output", return_value=b"page one\fpage two\f"):
            scan.build(self.path)
        key = self.receipt["SHA256"].lower()
        files = scan.review_files(key, folder)
        data = json.loads(files["/review/scan/records.json"])
        self.assertEqual((data["date"], data["assembly"], data["source_url"]),
                         ("2005-05-04", 12, self.receipt["Source"]))
        pages = list(csv.DictReader(files["/review/scan/pages.csv"].decode("utf-8-sig").splitlines()))
        self.assertEqual([(r["document_id"], r["pdf_page"], r["catalogue_page_id"]) for r in pages],
                         [("42", "1", "392"), ("42", "2", "287")])

    def test_mismatched_files_fail_before_pdf_tools(self):
        with patch.object(scan.subprocess, "check_output") as run:
            for key, val in dict(id=43, title="05 May, 2005", assemblyName="14th Punjab Legislative Assembly",
                                 bookDate="05-05-2005", year=2006, bookpages="392,392").items():
                self.save(book={key: val})
                with self.subTest(key=key), self.assertRaises(ValueError):
                    scan.build(self.path)
            for key, val in dict(ID="../42", Source="https://example.org/42.pdf", Bytes="8",
                                 SHA256="a"*64, Pages="1", RetrievedUTC="invalid").items():
                self.save(receipt={key: val})
                with self.subTest(key=key), self.assertRaises(ValueError):
                    scan.build(self.path)
            self.save(copies=2)
            with self.assertRaises(ValueError):
                scan.build(self.path)
            self.save()
            self.pdf.write_bytes(b"different")
            with self.assertRaisesRegex(ValueError, "checksum"):
                scan.build(self.path)
            run.assert_not_called()

    def test_missing_page_or_conflicting_notes(self):
        with patch.object(scan.subprocess, "check_output", return_value=b"one\f"):
            with self.assertRaisesRegex(ValueError, "page count"):
                scan.build(self.path)
            notes = self.path / "notes.json"
            notes.write_text(json.dumps(dict(sha256=self.receipt["SHA256"].lower(), assembly=13)))
            with self.assertRaisesRegex(ValueError, "conflict"):
                scan.build(self.path, notes)
