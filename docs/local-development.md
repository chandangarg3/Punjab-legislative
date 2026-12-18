# Local development

Start with the [README](../README.md). The preview serves only named assets from web and data. It binds to loopback by default and snapshots the files at startup. Do not serve the repository root. Raw and staging folders are ignored by Git but a generic directory server could expose them.

## Private research

After following the [pilot workflow](pilot-method.md), use `python scripts/preview.py --review` on a trusted personal machine. Visit /web/archive.html, /web/questions.html, /web/sittings.html and /review/ on that server. Keep this mode behind owner-only access. There is no application-level authentication. Never deploy this mode publicly.

When the public files are empty, this opt-in mode can show provisional pointers, bulletin checks and optional draft subject labels. An optional local private/subjects.json maps stable IDs to objects containing sha256, category and a title array of English and Punjabi search labels. Labels must match the source digest. The project does not commit or automatically generate these editorial drafts. Optional portfolio labels and 2022 election matches are described in the [archive guide](history.md). The default server omits all review endpoints and private work.

Notes and page checks are stored in the browser at the current origin. They do not sync or grant approval. Export them before clearing site storage. Library CSV exports include saved citations and personal notes. The review JSON export includes page pointers, any local labels and all saved checks. Keep exports private.

## Browser checks

Test both preview modes. Check phone and desktop widths, English and Punjabi navigation, year and section filters, topic search, exact page links, bookmarks, note persistence after reload and CSV export. In private mode test annexure handling, the repeated-number filter, saved page checks and export. Confirm that requests for raw documents, files under staging and the repository metadata return 404. Check that pending data cannot appear as approved records.
