---
title: "From a daily script to an NLP service"
summary: "A script that processed yesterday's survey comments became an API with jobs, selective re-runs and automatic recovery of late data."
order: 4
featured: true
context: "Customer-experience analytics for global automotive brands"
period: "Feb to Dec 2026"
role: "Main contributor, with about 73% of the commits. A teammate built the original pipeline, including its models, translation and text cleaning."
status: "In production, running daily"
stack: ["Python", "FastAPI", "ONNX Runtime", "Elasticsearch", "PostgreSQL", "Docker", "pytest"]
metrics: [{"value": "58 of 58", "label": "daily runs completed in the two months after launch"}, {"value": "99.8%", "label": "of 155,000 missing comments recovered in a backfill"}]
flow: [{"label": "Survey comments in many languages", "kind": "existing"}, {"label": "Job queue and API", "kind": "built"}, {"label": "Add late arrivals from the last 20 days", "kind": "built"}, {"label": "Translate, clean and classify", "kind": "existing"}, {"label": "Audit source against destination", "kind": "built"}, {"label": "Client reports", "kind": "existing"}]
confidential: true
---

## The problem

One script processed everything from the day before. It couldn't re-run a single client or date, there was no record of what had run, and surveys that arrived late never reached the reports.

## What I built

- **An API over the pipeline**, with a job queue, status and logs per job, and re-runs by client, feed and date range.
- **Reconciliation inside the daily run.** It compares survey ids at the source and the destination, then processes whatever is missing.
- **Audit and backfill tools** that compare both sides day by day.

## Decisions

- **One job at a time.** Parallel runs would race on shared storage. With one worker and a few jobs a day, an in-memory queue was enough. A restart drops queued jobs, and they have to be resubmitted.
- **A wider window, with a cap.** Monthly peak days kept receiving data for weeks, so I went from 7 to 20 days. I capped rows per run first and only cut between whole surveys, because a half-loaded survey looks complete and would never be recovered.
- **Unusable text is flagged and kept.** An earlier filter deleted comments, and that can't be undone.

## What stayed open

Reconciliation cleaned up ordinary days. At the last audit two monthly peaks still had gaps, because part of the data reached the source after the window had closed.
