/**
 * The screenshots the home page shows, with their intrinsic sizes so the page
 * reserves the space before they load. They are captures of the real app,
 * rendered at 2x and served as WebP from `public/screens/`.
 */
export const SCREENS = {
  overview: {
    src: 'predictions.webp',
    path: '/predictions',
    alt: 'The predictions page: the day’s fixtures grouped by competition, each with its home, draw and away probabilities, confidence grade and value pick.',
    width: 2560,
    height: 1600,
  },
  explain: {
    src: 'explain.webp',
    path: '/fixture',
    alt: 'A fixture’s detail: the factors that drove the prediction for each club, such as the Elo difference and rest days, with how much each moved the goal rate.',
    width: 1720,
    height: 1160,
  },
  forecast: {
    src: 'forecast.webp',
    path: '/predictions',
    alt: 'The match of the day card: both clubs, their win probabilities and expected goals, and the stacked probability bar.',
    width: 1720,
    height: 1160,
  },
  market: {
    src: 'market.webp',
    path: '/fixture',
    alt: 'The value selections table: the model’s probability against the market’s, best price, benchmark, edge and stake for each outcome.',
    width: 1720,
    height: 1160,
  },
  record: {
    src: 'record.webp',
    path: '/track-record',
    alt: 'The track record: cumulative profit and loss for each strategy, and the calibration chart.',
    width: 1720,
    height: 1160,
  },
} as const
