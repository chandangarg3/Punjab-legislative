# Punjab Legislative

Independent, non-partisan research on the Punjab Vidhan Sabha. The [source library](web/index.html) helps readers find a sitting, open a specific page on NeVA and collect citations with personal follow-up notes in English or Punjabi.

[Search questions and replies](https://chandangarg3.github.io/Punjab-legislative/questions.html) in selected NeVA reports for 2024 and 2026. Enter an English keyword, a Gurmukhi term or a question number, then search one sitting or all listed reports. The [search guide](docs/question-search.md) explains the coverage, automatic page links and citation exports.

[Explore members and constituencies](https://chandangarg3.github.io/Punjab-legislative/members.html) across five general elections since 2002. See the [source and methodology notes](docs/history.md#public-member-lookup) for election coverage, by-elections and the 2022 Assembly handbook. The question finder also supports portfolio searches and optional name matching.

## Run the project

Use Python 3.12 from the repository root.

```sh
python -m unittest discover -s tests -v
python scripts/check_release.py
python scripts/preview.py
```

Open http://127.0.0.1:3000/web/ in a browser. No packages, credentials or source downloads are required for the library. Restart after changing files.

## Prepare a document inventory

The [document inventory](https://chandangarg3.github.io/Punjab-legislative/inventory.html) lists selected NeVA sources and gaps by year. The [Windows kit](https://github.com/chandangarg3/Punjab-legislative/archive/refs/heads/windows-downloader.zip) includes the same page for offline use. To build a fresh kit locally, run `python scripts/inventory.py private/windows-kit` with a new destination.

Add dated Assembly viewer links, local catalogue responses or compatible public result JSON. Importing the downloader register excludes previously saved IDs. The lookup list contains only the visible, unregistered Assembly IDs with no conflicts. Catalogue.cmd checks each selected ID against the public catalogue and prepares a separate download folder. Review the resulting list before starting any PDF downloads.

The parser accepts an array of Assembly search results with nested book objects. It checks each date against the title, retains separate IDs for the same date and counts distinct matching pages across imported searches. Only full catalogue page lists and supplied download records provide PDF lengths. The inventory keeps the search results separate from NeVA sources, whose identifiers differ.

Choose **From 2002** for the historical search results, then **Yearly lists (ZIP)** to save a lookup.csv per represented year. Importing other search responses can reveal more records. Check pagination and compare unique IDs and editions against independent sitting evidence. A missing year can reflect the search terms. No tool guesses consecutive IDs.

Search a [folder of saved Assembly PDFs](https://chandangarg3.github.io/Punjab-legislative/reader.html) on your own device. The folder reader checks companion receipts and catalogue IDs before attaching dates. It can also search individual PDFs without assigning sitting dates.

## Save an Assembly report on Windows

[Instructions for the Windows downloader](windows/README.txt). Extract the project ZIP and open the windows folder. Run Download.cmd and review the list before confirming. The sample list selects only document 1670. The files stay in the user's local archive, separate from the website and its publication datasets.

## Current scope

The [archive](web/archive.html) tracks coverage from 2002 through 2026. The library links to selected reports from the 15th and 16th Assemblies. The [historical workflow](docs/history.md) adds a local election directory, a session comparison, Bills and an Act catalogue to the owner preview. Its topic guides are starting points for research. It does not judge representatives, verify policy outcomes or count all Assembly activity. English and Punjabi navigation labels are editorial aids. Consult the original for exact wording.

The public question and sitting datasets are empty pending human review, reuse permission and owner approval. The default preview offers section links and on-device search of the originals while records await clearance. A [local static build](docs/local-development.md#static-build-for-a-project-subpath) can test the public site at a project subpath. There is no public deployment workflow.

Read the [coverage register](docs/coverage.md), [private pilot workflow](docs/pilot-method.md), [private search guide](docs/private-search.md), [development guide](docs/local-development.md), [data contract](docs/data-contract.md) and [editorial policy](docs/editorial-policy.md).
