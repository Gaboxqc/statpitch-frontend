import { formatFraction } from '../../utils/format'
import type { FreeFixture } from '../../types/api'
import type { Winner } from '../../utils/predictionView'

const VARIANTS = {
  compact: {
    wrapper: 'hidden lg:flex items-center gap-2',
    tile: 'flex flex-col justify-center items-center h-14 w-14 border rounded-md text-xs',
  },
  wide: {
    wrapper: 'grid grid-cols-3 gap-2 w-full sm:gap-4',
    // A third of a phone is narrower than the label and the figure side by side,
    // so below `sm` they stack, as they do in the compact tiles.
    tile: 'flex flex-col items-center gap-1 border rounded-md px-1 py-3 sm:flex-row sm:items-stretch sm:justify-center sm:gap-2 sm:px-8',
  },
}

interface ProbabilityTilesProps {
  prediction: FreeFixture
  winner: Winner
  variant?: keyof typeof VARIANTS
  className?: string
}

function ProbabilityTiles({
  prediction,
  winner,
  variant = 'compact',
  className = '',
}: ProbabilityTilesProps) {
  const styles = VARIANTS[variant]

  const tiles = [
    { label: 'Home', value: prediction.home_win_prob, highlighted: winner.isHome },
    { label: 'Draw', value: prediction.draw_prob, highlighted: false },
    { label: 'Away', value: prediction.away_win_prob, highlighted: !winner.isHome },
  ]

  return (
    <div className={`${styles.wrapper} ${className}`}>
      {tiles.map(({ label, value, highlighted }) => (
        <div
          key={label}
          className={`${styles.tile} ${
            highlighted ? 'bg-primary/10 border-primary/40' : 'border-line'
          }`}
        >
          <p className={'eyebrow text-ink-subtle'}>{label}</p>
          <p className={`numeric font-semibold ${highlighted ? 'text-primary' : 'text-ink-muted'}`}>
            {formatFraction(value)}
          </p>
        </div>
      ))}
    </div>
  )
}

export default ProbabilityTiles
