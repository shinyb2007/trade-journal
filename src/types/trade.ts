export type TradeStatus = 'unset' | 'open' | 'win' | 'loss' | 'breakeven';

export type TradeEmotion =
  | 'Calm'
  | 'Confident'
  | 'Anxious'
  | 'FOMO'
  | 'Tilted'
  | 'Bored';

export interface PartialExit {
  price: number;
  size_pct: number;
  note?: string;
}

export interface ExtractedTradeFields {
  ticker: string | null;
  timeframe: string | null;
  direction: string | null;
  entry: number | null;
  stop_loss: number | null;
  take_profit: number | null;
  risk_reward: number | null;
  move_pct: number | null;
  visible_date: string | null;
}

export interface Trade extends ExtractedTradeFields {
  id: string;
  user_id?: string;
  created_at: string;
  status: TradeStatus;
  pnl: number | null;
  tags: string[] | null;
  notes: string | null;
  mistake_tags: string[] | null;
  mistake_notes: string | null;
  what_went_well: string | null;
  emotion: string | null;
  setup_tag: string | null;
  execution_stars: number | null;
  loss_type: string | null;
  session: string | null;
  fee_amount: number | null;
  hold_minutes: number | null;
  is_rule_bypass: boolean | null;
  is_revenge_flag: boolean | null;
  image_path?: string | null;
  exit_image_path: string | null;
  partial_exits: PartialExit[] | null;
  image_hash?: string | null;
  needs_review?: boolean | null;
  review_reasons?: string[] | null;
}

export interface TradeUpdatePayload {
  status: TradeStatus;
  pnl: number | null;
  tags: string[];
  notes: string;
  mistake_tags: string[];
  mistake_notes: string;
  what_went_well: string;
  emotion: string | null;
  setup_tag: string | null;
  execution_stars: number | null;
}

export interface NormalizedAnalyzeResult {
  tradeId: string | null;
  extracted: ExtractedTradeFields;
  needs_review: boolean;
  review_reasons: string[];
  raw: Record<string, unknown>;
}

export type EnergyLevel = 'high' | 'normal' | 'low';

export interface DailyLog {
  id: string;
  user_id: string;
  day: string;
  energy: EnergyLevel | null;
  pre_market_bias: string | null;
  daily_rule: string | null;
  is_off_day: boolean;
  off_day_reason: string | null;
  shutdown_mood: string | null;
  next_day_note: string | null;
  created_at: string;
}

export type NewsMood = 'bullish' | 'bearish' | 'neutral';
export type NewsImpact = 'high' | 'medium' | 'low';
export type MarketMood = 'risk_on' | 'neutral' | 'risk_off';

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  url: string;
  published_at: string;
  tickers: string[];
  mood: NewsMood;
  impact: NewsImpact;
  summary: string;
}

export interface EconomicEvent {
  id: string;
  title: string;
  currency: string;
  impact: 'high' | 'medium';
  time_label: string;
  day_label: string;
}

export interface NewsPayload {
  market_mood: MarketMood;
  fetched_at: string;
  items: NewsItem[];
  economic_calendar: EconomicEvent[];
  degraded?: boolean;
}
