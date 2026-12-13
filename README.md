# CorrespExplorer

CorrespExplorer is a research tool for exploring correspondence metadata. It connects people, places, dates and topics to the letters recorded by an edition. The same selection follows you across the workspace, so you can investigate a pattern and inspect the records behind it.

[Open CorrespExplorer](https://dhcraft.org/CorrespExplorer/)

## Explore a collection

Open the [linked overview](https://dhcraft.org/CorrespExplorer/explore.html?json=data/hsa-letters.json&view=overview), [network](https://dhcraft.org/CorrespExplorer/explore.html?json=data/hsa-letters.json&view=network) or [timeline](https://dhcraft.org/CorrespExplorer/explore.html?view=timeline&json=data%2Fhsa-letters.json) of the Hugo Schuchardt Archiv. The calendar groups precisely dated letters by day and keeps less precise records accessible. The chronicle offers cards, a compact list and a two-column layout.

The Atlas overview opens the selected records. Where the public HSA link reproduces the selection it preserves the filters. Other selections use a tab-local snapshot. Opening a new snapshot replaces the previous snapshot. Its address alone cannot restore the source in another browser.

Search a person or a registered collection in correspSearch from the start page, see its letters per decade, and open them in the Atlas, or open a local CMIF file. In the Atlas, open the letters behind a figure and export the selection as CSV or JSON. The [classic Explorer](https://dhcraft.org/CorrespExplorer/index.html#classic-preview) retains its own import and example letter.

The Atlas opens a collection with a time profile suited to its data. Where topics are available, the annual profile shows how many records have a topic and the share for the selected topic. Collections with enough located records offer a map and, where enough records share places across years, an oblique space-time view. Search registered inventories on the start page by title or publisher, or use the person search to query correspSearch by authority identifier and role. The Atlas offers correspondence pairs, comparisons of loaded collections, mentioned persons, and recorded place connections as the data permit. The collection menu also opens local CMIF files. The footer exports the filtered selection. An open map point has its own record table and export. [Data sources and licences](docs/data/atlas/SOURCES.html).

The [1913 letter calendar](https://dhcraft.org/CorrespExplorer/explore.html?json=data/hsa-letters.json&view=letters&year=1913) also shows entries whose exact day is unknown. They remain accessible under **Ohne genauen Tag in 1913**. The [published HSA comparison](https://dhcraft.org/CorrespExplorer/briefwechsel.html) shows the documented exchanges with Georges Lacombe and Julio de Urquijo on the same timeline. Select a year in a row to inspect its letters.

The [development workspace](knowledge/plan.md#neubau-der-gemeinsamen-arbeitsfläche) integrates correspondence comparison into the Persons area. Two marked correspondents open a comparison for the same collection and filters. A year opens the shared evidence list, and a letter opens its edition record. This work is tracked separately from the tagged public preview.

## Data, sources and privacy

CorrespExplorer reads [CMIF](https://github.com/TEI-Correspondence-SIG/CMIF), the TEI-based Correspondence Metadata Interchange Format, and TEI letter records containing `correspDesc`. Several files can be loaded as one collection. Source URLs and [correspSearch](https://correspsearch.net) results are additional entry points.

Local files are processed in the browser. A shared link reconstructs a selection when the recipient can access the data. Source URLs, correspSearch queries, optional Wikidata enrichment and the OpenFreeMap basemap contact external services. Dependencies and fonts ship with the application.

A chart describes the records available in the collection. For example, two people may exchange letters or one may be mentioned in a letter to someone else. The application preserves that distinction and makes records without a uniquely assignable year separately accessible. See the [data and rights inventory](knowledge/data.md) and the [uncertainty rules](knowledge/uncertainty-specification.md).

## Repository and local development

- [`docs/`](docs/) contains the application and public assets served by GitHub Pages from `main`.
- [`data/`](data/) holds source material for the dataset pipeline. [`preprocessing/`](preprocessing/) contains scripts that prepare the datasets used by the explorer.
- [`knowledge/`](knowledge/INDEX.md) records research questions, design decisions, data rules and evaluation evidence. The [architecture notes](knowledge/architecture.md) map the code to the views.
- [`tests/`](tests/) contains browser research paths. [`verification/`](verification/) contains reference tasks and independent dataset checks.

The application uses JavaScript ES modules, D3 and MapLibre GL JS. Serve it locally with Python:

```bash
python -m http.server 8000 --directory docs
```

Open [localhost:8000](http://localhost:8000). The [test page](http://localhost:8000/test.html?test=true) runs the module suite. The [testing guide](knowledge/testing.md#ausführen) covers the browser smoke tests and the fixed research tasks. See [CLAUDE.md](CLAUDE.md) for repository instructions and the [changelog](CHANGELOG.md) for tested releases and current limitations.

## Cite or contribute

The latest tagged research preview is [v0.9.0](https://github.com/DigitalHumanitiesCraft/CorrespExplorer/releases/tag/v0.9.0). Use [CITATION.cff](CITATION.cff) to cite the software and cite the edition separately when referring to a letter or collection. The [data and rights inventory](knowledge/data.md#rechte-und-lizenzen) identifies the bundled editions, derivative datasets and coordinate sources.

Code is licensed under [MIT](LICENSE), documentation under CC BY 4.0. Third-party datasets, libraries, fonts and marks retain their respective terms. CorrespExplorer is developed at [Digital Humanities Craft](https://dhcraft.org/). Report a reproducible problem through [GitHub Issues](https://github.com/DigitalHumanitiesCraft/CorrespExplorer/issues), with the dataset and direct link where possible.
