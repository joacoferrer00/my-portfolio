// Demo data for the split-and-retry figure (llm-classification-api). The comments are the invented ones the hero
// already uses (src/data/records.ts). The calls and their outcomes are an illustration of the mechanism described
// in content/work/llm-classification-api.md, with a failure forced on purpose. Nothing here is a measurement.
import { batch, type Rec } from '../../data/records'

export interface Item {
  /** position inside the chunk, 1 to 8. 0 for the text that never reaches the model */
  n: number
  rec: Rec
  result: 'ok' | 'ne' | 'failed'
  /** the try at which this item gets its status: 0 is the filter, before any call */
  at: number
}

export interface Call {
  /** 1 to 4 */
  try: number
  /** first and last chunk position covered by the call */
  from: number
  to: number
  outcome: 'ok' | 'rejected' | 'failed'
  reason?: string
  detail?: string
}

const pick = (i: number) => batch[i]

export const filtered: Item = { n: 0, rec: pick(3), result: 'ne', at: 0 }

const sent = [0, 1, 2, 4, 5, 6, 8, 9].map(pick)
const at = [2, 2, 2, 2, 4, 4, 3, 3]
export const chunk: Item[] = sent.map((rec, i) => ({ n: i + 1, rec, result: i === 5 ? 'failed' : 'ok', at: at[i] }))

export const calls: Call[] = [
  { try: 1, from: 1, to: 8, outcome: 'rejected', reason: 'Incomplete', detail: '7 answers for 8 texts' },
  { try: 2, from: 1, to: 4, outcome: 'ok' },
  { try: 2, from: 5, to: 8, outcome: 'rejected', reason: 'Misnumbered', detail: 'numbered 5, 6, 6, 8' },
  { try: 3, from: 5, to: 6, outcome: 'rejected', reason: 'Malformed' },
  { try: 3, from: 7, to: 8, outcome: 'ok' },
  { try: 4, from: 5, to: 5, outcome: 'ok' },
  { try: 4, from: 6, to: 6, outcome: 'failed', reason: 'Malformed' },
]

export const tries = [
  { n: 1, size: 'chunk of 8', say: 'Eight texts go in one call. The answer has 7 results for 8 texts: rejected, and the chunk is cut in half.' },
  { n: 2, size: 'halves of 4', say: 'Texts 1 to 4 come back ok. The answer for 5 to 8 is misnumbered: rejected, and cut in half again.' },
  { n: 3, size: 'halves of 2', say: 'Texts 7 and 8 come back ok. The answer for 5 and 6 is malformed: rejected, and cut in half again.' },
  { n: 4, size: 'single texts', say: 'Text 5 comes back ok. Text 6 gets a malformed answer again and comes back as failed.' },
]

/** What the lens covers after each step of the replay: [first, last] chunk position. Step 0 is the filter. */
export const lensSpans: [number, number][] = [[1, 8], [1, 8], [5, 8], [5, 6], [6, 6]]

export const sayFilter = 'Nine texts arrive in one request. One has no usable text: not eligible, and no model call is spent on it.'
export const sayEnd = 'Demo batch, 9 invented texts, 7 calls: 7 ok, 1 not eligible, 1 failed.'

/** Split a comment around its evidence quote. */
export const parts = (r: Rec): [string, string, string] => {
  if (!r.evidence) return [r.text, '', '']
  const i = r.text.indexOf(r.evidence)
  return i < 0 ? [r.text, '', ''] : [r.text.slice(0, i), r.evidence, r.text.slice(i + r.evidence.length)]
}
