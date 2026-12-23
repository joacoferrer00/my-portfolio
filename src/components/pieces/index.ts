// Registry of the figures that sit under the glass, one per featured case. Key = collection entry id (the slug).
// work/[slug].astro renders pieces[entry.id] when it exists, passing { entry }.
import type { Work } from '../../lib/work'
import PowerBiToCustomReports from './power-bi-to-custom-reports.astro'
import LlmVsFineTunedClassifier from './llm-vs-fine-tuned-classifier.astro'
import LlmClassificationApi from './llm-classification-api.astro'
import NlpPipelineToService from './nlp-pipeline-to-service.astro'

export type PieceProps = { entry: Work }
type Piece = (props: PieceProps) => any

export const pieces: Record<string, Piece> = {
  'power-bi-to-custom-reports': PowerBiToCustomReports,
  'llm-vs-fine-tuned-classifier': LlmVsFineTunedClassifier,
  'llm-classification-api': LlmClassificationApi,
  'nlp-pipeline-to-service': NlpPipelineToService,
}
