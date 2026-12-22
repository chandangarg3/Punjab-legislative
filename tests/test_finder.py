"""Offline browser-index tests use synthetic examples and the pinned PDF.js files."""
import hashlib
import shutil
import subprocess
import unittest

from scripts import preview


class FinderTests(unittest.TestCase):
    @unittest.skipUnless(shutil.which('node'), 'Node.js not installed')
    def test_question_boundaries_and_search(self):
        subprocess.run(['node', 'tests/finder.mjs'], cwd=preview.ROOT, check=True)

    def test_reader_files(self):
        expected = {
            'LICENSE': '0d542e0c8804e39aa7f37eb00da5a762149dc682d7829451287e11b938e94594',
            'pdf.min.mjs': '3a88402882cfa3e7e72c2c9b5149f52f0f88baf1c5b62aa11a41abdbc2072440',
            'pdf.worker.min.mjs': '1e64c8240e54735ec5913b37acd5134747799cb8c6bb3777c70adbc01232d2aa',
        }
        for name, sha in expected.items():
            relative = 'web/pdfjs/' + name
            self.assertIn(relative, preview.PUBLIC)
            self.assertEqual(hashlib.sha256((preview.ROOT/relative).read_bytes()).hexdigest(), sha)

    @unittest.skipUnless(shutil.which('node'), 'Node.js not installed')
    def test_elections_portfolios_and_name_safety(self):
        subprocess.run(['node', 'tests/members.mjs'], cwd=preview.ROOT, check=True)

    def test_directory_ships_code_without_source_records(self):
        assets = preview.routes()
        for name in ('members.html', 'members.mjs', 'elections.mjs', 'name-search.mjs', 'portfolios.mjs'):
            self.assertIn('/web/' + name, assets)
        self.assertFalse(any(path.endswith(('.gz', '.csv', '.pdf')) for path in assets))
        self.assertNotIn('/review/history.json', assets)
        self.assertNotIn('/review/pages.json', assets)
