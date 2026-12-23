// How a case page is derived from its data: header arrangement, whose work is whose, and the body cut into sections.
import type { Work } from '../../lib/work'
import { pullOf, pullTitles, type Pull } from './display'

export type Head = 'wall' | 'poster' | 'split' | 'resolve' | 'open'

/** The header arrangement. Neighbours in the running order never share one.
    open: there is something public to visit. wall / poster: featured. split / resolve: the rest. */
export function headOf({ data: d }: Work): Head {
  const odd = d.order % 2 === 1
  if (d.links?.length) return 'open'
  if (d.featured) return odd ? 'wall' : 'poster'
  if (!d.confidential) return 'split'
  return odd ? 'split' : 'resolve'
}

/** The role, cut at sentence ends: what he built, the share of commits or code as a side note, and what was
    somebody else's. The words are untouched. When the role only gives a share, the lead is the list of bold items
    under "What I built" in the same file. */
export function roleOf(entry: Work) {
  const all = entry.data.role.split(/(?<=\.)\s+(?=[A-Z])/)
  const others = (s: string) => !/^I /.test(s) && /teammate|partner|already existed/i.test(s)
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
  const lead: string[] = []
  let share = ''
  let title = ''
  for (const s of all.filter((x) => !others(x))) {
    if (!/of the (commits|code)/.test(s)) { lead.push(s); continue }
    const built = s.match(/^(I .+?): (.+)$/) // "I built x, y and z: about 86% of the code."
    if (built) { lead.push(`${built[1]}.`); share = cap(built[2]) } else { share = s; title = s }
  }
  if (!lead.length && title) {
    const made = (entry.body ?? '').replace(/\r/g, '').match(/^## What I built\n([\s\S]*?)(?=^## |$(?![\s\S]))/m)?.[1].match(/\*\*(.+?)\*\*/g)
    if (made?.length) lead.push(`I built ${sentence(made.map((m) => m.replace(/\*\*/g, '').replace(/\.$/, '')).map((m) => m[0].toLowerCase() + m.slice(1)))}.`)
    else { const [who, part] = title.split(/, with /); lead.push(`${who}.`); share = cap(part) }
  }
  return { mine: lead.join(' '), share, others: all.filter(others).join(' ') }
}

/** "Python, dbt and SQL" */
export const sentence = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

/** How a section closes the page. limits: what it cannot do (yellow). worse: what broke or regressed (ink).
    open: what is still unsolved (paper, red rule). A new heading of that kind must be added here. */
export type Kind = 'read' | 'limits' | 'worse' | 'open'
const KINDS: [Kind, RegExp][] = [
  ['limits', /^(limits|trade-offs)$/i],
  ['worse', /^(what got worse|what went wrong)$/i],
  ['open', /^(what stayed open|what i would change)$/i],
]
export interface Section { title: string; html: string; text: string; kind: Kind; pull?: Pull }

/** The rendered body, one section per h2. Nothing may sit before the first h2: it would be dropped, so it throws. */
export function sectionsOf(entry: Work): Section[] {
  const html = entry.rendered?.html ?? ''
  const [before, ...parts] = html.split(/<h2[^>]*>/)
  if (before.trim() || !parts.length) throw new Error(`${entry.id}: the body must start with a "## " heading`)
  const out = parts.map((p) => {
    const [head, ...rest] = p.split('</h2>')
    const title = head.trim()
    const body = rest.join('</h2>')
    const text = body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    return { title, html: body, text, kind: KINDS.find(([, re]) => re.test(title))?.[0] ?? 'read', pull: pullOf(entry, title, text) }
  })
  for (const t of pullTitles(entry.id)) if (!out.some((s) => s.title === t)) throw new Error(`${entry.id}: no section "${t}" for its margin figure`)
  return out
}

/** Where the flow goes. A case with a figure keeps it in the margin of the text. The rest take turns, so three
    cases opened in a row put it in three places: under the title, between the facts and the text, in the margin. */
export type FlowPlace = 'lead' | 'strip' | 'margin'
export const flowOf = (entry: Work, hasPiece: boolean): FlowPlace => (hasPiece ? 'margin' : (['strip', 'margin', 'lead'] as const)[entry.data.order % 3])

const plain = (entry: Work) => (entry.body ?? '').replace(/\r/g, '').replace(/^## .*$/gm, '').replace(/[*#]/g, '').replace(/^- /gm, '').split(/\n+/).filter(Boolean)

/** The case before anyone has read it: its own copy as one export, cut every 150 characters. Texture, aria-hidden. */
export function rawLines(entry: Work, n: number): string[] {
  const row = plain(entry).map((t, i) => `${entry.data.order}0${i + 1};"${t}";;NULL;\\r\\n`).join('')
  const file = row.repeat(Math.ceil((n * 150) / row.length) + 1)
  return Array.from({ length: n }, (_, i) => file.slice(i * 150, (i + 1) * 150))
}

/** The first line of the body, the one the resolve header brings into focus. */
export const firstLine = (entry: Work) => plain(entry)[0]
