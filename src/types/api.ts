/**
 * Mirrors the FixtureRead / StatsRead / SettledBetRead schemas published at
 * `/openapi.json`. Where the schema says `object` or `array` with no item type
 * (the server hands those through as raw dicts) the shape below was taken from
 * a live payload instead, and is marked as such.
 */

/** Betting markets the model publishes, and the key the pick fields refer to. */
export type MarketKey =
  | 'home_win'
  | 'draw'
  | 'away_win'
  | 'btts_yes'
  | 'btts_no'
  | 'over_1_5'
  | 'over_2_5'
  | 'over_3_5'
  | 'under_1_5'
  | 'under_2_5'
  | 'under_3_5'

/** Which tier of evidence backed a club's Elo, strongest first. */
export type EloSource = 'club_elo' | 'entrant_prior' | 'pooled_prior' | 'default'

/** `elo-poisson` is the measurably weaker fallback for fixtures that missed a precompute run. */
export type PredictionSource = 'fitted_goal_model' | 'elo-poisson'

export type DayKey = 'yesterday' | 'today' | 'tomorrow'

/**
 * The selection strategies the ledger tracks. They are never averaged
 * together — each answers a different question, and a mean of them answers none.
 *
 * `1x2` and `overall` are ours, picked on our own Kelly. `rule` is StatPitch's,
 * picked on a price disagreement between a book and the benchmark. Until totals
 * ship upstream only the 1X2 family carries a price, so `1x2` and `overall`
 * select the same row every time and their figures will match: that is expected,
 * not a finding, and nothing should invite the reader to interpret the gap.
 *
 * `experimental` is that same rule in competitions where it has no evidence yet.
 */
export type Basis = '1x2' | 'overall' | 'rule' | 'experimental'

/** One scoreline from the model's top-10 distribution. Shape taken from a live payload. */
export interface CorrectScore {
  home: number
  away: number
  probability: number
}

/**
 * One feature's contribution to a team's goal rate. Shape taken from a live
 * payload. `contribution` is additive in log goal-rate; `multiplier` is the
 * same figure as `e^contribution`, so a multiplier of 1.33 raises the rate 33%.
 * `feature_value` is null for the aggregated `other` row.
 */
export interface FeatureContribution {
  feature: string
  feature_value: number | null
  contribution: number
  multiplier: number
}

/**
 * One reason the model rates a club above the other. `multiplier` is at least 1:
 * by how much it raises that club's expected goals compared with the other's.
 */
export interface PredictionReason {
  signal: string
  favours: 'home' | 'away'
  multiplier: number
}

/** The model's own account of a prediction. Shape taken from a live payload. */
export interface Explanation {
  /** Strongest first, `other` last. Absent on rows synced before it existed. */
  reasons?: PredictionReason[]
  /** Prose describing what the contributions are measured in. */
  units: string
  home: FeatureContribution[]
  away: FeatureContribution[]
}

/** How much weight the API puts on its own numbers. Full payloads only. */
export type Confidence = 'low' | 'medium' | 'high'

/**
 * One priced row from StatPitch's own card: an outcome, four prices for it, and
 * whether any of that added up to a bet.
 *
 * These are **price** disagreements, not model calls. `model_edge` is 0.0 on
 * every live row and `p_used` equals `q_fair`, because the market-shrinkage
 * weight fits at zero — so a selection means a book differs from the benchmark,
 * never that the model out-predicted the market. Nothing rendering these may
 * call them a model pick, an AI pick or a model call.
 */
export interface Selection {
  /** StatPitch's own name for the outcome, e.g. `1x2_home`. */
  selection: string
  /** Our name for the same outcome, which is what settles it. */
  our_selection: string | null
  /** e.g. `1x2`. Only this family carries a price today. */
  market_family: string
  /** The handicap or goal line, where the family has one. */
  line: number | null
  /** Prose for the outcome, e.g. `Home win`. Safe to render directly. */
  description: string | null

  /**
   * Four prices, and only the first is one anybody can take. Never merge them
   * into a single "odds" figure — the other three are the reader's only
   * evidence for whether the first is any good.
   */
  /** Best quote across the panel. **Bettable.** */
  odds: number | null
  /** The benchmark book the rule measured against. Not bettable. */
  reference_odds: number | null
  /** Panel mean. Not bettable. */
  consensus_odds: number | null
  /** That consensus, de-vigged. Not bettable. */
  fair_odds: number | null

  /** What the model thinks. */
  p_model: number | null
  /** What the market thinks. */
  q_fair: number | null
  /** What was actually staked on — equals `q_fair` while shrinkage fits at zero. */
  p_used: number | null

  expected_value: number | null
  price_edge: number | null
  /** Always 0.0 on live rows. Not worth a column of zeroes. */
  model_edge: number | null
  /** The quantity the rule selects on. */
  rule_edge: number | null
  rule_qualified: boolean

  grade: string | null
  /**
   * Above zero means recommended. This is the line between analysis and advice:
   * every row here was priced and graded, only these are a recommendation.
   */
  stake_fraction: number
  /**
   * `proven` or `experimental` on a pick, null on anything else and on rows from
   * before the labels. Read it through `utils/evidence`, which never guesses.
   */
  evidence?: string | null
  /** Whether it is among the day's picks. A pick can be recorded and not shown. */
  shown?: boolean | null
  /** Why a zero-stake row was refused, in plain prose. Null, not always an array. */
  reasons: string[] | null

  /**
   * Provenance per row rather than per response, because the rule will later be
   * promoted to `fitted` — and a pick shown today must still read as whatever it
   * was recommended under.
   */
  config_status: string | null
  selection_rule_status: string | null
  selection_rule_reference: string | null

  /**
   * The two-tier system is not deployed: every live row carries null here. No UI
   * may depend on these, and `null` must never be read as meaning "rule tier".
   * When the confidence tier ships it needs a visually distinct treatment — that
   * shape of selection measured -2.12% ROI, and styling it like a rule pick
   * would be the most misleading thing this interface could do.
   */
  selection_basis: string | null
  pricing: string | null
  model_odds: number | null

  captured_at: string | null
}

/**
 * What every caller sees, whatever they are paying: who is playing, when, and
 * how it finished. No prediction of any kind.
 *
 * This is the whole payload for an anonymous visitor, and for a free account
 * that has not spent an unlock on this fixture.
 */
export interface TeaserFixture {
  // Identity
  id: number
  /** Composite natural key, e.g. `ESP.LALIGA|2026-2027|FC Barcelona|Athletic Club`. */
  fixture_id: string
  competition_id: string
  season: string | null
  /** Snake case, e.g. `matchday_1`. */
  stage: string | null
  /** Snake case, e.g. `round_robin`. */
  format: string | null

  // Scheduling
  /** Date only (`2026-08-19`), already resolved to the API's timezone. */
  match_date: string
  /** StatPitch's nominal date, used when no odds event fixed a real instant. */
  source_date: string
  /** Bare `"19:00"` with no timezone. Null whenever `date_confirmed` is false. */
  kickoff: string | null
  /** A real UTC instant, but serialised without a `Z` suffix. */
  commence_time: string | null
  /** False means a matchday placeholder, not a real kickoff. Render as "date TBC". */
  date_confirmed: boolean

  // Competition
  /**
   * Full name, e.g. `English Premier League`. Present on the teaser too — a
   * heading is not something anyone pays for — so nothing has to hold a local
   * table of names to render a list of locked fixtures.
   */
  competition_name: string
  /** What a heading should actually say, e.g. `Premier League`. */
  competition_short_name: string
  /** Absolute CDN URL at 512×512, or null. */
  competition_icon_url: string | null

  // Teams
  home_team: string
  away_team: string
  neutral_venue: boolean
  /** Absolute CDN URL, or null — some lower-division sides have no badge anywhere. */
  home_crest_url: string | null
  /** Null is a normal state. Fall back to a monogram, never a broken image. */
  away_crest_url: string | null

  // Provenance
  prediction_source: PredictionSource | null
  model_version: string
  /** UTC instant, serialised without a `Z` suffix. */
  synced_at: string

  // Result
  home_score: number | null
  away_score: number | null
  /**
   * Null until the match is settled. The value set is not published in the
   * schema and no settled fixture existed to sample, so this stays a string.
   */
  actual_result: string | null

  /**
   * Whether the prediction is withheld. True on every teaser, and the signal
   * the upsell is rendered from — never infer it from a missing field.
   */
  locked: boolean
}

/**
 * A free account's unlocked fixture: the 1X2 call, and nothing about the
 * market. Odds are a paid line, so there is no pricing here at all.
 */
export interface FreeFixture extends TeaserFixture {
  home_win_prob: number
  draw_prob: number
  away_win_prob: number

  /**
   * Why the model prefers an outcome, as plain text. Null or absent when there is
   * none, such as before the API that sends it is live. Never render it as HTML.
   */
  explanation_text?: string | null
  /** `llm` when an AI model wrote it, which the page has to say. */
  explanation_source?: 'llm' | 'template' | null
}

/**
 * Everything the model publishes. Pro and Elite receive byte-identical
 * payloads — Elite buys API access, not more data.
 *
 * Scale note: `ev_*` and `best_overall_ev` are **0–1 fractions**, not
 * percentages — a live payload carries `ev_away: 0.0617` for a +6.17% edge.
 * So are `kelly_*` and every `*_prob`. Only `roi_pct` and `hit_rate_pct` on the
 * stats payload are already on a 0–100 scale.
 *
 * Within this shape the old rule still holds: everything under Prediction is
 * present, and everything under Pricing and Picks is null whenever the fixture
 * could not be priced.
 */
export interface FullFixture extends FreeFixture {
  // Provenance
  /** False means at least one club fell back to a prior Elo. A much weaker claim. */
  fully_rated: boolean
  /** Whether an odds event matched at all. Individual markets can still be null. */
  odds_coverage: boolean

  /**
   * Data quality vetoes decisiveness: a 0.95 built on a prior bands `low`, not
   * high. Expect most fixtures to sit at medium until odds land.
   */
  confidence: Confidence
  /** Plain sentences, renderable as-is. */
  confidence_reasons: string[]

  // Prediction
  home_xg: number
  away_xg: number
  home_elo: number | null
  away_elo: number | null
  home_elo_source: EloSource | null
  away_elo_source: EloSource | null
  over_1_5: number
  over_2_5: number
  over_3_5: number
  btts_yes: number
  btts_no: number
  correct_scores: CorrectScore[] | null
  explanation: Explanation | null

  /**
   * StatPitch's priced rows, one per outcome. Absent from the free and teaser
   * shapes rather than null — empty is a different fact, and a normal one: a
   * fixture days ahead of kickoff has no prices yet because they publish per
   * matchday block.
   */
  selections: Selection[]

  // Pricing — all null when unpriced, and individually null per unquoted market
  odds_home: number | null
  odds_draw: number | null
  odds_away: number | null
  odds_over_1_5: number | null
  odds_under_1_5: number | null
  odds_over_2_5: number | null
  odds_under_2_5: number | null
  odds_over_3_5: number | null
  odds_under_3_5: number | null
  odds_btts_yes: number | null
  odds_btts_no: number | null

  ev_home: number | null
  ev_draw: number | null
  ev_away: number | null
  ev_over_1_5: number | null
  ev_under_1_5: number | null
  ev_over_2_5: number | null
  ev_under_2_5: number | null
  ev_over_3_5: number | null
  ev_under_3_5: number | null
  ev_btts_yes: number | null
  ev_btts_no: number | null

  kelly_home: number | null
  kelly_draw: number | null
  kelly_away: number | null
  kelly_over_1_5: number | null
  kelly_under_1_5: number | null
  kelly_over_2_5: number | null
  kelly_under_2_5: number | null
  kelly_over_3_5: number | null
  kelly_under_3_5: number | null
  kelly_btts_yes: number | null
  kelly_btts_no: number | null

  // Picks — null when priced odds carried no edge clearing the Kelly minimum,
  // which is a normal outcome even on a fully priced fixture.
  best_bet: MarketKey | null
  best_bet_odds: number | null
  best_bet_prob: number | null
  best_overall_bet: MarketKey | null
  best_overall_odds: number | null
  best_overall_prob: number | null
  best_overall_ev: number | null
  best_overall_kelly: number | null
}

/**
 * A fixture in whichever of the three shapes the caller was entitled to.
 *
 * Gated fields are **absent from the JSON, never null**, so narrowing is done
 * with the `in` operator — see `utils/entitlement`. Optional chaining on a
 * missing key silently yields `undefined` and a blank cell; `null` means
 * something else entirely, namely that no market was offered.
 */
export type Fixture = TeaserFixture | FreeFixture | FullFixture

/**
 * One competition as the API describes it.
 *
 * The three booleans named the same five leagues until the Primeira Liga,
 * Eredivisie and Süper Lig arrived, and they have come apart since:
 * `free_tier` is a pricing promise that deliberately did not widen, `priced`
 * means a market exists to quote against, and `stakeable` means the selection
 * rule was measured to earn there. Two leagues and four cups are priced and not
 * stakeable: their picks are Experimental and never carry a stake.
 *
 * None of the three can be worked out from the others, and no reason code
 * separates an unstakeable league from a quiet day — both come back as
 * `NO_QUALIFYING_SELECTION`. Read the flag; never infer scope from an empty
 * slate.
 */
export interface CompetitionInfo {
  competition_id: string
  name: string
  short_name: string
  icon_url: string | null
  free_tier: boolean
  priced: boolean
  stakeable: boolean
}

/**
 * One of StatPitch's staked picks, with the fixture it belongs to riding along
 * — clubs, crests, competition and kickoff — so a list of them renders without
 * a second call.
 */
export interface BetPick extends Selection {
  fixture_id: string
  competition_id: string
  competition_name: string
  competition_short_name: string
  competition_icon_url: string | null
  home_team: string
  away_team: string
  home_crest_url: string | null
  away_crest_url: string | null
  match_date: string
  commence_time: string | null
}

/**
 * A day of StatPitch's own picks. Pro and above; free and anonymous callers get
 * a 402.
 *
 * Most days this is empty, and an empty day is a **200 with a `reason`**, never
 * a 404. At most three picks a day across every competition, and usually none.
 */
export interface BetsToday {
  match_date: string
  /** The picks with a stake. `count` and `total_exposure` are about these only. */
  bets: BetPick[]
  /** Picks from leagues without evidence. Never a stake, never a recommendation. */
  experimental?: BetPick[]
  /** Length of `bets` after tier scoping. */
  count: number

  /**
   * The evidence behind these picks, and the reason none of them may be shown
   * without it: the rule has five seasons of measured closing-line value, but
   * the 25-book panel it runs on now has none — its calibration is inherited
   * rather than re-measured.
   *
   * The API guarantees this is non-null whenever `bets` is non-empty,
   * synthesising one from the stored rule status if the upstream string goes
   * missing. Typed nullable because the wire says so; treated as required.
   */
  caveat: string | null
  /** Always null today — the confidence tier is not deployed. */
  confidence_caveat: string | null
  /** Advisory-only notice, for the footer. */
  disclaimer: string | null

  /** Why the day is empty, in prose. */
  reason: string | null
  /** The same, structured. `cause` is the useful key. */
  empty_because: Record<string, unknown> | null
  /** Which limit stopped more picks being taken. */
  binding_constraint: string | null

  /** Selections graded, including those no bookmaker has priced yet. */
  assessed: number
  /** How many of today's outcomes had a real bookmaker price. */
  prices_checked?: number
  /** How many cleared the rule — not all of them were staked. */
  qualified_by_rule: number
  /** Sum of stake fractions. Tiny by design. */
  total_exposure: number

  /** Reference book, threshold, cap and evidence path. */
  selection_rule: Record<string, unknown> | null
  /**
   * Which competitions the rule was in scope for on the day these picks were
   * made — the same set as `stakeable`, delivered here so a bets panel needs
   * no second call.
   *
   * `null` means **not recorded**, which is true of any day synced before the
   * field shipped. It does not mean a scope of nothing, and the two must not
   * render alike.
   */
  selection_rule_competitions: string[] | null
  selection_rule_status: string | null
  config_status: string | null
  /** Always null today. */
  by_basis: Record<string, number> | null

  model_version: string | null
  config_version: string | null
  generated_at: string | null
  synced_at: string | null
}

/** The three dates the API currently considers live. Never derive these client-side. */
export interface ThreeDayWindow {
  yesterday: string
  today: string
  tomorrow: string
}

/**
 * One rolling window of the track record. `roi_pct` and `hit_rate_pct` are
 * already on a 0–100 scale, and are null — not zero — when nothing settled.
 */
export interface WindowRoi {
  bets: number
  wins: number
  staked_units: number
  returned_units: number
  pnl_units: number
  roi_pct: number | null
  hit_rate_pct: number | null
}

/** `week` is today and the six days before it; `month` is today and the previous 29. */
export interface BasisRoi {
  basis: Basis
  week: WindowRoi
  month: WindowRoi
}

export interface Stats {
  generated_for: string
  /** IANA zone the day boundaries are measured in, e.g. `America/Managua`. */
  timezone: string
  window: ThreeDayWindow
  fixtures_today: number
  fixtures_tomorrow: number
  date_confirmed_today: number
  high_confidence_today: number
  /** A 0–1 fraction, e.g. 0.7. */
  high_confidence_threshold: number
  value_bets_today: number
  /** StatPitch's own staked picks. A fixture can carry one of these and not a value bet. */
  rule_bets_today: number
  /** One entry per basis — three of them. Never assume a length. */
  roi: BasisRoi[]
}

/**
 * How a set of scored predictions did. Lower is better throughout, and every
 * average is null, never zero, when there is nothing to average.
 */
export interface PerformanceTotals {
  matches: number
  /** Over every scored match, so not comparable with `market_log_loss`. */
  log_loss: number | null
  brier: number | null
  matches_with_odds: number
  market_log_loss: number | null
  /** Model minus market on the same matches. Above 0 the model did worse. */
  gap: number | null
  /** Two standard errors of `gap`. Null for a single match. */
  gap_margin: number | null
  /** Whether `matches_with_odds` is enough to read anything into `gap`. */
  minimum_reached: boolean
}

export interface CompetitionPerformance extends PerformanceTotals {
  competition_id: string
}

/** How the picks of one label did, one unit on each. Averages are null, never zero. */
export interface PickTotals {
  /** Every recorded pick, including those that weren't shown. */
  picks: number
  /** Finished, with a closing price to compare with. */
  settled: number
  /** How much they beat the closing price. A fraction: 0.006 is 0.6%. */
  average_gain: number | null
  /** Two standard errors of `average_gain`. */
  gain_margin: number | null
  profit_units: number | null
  average_return: number | null
  minimum_reached: boolean
}

/** Side by side on purpose. Nothing may add the two together. */
export interface PickRecord {
  minimum_picks: number
  proven: PickTotals
  experimental: PickTotals
}

/** The public totals. `total` is null until the first copy exists, unlike 0 matches. */
export interface Performance {
  updated_at: string | null
  minimum_matches: number | null
  total: PerformanceTotals | null
  by_competition: CompetitionPerformance[]
  /** Null until the first copy that has them. */
  picks?: PickRecord | null
}

/** One banked bet. Append-only and permanent, unlike the fixture it came from. */
export interface SettledBet {
  id: number
  fixture_id: string
  competition_id: string
  home_team: string
  away_team: string
  match_date: string
  settled_at: string
  basis: Basis
  selection: MarketKey
  probability: number
  odds_taken: number
  stake_units: number
  kelly_fraction: number | null
  won: boolean
  /** `odds_taken - 1` on a winner, `-1` on a loser. */
  pnl_units: number
  home_score: number
  away_score: number
  model_version: string
}

/** One row of the market breakdown, derived from a Fixture. */
export interface Market {
  key: MarketKey
  market: string
  /** A 0–1 fraction. Null when the market was not quoted. */
  ev: number | null
  odds: number | null
  /** Always present — the model prices every market whether or not a book did. */
  prob: number
  /** Null both when unquoted and when the edge did not clear the minimum. */
  kelly: number | null
}

/** A collection response plus the `X-Total-Count` the API sets alongside it. */
export interface Page<T> {
  items: T[]
  total: number
}

export interface Pagination {
  offset?: number
  limit?: number
}

export interface FixtureQuery {
  day?: DayKey
  competition_id?: string
  value_bets_only?: boolean
}

export interface LedgerQuery extends Pagination {
  basis?: Basis
  competition_id?: string
}
