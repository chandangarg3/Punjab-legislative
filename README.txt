PUNJAB LEGISLATIVE
Local Assembly downloader for Windows 10 and 11

1. In File Explorer, right-click the ZIP and choose Extract All.
2. Open the extracted folder. Keep Download.cmd and records.csv together.
3. Double-click Download.cmd. Check the row displayed and press Y to save.
   Press N to cancel. Only document 1670 is on the supplied list.
4. When File Explorer opens, go to Assembly 11 > 1997 > 1670.
   Check 1670.pdf against the Assembly viewer before using it.

The expected document is the 3 March 1997 sitting of the 11th Assembly,
22 pages. The expected details come from the catalogue view. A page count
and matching metadata alone cannot verify the contents of a debate.

Where your files go
  Paste %USERPROFILE%\Punjab Legislative into File Explorer.
  register.csv lists the date, Assembly, ID, page count, byte size, SHA-256,
  retrieval time in UTC and source address. Each document folder also
  contains its own receipt.csv and the catalogue response in source.json.
  This tool does not upload or publish downloaded documents.

Running again
  The launcher checks existing files against their receipts and skips
  matching downloads. Changed files are never replaced. Close register.csv
  before running. After a connection failure, try again later. If the
  program was interrupted, it starts the unfinished document from scratch.
  A folder starting with .partial- is an unfinished copy, not a saved report.
  If the register was interrupted after the folder was saved, a rerun can
  restore the entry from its receipt. Keep the receipts with the PDFs.

Troubleshooting
  If Windows blocks the launcher, keep its security settings intact. The
  source is plain text and can be read by opening Download.cmd in Notepad.
  No admin privileges, Python, browser cookies or API keys are required.
  If the catalogue differs or Windows cannot open the PDF, the tool stops.
  HTTP 403, 429 or 503, redirects and sign-in pages also stop the run.
  If Edge works while this program fails, use the viewer download arrow
  for that one record. Never share passwords, cookies or access tokens.

Scope
  Only use the tool for reports you are permitted to download. It makes
  sequential HTTPS requests to punjabassembly.gov.in using the explicit
  records.csv list. No search, ID discovery or automatic retries. Each row
  needs the published numeric ID, date YYYY-MM-DD, Assembly number and
  full book page count. Use the original English catalogue date format.
  Do not guess IDs or assume permission to republish the reports.
