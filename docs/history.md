# Historical research from 2002

The archive has one row per year through 2026. Each count measures the available records in that collection. A year with legislation or an election can still have no searchable question entries. The owner preview includes working data. The default preview shows only the registered source links.

## Public member lookup

[Members and constituencies](https://chandangarg3.github.io/Punjab-legislative/members.html) reads the [Punjab Assembly election file](https://github.com/tcpd/tcpd-ld-data-archive/blob/main/downloads/Punjab/Punjab_AE.csv.gz) directly from TCPD after the reader selects a year or presses **Load election results**. This independent tool is for non-commercial research. The static site contains no copy of the election rows or handbook profiles. The election file identifies winners at the time of each election. A later change in membership or party may be absent.

The June 2023 snapshot supplies 584 general election results from 2002, 2007, 2012, 2017 and 2022. It also contains 19 separate by-election results within that period. Beas is absent from the 2007 general election rows. The interface links to [coverage of the deferred poll](https://in.rediff.com/news/report/punpoll/20070314.htm). The private historical workflow below uses that report to supplement the snapshot. The public browser tool keeps the two sources distinct.

- Select an election type before looking up a year. Party codes describe the poll, and AAAP is displayed as AAP. Counts refer to results. A member may have won several elections.
- **Seat history** follows the seat number only within its delimitation period. The first period covers the 2002 and 2007 general elections. The second starts with the 2012 election. Switch to by-elections to check the same seat within that period.
- **Locate profiles** downloads the official 2022 handbook directly from NeVA. The browser checks its fingerprint and all 117 numbered headings before enabling page links. It uses the seat number as the lookup key. Only the profile page links are shown.
- **Find question headings** takes a 2022 seat into the [question finder](question-search.md). Later changes in who held a seat, joint questions and similar names require manual checks.

The client checks SHA-256 before parsing either file and fails closed if a source changes. To refresh the directory, compare the new source against the old one, including election types and missing seats. Verify page links independently before updating checks. No release dataset or review file is generated.

### Attribution

Ananay Agarwal, Neelesh Agrawal, Saloni Bhogale, Sudheendra Hangal, Francesca Refsum Jensenius, Mohit Kumar, Chinmay Narayan, Basim U Nissa, Priyamvada Trivedi, and Gilles Verniers. 2021. “TCPD Indian Elections Data v2.0” and “TCPD Indian Election Data Codebook v2.0”, Trivedi Centre for Political Data, Ashoka University. See the [codebook and terms of use](https://lokdhaba.ashoka.edu.in/static/media/2022Feb12LokDhabaCodebook.21040cf7.pdf#page=3). No endorsement or guarantee of accuracy is implied.

## Rebuild locally

Run the [question pilot](pilot-method.md) and these commands from the repository root with Python 3.12 and Poppler. The first historical import downloads about 200 MB. Cached files are reused.

```sh
python scripts/history.py
python scripts/preview.py --review
```

Visit /web/archive.html in the owner preview. The importer writes source snapshots to private/history-input, a retrieval and SHA-256 manifest to private/history-inputs.json and the working index to private/history.json. Keep these local. The importer checks expected counts, table structure and pinned source editions. Inspect changed files and compare the manifest before refreshing. A file signature confirms PDF access only.

## What each collection means

- **Members** covers each general election from 2002 through 2022. The [TCPD Lok Dhaba data archive](https://github.com/tcpd/tcpd-ld-data-archive/tree/main/downloads/Punjab), June 2023 snapshot, supplies winning rows with Poll_No 0 and Position 1. [Rediff's 14 March 2007 report](https://in.rediff.com/news/report/punpoll/20070314.htm) supplies the deferred Beas poll omitted in that snapshot. A person elected more than once appears more than once. Party is the party at election. Subsequent by-elections, resignations, party changes and current attendance are outside this directory. Seat history joins constituency numbers only within the same delimitation identifier.
- **Profiles** link each 2022 seat to the heading for that seat in the [Assembly handbook](https://cms.neva.gov.in/NeVA/PB/FileStructures/Notices/abe54cbd-3d10-408a-bf29-121d8913c189.pdf). The importer requires one page per seat. No contact details are extracted into the directory.
- **Sessions** uses the PRS Legislative Research tables for the [15th Assembly](https://prsindia.org/legislatures/states/functioning-of-15th-punjab-assembly-2017-2022) and [16th Assembly](https://prsindia.org/legislatures/states/16th-punjab-legislative-assembly-2022-present). The earlier table reports questions and answers. The later one reports accepted questions and oral answers. Additional sessions can be identified from the source register. Preserve blanks, dashes, numeric zero and mismatches. Where the Assembly's own report gives admissions, a separate citation and figures appear beside the PRS entry. An admission, a listing and an oral reply describe different stages.
- **Bills** shows entries in the 15th Assembly PRS Bill table, including dates of introduction and passage. The serial number in the CSV points to the source table. Passage does not establish the date of assent, commencement or implementation.
- **Acts** indexes the [PRS Punjab catalogue](https://prsindia.org/acts/states?state=Punjab) by catalogue year plus a [2010 Gazette facsimile](https://www.chitkara.edu.in/online/wp-content/uploads/2023/07/Chitkara-University-Act-2010_compressed-1.pdf) hosted by Chitkara University. Different PDFs can share a title. Catalogue or Gazette years can differ from title years. Check the Gazette and any amendments for legal use. The collection is selective.
- **Questions** counts numbered occurrences, including references. These may repeat across dates. The 2018 bulletin alone provides no individual question text. Private subject files can add an optional portfolio pair in English and Punjabi and a seat2022 number for a tentative member match. The preview joins by entry ID and edition digest. A candidate link requires a matching 2022 seat. Confirm names, co-askers, constituency and date of service independently before attribution.

Filtered exports are for private review. No raw questions or answers are served by the historical importer. The [source notes](sources.md) explain access and permissions.

## Backfill plan

| Assembly | Available starting point | Next evidence to obtain |
| --- | --- | --- |
| 12th, from 2002 | Election directory and selected legislation | Sitting calendar, session reports, order papers and replies for 2002–07 |
| 13th, from 2007 | Election directory with deferred Beas result | Session volumes, question lists, written answers and boundary documentation |
| 14th, from 2012 | Post-delimitation seats and legislation | Session volumes, annexures and complete sitting register |
| 15th, from 2017 | Session tables, December 2018 bulletin, October 2020 debate and Bills | First two 2017 bulletins, remaining reports and individual question lists |
| 16th, from 2022 | Session tables, selected reports and question pointers | Missing dates, official editions, later answers and by-election roster |

Prioritise a complete source inventory for each term. Preserve both PDF and printed pagination, editions, retrieval times and source hashes. Compare every sitting against its bulletin, then check the authoritative order paper and any later reply. Track remaining gaps and corrections before approving any record. A missing source stays uncounted. Do not use aggregate figures to synthesize individual entries.
