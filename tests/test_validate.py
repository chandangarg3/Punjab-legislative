import unittest
from scripts.validate import validate

class ValidationTests(unittest.TestCase):
    def test_empty(self):
        self.assertEqual(validate([]), [])
    def test_missing(self):
        self.assertTrue(validate([{}]))
    def test_invalid_container(self):
        self.assertTrue(validate({}))
    def test_publication_gate_and_duplicate(self):
        row = dict(id="synthetic", assembly=16, sitting_date="2026-01-01",
                   question_number="1", question_type="starred",
                   question_text="Synthetic test only", answer_text=None,
                   source_url="https://example.org/test", source_page=1,
                   review_status="verified", reuse_status="permitted")
        self.assertEqual(validate([row]), [])
        self.assertTrue(validate([row, row]))
        self.assertTrue(validate([{**row, "reuse_status":"unknown"}]))

if __name__ == "__main__":
    unittest.main()
