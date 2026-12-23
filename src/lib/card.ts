// Canvas 2D work for the stone: the classified record that sits under the glass, and a rasterised copy of the
// wall so the shader has something to bend. Both are drawn with the same self-hosted fonts as the DOM.
import { tally, type Rec } from '../data/records'
import { COLORS } from './optics'

/** the record is a paper ticket under the stone; its texture covers a square of 2 * CARD_HALF radii */
export const CARD_HALF = 0.68

/** Redaction from its most degraded grade to the plain cut: the record comes into focus by changing font, not by blurring */
export const GRADES = ['"Redaction 100"', '"Redaction 70"', '"Redaction 50"', '"Redaction 35"', '"Redaction 20"', '"Redaction One", Redaction']
const MONO = '"Commit Mono", ui-monospace, Consolas, monospace'

export interface CardState {
  rec: Rec
  /** index into GRADES */
  grade: number
  /** how far the highlighter has travelled over the evidence quote, 0..1 */
  marker: number
  /** how many of topic, sentiment, status have been written, 0..3 */
  meta: number
  /** the first answer for this record came back malformed and is being retried */
  malformed?: boolean
  /** the record needed a second try */
  retried?: boolean
  /** the receipt at the end of the batch, in place of a record */
  sum?: boolean
}

// sizes in hundredths of the dome radius: the smaller the dome, the larger the type has to be relative to it
type Preset = { w: number; pad: number; q: number; lh: number; label: number; tr: number; stack: boolean }
const presets: Record<'wide' | 'mid' | 'small', Preset> = {
  wide: { w: 124, pad: 7.5, q: 9.8, lh: 11.7, label: 3.5, tr: 5.3, stack: false },
  mid: { w: 120, pad: 7, q: 9.2, lh: 11.2, label: 4.3, tr: 0, stack: true },
  small: { w: 124, pad: 6.5, q: 10.6, lh: 12.6, label: 5.7, tr: 0, stack: true },
}
export const presetFor = (radiusPx: number) => (radiusPx >= 236 ? 'wide' : radiusPx >= 180 ? 'mid' : 'small')

interface Line { text: string; from: number; to: number; w: number }

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): Line[] {
  const lines: Line[] = []
  const words = [...text.matchAll(/\S+/g)]
  let start = -1, end = 0
  for (const m of words) {
    const s = m.index!, e = s + m[0].length
    if (start < 0) { start = s; end = e; continue }
    if (ctx.measureText(text.slice(start, e)).width > max) {
      lines.push({ text: text.slice(start, end), from: start, to: end, w: 0 })
      start = s
    }
    end = e
  }
  if (start >= 0) lines.push({ text: text.slice(start, end), from: start, to: end, w: 0 })
  for (const l of lines) l.w = ctx.measureText(l.text).width
  return lines
}

/** Draws the record ticket, centred in the canvas. Returns its half size in dome radii and the height of the rule
 *  under the comment (radii above the ticket centre): that is where the ticket opens when an answer is malformed. */
export function drawCard(cv: HTMLCanvasElement, s: CardState, preset: 'wide' | 'mid' | 'small'): { w: number; h: number; cut: number } {
  const ctx = cv.getContext('2d')!
  const P = presets[preset]
  const pu = cv.width / (CARD_HALF * 200)
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = COLORS.paper
  ctx.fillRect(0, 0, cv.width, cv.height)
  ctx.setTransform(pu, 0, 0, pu, cv.width / 2, cv.height / 2)
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  const ls = (em: number, size: number) => ((ctx as any).letterSpacing = `${(em * size).toFixed(2)}px`)
  const mono = (size: number, bold = false) => { ctx.font = `${bold ? 700 : 400} ${size}px ${MONO}`; ls(0.06, size) }
  const plain = (size: number, italic = false) => { ctx.font = `${italic ? 'italic ' : ''}400 ${size}px Redaction, Georgia, serif`; ls(0, size) }
  const bold = (size: number) => { ctx.font = `700 ${size}px Redaction, Georgia, serif`; ls(-0.02, size) }
  const graded = (size: number) => { ctx.font = `400 ${size}px ${GRADES[s.grade]}, Georgia, serif`; ls(0, size) }
  const plate = (t: string, x: number, y: number, size: number, kind: 'ink' | 'hollow' | 'red') => {
    mono(size, true)
    const w = ctx.measureText(t).width + size * 1.1, h = size * 1.8
    if (kind === 'hollow') { ctx.strokeStyle = COLORS.ink; ctx.lineWidth = size * 0.13; ctx.strokeRect(x + size * 0.07, y - h * 0.72, w, h) }
    else { ctx.fillStyle = kind === 'red' ? COLORS.red : COLORS.ink; ctx.fillRect(x, y - h * 0.72, w, h) }
    ctx.fillStyle = kind === 'hollow' ? COLORS.ink : kind === 'red' ? COLORS.paper : COLORS.yellow
    ctx.fillText(t, x + size * 0.58, y + size * 0.04)
    return w
  }
  const r = s.rec
  const ne = r.status === 'ne'
  const done = s.grade >= GRADES.length - 1
  const inner = P.w - P.pad * 2
  const x0 = -P.w / 2 + P.pad

  if (s.sum) {
    // the receipt: one sentence and what the batch added up to
    const big = P.q * (P.stack ? 1.12 : 1.3), blh = big * 1.04
    bold(big)
    const head = wrap(ctx, 'Every comment leaves with a status.', inner)
    const statH = P.stack ? P.label * 5.4 : 17.5
    const H = P.pad + P.label + 4.6 + head.length * blh + 5.4 + statH + P.pad * 0.8
    let y = -H / 2 + P.pad
    ctx.fillStyle = COLORS.ink
    mono(P.label); y += P.label
    ctx.fillText('DEMO BATCH', x0, y)
    ctx.textAlign = 'right'; ctx.fillText('END', x0 + inner, y); ctx.textAlign = 'left'
    y += 2.3; ctx.fillRect(x0, y, inner, 0.3); y += 2.3
    bold(big)
    for (const l of head) { y += blh; ctx.fillText(l.text, x0, y - blh * 0.24) }
    y += 5.4
    ctx.fillRect(x0, y - 2.2, inner, 0.3)
    const cut = -(y - 2.2) / 100
    const stats: [string, number][] = [['IN', tally.total], ['LABELLED', tally.labelled], ['FLAGGED, KEPT', tally.flagged], ['2ND TRY', tally.retried], ['DROPPED', 0]]
    if (P.stack) {
      const f = P.label
      mono(f, true)
      const line = (from: number, to: number) => stats.slice(from, to).map(([k, v]) => `${v} ${k}`).join('  ·  ')
      if (s.meta >= 1) ctx.fillText(line(0, 2), x0, y + f * 1.7)
      if (s.meta >= 2) ctx.fillText(line(2, 3) + (s.meta >= 3 ? '  ·  ' + line(4, 5) : ''), x0, y + f * 3.9)
    } else {
      const cols = [0, 22, 46, 76, 94].map((c) => x0 + c)
      stats.forEach(([k, v], i) => {
        if (s.meta < [1, 1, 2, 2, 3][i]) return
        mono(3.0); ctx.fillStyle = COLORS.ink
        ctx.fillText(k, cols[i], y + 3.4)
        bold(9.4); ctx.fillText(String(v), cols[i], y + 13.6)
      })
    }
    return { w: P.w / 200, h: H / 200, cut }
  }

  // ---- measure the stack, so the ticket is exactly as tall as its record ----
  let q = P.q, lh = P.lh, lines: Line[] = [], tr: Line[] = []
  const metaH = P.stack ? P.label * 5.6 : 18.6
  let H = 0
  for (let scale = 1, pass = 0; pass < 4; pass++, scale *= 0.93) {
    q = P.q * scale; lh = P.lh * scale
    plain(q)
    lines = ne ? [] : wrap(ctx, r.text, inner)
    tr = []
    if (!ne && r.en && P.tr) { plain(P.tr, true); tr = wrap(ctx, r.en, inner) }
    const body = ne ? 15 : lines.length * lh + (tr.length ? 2.2 + tr.length * P.tr * 1.32 : 0)
    H = P.pad + P.label + 4.6 + body + 4.2 + metaH + P.pad * 0.8
    if (H <= 100) break
  }
  let y = -H / 2 + P.pad

  // header: which comment, which language
  ctx.fillStyle = COLORS.ink
  mono(P.label)
  y += P.label
  ctx.fillText(`COMMENT ${r.id}`, x0, y)
  const lang = r.lang.toUpperCase() + (r.en ? (P.tr ? ', TRANSLATED BELOW' : ' → EN') : '')
  ctx.textAlign = 'right'; ctx.fillText(ne ? 'NO LANGUAGE' : lang, x0 + inner, y); ctx.textAlign = 'left'
  y += 2.3
  ctx.fillRect(x0, y, inner, 0.3)
  y += 2.3

  if (ne) {
    mono(P.stack ? P.q * 1.05 : 8.2)
    y += 10.4
    ctx.fillText(r.text, x0, y)
    y += 4.6 + 4.2
    ctx.fillRect(x0, y - 2.4, inner, 0.3)
    const f = P.stack ? P.label : 3.6
    if (s.meta >= 1) plate('NOT ELIGIBLE', x0, y + f * 2.2, f, 'hollow')
    if (s.meta >= 2) {
      const g = P.stack ? P.label * 1.02 : 4.8
      plain(g, true); ctx.fillStyle = COLORS.ink
      const ty = y + f * 2.2 + g * 2.4
      const note = wrap(ctx, 'Flagged and kept, never sent to a model.', inner)
      note.forEach((l, i) => ctx.fillText(l.text, x0, ty + i * g * 1.3))
    }
    return { w: P.w / 200, h: H / 200, cut: -(y - 2.4) / 100 }
  }

  // the comment, with the evidence under the highlighter
  const ev = r.evidence ? r.text.indexOf(r.evidence) : -1
  const evEnd = ev + (r.evidence?.length ?? 0)
  const markTotal = lines.reduce((a, l) => a + Math.max(0, Math.min(l.to, evEnd) - Math.max(l.from, ev)), 0)
  let marked = 0
  for (const l of lines) {
    y += lh
    const by = y - lh * 0.26
    const a = Math.max(l.from, ev), b = Math.min(l.to, evEnd)
    if (ev >= 0 && b > a && s.marker > 0) {
      const share = (b - a) / markTotal
      const part = Math.max(0, Math.min(1, (s.marker - marked) / share))
      marked += share
      plain(q)
      const mx = x0 + ctx.measureText(l.text.slice(0, a - l.from)).width
      const mw = ctx.measureText(l.text.slice(a - l.from, b - l.from)).width
      ctx.fillStyle = COLORS.yellow
      ctx.fillRect(mx - q * 0.1, by - q * 0.82, (mw + q * 0.2) * part, q * 1.12)
    }
    ctx.fillStyle = COLORS.ink
    graded(q)
    // each grade has its own widths: hold the line to the measure the plain cut will use
    const gw = ctx.measureText(l.text).width
    ctx.save(); ctx.translate(x0, by); ctx.scale(l.w / gw, 1); ctx.fillText(l.text, 0, 0); ctx.restore()
  }
  if (tr.length) {
    y += 2.2
    plain(P.tr, true)
    ctx.fillStyle = COLORS.ink
    for (const l of tr) { y += P.tr * 1.32; if (done) ctx.fillText(l.text, x0, y - P.tr * 0.3) }
  }
  y += 4.2
  ctx.fillStyle = COLORS.ink
  ctx.fillRect(x0, y - 1.6, inner, 0.3)

  const cut = -(y - 1.6) / 100

  if (s.malformed) {
    // the lower half of the ticket: no labels yet, the answer did not parse
    const f = P.stack ? P.label : 3.6
    plate('ANSWER MALFORMED', x0, y + f * 2.4, f, 'red')
    mono(P.stack ? P.label * 0.84 : 2.9); ctx.fillStyle = COLORS.ink
    ctx.fillText(P.stack ? 'CUT IN HALF, RETRIED' : 'CHUNK CUT IN HALF, EACH HALF RETRIED', x0, y + f * 2.4 + f * 2.5)
    return { w: P.w / 200, h: H / 200, cut }
  }

  const swatch = (x: number, yy: number, f: number) => {
    const note = s.retried ? '2ND TRY' : 'EVIDENCE'
    ctx.fillStyle = s.retried ? COLORS.red : COLORS.yellow
    ctx.fillRect(x, yy - f * 0.82, f * 1.25, f * 1.0)
    if (!s.retried) { ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 0.18; ctx.strokeRect(x, yy - f * 0.82, f * 1.25, f * 1.0) }
    mono(f); ctx.fillStyle = COLORS.ink
    ctx.fillText(note, x + f * 1.9, yy)
  }
  if (P.stack) {
    // phone and tablet: two lines under the comment
    const f = P.label
    if (s.meta >= 1) {
      mono(f, true); ctx.fillStyle = COLORS.ink
      ctx.fillText(`${r.topic}${s.meta >= 2 ? '  ·  ' + r.sentiment : ''}`.toUpperCase(), x0, y + f * 1.9)
    }
    if (s.meta >= 3) {
      const w = plate('OK', x0, y + f * 4.3, f, 'ink')
      swatch(x0 + w + f * 1.3, y + f * 4.3, f * 0.92)
    }
    return { w: P.w / 200, h: H / 200, cut }
  }
  // desktop: four columns under the comment. The last one says what the highlighter means.
  const cols = [x0, x0 + 49, x0 + 74, x0 + 90]
  const heads = ['TOPIC', 'SENTIMENT', 'STATUS', s.retried ? 'TRIES' : 'EVIDENCE']
  y += 3.9
  for (let i = 0; i < 3 && i < s.meta; i++) {
    mono(3.0); ctx.fillStyle = COLORS.ink
    ctx.fillText(heads[i], cols[i], y)
    if (i < 2) { mono(4.0, true); ctx.fillText((i === 0 ? r.topic! : r.sentiment!).toUpperCase(), cols[i], y + 7.8) }
    else plate('OK', cols[i], y + 7.9, 4.0, 'ink')
  }
  if (s.meta >= 3) {
    mono(3.0); ctx.fillStyle = COLORS.ink
    ctx.fillText(heads[3], cols[3], y)
    if (s.retried) {
      ctx.fillStyle = COLORS.red; ctx.fillRect(cols[3], y + 4.3, 3.9, 3.9)
      mono(4.0, true); ctx.fillStyle = COLORS.ink; ctx.fillText('2ND', cols[3] + 5.6, y + 7.8)
    } else {
      ctx.fillStyle = COLORS.yellow; ctx.fillRect(cols[3], y + 3.3, 16.6, 6.0)
      mono(4.0, true); ctx.fillStyle = COLORS.ink; ctx.fillText('QUOTE', cols[3] + 1.1, y + 7.8)
    }
  }
  return { w: P.w / 200, h: H / 200, cut }
}

/** Copies the wall into a canvas: red = raw export text, green = typeset text and rules, blue = status plates.
 *  The pinned column heads go in a strip above the rows, so one texture serves both. */
export function rasteriseWall(wall: HTMLElement, head: HTMLElement, scale: number): { canvas: HTMLCanvasElement; headShare: number } {
  const box = wall.getBoundingClientRect()
  const hb = head.getBoundingClientRect()
  const strip = Math.ceil(hb.height)
  const cv = document.createElement('canvas')
  cv.width = Math.ceil(box.width * scale)
  cv.height = Math.ceil((box.height + strip) * scale)
  const ctx = cv.getContext('2d')!
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, cv.width, cv.height)
  ctx.textBaseline = 'alphabetic'
  ctx.globalCompositeOperation = 'lighter'
  const range = document.createRange()

  const text = (node: Text, color: string, clip?: DOMRect) => {
    const el = node.parentElement!
    range.selectNodeContents(node)
    const r = range.getBoundingClientRect()
    if (!r.width) return
    const cs = getComputedStyle(el)
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
    ;(ctx as any).letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing
    const m = ctx.measureText('x')
    const base = r.top + (r.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent
    ctx.save()
    if (clip) { ctx.beginPath(); ctx.rect(clip.left, clip.top, clip.width, clip.height); ctx.clip() }
    ctx.fillStyle = color
    ctx.fillText(cs.textTransform === 'uppercase' ? node.data.toUpperCase() : node.data, r.left, base)
    ctx.restore()
  }
  const texts = (el: Element, color: string, clip?: DOMRect) => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    let n: Node | null
    while ((n = w.nextNode())) text(n as Text, color, clip)
  }
  const G = '#00ff00'

  ctx.setTransform(scale, 0, 0, scale, -hb.left * scale, -hb.top * scale)
  texts(head, G)
  ctx.fillStyle = '#008000'
  ctx.fillRect(hb.left, hb.bottom - 1, hb.width, 1)
  ctx.setTransform(scale, 0, 0, scale, -box.left * scale, (strip - box.top) * scale)
  for (const el of wall.querySelectorAll<HTMLElement>('.wall-end p')) texts(el, G)
  for (const row of wall.querySelectorAll<HTMLElement>('.row')) {
    const rr = row.getBoundingClientRect()
    if (!rr.height) continue
    const raw = row.querySelector('.raw')!
    ctx.save(); ctx.beginPath(); ctx.rect(rr.left, rr.top, rr.width, rr.height); ctx.clip()
    texts(raw, '#ff0000')
    ctx.restore()
    // a line of the next batch is raw for good: no rule under it
    if (row.classList.contains('next') && !row.classList.contains('is-clean')) continue
    ctx.fillStyle = '#008000'
    ctx.fillRect(rr.left, rr.bottom - 1, rr.width, 1)
    for (const el of row.querySelectorAll<HTMLElement>('.clean > span')) {
      const r = el.getBoundingClientRect()
      if (!r.width) continue
      if (el.classList.contains('st')) {
        const b = el.querySelector('b')!
        const br = b.getBoundingClientRect()
        if (el.classList.contains('ne')) {
          ctx.strokeStyle = G; ctx.lineWidth = 1.5
          ctx.strokeRect(br.left + 0.75, br.top + 0.75, br.width - 1.5, br.height - 1.5)
          texts(b, G)
        } else {
          ctx.fillStyle = '#0000ff'
          ctx.fillRect(br.left, br.top, br.width, br.height)
          ctx.globalCompositeOperation = 'source-over'
          texts(b, '#000')
          ctx.globalCompositeOperation = 'lighter'
        }
        const note = el.querySelector('i')
        if (note && note.getBoundingClientRect().width) texts(note, G)
      } else {
        texts(el, G, r)
        for (const u of el.querySelectorAll('u')) {
          const ur = u.getBoundingClientRect()
          const size = parseFloat(getComputedStyle(u).fontSize)
          ctx.save(); ctx.beginPath(); ctx.rect(r.left, r.top, r.width, r.height); ctx.clip()
          ctx.fillStyle = G
          ctx.fillRect(ur.left, ur.top + ur.height / 2 + size * 0.5, ur.width, 1.5)
          ctx.restore()
        }
      }
    }
  }
  return { canvas: cv, headShare: strip / (box.height + strip) }
}
