import { useCompetitions } from '../../hooks/queries'

/**
 * Every competition StatPitch forecasts, by its badge. The list comes from the
 * API, so a league added there shows up here with no change to this page.
 * Nothing renders until the list arrives: an empty row of grey boxes would say
 * less than no row at all.
 */
function CompetitionStrip() {
  const { competitions } = useCompetitions()

  if (competitions.length === 0) return null

  return (
    <section aria-labelledby={'covered-heading'} className={'measure pb-20'}>
      <h2 id={'covered-heading'} className={'mb-6 text-sm font-medium text-ink-subtle'}>
        Forecasting {competitions.length} competitions across Europe
      </h2>
      <ul className={'flex flex-wrap gap-x-8 gap-y-5'}>
        {competitions.map((competition) => (
          <li key={competition.competition_id} className={'flex items-center gap-2.5'}>
            {competition.icon_url ? (
              <img
                src={competition.icon_url}
                alt={''}
                loading={'lazy'}
                decoding={'async'}
                className={'h-7 w-7 object-contain'}
              />
            ) : (
              <span aria-hidden className={'h-7 w-7 rounded-md border border-line'} />
            )}
            <span className={'text-sm text-ink-muted'}>{competition.short_name}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default CompetitionStrip
