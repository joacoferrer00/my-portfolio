---
title: "Rebuilding a broken ingestion without changing its output"
summary: "A daily notebook lost access to its source and the reports froze. I rebuilt it as a tested container job that writes the same files."
order: 7
context: "Customer-experience analytics for global automotive brands"
period: "Oct to Dec 2026"
role: "Sole author of the port. The original notebooks already existed."
status: "Ingestion in production. A second job was later moved to the orchestration platform."
stack: ["Python", "Elasticsearch", "Parquet", "Microsoft Fabric", "Docker", "pytest"]
metrics: [{"value": "Identical data", "label": "to the original logic on a full live month"}]
flow: [{"label": "Search index", "kind": "existing"}, {"label": "Read month by month", "kind": "built"}, {"label": "Same transformations, now tested", "kind": "built"}, {"label": "Swap files in atomically", "kind": "built"}, {"label": "Write a success marker", "kind": "built"}, {"label": "Downstream reports", "kind": "existing"}]
confidential: true
---

## The problem

A network change cut the daily notebook off from its source, and everything downstream stopped updating. Several other notebooks depended on the exact shape of its output.

## How I proved nothing changed

I froze the original notebook code as a reference and ran both versions on the same inputs, including daylight-saving changes and missing values. Then I compared a full live month. The only differences were the run timestamp and the order of rows and columns.

## Decisions

- **Fail loudly.** The old notebook printed an error and still finished green. Now any bad response stops the job.
- **Stale data can't pass as fresh.** The job writes a marker once every month has loaded, and the downstream pipeline checks it before running.
- **Reload everything.** Records change after the fact, and a full reload took about 25 minutes. It grows each month, so it will need a cut-off.

## Limits

The equivalence check covers the files the job writes. The reports built on them sit outside this work. The job runs on plain cron with no alerting of its own.
