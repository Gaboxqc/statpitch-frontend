interface OutcomeBarProps {
  home: number
  draw: number
  away: number
}

/** Home / draw / away split as a single stacked bar. Values are 0–100. */
function OutcomeBar({ home, draw, away }: OutcomeBarProps) {
  return (
    <div className={'flex justify-center items-center gap-px mt-4 w-full mx-auto'}>
      {/* Each third fills from its own start, one after the other, so the split
          reads left to right the way the labels above it do. */}
      <div
        className='h-1 bg-primary rounded-l-full lg:h-2 animate-grow origin-start'
        style={{ width: `${home}%` }}
      />
      <div
        className='h-1 bg-line-strong lg:h-2 animate-grow origin-start delay-var'
        style={{ width: `${draw}%`, '--delay': '150ms' } as React.CSSProperties}
      />
      <div
        className='h-1 bg-chart-2 rounded-r-full lg:h-2 animate-grow origin-start delay-var'
        style={{ width: `${away}%`, '--delay': '300ms' } as React.CSSProperties}
      />
    </div>
  )
}

export default OutcomeBar
