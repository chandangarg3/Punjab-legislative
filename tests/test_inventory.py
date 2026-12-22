"""Exercise the packaged inventory without contacting external sites."""
import io
import shutil
import zipfile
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

    @unittest.skipUnless(shutil.which('node'), 'Node.js not installed')
    def test_year_zip_is_readable_and_skips_registered_ids(self):
        script = """
        const {zipLists}=require('./scripts/inventory.js');
        const rows=['2004-10-01','2002-04-05','2003-07-01','2002-04-05'].map(
          (date,i)=>({date,id:String(i+1),assembly:'12',pages:'',saved:i===2}));
        zipLists(rows).arrayBuffer().then(out=>process.stdout.write(Buffer.from(out)));
        """
        raw = subprocess.check_output(['node','-e',script],cwd=inventory.ROOT)
        with zipfile.ZipFile(io.BytesIO(raw)) as files:
            self.assertIsNone(files.testzip())
            self.assertEqual(files.namelist(), ['2002/lookup.csv','2004/lookup.csv'])
            self.assertEqual(files.read('2002/lookup.csv').decode('utf-8-sig').splitlines(),
                             ['ID,Date,Assembly,Pages', '2,2002-04-05,12,', '4,2002-04-05,12,'])
