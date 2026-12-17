# Local development
Use Python 3.12 and Poppler (pdftotext). From the repository root:
- python -m unittest discover -s tests -v
- python scripts/check_release.py
- python -m http.server 8000
Open http://localhost:8000/web/ to test the actual site and data loading.
For local research only, run python scripts/acquire.py then python scripts/extract_pages.py. Keep raw and staging files out of commits. Inspect original rendered PDF pages before approving records. Do not set reuse_status to permitted without documented grounds.
The automated workflow checks structure and tests on pushes and pull requests. It does not establish source accuracy, legal permission, or readiness for public launch. No automatic deployment is configured.
