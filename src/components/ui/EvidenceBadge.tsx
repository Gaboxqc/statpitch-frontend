import { EVIDENCE } from '../../constants/content'
import { evidenceOf } from '../../utils/evidence'
import type { Selection } from '../../types/api'

const STYLE = {
  proven: 'border-primary/40 bg-primary/10 text-primary',
  experimental: 'border-chart-3/40 bg-chart-3/10 text-chart-3',
}

/** Whether there is evidence behind a pick. Nothing at all when nobody said. */
function EvidenceBadge({ pick }: { pick: Pick<Selection, 'evidence'> }) {
  const evidence = evidenceOf(pick)
  if (evidence === null) return null

  return (
    <span
      title={EVIDENCE[evidence].detail}
      className={`eyebrow shrink-0 rounded-md border px-2 py-0.5 ${STYLE[evidence]}`}
    >
      {EVIDENCE[evidence].label}
    </span>
  )
}

export default EvidenceBadge
