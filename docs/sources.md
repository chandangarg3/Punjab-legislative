# Source register

Use [data/sources.json](../data/sources.json) for URLs, SHA-256 digests, edition, total pages and the PDF and printed locations of selected sections. The portal pages are discovery links. Document metadata records the sitting date separately from the date of the link check. First retrieval timestamps are recorded locally. Do not treat a file creation date or sitting date as a publication date.

## Access checks on 17 December 2026

- The [Punjab NeVA home page](https://www.pvs.neva.gov.in/) was accessible. The Questions and Debates links redirected to a national landing page during testing. An HTTP 200 from that page does not establish that a list was acquired.
- The [Assembly website](https://punjabassembly.gov.in/) did not reliably return its home page in this environment. Test it again when seeking an independent order paper.
- Five direct CMS PDF links worked, including the [12 March official report](https://cms.neva.gov.in/NeVA/PB/FileStructures/Notices/6dace888-1243-4f40-a333-e305db6c9c77.pdf). Check the digest before reusing any page reference.
- [PRS MLA Track](https://prsindia.org/mlatrack?state=Punjab) is a potential secondary cross-check.

## Linking and reuse

The [NeVA policy](https://neva.gov.in/Home/Policies) permits direct linking, requests notification about links and calls for pages to open in a new window without frames. It requires attribution and prior permission from the Ministry of Parliamentary Affairs for reproduction. See also the [disclaimer](https://neva.gov.in/Home/Disclaimer). The library opens attributed links in a separate tab. No permission was obtained and no notification was sent. Confirm scope for Assembly publications, derived statistics and translations with the relevant rights holders before republication. Keep documents, extracts and pending editorial work out of Git.

## Follow-up on 18 December 2026

The [IIIT Hyderabad application directory](https://ilocr.iiit.ac.in/application/) identifies the [Punjab Vidhan Sabha proceedings search engine](https://punjabassembly.gov.in/vidhan-search). Access attempts returned HTTP 503 in this environment. The Punjab NeVA notice list endpoint returned an empty table here. Neither result establishes the absence of historical records. Direct PDF acquisition succeeded for the expanded [source register](../data/sources.json).

The [2018 Winter Session report](https://cms.neva.gov.in/NeVA/PB/FileStructures/Notices/4d0e6bc0-1b50-48fa-9887-a74117222641.pdf#page=43) provides admission figures even though the corresponding PRS entry is blank. The daily bulletin appears on PDF page 54. The 2025 [ninth](https://cms.neva.gov.in/NeVA/PB/FileStructures/Notices/eaa90131-dbe5-4649-8536-b0c4776431f6.pdf#page=50) and [tenth](https://cms.neva.gov.in/NeVA/PB/FileStructures/Notices/4bf85b79-d648-4231-b173-cae397890925.pdf#page=21) session reports also separate admission from later stages. Preserve the definitions from each source.

The historical workflow keeps the secondary datasets in private review. Confirm the applicable terms and provide source-specific attribution before any public reuse.

The 18 December recheck matched the original 17 PDF fingerprints and seven further editions. The [Punjab NeVA listing](https://www.pvs.neva.gov.in/) displayed an unedited debate dated 27 October 2026 for a link that returned the [7 August 2026 official report](https://cms.neva.gov.in/NeVA/PB/FileStructures/Notices/b7d4556a-7944-459f-bf3c-f28197bdb7fe.pdf#page=1). The register follows the title page and stored fingerprint. Do not count the link as evidence of an October sitting. Two links for the 16 December bulletin returned identical files. Count that edition once. The questions and debates navigation led to the national landing page during this check.

A portal search count measures documents that matched a particular query. To assess missing years, compare a sitting calendar against the dates and editions actually recovered. Check the title page, printed date and document fingerprint before adding any entry. An unresponsive website or an empty search gives no evidence of the number of questions.

The unedited 26 September 2025 debate was available at two addresses with the same fingerprint. The register keeps one. The 1 May 2026 debate and English bulletin are distinct documents of the same sitting. The [bulletin](https://cms.neva.gov.in/NeVA/PB/FileStructures/Notices/635c7efb-67f0-4c92-8e62-503426dae31e.pdf#page=4) provides a separate account of the [confidence motion](https://cms.neva.gov.in/NeVA/PB/FileStructures/Notices/bc7bad5b-a6c5-4c5a-8740-ea1d4e31af9f.pdf#page=78). For these and other unedited debates, links describe where to check the record. Consult the official edition for formal use.

## 21 December 2026

On [PDF page 145 of the 10 March unedited debate](https://cms.neva.gov.in/NeVA/PB/FileStructures/Notices/ff9e856c-4fa3-4b65-9012-2d0c57b26e2c.pdf#page=145), the House adjourns until 11 March at 10 a.m. The owner inventory marks 11 March as scheduled until the corresponding document is identified. Both the [business list](https://punjabassembly.gov.in/Business/ListofBusiness) and the [historical search portal](https://punjabassembly.gov.in/vidhan-search) returned HTTP 503 when rechecked from this environment.

### Updated debate link

On 21 December the Punjab NeVA listing linked a [different file for 16 December](https://cms.neva.gov.in/NeVA/PB/FileStructures/Notices/279bff52-6f42-43de-94fc-bc8f146e7225.pdf#page=28). Both copies have 85 pages. The currently listed copy includes an expunction note on PDF page 28. The library now points to this copy. The papers and resolution remain on pages 4 and 6. Count this as one unedited debate. The separate bulletin matches the previously registered bulletin by SHA-256.
