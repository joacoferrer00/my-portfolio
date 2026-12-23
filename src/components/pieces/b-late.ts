// Schematic data for the late-arrivals figure (nlp-pipeline-to-service). The volumes are invented and deterministic:
// the drawing shows the mechanism described in content/work/nlp-pipeline-to-service.md, it is not a measurement.
// The only case numbers it uses are the two windows, 7 and 20 days.

/** days shown, oldest on the left, yesterday on the right */
export const DAYS = 46
export const WINDOW_FIRST = 7
export const WINDOW_NOW = 20
/** age, in days, of the two monthly peaks inside the strip */
const PEAKS = [44, 14]

/** how late a comment reached the source: 0 on time, a within the first window, b within the wider one, x after it closed */
export type Kind = '0' | 'a' | 'b' | 'x'
export interface Line {
  kind: Kind
  /** width of the dash, percent of the column */
  w: number
}
export interface Day {
  age: number
  peak: boolean
  lines: Line[]
}

const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const rand = rng(58)
const kindOf = (late: number): Kind => (late === 0 ? '0' : late <= WINDOW_FIRST ? 'a' : late <= WINDOW_NOW ? 'b' : 'x')
const dash = (late: number): Line => ({ kind: kindOf(late), w: 52 + Math.round(rand() * 48) })

const peakLate = [1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 15, 16, 18, 19, 20, 22, 24, 25, 27]

export const days: Day[] = Array.from({ length: DAYS }, (_, i) => {
  const age = DAYS - i
  const peak = PEAKS.includes(age)
  const onTime = peak ? 19 : 6 + Math.floor(rand() * 6)
  // a comment that is L days late only exists in the drawing once L days have passed
  const late = peak ? peakLate.filter((l) => l <= age) : Array.from({ length: Math.floor(rand() * 3.4) }, () => 1 + Math.floor(rand() * 4)).filter((l) => l <= age).sort((a, b) => a - b)
  return { age, peak, lines: [...Array.from({ length: onTime }, () => dash(0)), ...late.map(dash)] }
})

const all = days.flatMap((d) => d.lines)
const n = (...k: Kind[]) => all.filter((l) => k.includes(l.kind)).length

/** The audit of the drawing itself, per window: lines at the source, lines that reached the destination. */
export const audit = {
  source: all.length,
  w1: n('0'),
  w7: n('0', 'a'),
  w20: n('0', 'a', 'b'),
}
