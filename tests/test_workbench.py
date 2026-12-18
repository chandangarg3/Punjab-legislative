"""Synthetic pages only. No reports, names or extracted text needed by CI."""
import csv
import io
import json
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

from scripts import act_pages, local_batch, page_search, preview, unedited

SOURCE = dict(id="test-source", sections={"starred": {"pdf_page": 1}, "rule38": {"pdf_page": 2}},
              page_count=2, sha256="f" * 64, assembly=16, sitting_date="2023-03-01",
              edition="unedited", kind="unedited_debate")


def sample():
    return [
        dict(pdf_page=1, source_sha256=SOURCE["sha256"],
             text="1\nSTARRED QUESTIONS AND ANSWERS\n* 1234. ਸਵਾਲ\nਸਰਦਾਰ ਨਾਂ : ਹਾਂ\nਨਿਸ਼ਾਨ ਵਾਲਾ ਪ੍ਰਸ਼ਨ ਨੰ. 1236"),
        dict(pdf_page=2, source_sha256=SOURCE["sha256"],
             text="2\n*1235 ਨਾਂ : ਸਵਾਲ\nਡਾਕਟਰ ਨਾਂ: ਜਵਾਬ\nMATTERS RAISED DURING ZERO HOUR\n*1237. ਸਵਾਲ")
    ]


class WorkbenchTest(unittest.TestCase):
    def test_unedited_questions_and_references(self):
        packet = unedited.prepare(SOURCE, sample())
        self.assertIsNone(packet["bulletin_cells"])
        self.assertIsNone(packet["reconciliation"])
        rows = packet["records"]
        self.assertEqual([r["question_number"] for r in rows], ["1234", "1236", "1235"])
        self.assertEqual([r["response_pdf_page"] for r in rows], [1, None, 2])
        self.assertIn("reference_only", rows[1]["flags"])
        self.assertIn("check_number_glyph", rows[2]["flags"])
        self.assertTrue(all(r["editorial_status"] == "pending" and r["answer_text"] is None for r in rows))

    def test_unedited_stop_and_identity(self):
        for old, new in (("1235", "1234"), ("MATTERS RAISED DURING ZERO HOUR", "unidentified"),
                         ("2\n*", "3\n*")):
            with self.subTest(change=new), self.assertRaises(ValueError):
                pages = sample()
                pages[1]["text"] = pages[1]["text"].replace(old, new)
                unedited.prepare(SOURCE, pages)
        with self.assertRaises(ValueError):
            unedited.prepare(dict(SOURCE, edition="official_report"), sample())

    def test_all_words_same_page_no_raw_content(self):
        pointers = [({"pdf_page": 1}, page_search.tokens("ਪਾਣੀ ੦੦੧੨ SERVICE")),
                    ({"pdf_page": 2}, page_search.tokens("ਬੱਸ ਪਾਣੀ"))]
        self.assertEqual(page_search.find(pointers, "0012 service"), [{"pdf_page": 1}])
        self.assertEqual(page_search.find(pointers, "ਪਾਣੀ ਬੱਸ"), [{"pdf_page": 2}])
        self.assertFalse(page_search.find(pointers, "ਬੱਸ SERVICE"))
        self.assertFalse(page_search.find(pointers, "!!!"))
        with self.assertRaises(ValueError):
            page_search.find(pointers, "q" * 161)

    def test_annexure_included_business_afterwards_excluded(self):
        source = dict(SOURCE, page_count=4, sections=dict(SOURCE["sections"], annexure={"pdf_page": 4}))
        self.assertEqual(page_search.page_set(source, sample()), [1, 2, 4])
        with self.assertRaises(ValueError):
            page_search.page_set(SOURCE, sample()[:1])

    def test_private_index_identity_and_no_text_in_results(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "data").mkdir()
            (root / "data/sources.json").write_text(json.dumps([SOURCE]))
            (root / "staging").mkdir()
            (root / "staging" / (SOURCE["sha256"] + ".json")).write_text(json.dumps(sample()))
            directory = root / "private/page-ocr" / SOURCE["sha256"]
            directory.mkdir(parents=True)
            path = directory / "1.json"
            reading = dict(pdf_page=1, sha256=SOURCE["sha256"], lines=[dict(text="ਪਾਣੀ")])
            path.write_text(json.dumps(reading))
            matches = page_search.find(page_search.collections(root)["questions"], "ਪਾਣੀ")
            self.assertEqual(len(matches), 1)
            self.assertNotIn("ਪਾਣੀ", json.dumps(matches, ensure_ascii=False))
            path.write_text(json.dumps(dict(reading, pdf_page=2)))
            with self.assertRaises(ValueError):
                page_search.index(root)

    def test_separate_legislation_index(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            directory = root / "private/act-pages"
            directory.mkdir(parents=True)
            doc = dict(url="https://example.org/report", sha256="a" * 64)
            (root / "private/history.json").write_text(json.dumps({"acts": [doc]}))
            path = directory / (doc["sha256"] + ".json")
            path.write_text(json.dumps(dict(doc, pages=["college", "", " "])))
            path.with_suffix(".ocr").write_text(json.dumps({"2": "rural"}))
            items = page_search.legislation(root)
            self.assertEqual(len(items), 2)
            self.assertEqual(page_search.find(items, "rural")[0]["pdf_page"], 2)
            self.assertTrue(act_pages.sparse(" "))
            path.write_text(json.dumps(dict(doc, url="mismatch", pages=["test"])))
            with self.assertRaises(ValueError):
                page_search.legislation(root)

    def test_drafts_bound_to_digest_and_page(self):
        draft = dict(sha256=SOURCE["sha256"], note=["a", "ਬ"], evidence_page=2, also=[31, 32])
        item = preview.draft_fields(SOURCE, draft, {31: {"seat": 31}})
        self.assertEqual(item["co_candidates"], [{"seat": 31}])
        self.assertEqual(item["evidence_page"], 2)
        self.assertIsNone(preview.draft_fields(SOURCE, dict(draft, sha256="other"), {})["note"])
        with self.assertRaises(ValueError):
            preview.draft_fields(SOURCE, dict(draft, evidence_page=3), {})

    def test_browser_reader_package_and_release_isolation(self):
        with self.assertRaises(ValueError):
            local_batch.components(b"other file")
        files = preview.routes()
        self.assertNotIn(b"/review/research.js", files["/web/questions.html"])
        self.assertFalse(any(url.startswith("/review/") for url in files))

    def test_csv_private_subset_and_attribution(self):
        src = dict(SOURCE, session=2, url="https://example.org/source.pdf")
        item = dict(source_id=src["id"], sha256=src["sha256"], id="sample", question_type="starred",
                    question_number="1234", pdf_page=1, evidence_page=2, note=["=formula", "ਜਾਂਚ"],
                    raw="private sample")
        data = preview.index_csv([item], [src]).decode("utf-8-sig")
        row, = csv.DictReader(io.StringIO(data))
        self.assertNotIn("private sample", data)
        self.assertEqual(row["review_status"], "pending")
        self.assertEqual(row["note_en"], "'=formula")
        self.assertEqual(row["note_pa"], "ਜਾਂਚ")
        self.assertEqual(row["note_url"], src["url"] + "#page=2")
        self.assertFalse(row["possible_reply_url"])
        for changed in (dict(evidence_page=3), dict(sha256="stale")):
            with self.assertRaises(ValueError):
                preview.index_csv([dict(item, **changed)], [src])

    @unittest.skipUnless(shutil.which("node"), "Node unavailable")
    def test_browser_scripts(self):
        for name in ("scripts/research.js", "scripts/batch.mjs", "web/records.js", "web/archive.js"):
            with self.subTest(name=name):
                subprocess.run(["node", "--check", str(preview.ROOT / name)], check=True)
