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

The optional folder reader uses a pinned Mozilla PDF.js package. With npm installed, fetch the archive once. The helper verifies the SHA-512 digest before serving the two required modules and licence locally.

```sh
mkdir -p private
npm pack pdfjs-dist@6.5.438 --ignore-scripts --pack-destination private
python scripts/local_batch.py private/pdfjs-dist-6.5.438.tgz
python scripts/preview.py --review
```

Visit /review/local/ on localhost or an authenticated HTTPS preview. Choose permitted PDFs or a folder. The reader compares file fingerprints, skips duplicate copies and searches embedded text in this tab. Its network policy blocks outgoing connections from the reader. Search terms and chosen files stay on the device. The CSV contains page references, filenames, flags and fingerprints. Close or reload the tab to discard the index. Check pages with little text separately using the [scan reader](local-development.md#reading-a-scanned-report-privately). A folder search does not add files to the source register.
