import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const work = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/work' }),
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
    metrics: z.array(z.object({ value: z.string(), label: z.string() })).max(3).default([]),
    // kind: "existing" = was already there, "built" = part of this project
    flow: z.array(z.object({ label: z.string(), kind: z.enum(['existing', 'built']) })).default([]),
    comparison: z
      .object({
        before: z.string(),
        after: z.string(),
        note: z.string(),
        rows: z.array(z.object({ label: z.string(), before: z.number(), after: z.number() })),
      })
      .optional(),
    links: z.array(z.object({ label: z.string(), href: z.url() })).default([]),
    confidential: z.boolean().default(false),
  }),
})

export const collections = { work }
