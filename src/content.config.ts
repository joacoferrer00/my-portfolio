// The case studies: content/work/*.md, one entry per file, id = file name without the extension.
import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const work = defineCollection({
  loader: glob({ pattern: '*.md', base: './content/work' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    order: z.number(),
    featured: z.boolean().default(false),
    context: z.string(),
    period: z.string(),
    role: z.string(),
    status: z.string(),
    stack: z.array(z.string()),
    metrics: z.array(z.object({ value: z.string(), label: z.string() })).max(3),
    // existing: it was already there. built: part of the project.
    flow: z.array(z.object({ label: z.string(), kind: z.enum(['existing', 'built']) })),
    comparison: z
      .object({
        before: z.string(),
        after: z.string(),
        note: z.string().optional(),
        rows: z.array(z.object({ label: z.string(), before: z.number(), after: z.number() })),
      })
      .optional(),
    links: z.array(z.object({ label: z.string(), href: z.url() })).optional(),
    // prints the client-work note
    confidential: z.boolean().default(false),
  }),
})

export const collections = { work }
