---
title: "Dealer network data and Google reviews"
summary: "Dealer locations scraped from brand websites into one clean table and matched to Google Places, plus a review analysis comparing a dealer group with its competitors."
order: 6
context: "Customer-experience analytics for global automotive brands"
period: "Sep to Dec 2026"
role: "Contributor, with about a third of the commits. I built the path from scrape to database, the Google Places matching and the report builder. A teammate built the scraping framework and most brand scrapers."
status: "Report built. Dealer data loaded to a QA database."
stack: ["Python", "Playwright", "PostgreSQL", "PostGIS", "Google Places API", "Pydantic"]
metrics: [{"value": "27,000 reviews", "label": "from 474 locations in the comparison report"}, {"value": "89%", "label": "of 1,781 dealers matched to a Google listing"}]
flow: [{"label": "Brand dealer locators", "kind": "existing"}, {"label": "One schema for every brand", "kind": "built"}, {"label": "Assign geography by polygon", "kind": "built"}, {"label": "Incremental sync to Postgres", "kind": "built"}, {"label": "Match with Google Places", "kind": "built"}, {"label": "Report with automated checks", "kind": "built"}]
confidential: true
---

## The problem

Every brand publishes its dealers in a different locator, with different fields. A map product needed one table it could refresh, and a dealer group wanted to see how its Google reviews compared with its competitors.

## Decisions

- **An empty match beats a wrong one.** With a loose location hint, 23 branches of one group all matched the same head office. I restricted each search to the dealer's own coordinates and widened it, up to 5 km, only when nothing came back.
- **Geography comes from polygons.** Regional locators return dealers from across the border, so a row is only accepted inside its own country.
- **Paid calls only where data is missing.** Stored answers are reused, and a dry run prints the cost first.
- **Quotes are verified.** The report build fails if a quote is missing from the classified reviews or a reviewer's name appears.

## Limits

Review text came from public pages, for a one-off analysis. For a recurring product I would use a licensed source.
