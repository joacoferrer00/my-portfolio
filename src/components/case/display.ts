// Display copy of the case pages that is cut or lifted from the case file. Nothing here states a new fact:
// every entry names the text of content/work/<slug>.md it depends on, and the build throws when that text is gone.
import type { Work } from '../../lib/work'

const text = (entry: Work) => `${entry.data.summary} ${entry.data.role} ${entry.body ?? ''}`.replace(/\*\*/g, '').replace(/\s+/g, ' ')
const need = (entry: Work, phrase: string, what: string) => {
  if (!text(entry).toLowerCase().includes(phrase.toLowerCase())) throw new Error(`${entry.id}: ${what} needs "${phrase}" in the case file`)
}

/* The summary, cut. Empty on purpose: a cut that changes what a system is said to do goes to content/ first. */
const SUMMARY_CUT: Record<string, { cut: string; keep: string; backedBy: string }> = {
}
export function summaryOf(entry: Work): string {
  const c = SUMMARY_CUT[entry.id]
  if (!c) return entry.data.summary
  need(entry, c.cut, 'the summary cut')
  need(entry, c.backedBy, 'the summary cut')
  return entry.data.summary.replace(c.cut, c.keep)
}

/* A metric caption that carries a condition written further down the same file. */
const CAPTIONS: Record<string, { value: string; label: string; backedBy: string[] }> = {
  'llm-classification-api': {
    value: '0 of 1,000',
    label: 'items failed in the largest test batch. Failed means no valid answer came back. Label quality has no evaluation on this service yet.',
    backedBy: ['items failed in the largest test batch', 'Each item comes back as ok, not eligible or failed', 'The service also needs its own quality evaluation'],
  },
  'ingestion-rebuild': {
    value: 'Identical data',
    label: 'to the original logic on a full live month. The only differences were the run timestamp and the order of rows and columns.',
    backedBy: ['to the original logic on a full live month', 'The only differences were the run timestamp and the order of rows and columns.'],
  },
}
export function metricsOf(entry: Work): Work['data']['metrics'] {
  const c = CAPTIONS[entry.id]
  if (!c) return entry.data.metrics
  if (!entry.data.metrics.some((m) => m.value === c.value)) throw new Error(`${entry.id}: no metric "${c.value}" to caption`)
  for (const p of c.backedBy) if (!`${text(entry)} ${entry.data.metrics.map((m) => m.label).join(' ')}`.includes(p)) throw new Error(`${entry.id}: the caption needs "${p}" in the case file`)
  return entry.data.metrics.map((m) => (m.value === c.value ? { ...m, label: c.label } : m))
}

/* One number per section, lifted into the margin. `value` must be printed in that section, letter for letter. */
export interface Pull { value: string; label: string; at: 'start' | 'center' | 'end' }
const PULLS: Record<string, Record<string, { value: string; label: string }>> = {
  'power-bi-to-custom-reports': {
    'Proving the numbers match': { value: 'One year', label: 'was loaded twice in the original. Fixed, logged as a numbered deviation, and compared against the intended result.' },
  },
  'llm-vs-fine-tuned-classifier': {
    'Why I trust the gap': { value: '0.48 to 0.78', label: 'the same gain under a lenient score that groups neighbouring labels.' },
    'What I learned': { value: '25 comments', label: 'per call returned malformed JSON and used about twice the output tokens. At 12 it settled.' },
  },
  'llm-classification-api': {
    'Handling bad model answers': { value: '37 minutes', label: 'for one run under the earlier design, which fell back to one call per item.' },
  },
  'nlp-pipeline-to-service': {
    Decisions: { value: '7 to 20 days', label: 'the look-back window, widened because monthly peak days kept receiving data for weeks.' },
  },
  'pipeline-orchestration': {
    Decisions: { value: '90%', label: 'of the rows already held. A read that returns less stops the load.' },
  },
  'dealer-map-and-reviews': {
    Decisions: { value: '23 branches', label: 'of one group all matched the same head office while the location hint was loose.' },
  },
  'ingestion-rebuild': {
    Decisions: { value: '25 minutes', label: 'is about what a full reload took. It grows each month, so it will need a cut-off.' },
  },
  'synthetic-monitoring': {
    Decisions: { value: 'Thousands', label: 'of individual downloads were over the limit while the averages by size looked fine.' },
  },
  'review-insights': {
    Decisions: { value: 'Two to three minutes', label: 'per run, at low volume. A CI job was enough: no queue and no server yet.' },
  },
  headwind: {
    'What I found': { value: 'About 0.30', label: 'correlation between the two scores across 20 airports. With so few points that is inconclusive.' },
    Decisions: { value: '13M', label: 'rows left of 117M before the weather join, keeping only flights that touch a hub.' },
  },
}
export function pullOf(entry: Work, title: string, sectionText: string): Pull | undefined {
  const p = PULLS[entry.id]?.[title]
  if (!p) return undefined
  const i = sectionText.toLowerCase().indexOf(p.value.toLowerCase())
  if (i < 0) throw new Error(`${entry.id}: the margin figure "${p.value}" is not printed in "${title}"`)
  const where = i / sectionText.length
  return { ...p, at: where < 0.34 ? 'start' : where < 0.67 ? 'center' : 'end' }
}
export const pullTitles = (id: string) => Object.keys(PULLS[id] ?? {})

/* A note under one step of the flow, when the role says part of that step is somebody else's. Key = step number. */
const STEP_NOTES: Record<string, Record<number, { note: string; backedBy: string }>> = {
  'review-insights': { 1: { note: 'The website that hosts it is a partner’s work', backedBy: 'A partner built the website that hosts the form.' } },
}
export function stepNotesOf(entry: Work): Record<number, string> {
  const out: Record<number, string> = {}
  for (const [n, s] of Object.entries(STEP_NOTES[entry.id] ?? {})) {
    need(entry, s.backedBy, 'the step note')
    out[Number(n)] = s.note
  }
  return out
}
