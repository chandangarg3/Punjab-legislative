# Local development

Start with the [README](../README.md). The preview serves only named assets from web and data. It binds to loopback by default and snapshots the files at startup. Do not serve the repository root. Raw and staging folders are ignored by Git but a generic directory server could expose them.

## Private research

After following the [pilot workflow](pilot-method.md), use `python scripts/preview.py --review` on a trusted personal machine. Visit /web/archive.html, /web/questions.html, /web/sittings.html and /review/ on that server. Keep this mode behind owner-only access. There is no application-level authentication. Never deploy this mode publicly.

When the public files are empty, this opt-in mode can show provisional pointers, bulletin checks and optional draft subject labels. An optional local private/subjects.json maps stable IDs to objects containing sha256, category and a title array of English and Punjabi search labels. Labels must match the source digest. The project does not commit or automatically generate these editorial drafts. Optional portfolio labels and 2022 election matches are described in the [archive guide](history.md). The default server omits all review endpoints and private work.

Notes and page checks are stored in the browser at the current origin. They do not sync or grant approval. Export them before clearing site storage. Library CSV exports include saved citations and personal notes. The review JSON export includes page pointers, any local labels and all saved checks. Keep exports private.

See [private search](private-search.md) for page indexing, offline PDF selection, draft notes and CSV exports.

## Browser checks

Test both preview modes. Check phone and desktop widths, English and Punjabi navigation, year and section filters, topic search, exact page links, bookmarks, note persistence after reload and CSV export. In private mode test annexure handling, the repeated-number filter, saved page checks and export. Confirm that requests for raw documents, files under staging and the repository metadata return 404. Check that pending data cannot appear as approved records.

## Reading a scanned report privately

The scan reader requires Python 3.10 or newer and Poppler's pdftotext and pdftoppm. With a local copy of a report, run the commands below from the repository root. Substitute the digest printed by the first command.

    python scripts/scan.py private/report.pdf
    python scripts/preview.py --review --scan DIGEST

You can also give the first command the path to a single [Windows download](../windows/README.txt) folder. For example, run this in PowerShell from the repository root with Python and Poppler installed.

    python scripts/scan.py "$env:USERPROFILE\Punjab Legislative\Assembly 11\1997\1670"

Keep the numbered PDF, receipt.csv and source.json together. Folder import checks the file size, SHA-256, source address, catalogue identity, sitting date, Assembly and page count before saving a private packet. It makes no requests to the Assembly. A matching receipt checks consistency with the saved copy. It cannot authenticate a source or rule out catalogue errors.

The Pages tab accepts a catalogue page ID as a search term. The reader and pages.csv pair each PDF page with the ID at that position in the catalogue. Check the order against the Assembly viewer before citing. If metadata is incomplete or inconsistent, inspect the download and keep the original files intact. A standalone PDF import skips receipt checks and catalogue linking.

Visit /review/scan/ to read the pages. The server exposes images and machine readings for this one edition, including an archive with CSV tables, JSON, a plain-text reading and an HTML reader. Keep this mode private. Extract the ZIP before using index.html. The reader works without external assets. The default preview and plain --review mode omit the scan.

For scanned pages without useful embedded text, use --ocr pan+eng on the first command with the matching Tesseract data installed. Use --tessdata PATH to select a language data directory. The first reading on a page is used in transcript.txt. All readings are retained in records.json.

Optional --notes private/notes.json accepts a JSON object with sha256 matching the PDF. It can supply page-specific readings keyed by PDF page number and then by method, a printed page map, date (YYYY-MM-DD), source, notes and these manually annotated tables. PDF page numbers start at 1.

- members uses serial, seat, member, party, occupancy (member or vacant), constituency, district, page and an optional flag. Leave member and party empty for vacancies. Optional y_start and y_end mark a row as fractions of page height from the top.
- offices uses office, name, brief and page.
- sections uses title, optional pa, page and the inclusive end page.

Annotation is separate from text extraction. The seat check compares distinct page and seat number pairs against the supplied directory. It cannot verify member identities, roles or answers. A changed annotation set for an existing digest requires moving the earlier private/scans/DIGEST folder to a private backup first. No step writes to the publication datasets.

## Static build for a project subpath

Run from the repository root with a new, empty site parent and an unused destination directory.

```sh
python scripts/build_static.py private/site/Punjab-legislative
python -m http.server 3110 --bind 127.0.0.1 --directory private/site
```

Open http://127.0.0.1:3110/Punjab-legislative/ and exercise the four navigation links in both languages. Serve only the clean site parent created for this test. The builder runs release validation, copies only the default preview allowlist and adjusts the data URLs relative to the project root. It refuses to merge with an existing site directory. The root index opens the source library. The build excludes the Python server, draft data, OCR files and scan routes. It does not enable GitHub Pages, deploy, contact a third party or change publication permissions.
