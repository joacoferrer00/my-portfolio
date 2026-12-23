// How a case page is derived from its data: header arrangement, whose work is whose, and the body cut into sections.
import type { Work } from '../../lib/work'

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

/** The role, cut at sentence ends: what he did, and what was somebody else's. The words are untouched. */
export function roleOf(role: string) {
  const all = role.split(/(?<=\.)\s+(?=[A-Z])/)
  const others = (s: string) => !/^I /.test(s) && /teammate|partner|already existed/i.test(s)
  return { mine: all.filter((s) => !others(s)).join(' '), others: all.filter(others).join(' ') }
}

/** "Python, dbt and SQL" */
export const sentence = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

const HONEST = /^(limits|trade-offs|what i would change|what stayed open|what got worse|what went wrong)$/i
export interface Section { title: string; html: string; honest: boolean }

/** The rendered body, one section per h2. Nothing may sit before the first h2: it would be dropped, so it throws. */
export function sectionsOf(entry: Work): Section[] {
  const html = entry.rendered?.html ?? ''
  const [before, ...parts] = html.split(/<h2[^>]*>/)
  if (before.trim() || !parts.length) throw new Error(`${entry.id}: the body must start with a "## " heading`)
  return parts.map((p) => {
    const [title, ...rest] = p.split('</h2>')
    return { title: title.trim(), html: rest.join('</h2>'), honest: HONEST.test(title.trim()) }
  })
}

const plain = (entry: Work) => (entry.body ?? '').replace(/\r/g, '').replace(/^## .*$/gm, '').replace(/[*#]/g, '').replace(/^- /gm, '').split(/\n+/).filter(Boolean)

/** The case before anyone has read it: its own copy as one export, cut every 150 characters. Texture, aria-hidden. */
export function rawLines(entry: Work, n: number): string[] {
  const row = plain(entry).map((t, i) => `${entry.data.order}0${i + 1};"${t}";;NULL;\\r\\n`).join('')
  const file = row.repeat(Math.ceil((n * 150) / row.length) + 1)
  return Array.from({ length: n }, (_, i) => file.slice(i * 150, (i + 1) * 150))
}

/** The first line of the body, the one the resolve header brings into focus. */
export const firstLine = (entry: Work) => plain(entry)[0]
