# Private pilot workflow

Use Python 3.12 and Poppler with the registered reports. Run these commands from the root.

```sh
python scripts/acquire.py
python scripts/extract_pages.py
python scripts/prepare_review.py
```

The downloader restricts destinations and redirects, preserves the first acquisition metadata and rejects changed editions. A failed document does not skip later downloads. Check the exit status. If a digest changes, review the new document and its printed pagination before changing the register.

The page extractor writes pending native text to staging. The review script checks hashes and page sequence, reads the English bulletin and scans each official report from Question Hour to the next item of business. It joins annexure entries to preceding references by type and number within that sitting. It never merges records across days. It preserves literal dashes, leading zeros and omitted totals. Review every nonzero difference or missing denominator. The parser targets the registered editions and their single-page question annexures. Recheck headings, column order, pagination, interruptions and annexure length for every new edition.

The private/review directory receives regenerated JSON and CSV files. Copy any manual edits elsewhere before rerunning. The JSON separates numbered headings, page and line pointers, question and reply fragments, flags and comparison totals. Fragments are provisional, may include other speech or stop before tables, and must never be exported as transcripts. The CSV contains pointers only. A matching count cannot establish correct identity, transcription or attribution.

## Punjabi OCR comparison

With Poppler, Tesseract and a local Punjabi model, create an independent reading of the 8 March question pages and annexure.

```sh
python scripts/ocr_pages.py bulletin-2026-03-08 6 62 --tessdata PATH_TO_MODELS
python scripts/ocr_pages.py bulletin-2026-03-08 110 110 --tessdata PATH_TO_MODELS
```

The tool keeps OCR readings separate by document and model digest under staging/ocr. It uses 260 dpi and page segmentation mode 6. In a small diagnostic on PDF page 6, native text required 43 code-point edits and Tesseract 5.5.0 with [tessdata_fast](https://github.com/tesseract-ocr/tessdata_fast) Punjabi required 2 against a provisional visual transcription of 291 NFC code points. The comparison covered the first title through the question mark, including the star, collapsing whitespace with the distance function in scripts/ocr_pages.py. Model digest was 1ec0907fc3534065ea9ae190c6bb7ec9e5c74fd9d2fa996aaec7407f11ad8131. OCR missed the star. This single machine-assisted check has no independent human reference and cannot predict accuracy elsewhere. Inspect original images for names, units, numbers, table rows and question type. Punjabi-only OCR performs poorly on English headings.

## Approval

Use the [review template](review-template.md) in private. Check the full page span and any related order paper, later sitting or annexure. Record the reviewer, time spent, corrections, source evidence and unresolved discrepancies. Resolve rights and receive explicit editorial approval separately. No script publishes candidates or elevates a page check to verification.

## Additional formats

The 2018 session report yields a daily table without generating any individual question entries. The August 2026 editions include a separate star glyph, a number without a visible star in the starred section and an annexure without a printed number. The parser flags uncertain classifications and keeps absent page numbers null. Check the image and the complete question list before confirming a type. A reference pointing to another sitting remains separate.

## Unedited debates

The private parser handles the registered editions for 9 and 10 March and 6 August 2026 separately. It checks printed pagination, requires a starred opening heading and stops at a known change of business. An unexpected unstarred section, a duplicate numbered entry within the day or a missing boundary requires investigation. A procedural mention can have a number without a question text or reply. A possible speaker heading locates a page to check. It cannot establish who answered, whether a question was put or what followed.

No bulletin reconciliation is created for these three files. Keep different days separate even if the Assembly, session, question type and number all match. Review the sequence and compare any later official edition before drawing conclusions. See [private search](private-search.md) for the review interface and export.
