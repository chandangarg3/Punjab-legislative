"""Run the real command body with synthetic responses. Never contact the Assembly."""
import csv
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

WIN = os.name == 'nt'
SHELL = shutil.which('powershell.exe' if WIN else 'pwsh')
SOURCE = Path(__file__).resolve().parents[1] / 'windows'
BASE = 'https://punjabassembly.gov.in/DigitizationApllication/api/VSSearch/'


def blank_pdf(n):
    """Produce a structurally valid, blank page tree for the Windows PDF reader."""
    refs = ' '.join(f'{i} 0 R' for i in range(3, n+3))
    objects = ['<< /Type /Catalog /Pages 2 0 R >>',
               f'<< /Type /Pages /Count {n} /Kids [{refs}] >>']
    objects += ['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 500] /Resources << >> >>'] * n
    out = b'%PDF-1.4\n'
    entries = ['0000000000 65535 f ']
    for i, obj in enumerate(objects, 1):
        entries.append(f'{len(out):010d} 00000 n ')
        out += f'{i} 0 obj\n{obj}\nendobj\n'.encode()
    offset = len(out)
    out += f'xref\n0 {len(entries)}\n'.encode() + '\n'.join(entries).encode()
    return out + f'\ntrailer\n<< /Size {len(entries)} /Root 1 0 R >>\nstartxref\n{offset}\n%%EOF\n'.encode()


def command_lines():
    cmd = (SOURCE / 'Download.cmd').read_text('ascii')
    body = cmd.split('-Command ^\n')[1].split('\nif errorlevel')[0]
    lines = [line.strip().removesuffix(' ^') for line in body.splitlines()]
    assert all(line.startswith('"') and line.endswith('"') and line.count('"') == 2 for line in lines)
    return [line[1:-1] for line in lines]


class PackageTest(unittest.TestCase):
    def test_bounded_command_and_list(self):
        self.assertLess(sum(len(line)+4 for line in command_lines()), 7800)
        self.assertIn(BASE, ' '.join(command_lines()))
        self.assertEqual((SOURCE/'records.csv').read_text().splitlines(),
                         ['ID,Date,Assembly,Pages', '1670,1997-03-03,11,22'])


@unittest.skipUnless(SHELL, 'PowerShell unavailable')
class DownloadTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory(prefix='Archive check ')
        self.addCleanup(folder.cleanup)
        self.tmp = Path(folder.name)
        self.root = self.tmp/'saved files'
        self.dest = self.root/'Assembly 11'/'1997'/'1670'
        self.jobs = self.tmp/'records.csv'
        shutil.copyfile(SOURCE/'records.csv', self.jobs)
        self.book = dict(id=1670, title='03 March, 1997', assemblyName='11th Punjab Legislative Assembly')
        self.pdf = blank_pdf(22)

    def launch(self, ok=False, status=200, pages=22):
        (self.tmp/'meta').write_text(json.dumps(self.book))
        (self.tmp/'pdf').write_bytes(self.pdf)
        log = self.tmp/'calls'
        log.write_text('')
        # Replace the transport only. The Windows runner uses the actual PDF reader.
        stub = [
            '    Add-Content -LiteralPath $env:TEST_LOG -Value $url;',
            "    $data = if ($url.EndsWith('.pdf')) { 'pdf' } else { 'meta' };",
            '    $res = [Net.Http.HttpResponseMessage]::new([Net.HttpStatusCode][int]$env:TEST_STATUS);',
            '    $res.Content = [Net.Http.ByteArrayContent]::new([IO.File]::ReadAllBytes((Join-Path $env:TEST_TMP $data)));'
        ]
        src = (SOURCE/'Download.cmd').read_text('ascii')
        request = '$res = $client.GetAsync($url).GetAwaiter().GetResult();'
        self.assertEqual(src.count(request), 1)
        src = src.replace(request, ' '.join(stub)).replace('Start-Sleep -Seconds 2;', '')
        self.assertNotIn('GetAsync', src)
        environment = dict(os.environ, TEST_LOG=str(log), TEST_TMP=str(self.tmp),
                           TEST_STATUS=str(status), PL_LIST=str(self.jobs), PL_ROOT=str(self.root))
        if WIN:
            cmd = self.tmp/'fixture.cmd'
            # Avoid any interaction with the real profile, Explorer or keyboard.
            start = src.split(':run\n')[1].split('if errorlevel 1 (')[0]
            cmd.write_text('@echo off\nsetlocal DisableDelayedExpansion\n' + start + 'exit /b %errorlevel%\n')
            args = ['cmd.exe','/d','/c','fixture.cmd']
        else:
            src = src.replace('$pages = PageCount $path;', f'$pages = {pages};')
            body = src.split('-Command ^\n')[1].split('\nif errorlevel')[0]
            lines = [line.strip().removesuffix(' ^')[1:-1].replace('%%','%') for line in body.splitlines()]
            args = [SHELL, '-NoLogo', '-NoProfile', '-NonInteractive', '-Command', *lines]
        run = subprocess.run(args, cwd=self.tmp, env=environment, capture_output=True, timeout=40)
        output = (run.stdout + run.stderr).decode(errors='replace')
        self.assertEqual(run.returncode, 0 if ok else 1, output)
        if not ok:
            self.assertIn('Stopped:', output)
        return log.read_text().splitlines(), output

    def test_first_save_skip_and_integrity(self):
        self.assertEqual(self.launch(True)[0], [BASE+'getbook/1670', BASE+'pdf/1670.pdf'])
        pdf = self.dest/'1670.pdf'
        self.assertEqual(pdf.read_bytes(), self.pdf)
        self.assertEqual(json.loads((self.dest/'source.json').read_bytes()), self.book)
        register = self.root/'register.csv'
        with register.open(encoding='utf-8-sig') as f:
            row, = list(csv.DictReader(f))
        self.assertEqual(row['SHA256'], hashlib.sha256(self.pdf).hexdigest().upper())
        self.assertEqual(row['Pages'], '22')
        self.assertEqual(row['Source'], BASE+'pdf/1670.pdf')
        self.assertEqual(self.launch(True)[0], [])
        self.assertEqual(len(register.read_text().splitlines()),2)
        # A lost register after a completed folder move can be rebuilt offline.
        register.unlink()
        self.assertEqual(self.launch(True)[0], [])
        self.assertTrue(register.exists())
        pdf.write_bytes(b'changed')
        self.assertEqual(self.launch()[0], [])
        self.assertEqual(pdf.read_bytes(), b'changed')

    def test_wrong_catalogue(self):
        self.book['id'] = 1
        self.assertEqual(self.launch()[0], [BASE+'getbook/1670'])
        self.assertFalse(self.dest.exists())

    def test_wrong_length_or_truncated(self):
        self.pdf = blank_pdf(21)
        self.assertIn('Unexpected page count', self.launch(pages=21)[1])
        self.assertFalse(self.dest.exists())
        self.assertFalse(list(self.root.rglob('.partial-*')))
        self.pdf = self.pdf[:-15]
        self.assertIn('Incomplete PDF', self.launch()[1])
        self.assertFalse((self.root/'register.csv').exists())

    def test_stop_at_http_error(self):
        for code in (302, 403, 429, 503):
            calls, out = self.launch(status=code)
            self.assertEqual(calls, [BASE+'getbook/1670'])
            self.assertIn(f'HTTP {code}',out)
        self.assertFalse(self.dest.exists())

    def test_invalid_input(self):
        self.jobs.write_text('ID,Date,Assembly,Pages\n1-99,1997-03-03,11,22\n')
        self.assertEqual(self.launch()[0], [])
        self.assertFalse(self.root.exists())
