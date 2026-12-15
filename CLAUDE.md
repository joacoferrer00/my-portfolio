# CLAUDE.md: Portfolio Project Context

## Project
Personal portfolio website for Joaquín Ferrer. Static site, no backend. Single scrollable page.

## Cross-repo positioning source
The professional positioning shown on this site is **consumed**, not defined here. The source of truth lives in the sibling repo `career-os` (`personal/career-os`): `career-os/CLAUDE.md` and `career-os/cv/professional_summary.md` define who Joaquín is professionally (Analytics Engineer that builds data + AI systems, the real stack tiers, the three operating CV profiles AE / BI / DA+, experience, target roles). When this site's positioning, stack, or role framing changes, reconcile against `career-os` first. This repo (`my_portfolio`) is the public, consumer side; `career-os` is private and authoritative.

## Owner
- **Name:** Joaquín Ferrer
- **Role:** Analytics Engineer that builds data + AI systems. Industrial Engineering background, currently Analytics Engineer, Data + AI at BiMetriks (remote, client ROAR: LLM classification and data platform for automotive OEMs) and co-founder of Mesura. The framing is that he IS an Analytics Engineer, not "transitioning" to one.
- **Stack:** Microsoft Fabric, PySpark, Delta Lake, Medallion architecture, Power BI (DAX, semantic models, Direct Lake), Python, SQL, REST APIs, LLM integration (Gemini, Claude), Streamlit, Pydantic, OAuth2 / Microsoft Graph API
- **GitHub:** joacoferrer00

## Tech Stack
- **Framework:** React (via Vite)
- **Styling:** Tailwind CSS
- **Build tool:** Vite
- **Deployment:** Vercel, live. Auto-deploys on every push to `master`.

## Current State
All phases complete. Site is live at https://joaquin-ferrer-portfolio.vercel.app
Deployed on Vercel, auto-deploys on every push to master.

## Visual Rules
- **Theme:** Dark background always. No light mode. Ever.
- **Color palette:**
  - Primary greens: `#3A7A5A` (primary), `#2F6B4F` (dark), `#2A5E45` (darker)
  - Backgrounds: `#0f1117` (page), `#1a1d27` (surface), `#222533` (surface 2)
  - Borders: `#2a2d3a`
  - Text: `#e2e8f0` (primary), `#94a3b8` (muted), `#64748b` (faint)
- **Animations:** Subtle and purposeful only. Hover states, smooth transitions, scroll reveals are fine. Never decorative.
- **Aesthetic:** Clean, professional, minimal. No gradients, no loud effects.

## Professional Positioning
Positioned as an **Analytics Engineer that builds data + AI systems**, not a generic data analyst, not an ML Engineer. Claude-Code-native builder: ships production systems end-to-end.

**Key message:** "I build systems that make data useful, scalable, and automated: data engineering, BI, and LLM integration end-to-end."

**Core differentiators:**
- Automation focus: reducing manual work, building repeatable production systems
- End-to-end thinking: ingestion → transformation → visualization, plus AI/LLM integration into analytics workflows
- AI-systems dimension: LLM integration (Gemini, Claude) in production pipelines, not toy demos
- Business value: technical solutions tied to measurable outcomes
- Modern data stack: Microsoft Fabric, PySpark, Delta Lake, Medallion architecture, Power BI, Python, SQL

**Target roles:** Analytics Engineer (with AI), Data Engineer, BI Engineer (technical), modern-data-stack platform roles with engineering + business mix. Remote contractor, Europe-focused, targeting mid-2026.

For the full positioning, the three operating CV profiles (AE / BI / DA+), real stack tiers, and target-role detail, the source of truth is the `career-os` repo (see cross-link below). Do not redefine positioning here; mirror it from there.

## Tone & Writing Rules
- Professional, direct, confident, no buzzwords
- Never use "passionate about data" or similar generic phrases
- Do not overuse "AI" as a buzzword
- Every tool mentioned must have context, no bare lists

## Site Sections (in order)
1. **Hero**: Name, title, tagline, profile photo, CTA buttons, social links
2. **About**: Bio + "How I think" principles (merged into one section)
3. **Projects**: Two tiers: featured full cards (2-col) + secondary compact list
4. **Skills**: Grouped: Data Engineering → SQL → Python → BI → Tools
5. **Contact**: Link cards (LinkedIn, GitHub, Kaggle, Email)

## Key Interactions (already built)
- Clicking a project card toggles expand/collapse, only one open at a time
- Expanded detail panel: green background, crack animation from center
- Navbar links highlight green for active section; "Joaquín Ferrer" scrolls to hero
- Smooth scroll: custom RAF easing, 700ms

## Important Links
- **CV:** https://drive.google.com/file/d/1iH_FYZtkNhHINkNI65pICpwkOV25cLqi/view
- **Kaggle:** https://www.kaggle.com/joaqunferrer
- **LinkedIn:** https://linkedin.com/in/joaquínferrer

## Content Source
Content lives in `/content`: read these before modifying any UI:
- `content/about.md`
- `content/skills.md`
- `content/projects/*.md`

Note: actual rendered content lives in `src/data/projects.js` and `src/data/skills.js`: the markdown files are the source of truth but the JS data files are what the UI reads.

## Commit Rules
- **NEVER add Claude as co-author in commits.** No `Co-Authored-By` lines. Ever.
- Commit messages should be concise and in English.

## Project Structure
```
src/
  components/
    Navbar.jsx       ← fixed nav, active section tracking, smooth scroll
    ProjectCard.jsx  ← full card + minimal variant (minimal prop)
  sections/
    Hero.jsx
    About.jsx        ← includes "How I think" principles at bottom
    Projects.jsx     ← two-tier layout (featured + secondary)
    Skills.jsx
    Contact.jsx
  data/
    projects.js      ← 11 projects, source of truth for UI
    skills.js        ← skill groups, ordered by Analytics Engineer priority
  assets/
    cv.png           ← profile photo (used in Hero, circular)
content/
  about.md
  skills.md
  projects/*.md
```
