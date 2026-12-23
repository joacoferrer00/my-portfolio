// Fails the build if public copy names a client, signals a job search or uses an em-dash.
// Client names are stored as hashes because this repo is public.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const CLIENTS = new Set([
  'c2b644a1f2f1',
  '8652f6cd9088',
  'ab6c8509e21c',
  '523b502e3cb0',
  '93d65b44487c',
  '61058a8bd466',
  '0bbdd28d9da5',
  'df06cecff483',
  '28136fa17fc8',
  '3dad9474066f',
])
const PHRASES = [/open to work/i, /looking for (a )?(new )?(role|job|work)/i, /\u2014/]
const hash = (w) => createHash('sha256').update(w).digest('hex').slice(0, 12)
const walk = (d) =>
  readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    SKIP.has(e.name) ? [] : e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)],
  )

const SKIP = new Set(['node_modules', 'dist', '.design', '.git'])
const targets = (process.argv.length > 2 ? process.argv.slice(2) : ['content', 'src', 'public', 'CLAUDE.md', 'README.md']).filter(existsSync)
const files = targets.flatMap((t) => (/\.\w+$/.test(t) ? [t] : walk(t))).filter((f) => /\.(md|mdx|astro|ts|tsx|js|jsx|mjs|json|html|css|svg|glsl|vue|svelte)$/.test(f))
const hits = files.flatMap((f) =>
  readFileSync(f, 'utf8').split('\n').flatMap((line, i) => [
    ...line.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w && CLIENTS.has(hash(w))).map(() => `${f}:${i + 1} client name`),
    ...PHRASES.filter((p) => p.test(line)).map((p) => `${f}:${i + 1} ${p}`),
  ]),
)
if (hits.length) {
  console.error(hits.join('\n'))
  process.exit(1)
}
console.log(`content ok (${files.length} files)`)
