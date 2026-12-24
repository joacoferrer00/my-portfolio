---
title: "Moving Power BI reports to a custom platform"
summary: "A reporting suite moved from Power BI to a web platform the team owns. Every report I port is checked against the original by query."
order: 1
featured: true
context: "Customer-experience analytics for global automotive brands"
period: "Oct 2026 to now"
role: "Main contributor. I started the project, set the migration approach, wrote the playbook and trained the team on it. I built the pilot, the parity tool, the first shared component kit and six reports, the pilot among them, pipelines included. Four teammates built most of the other reports."
status: "In progress. Reports ship as they reach parity."
stack: ["Next.js", "TypeScript", "PostgreSQL", "dbt", "Prefect", "DAX"]
metrics: [{"value": "6 reports", "label": "migrated by me, from source ingestion to page"}, {"value": "7 of 7", "label": "pilot pages with a scripted parity check, run by hand"}]
flow: [{"label": "Source databases", "kind": "existing"}, {"label": "Scheduled ingestion", "kind": "built"}, {"label": "dbt models, tested row by row", "kind": "built"}, {"label": "One SQL function per DAX measure", "kind": "built"}, {"label": "Web report", "kind": "built"}, {"label": "Parity check against Power BI", "kind": "built"}]
confidential: true
---

## The problem

Clients read these reports every week, and the logic behind them lived inside Power BI models. The goal was to move it into version control, with tests, while everyone kept seeing the same numbers.

## How I approached it

I took one page all the way from ingestion to a verified number before widening. Once it matched, I extracted the shared kit (charts, pivot table, filters, page shell) from that working page, wrote the migration playbook, and the team used both for the reports that followed.

## Proving the numbers match

Parity is the definition of done. I wrote a tool that runs a DAX query on the published Power BI model, runs the app's own metric functions on Postgres, and compares the results key by key. It exits with an error on any gap that nobody has explained.

- **It tests shipped code.** The app side calls the same functions the pages use.
- **It compares settled data.** Late survey answers reach the two systems at different times, so the default cut-off sits three days behind.
- **It handles bugs in the original.** Some Power BI numbers were wrong: a join duplicated rows, and one year was loaded twice. I fixed those, logged each as a numbered deviation with its expected gap, and compared against the intended result.

## Trade-offs

- Ratios are computed from rows at query time, because the NPS of a slice can't be averaged from other slices. One report was too large for that, so it reads a monthly user-level table and keeps the detailed one as the test reference.
- Parity runs by hand. It needs live access to both systems, so it sits outside CI, and it samples filter combinations instead of covering all of them. Making it a merge gate is the next improvement I'd push for.
