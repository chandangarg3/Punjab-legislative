import io
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock

from scripts.acquire import acquire, allowed
from scripts.check_release import registry_errors, release_errors
from scripts.ocr_pages import distance
from scripts.prepare_review import anchors, merge, read_bulletin, reconcile
from scripts.preview import routes

ROOT = Path(__file__).resolve().parents[1]
DOCS = json.loads((ROOT / "data/sources.json").read_text())
SOURCE = next(d for d in DOCS if d.get("edition") == "official_report")
TABLE = """BULLETIN No. 5
    Wednesday, the 5th August, 2026
    Starred Questions: -
    Total Answered Not put Postponed Answered under Rule 38 Number of supplementaries
    4  2  -  1  1  10
"""


def parse(*lines, kind="starred"):
    return list(anchors(((1, i, s) for i, s in enumerate(lines, 1)), kind))


class IngestionTests(unittest.TestCase):
    def test_redirect_policy(self):
        self.assertTrue(allowed(SOURCE["url"]))
        for url in ["http://cms.neva.gov.in/", "https://@cms.neva.gov.in/",
                    "https://cms.neva.gov.in.example.com/", "https://cms.neva.gov.in:8080/"]:
            self.assertFalse(allowed(url))

    def test_pinned_edition(self):
        opener = Mock()
        response = io.BytesIO(b"%PDF-different edition")
        response.geturl = lambda: SOURCE["url"]
        opener.open.return_value = response
        with TemporaryDirectory() as folder:
            with self.assertRaisesRegex(ValueError, "Edition changed"):
                acquire(SOURCE, Path(folder), opener)
            self.assertFalse(list(Path(folder).iterdir()))

    def test_native_vs_ocr_normalization(self):
        self.assertEqual(distance("ਫ਼   ਲ", "ਫ਼ ਲ"), (0, 4))
        self.assertEqual(distance("*123", "123"), (1, 4))

    def test_table_dashes_and_missing_unstarred(self):
        raw = read_bulletin(TABLE, {"sitting_date": "2026-08-05", "sitting": 5})
        self.assertEqual(raw["not_put"], "-")
        self.assertIsNone(raw["unstarred"])
        self.assertIsNone(reconcile([], raw)["unstarred"]["difference"])
        self.assertEqual(reconcile([], raw)["starred"]["difference"], -4)

    def test_table_leading_zero(self):
        raw = read_bulletin(TABLE + "Unstarred Questions: 03", {"sitting_date": "2026-08-05", "sitting": 5})
        self.assertEqual(raw["unstarred"], "03")
        self.assertEqual(reconcile([], raw)["unstarred"]["bulletin"], 3)

    def test_mismatched_or_ambiguous_table(self):
        for table in [TABLE + TABLE, TABLE.replace("5th", "6th"), TABLE.replace("No. 5", "No. 6"),
                      TABLE.replace("Postponed", "Other")]:
            with self.assertRaises(ValueError):
                read_bulletin(table, {"sitting_date": "2026-08-05", "sitting": 5})

    def test_sections_and_noise(self):
        rows = parse("*9999. ਸਵਾਲ", "ਜਵਾਬ: ਹਾਂ", "UNSTARRED QUESTIONS AND ANSWERS",
                     "123.45", "2025-26", "123H ਸਵਾਲ", "MATTERS RAISED DURING ZERO HOUR", "999. ਸਵਾਲ")
        self.assertEqual([r["question_number"] for r in rows], ["9999", "123"])
        self.assertEqual(rows[1]["flags"], ["check_number_glyph"])
        self.assertEqual(rows[0]["response_line"], 2)
        self.assertIsNone(rows[1]["response_line"])

    def test_resumption(self):
        row, = parse("*1234. ਸਵਾਲ", "ਨਾਮ (ਮਾਈਕ ਤੋਂ): ਜੀ", "ਮਾਣਯੋਗ ਸਪੀਕਰ: ਜੀ",
                     "STARRED QUESTIONS AND ANSWERS (Resumption)", "ਜਵਾਬ: ਹਾਂ")
        self.assertEqual(row["response_line"], 5)
        self.assertIn("interruption", row["flags"])

    def test_annexure_links_without_double_count(self):
        original = parse("ਵਨਸ਼ਾਨ ਿਾਲਾ ਪਿਸ਼ਨ ਨੰ: 1234*")
        self.assertTrue(original[0]["reference_only"])
        reply = parse("*1234. ਸਵਾਲ", "ਜਵਾਬ: ਹਾਂ")
        merged = merge(original, reply)
        self.assertEqual(len(merged), 1)
        self.assertEqual(merged[0]["reference_pdf_page"], 1)
        self.assertEqual(merged[0]["response_line"], 2)
        self.assertIn("check_annexure", merged[0]["flags"])

    def test_duplicate_or_orphan(self):
        rows = parse("*1234. ਸਵਾਲ")
        with self.assertRaises(ValueError):
            merge(rows + rows, [])
        with self.assertRaises(ValueError):
            merge([], rows)
        with self.assertRaises(ValueError):
            parse("123. ਸਵਾਲ")


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.src = dict(SOURCE, reuse_status="permitted")
        self.row = dict(source_sha256=SOURCE["sha256"], source_url=SOURCE["url"],
                        sitting_date=SOURCE["sitting_date"], source_page=1, question_number="99",
                        question_type="starred", reuse_evidence="test", editorial_status="approved",
                        approval_ref="test")

    def test_registry(self):
        self.assertEqual(registry_errors(DOCS), [])
        self.assertTrue(registry_errors([SOURCE, SOURCE]))
        self.assertTrue(registry_errors([dict(SOURCE, page_count=1)]))
        self.assertTrue(registry_errors([dict(SOURCE, sha256="wrong")]))
        self.assertTrue(registry_errors([dict(SOURCE, url="https://example.org/")]))

    def test_gate(self):
        self.assertFalse(release_errors("questions", [self.row], [self.src]))
        self.assertTrue(release_errors("questions", [self.row], [SOURCE]))
        for bad in (dict(approval_ref=" "), dict(editorial_status="pending"), dict(source_sha256="wrong"),
                    dict(source_page=999), dict(reuse_evidence=None), dict(sitting_date="2022-04-04")):
            self.assertTrue(release_errors("questions", [dict(self.row, **bad)], [self.src]))

    def test_duplicate_under_another_id(self):
        self.assertTrue(release_errors("questions", [self.row, dict(self.row, id="second")], [self.src]))

    def test_bulletin_page(self):
        self.assertTrue(release_errors("sittings", [dict(self.row, pdf_page=1)], [self.src]))
        good = dict(self.row, pdf_page=SOURCE["bulletin_pdf_page"])
        self.assertFalse(release_errors("sittings", [good], [self.src]))

    def test_preview_isolation(self):
        files = routes()
        self.assertIn("/web/index.html", files)
        self.assertFalse(any(p.startswith(("/raw/", "/review/", "/staging/", "/private/", "/scripts/")) for p in files))


class SessionBulletins(unittest.TestCase):
    def setUp(self):
        self.bundle = dict(SOURCE, kind="session_digest", edition="session_report",
                           sitting_date="2025-03-03", sections={"figures": dict(pdf_page=2, printed_page=1)},
                           bulletins=[
                               dict(sitting=1, sitting_date="2025-03-02", pdf_page=4, last_pdf_page=6, printed_page=3),
                               dict(sitting=2, sitting_date="2025-03-03", pdf_page=7, last_pdf_page=9, printed_page=6)])

    def test_ordered_sitting_ranges(self):
        self.assertFalse(registry_errors([self.bundle]))
        for changed in (dict(sitting=1), dict(pdf_page=6), dict(last_pdf_page=999),
                        dict(printed_page=0), dict(sitting_date="2025-03-05"), dict(sitting_date="2025-03-02")):
            first, last = self.bundle["bulletins"]
            self.assertTrue(registry_errors([dict(self.bundle, bulletins=[first, dict(last, **changed)])]))

    def test_register_has_distinct_physical_editions(self):
        hashes = [s["sha256"] for s in DOCS if s["kind"] != "portal"]
        self.assertEqual(len(set(hashes)), len(hashes))
