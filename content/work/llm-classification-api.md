---
title: "A reusable LLM classification API"
summary: "Send text and the name of a taxonomy, get back language, translation, topics, sentiment and the quote that supports them. One service that any pipeline can call."
order: 3
featured: true
context: "Customer-experience analytics for global automotive brands"
period: "Sep 2026 to now"
role: "I built the classification engine, the model layer, the endpoints and the logging: about 86% of the code. A teammate set up the project and wrote the first proposal, and another built the deploy pipeline."
status: "In production, called by scheduled pipelines since November 2026"
stack: ["Python", "FastAPI", "Pydantic", "PostgreSQL", "Azure OpenAI", "Docker", "pytest"]
metrics: [{"value": "0 of 1,000", "label": "items failed in the largest test batch"}, {"value": "287 tests", "label": "that run without calling a real model"}]
flow: [{"label": "Any pipeline sends text", "kind": "existing"}, {"label": "Read the current taxonomy", "kind": "built"}, {"label": "Filter unusable text", "kind": "built"}, {"label": "Classify in parallel chunks", "kind": "built"}, {"label": "Split and retry bad answers", "kind": "built"}, {"label": "Return a status per item", "kind": "built"}]
confidential: true
---

## The problem

Classification lived inside one client's pipeline, tied to its ingestion, schedule and storage. Each new source of text meant changing that system.

## What I built

A service with one job. It holds no connection to any client's data: callers send text and receive results. The labels live in Postgres, so changing a definition needs no deploy, and every response carries a fingerprint of the version that produced it.

## Handling bad model answers

- **Split and retry.** When an answer is malformed or incomplete, the chunk is cut in half and retried, down to a single text. An earlier design fell back to one call per item, and one run took 37 minutes.
- **Failures are visible.** Each item comes back as ok, not eligible or failed, so an error can't pass as "no topic found".
- **Misnumbered answers are rejected.** Accepting them could attach a label to the wrong customer's comment.

## Cost and traceability

Unusable text is filtered before any model call. Each request logs its tokens and cost under a request id, and customer text never reaches the logs.

## Limits

Batches are synchronous and share one concurrency limit, so a small request can wait behind a large one. A queue would fix that. The service also needs its own quality evaluation: the earlier classifier was measured, but the prompt and the input unit changed since then.
