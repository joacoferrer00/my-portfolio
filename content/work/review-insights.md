---
title: "Review Insights"
summary: "Pick a business and two competitors, and get a PDF by email that explains what their Google reviews say. No one touches it in between."
order: 9
context: "Product at Mesura, the consultancy I co-founded"
period: "Apr to Nov 2026"
role: "Author of the pipeline, with 87% of the commits. A partner built the website that hosts the form."
status: "Live demo tool"
stack: ["Python", "Gemini", "Pydantic", "pandas", "Playwright", "GitHub Actions"]
metrics: [{"value": "4,900 reviews", "label": "collected across 38 businesses; 2,944 reviews have text"}, {"value": "3 of 2,944", "label": "text reviews ended without a valid classification"}]
flow: [{"label": "Form with a business and competitors", "kind": "built"}, {"label": "Fetch public reviews", "kind": "built"}, {"label": "LLM labels topic, sentiment and urgency", "kind": "built"}, {"label": "Python counts and ranks", "kind": "built"}, {"label": "LLM writes recommendations", "kind": "built"}, {"label": "PDF by email", "kind": "built"}]
links: [{"label": "Try the tool", "href": "https://mesura.consulting/herramientas/review-insights"}]
---

## The problem

A local business can have hundreds of reviews and no quick way to see which topics hurt it, how urgent they are, or how it compares with the place next door.

## Decisions

- **The model labels, Python counts.** Every percentage and ranking comes from plain code, so the numbers can be reproduced.
- **Closed topics per industry.** The LLM picks from a fixed list, each answer is validated, and each label carries a quote.
- **Reviews can be mixed.** One review can praise the food and complain about the wait, so each mention gets its own row, and review-level metrics deduplicate.
- **It runs as a CI job.** A run takes two to three minutes and volume is low, so a queue and a server weren't worth it yet.

## Limits

There is no labelled test set here, so I can say the output is valid and I can't quote an accuracy figure. That would be the next step.
