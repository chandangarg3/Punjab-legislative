# Searching the original reports

Open [Questions & replies](https://chandangarg3.github.io/Punjab-legislative/questions.html). Choose a sitting, a year or all listed reports. Press **Search** to fetch the PDFs directly from NeVA. Results appear as each report is read. A narrow search by date is faster. Check the number of reports read before comparing results.

Use the field menu to search the question, a possible reply, the member heading in Gurmukhi or an exact number. English keywords such as *schools* expand to a small set of related Punjabi spellings. The choices under **Question keywords** reflect word matches in question headings and bodies. A place can be mentioned without being the member's constituency. A name match can refer to a co-signatory or a substitute. Check the original for attribution.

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

## Maintenance

The public assets include the two unmodified browser modules and license from [Mozilla PDF.js](https://github.com/mozilla/pdf.js), package pdfjs-dist 6.5.438 under Apache 2.0. The package digest is pinned in scripts/local_batch.py. Use its components function to verify and extract the modules, then compare against tests/test_finder.py. The helper and worker must be the same version.

Run the repository tests, including the synthetic layout fixtures in tests/finder.mjs. When adding new editions, inspect the opening and closing headings, numbering conventions, continuation pages, speaker boundaries and any annexure links in the original. Compare citation exports against independently checked pages for every new layout. Exercise mixed successful and failed sources in the browser. Never add source PDFs or extracted rows to these fixtures.
