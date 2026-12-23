# CLAUDE.md: portfolio

Public portfolio of Joaquin Ferrer, live at https://joaquin-ferrer-portfolio.vercel.app. Static site, no backend.
Vercel deploys `master` to production on every push and builds a preview for every other branch.

**Audience:** a technical hiring manager in the EU or US, in English. Small-business clients are served by
https://mesura.consulting, so nothing here sells consulting.

## Where things live

- `content/work/*.md`: one file per case study. Frontmatter: `title`, `summary`, `order` (sort), `featured` (main
  cases), `context`, `period`, `role`, `status`, `stack`, `metrics` (max 3), `flow` (steps, `kind: existing` was
  already there, `kind: built` is part of the project), optional `comparison` and `links`, `confidential` (prints the
  client-work note).
- `content/site.json`: name, title, hero copy, links, bio, experience, education. `content/joaquin.png`: the photo.
- `scripts/check-content.mjs`: the public-copy guard. Client names are stored as hashes.
- `.design/` (git-ignored): research reports, captures, hero prototypes and review rounds of the redesign.
- Positioning and verified facts are defined in the private sibling repo `career-os`
  (`cv/professional_summary.md`, `cv/interview_defense.md`). This repo consumes them: change them there first, and
  never copy those files here.

## Rules

- **This repo is public.** No client names, screenshots, internal URLs, table names or people's names, in any file
  or commit message. Employer name yes, end clients as "global automotive brands".
- **Every claim must survive an interview.** Copy can be shortened and reordered. Facts, numbers and authorship
  stay as written: state what teammates built, say when a number is offline or sampled, and keep the Limits
  section. If it has no source in `career-os`, leave it out.
- No signal of a job search (availability, "open to", rates).
- No em-dashes. No "not X, but Y" constructions. No bare lists of tools without context.
- 3D assets are made in-house or carry a free license noted next to the file.

## Design

The site is being rebuilt from zero on the `redesign` branch. The previous design was rejected by the owner (flat,
unreadable, no point of view): it is not a reference, do not recover it from git history.

The bar:

- The first screen stops someone who already saw 50 portfolios today, and in 10 seconds they know what Joaquin does.
- Always readable: body text 17 px or larger, AA contrast, text never fighting the 3D.
- Runs on an ordinary phone: LCP under 2.5 s, 3D lazy-loaded with a good still image as fallback,
  `prefers-reduced-motion` respected.
- Automatic rejection: dark background with one orange accent and grey lists, grids of identical cards, purple
  gradients, glassmorphism, blobs, generic particles, icons in little squares, fade-in on everything, stock 3D
  unrelated to the content, the same template repeated for every case.

## Deterministic Checks

```bash
node scripts/check-content.mjs   # client names, job-search phrases, em-dashes
# none yet for types and build: the new stack is not chosen. Add its typecheck and build here when it lands.
```
