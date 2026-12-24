---
title: "Replacing a fine-tuned classifier with an LLM"
summary: "Customer comments were labelled by an in-house fine-tuned model that struggled with fine-grained topics. I built the LLM replacement and the evaluation that showed how much better it was."
order: 2
featured: true
context: "Customer-experience analytics for global automotive brands"
period: "Jun to Sep 2026"
role: "I built the LLM classifier, the prompt, the evaluation harness and the switch between engines. A teammate had trained the original models."
status: "Live on one feedback feed since September 2026. The evaluated feed still uses the old model, with the LLM ready behind a switch."
stack: ["Python", "Azure OpenAI", "Pydantic", "SetFit", "ONNX", "FastAPI", "pytest"]
metrics: [{"value": "0.42 to 0.72", "label": "topic F1, offline evaluation on 1,000 comments"}, {"value": "0.81 to 0.94", "label": "sentiment accuracy, same evaluation"}]
flow: [{"label": "Customer comments", "kind": "existing"}, {"label": "Clean, translate and split", "kind": "existing"}, {"label": "LLM classifies with written label definitions", "kind": "built"}, {"label": "Validate against the closed label set", "kind": "built"}, {"label": "Compare with the old engine in shadow mode", "kind": "built"}, {"label": "Client reports", "kind": "existing"}]
comparison: {"before": "Fine-tuned model (SetFit)", "after": "LLM", "note": "Offline evaluation on 1,000 stratified comments from one feedback type. Reference labels came from a second LLM acting as judge, so read the gap between systems and treat the absolute values with care.", "rows": [{"label": "Topic F1 (micro)", "before": 0.419, "after": 0.722}, {"label": "Exact label set match", "before": 0.294, "after": 0.6}, {"label": "Sentiment accuracy", "before": 0.81, "after": 0.939}]}
confidential: true
---

## The problem

The fine-tuned model was weak on detailed topics, and every change to the label list meant retraining it. The question was whether a general-purpose LLM, given the written definitions, would do better, and how to switch without risking the client's daily data.

## What I built

- **A classifier** that puts the label definitions in the prompt, sends 12 comments per call and only accepts labels from the closed list. Bad answers are retried, then sent one by one.
- **An evaluation harness** with a stratified sample, strict and lenient scoring, and recall per label.
- **An engine switch.** Both engines share the same surrounding steps, and rolling back is one parameter.

## Why I trust the gap

The gain holds under a lenient score that groups neighbouring labels (0.48 to 0.78). On the 717 comments where the systems disagreed, the LLM was closer to the reference on 486, the old model on 88, and 143 were ties.

The weak point is the reference itself: an LLM judge labelled it, and a human review of a sample is still open.

## What got worse

- **Determinism.** Two runs on the same file gave a different topic set for about 21% of comments. Comments that already have a label are skipped where results go to a database.
- **One label regressed.** Its definition belonged to another stage of the customer journey and steered the model away from it.

## What I learned

Batch size is a reliability setting. At 25 comments per call the model returned malformed JSON and used about twice the output tokens. At 12 it settled.
