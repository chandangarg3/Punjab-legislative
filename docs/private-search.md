# Searching private working copies

Use a trusted machine with owner-only access. The development server defaults to loopback and has no sign-in facility. The default preview excludes review pages, notes, page search and local file tools. Keep the working copies and exports private.

## Build the search index

Run the [pilot import](pilot-method.md) for reports. Run the [historical import](history.md) for legislation, sessions and seat information. All commands below run from the repository root. Restart the server after an import or an edit.

```sh
python scripts/act_pages.py
python scripts/page_search.py
python scripts/preview.py --review
```

Omit the first command if you have no history import. The Act extractor checks PDF fingerprints against the private manifest and uses Poppler to separate pages. The second command reports counts for each collection. The server builds the same search index in memory when it starts.

The following optional commands add second readings. They require PyMuPDF, Tesseract and the relevant language models. Use a local directory containing pan.traineddata for Punjabi and install eng in Tesseract's default data directory for English.

```sh
python scripts/page_search.py --tessdata PATH_TO_MODELS
python scripts/act_pages.py --ocr
```

The first command reads the question sections and identified annexure pages at 240 dpi in Punjabi. It records the engine and model digest with the page reading in private/page-ocr. The second reads Act pages containing fewer than twelve multi-letter words at 195 dpi in English. Both keep the original extraction. OCR can introduce mistakes and miss entire lines. The page counts include only pages with searchable terms.

## Use the index

Open /web/questions.html. Filter the records by sitting, edition, type, member, department or topic. Select a title for the sources, citation and any later references. A match against the election directory needs a check against the report and changes to membership since the election. A reply link is a starting page for inspection. A procedural reference may be followed by a full entry in another sitting.

Choose page search to find words on the same PDF page. The question pages are a subset of the reports. A boundary page may contain other business. The reports also include bulletins and session figures. The Act collection uses catalogue years as explained in the [archive guide](history.md). Words can occur in different speeches or different readings of one page. English case and Gurmukhi digits are normalized. Queries use whole words, up to 160 characters. A page hit alone says nothing about attribution. The server returns matching page references and edition identifiers only.

The optional private/subjects.json uses record IDs as keys. Each item carries its source sha256. English and Punjabi text pairs in title, portfolio, named and note hold draft labels, an independently recorded name or an editorial summary. Each note requires a one-based evidence_page. The optional seat2022 and also fields identify a provisional seat and additional seats. A changed fingerprint suppresses these fields. Keep unresolved matches empty. Do not place source transcripts in this file.

Download /review/question-index.csv for the full private index, including draft notes, flags and separate links to entry, reference, possible reply and evidence pages. Use the question list export for a filtered selection. The JSON export from /review/ includes page checks saved in the current browser. No export establishes publication readiness.

## Search PDFs on your own device

The [folder reader](question-search.md#search-older-reports-saved-on-your-device) is available directly on the project site and at /web/reader.html on localhost. It accepts PDF files and Windows downloader folders. No setup is needed for those routes.

To also expose the tool inside the owner preview at /review/local/, use the pinned Mozilla PDF.js package. With npm installed, fetch the archive once. The helper verifies the SHA-512 digest before serving the two required modules and licence locally.

```sh
mkdir -p private
npm pack pdfjs-dist@6.5.438 --ignore-scripts --pack-destination private
python scripts/local_batch.py private/pdfjs-dist-6.5.438.tgz
python scripts/preview.py --review
```

Visit /review/local/ on localhost or an authenticated HTTPS preview. Choose permitted PDFs or a folder. The reader compares file fingerprints, skips duplicate copies and searches embedded text in this tab. Its network policy blocks outgoing connections from the reader. Search terms and chosen files stay on the device. The CSV contains page references, filenames, flags and fingerprints. Close or reload the tab to discard the index. Check pages with little text separately using the [scan reader](local-development.md#reading-a-scanned-report-privately). A folder search does not add files to the source register.

## Search within an entry

Run the pilot import again after changes to the heading rules. The owner server builds its field index at startup using the private review packets and the staged pages. These commands inspect the index or write local line-by-line readings for further checking.

```sh
python scripts/prepare_review.py
python scripts/exchanges.py
python scripts/exchanges.py --save
```

The last command regenerates machine readings in private/exchanges. Keep manual corrections separately. Each reading retains the source fingerprint, record ID, PDF page and original line number. A field stops at a physical question or reference boundary, a detected speaker change, divider or change of business. The reply begins at the separate reply anchor even if a member interrupted the question. Annexure references end preceding entries. Procedural references without a question and reply are excluded. The engine can miss a heading, confuse a table with speech, clip a sentence or include a follow-up. Inspect the original and surrounding pages before drawing conclusions.

When a Punjabi reading exists, the engine compares consecutive groups of three characters to each native line on the same page. It uses both readings only when the best similarity is at least 0.48 and leads the runner-up by at least 0.12. These are matching heuristics, not probabilities of correct transcription. A missing match leaves the native reading in place.

Use **Question text**, **Opening reply** or **Question or reply** in the search bar. All terms must be present in a single field of one dated entry. Terms may span pages. Search matches show pages contributing one or more terms. The private POST endpoint returns only IDs, matched fields and PDF page numbers. **Search PDF pages** remains useful for later discussion or text that could not be segmented.

A digest-bound respondent pair in private/subjects.json names the possible reply speaker in English and Punjabi. The speaker can differ from the minister responsible for the portfolio. Confirm the heading on the reply page. The party filter uses the 2022 election directory. Combining member and party filters requires the same person to satisfy both, including any co-asker. Search links contain query terms. Keep private links and exports within the review team.

## Coverage

The Coverage tab groups the 16th Assembly by session and date. Individual entry counts include procedural references. The distinct count uses type and number within a session and leaves each dated record intact. A session comparison preserves the meanings of PRS admissions and oral answers. Neither determines how many entries are missing.

The coverage CSV includes dated evidence, scheduled dates without reports and sessions for which no dated document has been indexed. Blank cells represent unavailable counts. A numerical zero is used only for a count within indexed entries. A direct document for a scheduled date supersedes the schedule pointer. The export is an inventory of the material at hand and can omit dates for which no evidence was found.

## Schemes and programmes

The Topics tab lists selected programmes mentioned in indexed questions or opening replies. The number beside a tag counts dated entries. Use the scheme filter alongside other filters. Each label opens matching entries, and its adjacent evidence link opens the relevant source page. A mention does not establish expenditure, eligibility, delivery or effectiveness. An untagged record may still discuss a programme.

An optional schemes list in each digest-bound draft contains objects with label (English and Punjabi text pair), field (question or reply), and pdf_page (one-based integer). The server checks the page against the corresponding indexed field before serving. This checks location only. Review the wording against the page and distinguish similarly named schemes before approving a label.
