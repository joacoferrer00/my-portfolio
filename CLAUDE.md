# CLAUDE.md: portfolio

Public portfolio of Joaquin Ferrer, live at https://joaquin-ferrer-portfolio.vercel.app. Static Astro site, no
backend. Vercel deploys `master` to production on every push.

**Audience:** a technical hiring manager in the EU or US, in English. Small-business clients are served by
https://mesura.consulting, so nothing here sells consulting.

## Where things live

- `src/content/work/*.md`: one file per case study. Schema in `src/content.config.ts`. `featured` puts it at the
  top of the home page, `order` sorts, `confidential` prints the client-work note.
- `src/pages/index.astro`: hero, work, about. `src/site.ts`: links and meta.
- Positioning and verified facts are defined in the private sibling repo `career-os`
  (`cv/professional_summary.md`). This repo consumes them: change them there first.

## Rules

- **This repo is public.** No client names, screenshots, internal URLs, table names or people's names, in any file
  or commit message. Employer name yes, end clients as "global automotive brands".
- **Every claim must survive an interview.** State what teammates built, say when a number is offline or sampled,
  and keep the Limits section. If it has no source in `career-os`, leave it out.
- No signal of a job search (availability, "open to", rates).
- No em-dashes. No "not X, but Y" constructions. No bare lists of tools without context.

## Design

The 2026-12-23 visual design was rejected by the owner (flat, unreadable, no point of view) and is not a reference.
Keep the content in `src/content/work/` and the facts in `src/pages/index.astro`; layout, components, palette, type and
stack are all open. The bar: memorable at first sight, readable without effort, fast on a phone.

## Deterministic Checks

```bash
npm run check:content   # client names, job-search phrases, em-dashes
npm run check           # types
npm run build
```
