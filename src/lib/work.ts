// Read side of the work collection: every page asks here, so the order is decided once.
import { getCollection, type CollectionEntry } from 'astro:content'

export type Work = CollectionEntry<'work'>

/** All case studies, sorted by frontmatter `order`. */
export const allWork = async (): Promise<Work[]> => (await getCollection('work')).sort((a, b) => a.data.order - b.data.order)

/** The featured cases, in order. */
export const featuredWork = async (): Promise<Work[]> => (await allWork()).filter((w) => w.data.featured)

export const workHref = (w: Work) => `/work/${w.id}/`
