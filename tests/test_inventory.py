"""Exercise the packaged inventory without contacting external sites."""
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

from scripts import inventory, preview


class InventoryTests(unittest.TestCase):
    def test_package_matches_public_reader(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp) / "kit"
            inventory.windows_package(folder)
            self.assertEqual({f.name for f in folder.iterdir()},
                             {'Download.cmd','Catalogue.cmd','records.csv','README.txt','Inventory.html'})
            html = (folder / 'Inventory.html').read_bytes()
            self.assertEqual(html, preview.routes()['/web/inventory.html'])
            self.assertIn(b"connect-src 'none'", html)
            self.assertNotIn(b'__LIBRARY__', html)
            self.assertNotIn(b'/review/', html)
            self.assertNotIn(b'<script src=', html)
            for f in folder.glob('*.cmd'):
                self.assertNotIn(b'\n', f.read_bytes().replace(b'\r\n', b''))
            with self.assertRaises(FileExistsError):
                inventory.windows_package(folder)

    @unittest.skipUnless(shutil.which('node'), 'Node.js not installed')
    def test_public_metadata_filters_and_duplicates(self):
        subprocess.run(['node', 'tests/inventory.cjs'], cwd=inventory.ROOT, check=True)
