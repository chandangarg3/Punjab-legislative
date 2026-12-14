import unittest
from scripts.validate_sittings import validate
class SittingTests(unittest.TestCase):
    def row(self):
        return dict(sitting_date="2026-01-01",starred_listed=5,answered=2,not_put=1,postponed=1,rule38=1,supplementaries=3,unstarred=2,source_url="https://cms.neva.gov.in/synthetic.pdf",pdf_page=1,review_status="verified",reuse_status="permitted")
    def test_empty(self): self.assertEqual(validate([]),[])
    def test_valid(self): self.assertEqual(validate([self.row()]),[])
    def test_nonreconciling(self): self.assertTrue(validate([{**self.row(),"answered":3}]))
    def test_duplicate(self): self.assertTrue(validate([self.row(),self.row()]))
    def test_gate(self): self.assertTrue(validate([{**self.row(),"review_status":"pending"}]))
    def test_boolean_count(self): self.assertTrue(validate([{**self.row(),"unstarred":True}]))
