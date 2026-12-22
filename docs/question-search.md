# Searching the original reports

Open [Questions & replies](https://chandangarg3.github.io/Punjab-legislative/questions.html). Choose a sitting, a year or all listed reports. Press **Search** to fetch the PDFs directly from NeVA. Results appear as each report is read. A narrow search by date is faster. Check the number of reports read before comparing results.

Use the field menu to search the question, a possible reply, the member heading in Gurmukhi or an exact number. English keywords such as *schools* expand to a small set of related Punjabi spellings. The choices under **Question keywords** reflect word matches in question headings and bodies. A place can be mentioned without being the member's constituency. A name match can refer to a co-signatory or a substitute. Check the original for attribution.

## Portfolio and name filters

The portfolio filter uses the address to the minister in the opening lines of the question. It checks for the minister marker and known spellings, including font substitutions. A question can address one minister while mentioning other departments. A result for a portfolio does not identify the person who answered. The breakdown includes an unclassified group for references and missing or unrecognized addresses.

**Match 2022 names** reads the [TCPD election source](history.md#public-member-lookup) on request. Select a possible name or search member headings by an English name or seat name. The reader compares consonants in the Gurmukhi heading with the names of general election winners. A match must be unique and clearly closer than alternatives. Longer spellings can differ by one consonant. The tool skips ambiguous, jointly numbered and parenthetical headings. Compare the printed question, substitutions and election date manually before attributing a question. A 2022 result cannot establish who held the seat at a later sitting.

The CSV includes the possible portfolio and seat number when available. The search link can carry a selected seat or request name matching, which requires the reader to load the election file again. All counts are conditional on the files and filters in use. The method cannot establish that a person asked no questions.

## Reading a result

- Numbering is local to an edition, sitting and question type. Each section reference counts once for its sitting. Another sitting can repeat the number. Follow **Same number** to compare the originals.
- A same-day annexure replaces a matching reference in the result list. The first mention stays accessible. A bare reference has no inferred answer.
- The first likely responding speaker gives the **Possible reply** link. Speaking turns, line breaks and embedded font errors can produce misleading boundaries. Search covers the initial exchange and selected annexures. Supplementaries and tables in the rest of a report can be missed.
- All terms must match within the selected scope of an entry. The match page in the CSV points to the first term. A separate keyword link appears when that page differs from the question and reply links.
- Page numbers count from the first PDF page. They can differ from printed page numbers. Some mobile viewers ignore page fragments. Use the displayed PDF number in that case.
- The sidebar and citation CSV reflect the current filters and the reports successfully read. These counts cannot measure all Assembly business or a member's performance. An absent link does not establish non-response.

## Privacy and source checks

The site serves code and the existing source register. The PDFs come directly from NeVA on request. Opening a source link sends a request to NeVA in a separate tab. The app sends no search terms to NeVA. **Copy search** puts your terms and filters in a URL fragment and shares them with anyone you give the link to. Opening such a link requires a fresh search.

The reader also accepts downloaded copies of listed reports through **How search works**. It checks SHA-256 and page count against the source register, then reads the text layer in the current tab. An unexpected edition, duplicate number within a section or unmatched annexure prevents that report from entering results. Failures can be retried manually. No PDF, text extract or working index is saved by the application. Reloading clears the search index. The browser may cache downloads according to the source server's settings.

The reader does not publish question text, answer text, translations or a verified dataset. The [editorial policy](editorial-policy.md) continues to apply. Source conditions are recorded in the [source register notes](sources.md).

## Search older reports saved on your device

Use the [folder reader](https://chandangarg3.github.io/Punjab-legislative/reader.html) to search PDFs outside the NeVA selection. It reads only files you choose. The site serves a PDF worker module. Page text and filenames stay in your tab. If your browser offers to share a folder, choose only the relevant report folder. You can also select individual PDFs.

With the Windows downloader, keep each numbered PDF beside its receipt.csv and source.json. Select a folder to include these companions. The reader checks size, fingerprint, page count, date, document and Assembly identifiers. It preserves the order of page IDs from the catalogue. A successful check establishes agreement between the files. It cannot establish the authenticity of the original. A partial pair or a mismatch is skipped. Standalone PDFs can be searched without catalogue attribution.

Filter by year, possible question headings or pages with little text. Search for a word, a number, an ISO date or a catalogue page ID. Open a page in its local PDF or export a page list for review. The export includes filenames, fingerprints and any matched catalogue fields. A heading is only a lead. Image-only pages require OCR before they can be searched. These results do not change the published archive.

## Maintenance

The public assets include the two unmodified browser modules and license from [Mozilla PDF.js](https://github.com/mozilla/pdf.js), package pdfjs-dist 6.5.438 under Apache 2.0. The package digest is pinned in scripts/local_batch.py. Use its components function to verify and extract the modules, then compare against tests/test_finder.py. The helper and worker must be the same version.

Run the repository tests, including the synthetic layout fixtures in tests/finder.mjs. When adding new editions, inspect the opening and closing headings, numbering conventions, continuation pages, speaker boundaries and any annexure links in the original. Compare citation exports against independently checked pages for every new layout. Exercise mixed successful and failed sources in the browser. Never add source PDFs or extracted rows to these fixtures.
