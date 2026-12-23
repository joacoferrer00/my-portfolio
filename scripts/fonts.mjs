// Cuts Commit Mono down to the characters the labels use. The Fontsource latin files carry every stylistic
// alternate of the family (about 47 kB each); the labels need plain Latin-1 and a few marks.
//   node scripts/fonts.mjs
import subsetFont from 'subset-font'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const chars = Array.from({ length: 0x7f - 0x20 }, (_, i) => String.fromCharCode(0x20 + i)).join('')
  + Array.from({ length: 0x100 - 0xa0 }, (_, i) => String.fromCharCode(0xa0 + i)).join('')
  + '‘’“”…→←·•'
mkdirSync('src/assets/fonts', { recursive: true })
for (const w of [400, 700]) {
  const src = readFileSync(`node_modules/@fontsource/commit-mono/files/commit-mono-latin-${w}-normal.woff2`)
  const out = await subsetFont(src, chars, { targetFormat: 'woff2', noLayoutClosure: true })
  writeFileSync(`src/assets/fonts/commit-mono-${w}.woff2`, out)
  console.log(w, src.length, '->', out.length)
}
