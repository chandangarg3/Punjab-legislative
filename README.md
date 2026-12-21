# Punjab Legislative

Independent, non-partisan research on the Punjab Vidhan Sabha. The [source library](web/index.html) helps readers find a sitting, open a specific page on NeVA and collect citations with personal follow-up notes in English or Punjabi.

## Run the project

Use Python 3.12 from the repository root.

```sh
python -m unittest discover -s tests -v
python scripts/check_release.py
python scripts/preview.py
```

Open http://127.0.0.1:3000/web/ in a browser. No packages, credentials or source downloads are required for the library. Restart after changing files.

## Save an Assembly report on Windows

[Instructions for the Windows downloader](windows/README.txt). Extract the project ZIP and open the windows folder. Run Download.cmd and review the list before confirming. The sample list selects only document 1670. The files stay in the user's local archive, separate from the website and its publication datasets.

## Current scope

The [archive](web/archive.html) tracks coverage from 2002 through 2026. The library links to selected reports from the 15th and 16th Assemblies. The [historical workflow](docs/history.md) adds a local election directory, a session comparison, Bills and an Act catalogue to the owner preview. Its topic guides are starting points for research. It does not judge representatives, verify policy outcomes or count all Assembly activity. English and Punjabi navigation labels are editorial aids. Consult the original for exact wording.

The public question and sitting datasets are empty pending human review, reuse permission and owner approval. The default preview serves section links while records await clearance. A [local static build](docs/local-development.md#static-build-for-a-project-subpath) can test the public site at a project subpath. There is no public deployment workflow.

Read the [coverage register](docs/coverage.md), [private pilot workflow](docs/pilot-method.md), [private search guide](docs/private-search.md), [development guide](docs/local-development.md), [data contract](docs/data-contract.md) and [editorial policy](docs/editorial-policy.md).
