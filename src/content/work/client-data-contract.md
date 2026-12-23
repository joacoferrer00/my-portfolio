---
title: "A data contract for messy client files"
summary: "Every small business exports sales in its own format. One mapping file turns any of them into the same dbt models."
order: 10
context: "Shared analytics engine at Mesura, the consultancy I co-founded"
period: "Jun to Dec 2026"
role: "Author of the data layer: ingestion, dbt models and tests. A partner built the dashboards and the rest of the engine."
status: "Used for demos with synthetic data. No client file has gone through it yet."
stack: ["dbt", "DuckDB", "Python", "SQL", "pytest"]
metrics: [{"value": "15 dbt models", "label": "from staging to a sales star schema and marts"}, {"value": "81 tests", "label": "on the contract, loader and validator"}]
flow: [{"label": "Client export (CSV or Excel)", "kind": "existing"}, {"label": "Profile the file", "kind": "built"}, {"label": "Map columns in one YAML", "kind": "built"}, {"label": "Validate, with errors by row", "kind": "built"}, {"label": "Load in one transaction", "kind": "built"}, {"label": "dbt star schema and marts", "kind": "built"}]
---

## The problem

Without a shared format, each new dashboard project starts by rebuilding ingestion and models from scratch.

## Decisions

- **Only the source changes.** Models and dashboards stay the same between a demo and a client.
- **One definition of the contract.** It lives in the dbt sources file, and the Python validator reads it from there.
- **Validate before loading.** dbt tests run once the data is in. Here a bad file never reaches the warehouse, and whoever fixes the spreadsheet gets the row, the column and the value.
- **Strict types.** A "1.5" in a whole-number column is reported as an error, never rounded in silence.

## Limits

It is tested on synthetic data and a public retail dataset. Decimal quantities and old .xls files aren't supported yet.
