// What the work index adds to each case: the problem as it arrived (one line, from the case's own "The problem"
// section, or "The question" for the personal project), which metric is the key figure, and the status as a plate.
// Every word here traces to content/work/<slug>.md. The build fails if a case has no entry.
import type { Work } from '../../lib/work'
import { metricsOf } from '../case/display'

type Line = {
  /** One line from the case's problem section, shortened, facts unchanged. */
  problem: string
  /** Index into frontmatter `metrics`: the figure the row shows. */
  metric: number
  /** The status, cut to a plate. `live` plates are filled, the rest are outlined. */
  plate: string
  live: boolean
  /** What the figure does and does not say, from the case's own role or Limits section. Printed after its label. */
  note?: string
}

const lines: Record<string, Line> = {
  'power-bi-to-custom-reports': {
    problem: 'Clients read these reports every week, and the logic behind them lived inside Power BI models.',
    metric: 1,
    plate: 'In progress',
    live: false,
  },
  'llm-vs-fine-tuned-classifier': {
    problem: 'The fine-tuned model was weak on detailed topics, and every change to the label list meant retraining it.',
    metric: 0,
    plate: 'Live on one feed',
    live: true,
  },
  'llm-classification-api': {
    problem: "Classification lived inside one client's pipeline, tied to its ingestion, schedule and storage.",
    metric: 0,
    plate: 'In production',
    live: true,
  },
  'nlp-pipeline-to-service': {
    problem: 'One script processed everything from the day before, and surveys that arrived late never reached the reports.',
    metric: 0,
    plate: 'In production',
    live: true,
  },
  'pipeline-orchestration': {
    problem: 'A load that failed silently would leave client reports stale.',
    metric: 0,
    plate: 'In production',
    live: true,
    note: 'About half of the commits are mine: the infrastructure, the shared loader and the alerting',
  },
  'dealer-map-and-reviews': {
    problem: 'Every brand publishes its dealers in a different locator, with different fields.',
    metric: 1,
    plate: 'Report built',
    live: false,
  },
  'ingestion-rebuild': {
    problem: 'A network change cut the daily notebook off from its source, and everything downstream stopped updating.',
    metric: 0,
    plate: 'In production',
    live: true,
  },
  'synthetic-monitoring': {
    problem: "The team couldn't see how fast its pages loaded, or whether report downloads were slow or failing.",
    metric: 0,
    plate: 'Deployed',
    live: false,
  },
  'review-insights': {
    problem: 'A local business can have hundreds of reviews and no quick way to see which topics hurt it.',
    metric: 1,
    plate: 'Live demo tool',
    live: true,
  },
  'client-data-contract': {
    problem: 'Without a shared format, each new dashboard project starts by rebuilding ingestion and models from scratch.',
    metric: 1,
    plate: 'Demo data only',
    live: false,
  },
  headwind: {
    problem: "How many more minutes do flights spend in the air when they land in bad weather at one of Europe's 20 busiest airports?",
    metric: 0,
    plate: 'Finished',
    live: false,
  },
}

export const indexLine = (w: Work) => {
  const line = lines[w.id]
  if (!line) throw new Error(`work index: no problem line for "${w.id}". Add it to src/components/home/index-lines.ts`)
  const figure = metricsOf(w)[line.metric]
  if (!figure) throw new Error(`work index: "${w.id}" has no metric ${line.metric}`)
  return { ...line, figure, no: String(w.data.order).padStart(2, '0') }
}
