export type TradeStatus = 'unset' | 'open' | 'win' | 'loss' | 'breakeven';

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
  image_hash?: string | null;
  needs_review?: boolean | null;
  review_reasons?: string[] | null;
}

export interface TradeUpdatePayload {
  status: TradeStatus;
  pnl: number | null;
  tags: string[];
  notes: string | null;
  mistake_tags: string[];
  mistake_notes: string | null;
  what_went_well: string | null;
}

export interface NormalizedAnalyzeResult {
  extracted: ExtractedTradeFields;
  needs_review: boolean;
  review_reasons: string[];
  raw: Record<string, unknown>;
}
