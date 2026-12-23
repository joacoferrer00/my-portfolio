---
title: "Orchestration for a reporting platform"
summary: "Scheduled pipelines that feed the reports from databases, a search index, files and an event store, with an alert on every failed run."
order: 5
context: "Customer-experience analytics for global automotive brands"
period: "Oct 2026 to now"
role: "Top contributor, with about half of the commits. I built the infrastructure, the shared loader, the alerting and a good part of the ingestion. Teammates wrote the initial scaffold and most of the dbt models."
status: "In production"
stack: ["Prefect", "Python", "dbt", "PostgreSQL", "Docker", "Elasticsearch", "MySQL"]
metrics: [{"value": "38 pipelines", "label": "registered by the team"}, {"value": "Every one", "label": "has a timeout, enforced by a test"}]
flow: [{"label": "Five kinds of source", "kind": "existing"}, {"label": "Read a bounded slice", "kind": "built"}, {"label": "Check columns and row counts", "kind": "built"}, {"label": "Replace the slice in one transaction", "kind": "built"}, {"label": "Build and test the dbt models downstream", "kind": "built"}, {"label": "Alert and daily digest", "kind": "built"}]
confidential: true
---

## The problem

Reports leaving Power BI needed their own data layer. The sources were spread across several databases, a search index, shared files and an event store, and a load that failed silently would leave client reports stale.

## Decisions

- **Replace a slice in one transaction.** Readers keep the old rows until the new ones commit, and a failed run changes nothing.
- **Stop when the source changes shape.** A new or missing column fails the load where someone can see it.
- **Refuse suspicious loads.** One source rewrites its tables every morning. If a read returns under 90% of the rows we already hold, the load stops.
- **Writes are opt-in.** Pipelines start in dry-run mode and are switched on after someone checks the first result.

## Alerting

One server-side automation covers every pipeline, so new ones need no setup. A daily digest lists failed runs and stale tables. A test fails if a deployed pipeline has no timeout.

## Limits

It runs on one machine with one worker. That suits a small team and scheduled batches, and it is a single point of failure.
