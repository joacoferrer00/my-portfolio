---
title: "Headwind: landing in bad weather, in minutes"
summary: "Flights landing in bad weather at a busy European hub spent 2.8 more minutes in the air than the same route in clear weather that month. I rebuilt the project so that every number behind that sentence can be checked."
order: 11
context: "Personal project, public code"
period: "May to Dec 2026"
role: "I designed, directed and verified it. Coding agents wrote the code."
status: "Finished. The code and the results are public."
stack: ["Python", "DuckDB", "Parquet", "dbt", "SQL", "NumPy", "SciPy", "GitHub Actions"]
metrics: [{"value": "2.8 minutes", "label": "more in the air when landing in bad weather in a busy month, against the same route in clear weather (95% CI 2.4 to 3.3)"}, {"value": "67 gaps", "label": "recalculated in separate SQL, all matching the published values"}]
flow: [{"label": "Public flight, traffic and weather data", "kind": "existing"}, {"label": "Typed ingest with checksums", "kind": "built"}, {"label": "Parquet files, read by DuckDB", "kind": "built"}, {"label": "dbt marts with contracts", "kind": "built"}, {"label": "Estimates and intervals in Python", "kind": "built"}, {"label": "Static results site", "kind": "built"}]
links: [{"label": "Results", "href": "https://joacoferrer00.github.io/headwind/"}, {"label": "Code on GitHub", "href": "https://github.com/joacoferrer00/headwind"}]
---

## What I found

In busy months, flights landing in bad weather spent 2.8 more minutes in the air than the same route in clear weather that month (95% CI 2.4 to 3.3). That compares 45,980 bad-weather arrivals with 516,968 in clear weather, from 2019 to 2022. Four alternative definitions give between 2.2 and 3.2 minutes.

Bad weather means a thunderstorm at the airport or visibility under 1,500 m. A busy month had at least 80% of the traffic of the same month of 2019.

On routes flown in both periods, the gap was 2.8 minutes in busy months and 1.2 in months under half of normal traffic (difference 1.5, 95% CI 0.9 to 2.1). The quiet months fall in the pandemic, and the checks I added cannot separate a traffic effect from that period.

## The question

How many more minutes do flights spend in the air when they land in bad weather at one of Europe's 20 busiest airports, against the same route in clear weather that month?

The first version asked whether airports that handle bad weather well also recovered better after 2020. Twenty airports carry little power to answer that, so I rebuilt the project around a question the same data can answer.

## Why I trust the numbers

- **Contracts and reconciliation.** dbt enforces column names and types on the marts, and tests follow the row counts from the source files to the flights analysed.
- **Seeded defects.** Eight rules are broken on purpose, one at a time, each paired in advance with the test that has to fail. All eight were caught.
- **A second calculation.** One SQL query that shares no code with the Python estimator returns the same value for 67 published gaps. It covers the estimates; the intervals are tested on synthetic data.
- **The plan came first.** Definitions and decision rules were committed and tagged before the flight results were computed, on the same day.
- **CI from a clean clone.** It runs the full pipeline on synthetic data with known answers, then rebuilds the results that come from official data and compares them with the published ones.

## Decisions

- **Compare inside the route.** Flights are matched on route, month and time of day. The weather score of the first version mostly followed the length of the flights.
- **Official counts for traffic levels.** Crowdsourced counts grow with receiver coverage: in 2022 they would have put 7 of the 20 airports above their 2019 level. Official counts put all 20 between 62% and 92% of their baseline.
- **One machine, no warehouse.** DuckDB and Parquet handle 117M source rows locally, with no hosted service to keep alive.
- **Flight rows stay local.** Their terms forbid redistribution, so the repository publishes aggregates, and anyone can download the source files and run the full version.

## Limits

- These are gaps between groups of flights. Upper winds, weather at the origin and traffic mix are only partly controlled.
- Cancelled, diverted and ground-held flights are invisible in this data.
- Weather is read at the actual landing hour, which a delay can shift. Comparing whole days instead gives 1.2 minutes (95% CI 0.9 to 1.5), and that version also counts the clear hours of bad days.
- The intervals treat weeks as independent. With calendar months as the unit, the main one widens to 2.2 to 3.4.

## How it was built

Coding agents wrote the code. My part was the question, the analysis plan, the acceptance criteria and the controls above, which let me trust code I did not type.
