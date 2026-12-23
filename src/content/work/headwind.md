---
title: "Headwind: European flights and weather"
summary: "A public dbt and BigQuery project that joins four years of European flights with hourly weather at 20 airports."
order: 11
context: "Personal project, public code"
period: "May to Jun 2026"
role: "Solo"
status: "Finished. The cloud project is switched off to avoid cost, and the dashboard stays online."
stack: ["dbt", "BigQuery", "Python", "SQL", "Evidence", "GitHub Actions"]
metrics: [{"value": "117M rows", "label": "of public flight data processed"}, {"value": "120 dbt tests", "label": "117 passed and 3 warned by design at the last run"}]
flow: [{"label": "Public flight and weather data", "kind": "existing"}, {"label": "Parquet in cloud storage", "kind": "built"}, {"label": "BigQuery raw tables", "kind": "built"}, {"label": "dbt staging and dimensions", "kind": "built"}, {"label": "Flights joined to weather by hour", "kind": "built"}, {"label": "Marts and dashboard", "kind": "built"}]
links: [{"label": "Code on GitHub", "href": "https://github.com/joacoferrer00/headwind"}, {"label": "Dashboard", "href": "https://joacoferrer00.github.io/headwind/"}]
---

## The question

Are the airports that cope best with bad weather also the ones that recovered best from the 2020 traffic collapse?

## What I found

The correlation between the two scores is about 0.30 across 20 airports. With so few points that is inconclusive: it fits no relationship as well as a moderate one.

## Decisions

- **Partitioned and clustered tables, with a cap on bytes billed**, because BigQuery charges by data scanned.
- **Filter before joining.** Keeping only flights that touch a hub cut 117M rows to 13M before the weather join.
- **Known gaps show up as warnings**, such as callsigns that match no airline.

## What I would change

Weather impact is measured through average flight duration, and the mix of routes changes with the season. Comparing the same route in the same month, in clear and bad weather, would be a fairer test. The route and airline rankings share that weakness, so I would rebuild them before relying on them.
