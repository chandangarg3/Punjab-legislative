# Public data contract

Both public datasets must be arrays. The combined release check joins rows by source_url to the registered official edition. Each public row must carry the matching source_sha256 and sitting_date, review_status of verified, reuse_status of permitted, editorial_status of approved, and nonempty public-safe reuse_evidence and approval_ref references. The registry itself must also allow reuse. Keep confidential correspondence and reviewer details private. Checks cannot establish authenticity of an approval.

## Questions

Include a stable id, assembly (16), question_number as text, question_type (starred or unstarred), question_text, answer_text (nullable) and a one-based source_page within the PDF. The date, type and number together identify an entry within a sitting. Related entries on other dates require independent inspection. Never copy raw fragments or OCR into verified fields. Preserve the original language separately from any future reviewed translation. Keep replies requiring another source in private review until separate citation support is in place.

## Sittings

Follow the [bulletin rules](sitting-statistics.md). The pdf_page must match the registered English bulletin. A missing category cannot be silently filled to meet the count schema.

Run `python scripts/check_release.py` as well as individual structural validators. Only the combined check tests registry membership and permission evidence. CI makes no publication decision and does not deploy.
