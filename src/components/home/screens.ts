import explain from '../../assets/screens/explain.webp'
import forecast from '../../assets/screens/forecast.webp'
import market from '../../assets/screens/market.webp'
import predictions from '../../assets/screens/predictions.webp'
import record from '../../assets/screens/record.webp'

/**
 * The screenshots the home page shows, with their intrinsic sizes so the page
 * reserves the space before they load. They are captures of the real app,
 * rendered at 2x and served as WebP.
 *
 * Imported rather than kept in `public/`, so the build names each file after
 * its content. Under a fixed name a retaken screenshot stayed hidden behind
 * the browser's cached copy of the old one.
 */
export const SCREENS = {
  overview: {
    src: predictions,
    path: '/predictions',
    alt: 'The predictions page: the day’s fixtures grouped by competition, each with its home, draw and away probabilities, confidence grade and value pick.',
    width: 2560,
    height: 1600,
  },
  explain: {
    src: explain,
    path: '/fixture',
    alt: 'A fixture page: both club crests with their expected goals, the home, draw and away split, and the grid of likely scorelines.',
    width: 1720,
    height: 1160,
  },
  forecast: {
    src: forecast,
    path: '/predictions',
    alt: 'The match of the day card: both club crests, their win probabilities and expected goals, and the stacked probability bar.',
    width: 1720,
    height: 1160,
  },
  market: {
    src: market,
    path: '/bets',
    alt: 'Today’s picks: a staked home win with both club crests, the best price against the benchmark, consensus and fair price, and the rule’s edge.',
    width: 1720,
    height: 1160,
  },
  record: {
    src: record,
    path: '/predictions?day=yesterday',
    alt: 'Yesterday’s fixtures, settled: each card shows the final score beside the prediction and whether the pick won or lost.',
    width: 1720,
    height: 1160,
  },
} as const
