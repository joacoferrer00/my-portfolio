# CLAUDE.md: portfolio

Public portfolio of Joaquin Ferrer, live at https://joaquin-ferrer-portfolio.vercel.app. Static Astro site, no
backend. Vercel deploys `master` to production on every push.

**Audience:** a technical hiring manager in the EU or US, in English. Small-business clients are served by
https://mesura.consulting, so nothing here sells consulting.

## Where things live

- `src/content/work/*.md`: one file per case study. Schema in `src/content.config.ts`. `featured` puts it at the
  top of the home page, `order` sorts, `confidential` prints the client-work note.
- `src/pages/index.astro`: hero, work, about. `src/site.ts`: links and meta.
- `src/components/Flow.astro`: the pipeline line. Grey is what existed before the project, orange is what was built.
- Positioning and verified facts are defined in the private sibling repo `career-os`
  (`cv/professional_summary.md`). This repo consumes them: change them there first.

## Rules

- **This repo is public.** No client names, screenshots, internal URLs, table names or people's names, in any file
  or commit message. Employer name yes, end clients as "global automotive brands".
- **Every claim must survive an interview.** State what teammates built, say when a number is offline or sampled,
  and keep the Limits section. If it has no source in `career-os`, leave it out.
- No signal of a job search (availability, "open to", rates).
- No em-dashes. No "not X, but Y" constructions. No bare lists of tools without context.
- Dark theme only. Palette in `src/styles/global.css`: warm black, bone, one orange accent, metal grey.

## Deterministic Checks

```bash
npm run check:content   # client names, job-search phrases, em-dashes
npm run check           # types
npm run build
```
