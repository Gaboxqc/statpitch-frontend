import { useId, useState } from 'react'
import { buildEquityCurves } from '../../utils/equityCurve'
import { formatMatchDay } from '../../utils/datetime'
import { BASIS_LABELS } from '../../constants/bases'
import type { Basis, SettledBet } from '../../types/api'

const WIDTH = 720
const HEIGHT = 260
const PAD = { top: 16, right: 100, bottom: 28, left: 44 }

const PLOT_W = WIDTH - PAD.left - PAD.right
const PLOT_H = HEIGHT - PAD.top - PAD.bottom

/**
 * Colour follows the strategy, not its rank, so filtering one out never
 * repaints the other.
 *
 * The rule series is dashed. Green and amber are the pair red-green deficiency
 * collapses hardest — measured at a third of the separation the other two hold —
 * and while every line here is already direct-labelled, following one across a
 * crossing still asks the eye to track a colour. The dash gives it something
 * else to track.
 */
const SERIES_STYLE: Record<Basis, { stroke: string; text: string; dash?: string }> = {
  '1x2': { stroke: 'var(--series-1x2)', text: 'text-series-1x2' },
  overall: { stroke: 'var(--series-overall)', text: 'text-series-overall' },
  rule: { stroke: 'var(--series-rule)', text: 'text-series-rule', dash: '5 3' },
  experimental: {
    stroke: 'var(--series-experimental)',
    text: 'text-series-experimental',
    dash: '1 4',
  },
}

const formatUnits = (value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(2)}u`

function EquityCurve({ bets }: { bets: SettledBet[] }) {
  const [hovered, setHovered] = useState<number | null>(null)
  const titleId = useId()

  const { dates, series, min, max } = buildEquityCurves(bets)

  if (dates.length === 0) {
    return (
      <p className={'text-sm text-ink-subtle py-8 text-center'}>
        No bets have settled yet, so there is no curve to draw.
      </p>
    )
  }

  // A flat run would otherwise divide by zero and collapse the plot.
  const span = max - min || 1
  const x = (index: number) =>
    PAD.left + (dates.length === 1 ? PLOT_W / 2 : (index / (dates.length - 1)) * PLOT_W)
  const y = (value: number) => PAD.top + PLOT_H - ((value - min) / span) * PLOT_H

  const active = hovered !== null ? hovered : null

  return (
    <figure className={'flex flex-col gap-3 m-0'}>
      <div className={'flex flex-wrap items-center gap-x-4 gap-y-1 text-xs'}>
        {series.map((entry) => (
          <span key={entry.basis} className={'flex items-center gap-2'}>
            <span
              aria-hidden={true}
              className={'h-0.5 w-4 rounded-full'}
              style={
                SERIES_STYLE[entry.basis].dash === undefined
                  ? { background: SERIES_STYLE[entry.basis].stroke }
                  : {
                      // The swatch carries the same dash as the line it stands for.
                      backgroundImage: `repeating-linear-gradient(to right, ${SERIES_STYLE[entry.basis].stroke} 0 5px, transparent 5px 8px)`,
                    }
              }
            />
            <span className={'text-ink-muted'}>
              {BASIS_LABELS[entry.basis]}
              <span className={'numeric text-ink-subtle'}>
                {' '}
                {formatUnits(entry.final)} · {entry.totalBets} bets
              </span>
            </span>
          </span>
        ))}
      </div>

      <div className={'relative w-full'}>
        {/* Every string drawn inside the plot is a figure, so the plot is mono. */}
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className={'w-full h-auto font-mono'}
          role={'img'}
          aria-labelledby={titleId}
          onMouseLeave={() => setHovered(null)}
        >
          <title id={titleId}>
            Cumulative profit and loss in units, by settlement date, for each strategy. A table of
            the same figures follows.
          </title>

          {/* Break-even. The reference the whole chart is read against. */}
          <line
            x1={PAD.left}
            x2={WIDTH - PAD.right}
            y1={y(0)}
            y2={y(0)}
            stroke={'var(--color-line-strong)'}
            strokeDasharray={'3 3'}
          />
          <text
            x={PAD.left - 8}
            y={y(0)}
            textAnchor={'end'}
            dominantBaseline={'middle'}
            className={'fill-ink-subtle'}
            fontSize={10}
          >
            0u
          </text>
          <text
            x={PAD.left - 8}
            y={y(max)}
            textAnchor={'end'}
            dominantBaseline={'middle'}
            className={'fill-ink-subtle'}
            fontSize={10}
          >
            {formatUnits(max)}
          </text>
          {min < 0 && (
            <text
              x={PAD.left - 8}
              y={y(min)}
              textAnchor={'end'}
              dominantBaseline={'middle'}
              className={'fill-ink-subtle'}
              fontSize={10}
            >
              {formatUnits(min)}
            </text>
          )}

          {series.map((entry) => (
            <g key={entry.basis}>
              {/* Wiped in left to right, the way the record was written. A
                  dash-offset draw would fight the dashed rule series. */}
              <polyline
                className={'animate-wipe'}
                fill={'none'}
                stroke={SERIES_STYLE[entry.basis].stroke}
                strokeWidth={2}
                strokeDasharray={SERIES_STYLE[entry.basis].dash}
                strokeLinejoin={'round'}
                strokeLinecap={'round'}
                points={entry.cumulative.map((value, i) => `${x(i)},${y(value)}`).join(' ')}
              />
              {/* Direct label, so identity never rests on colour alone. */}
              <text
                x={WIDTH - PAD.right + 8}
                y={y(entry.final)}
                dominantBaseline={'middle'}
                fill={SERIES_STYLE[entry.basis].stroke}
                fontSize={11}
              >
                {BASIS_LABELS[entry.basis]}
              </text>
            </g>
          ))}

          {active !== null && (
            <g>
              <line
                x1={x(active)}
                x2={x(active)}
                y1={PAD.top}
                y2={PAD.top + PLOT_H}
                stroke={'var(--color-line-strong)'}
              />
              {series.map((entry) => (
                <circle
                  key={entry.basis}
                  cx={x(active)}
                  cy={y(entry.cumulative[active])}
                  r={4}
                  fill={SERIES_STYLE[entry.basis].stroke}
                  stroke={'var(--color-card)'}
                  strokeWidth={2}
                />
              ))}
            </g>
          )}

          {/* Hit targets are far wider than the marks they select. */}
          {dates.map((date, index) => (
            <rect
              key={date}
              x={x(index) - PLOT_W / Math.max(dates.length - 1, 1) / 2}
              y={PAD.top}
              width={PLOT_W / Math.max(dates.length - 1, 1)}
              height={PLOT_H}
              fill={'transparent'}
              onMouseEnter={() => setHovered(index)}
            />
          ))}

          <text x={PAD.left} y={HEIGHT - 8} className={'fill-ink-subtle'} fontSize={10}>
            {formatMatchDay(dates[0])}
          </text>
          {dates.length > 1 && (
            <text
              x={WIDTH - PAD.right}
              y={HEIGHT - 8}
              textAnchor={'end'}
              className={'fill-ink-subtle'}
              fontSize={10}
            >
              {formatMatchDay(dates.at(-1))}
            </text>
          )}
        </svg>

        {active !== null && (
          <div
            className={
              'absolute top-0 -translate-x-1/2 pointer-events-none bg-card border border-line rounded-md px-3 py-2 text-xs whitespace-nowrap'
            }
            style={{ left: `${(x(active) / WIDTH) * 100}%` }}
          >
            <p className={'numeric text-ink-subtle'}>{formatMatchDay(dates[active])}</p>
            {series.map((entry) => (
              <p key={entry.basis} className={'numeric text-ink'}>
                <span className={SERIES_STYLE[entry.basis].text}>■</span>{' '}
                {BASIS_LABELS[entry.basis]} {formatUnits(entry.cumulative[active])}
                <span className={'text-ink-subtle'}> · {entry.bets[active]} bets</span>
              </p>
            ))}
          </div>
        )}
      </div>

      <figcaption className={'text-xs text-ink-subtle'}>
        Cumulative profit and loss at one unit per bet. Each strategy is shown separately and never
        combined — they bet the same fixtures on different rules.
      </figcaption>
    </figure>
  )
}

export default EquityCurve
