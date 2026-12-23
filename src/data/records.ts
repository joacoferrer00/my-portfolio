// Every comment here was written for this site. None comes from a survey, a client or a real person.
// The scenes are car dealership service and sales visits, in seven languages, with the kinds of mess a
// real export carries: broken encoding, HTML debris, empty answers, shouting, duplicates, lost line breaks.

export type Status = 'ok' | 'ne' | 'retry'

export interface Rec {
  id: string
  lang: string
  /** the comment as the customer wrote it */
  text: string
  /** English translation, only when the comment is in another language */
  en?: string
  topic?: string
  sentiment?: 'Positive' | 'Negative' | 'Neutral'
  /** the part of the comment that supports the label: must be a substring of `text` */
  evidence?: string
  status: Status
  /** why a comment is not eligible */
  why?: string
}

const list: Omit<Rec, 'id'>[] = [
  { lang: 'de', text: 'Drei Wochen habe ich auf ein Ersatzteil gewartet.', en: 'I waited three weeks for a spare part.', topic: 'Wait time', sentiment: 'Negative', evidence: 'Drei Wochen', status: 'ok' },
  { lang: 'es', text: 'Dos visitas al taller y el coche sigue con el mismo ruido.', en: 'Two visits to the workshop and the car still makes the same noise.', topic: 'Repair quality', sentiment: 'Negative', evidence: 'sigue con el mismo ruido', status: 'ok' },
  { lang: 'fr', text: "Très bon accueil, on m'a tout expliqué avant de commencer.", en: 'Very warm welcome, everything was explained to me before they started.', topic: 'Staff', sentiment: 'Positive', evidence: "on m'a tout expliqué", status: 'ok' },
  { lang: 'en', text: 'n/a', status: 'ne', why: 'no usable text' },
  { lang: 'en', text: 'They kept my car nine days and nobody called me once.', topic: 'Communication', sentiment: 'Negative', evidence: 'nobody called me', status: 'ok' },
  { lang: 'it', text: 'Gentili, ma il preventivo era più alto di quanto detto.', en: 'Friendly, but the quote was higher than what I was told.', topic: 'Price transparency', sentiment: 'Negative', evidence: 'il preventivo era più alto', status: 'ok' },
  { lang: 'de', text: 'Der Leihwagen roch nach Rauch und hatte kaum Benzin.', en: 'The loan car smelled of smoke and had hardly any fuel.', topic: 'Loan car', sentiment: 'Negative', evidence: 'roch nach Rauch', status: 'ok' },
  { lang: 'en', text: '......', status: 'ne', why: 'no usable text' },
  { lang: 'pt', text: 'Atendimento rápido, o carro ficou pronto antes da hora.', en: 'Quick service, the car was ready ahead of time.', topic: 'Wait time', sentiment: 'Positive', evidence: 'pronto antes da hora', status: 'ok' },
  { lang: 'en', text: 'NOBODY ANSWERS THE PHONE. Called four times.', topic: 'Booking', sentiment: 'Negative', evidence: 'Called four times', status: 'ok' },
  { lang: 'nl', text: 'Vriendelijk geholpen, maar de wachtruimte was koud.', en: 'Helped kindly, but the waiting room was cold.', topic: 'Facilities', sentiment: 'Negative', evidence: 'de wachtruimte was koud', status: 'ok' },
  { lang: 'en', text: 'same as last time', status: 'ne', why: 'no usable text' },
  { lang: 'fr', text: 'Voiture rendue sale, avec une rayure sur la portière.', en: 'Car returned dirty, with a scratch on the door.', topic: 'Vehicle care', sentiment: 'Negative', evidence: 'une rayure sur la portière', status: 'ok' },
  { lang: 'it', text: 'Il venditore ha risposto a tutto, senza fare pressione.', en: 'The salesperson answered everything, with no pressure.', topic: 'Sales process', sentiment: 'Positive', evidence: 'senza fare pressione', status: 'ok' },
  { lang: 'de', text: 'Termin online gebucht, vor Ort wusste niemand davon.', en: 'Booked the appointment online, nobody on site knew about it.', topic: 'Booking', sentiment: 'Negative', evidence: 'wusste niemand davon', status: 'ok' },
  { lang: 'es', text: 'Me entregaron el coche nuevo sin la segunda llave.', en: 'They handed over my new car without the second key.', topic: 'Handover', sentiment: 'Negative', evidence: 'sin la segunda llave', status: 'retry' },
  { lang: 'en', text: 'asdf', status: 'ne', why: 'no usable text' },
  { lang: 'es', text: 'Muy contento, me explicaron la factura línea por línea.', en: 'Very happy, they explained the invoice to me line by line.', topic: 'Price transparency', sentiment: 'Positive', evidence: 'me explicaron la factura', status: 'ok' },
  { lang: 'en', text: 'Same warning light again. It came back on after two days.', topic: 'Repair quality', sentiment: 'Negative', evidence: 'came back on after two days', status: 'ok' },
  { lang: 'pt', text: 'Ninguém me avisou que a peça ia demorar mais.', en: 'Nobody warned me that the part would take longer.', topic: 'Communication', sentiment: 'Negative', evidence: 'Ninguém me avisou', status: 'ok' },
  { lang: 'en', text: 'ok ok ok', status: 'ne', why: 'no usable text' },
  { lang: 'fr', text: 'Le conseiller a pris le temps de montrer les pièces usées.', en: 'The advisor took the time to show the worn parts.', topic: 'Staff', sentiment: 'Positive', evidence: 'a pris le temps de montrer', status: 'ok' },
  { lang: 'de', text: 'Rechnung 80 Euro höher als der Kostenvoranschlag.', en: 'The invoice was 80 euros above the estimate.', topic: 'Price transparency', sentiment: 'Negative', evidence: '80 Euro höher', status: 'ok' },
  { lang: 'it', text: 'Auto pronta in giornata, lavata e con le gomme controllate.', en: 'Car ready the same day, washed and with the tyres checked.', topic: 'Wait time', sentiment: 'Positive', evidence: 'pronta in giornata', status: 'ok' },
  { lang: 'en', text: 'Delivery felt rushed. Ten minutes and I was out the door.', topic: 'Handover', sentiment: 'Negative', evidence: 'felt rushed', status: 'ok' },
  { lang: 'nl', text: 'Niemand belde terug over de offerte, ik belde drie keer.', en: 'Nobody called back about the quote, I phoned three times.', topic: 'Communication', sentiment: 'Negative', evidence: 'Niemand belde terug', status: 'ok' },
]

/** The demo batch, in the order the stone reads it. Index OPEN_ROW (src/lib/optics.ts) is the record the stone opens on; the one with status 'retry' is the answer that comes back malformed. */
export const batch: Rec[] = list.map((r, i) => ({ id: String(401 + i).padStart(4, '0'), ...r }))

/** Extra raw fragments that only ever appear as texture: the tails of neighbouring export lines. */
const debris = [
  'mauvais accueil au comptoir, personne ne dit bonjour',
  'n/a',
  'tutto ok grazie',
  'EL COCHE NO ARRANCA DESDE LA REVISION',
  'no comment',
  '-',
  'zu lange Wartezeit am Telefon',
  'the app keeps logging me out when i try to book',
  'sem comentários',
  '.',
  'è stato gentile ma ho aspettato due ore',
  'x',
  'geen opmerkingen',
  'très satisfait, merci',
  'waited 40 min past my slot',
  'idem',
  'nada que decir',
  'bitte rufen Sie mich zurück',
  '???',
  'pessimo',
  'car washed, nice touch',
  'ninguna',
  'keine Angabe',
  'ras',
]

// What a wrong decoding step does to accented letters.
const moji: Record<string, string> = {
  ä: 'Ã¤', ö: 'Ã¶', ü: 'Ã¼', é: 'Ã©', è: 'Ã¨', ê: 'Ãª', à: 'Ã ', ç: 'Ã§', ñ: 'Ã±', ó: 'Ã³', ú: 'Ãº', ã: 'Ã£', í: 'Ã\u00ad', á: 'Ã¡',
}
const garble = (s: string) => s.replace(/[äöüéèêàçñóúãíá]/g, (c) => moji[c] ?? c)

// small deterministic generator, so the wall is the same on every build
const rand = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)

/** One raw export line per record: delimiters, nulls, broken encoding and the tail of the lines around it. */
export function rawLine(i: number): { text: string; shift: number } {
  const r = rand(97 + i * 131)
  const rec = batch[i]
  const pick = () => debris[Math.floor(r() * debris.length)]
  const cell = (s: string, k: number) => {
    let t = k % 3 === 0 ? garble(s) : s
    if (k % 4 === 1) t = t.toLowerCase()
    if (k % 7 === 3) t = t.replace(/, /, ',<br>')
    if (k % 5 === 2) t = t.replace(/ (\w+) /, ' $1  ')
    return `"${t.replace(/"/g, '""')}"`
  }
  const line = (id: string, lang: string, s: string, k: number) => {
    const tail = ['', 'NULL', '""', '0', 'web', 'NULL;NULL'][k % 6]
    return `${id};${lang};${cell(s, k)};${tail};${k % 2 ? '' : ';'}`
  }
  const before = `${String(7000 + Math.floor(r() * 2999))};${['fr', 'es', 'de', 'it', 'en'][i % 5]};${cell(pick(), i + 2)};;\\r\\n`
  const main = line(rec.id, rec.lang, rec.text, i)
  let after = ''
  for (let k = 0; k < 5; k++) after += `\\r\\n${String(7000 + Math.floor(r() * 2999))};${['en', 'de', 'pt', 'fr', 'nl', 'es'][(i + k) % 6]};${cell(pick(), i * 3 + k)};${k % 2 ? 'NULL;' : ';;'}`
  // rows start at different points of the line, so every one is cut mid-word at the left edge
  return { text: before + main + after, shift: Math.round(r() * 22) / 2 }
}

export const statusLabel: Record<Status, string> = { ok: 'OK', ne: 'Not eligible', retry: 'OK' }

/** What the batch adds up to: the last line of the table and the receipt the stone ends on. */
export const tally = {
  total: batch.length,
  labelled: batch.filter((r) => r.status !== 'ne').length,
  flagged: batch.filter((r) => r.status === 'ne').length,
  retried: batch.filter((r) => r.status === 'retry').length,
}
