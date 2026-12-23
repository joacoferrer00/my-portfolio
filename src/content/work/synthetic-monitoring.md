---
title: "Synthetic monitoring for a web platform"
summary: "A scripted browser logs in every four hours, times the main pages and flags the ones that are too slow."
order: 8
context: "Customer-experience analytics for global automotive brands"
period: "Jun to Sep 2026"
role: "Main author, with 89% of the commits. A teammate worked on the Power BI model."
status: "Deployed September 2026"
stack: ["Python", "Playwright", "Docker", "Microsoft Fabric", "Delta Lake", "Power BI"]
metrics: [{"value": "Every 4 hours", "label": "login and four pages, timed until the data is on screen"}]
flow: [{"label": "Web platform", "kind": "existing"}, {"label": "Scripted browser session", "kind": "built"}, {"label": "Time each page", "kind": "built"}, {"label": "Download logs", "kind": "existing"}, {"label": "Tables in the lakehouse", "kind": "built"}, {"label": "Report with thresholds", "kind": "built"}]
confidential: true
---

## The problem

The team running a customer-facing web app couldn't see how fast its pages loaded, or whether report downloads were slow or failing.

## Decisions

- **Define "loaded" from the user's side.** Pages fill in after the browser says they are ready, so I measure up to the last relevant data call plus visible content.
- **Time the login separately.** The first version counted it as part of the home page, which then broke its threshold on every run.
- **Keep one row per download.** Averages by size looked fine while thousands of individual downloads were over the limit.

## What went wrong

The monitor failed silently twice, once for about a month. I made table freshness the health check after that. Automatic alerting was still pending when I moved on.

## Limits

It is one account from one machine: good for trends, and no substitute for measuring real users.
