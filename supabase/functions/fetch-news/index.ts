import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

type NewsMood = 'bullish' | 'bearish' | 'neutral';
type NewsImpact = 'high' | 'medium' | 'low';
type MarketMood = 'risk_on' | 'neutral' | 'risk_off';

interface NewsItem {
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

interface EconomicEvent {
  id: string;
  title: string;
  currency: string;
  impact: 'high' | 'medium';
  time_label: string;
  day_label: string;
}

interface NewsPayload {
  market_mood: MarketMood;
  fetched_at: string;
  items: NewsItem[];
  economic_calendar: EconomicEvent[];
  degraded?: boolean;
}

const CACHE_TTL_MS = 20 * 60 * 1000;

const BULLISH_WORDS = [
  'rally',
  'surge',
  'soar',
  'gain',
  'jump',
  'beat',
  'record high',
  'breakout',
  'bullish',
  'upgrade',
  'rebound',
  'growth',
  'cut rates',
  'dovish',
];

const BEARISH_WORDS = [
  'plunge',
  'drop',
  'fall',
  'slump',
  'crash',
  'selloff',
  'sell-off',
  'miss',
  'bearish',
  'downgrade',
  'recession',
  'inflation',
  'hawkish',
  'warning',
  'fear',
  'tumble',
];

const HIGH_IMPACT_WORDS = [
  'fed',
  'fomc',
  'cpi',
  'ppi',
  'payroll',
  'nfp',
  'gdp',
  'rbi',
  'ecb',
  'rate',
  'inflation',
  'earnings',
  'guidance',
  'tariff',
  'central bank',
];

const KNOWN_TICKERS = [
  'SPY',
  'QQQ',
  'AAPL',
  'MSFT',
  'NVDA',
  'TSLA',
  'AMZN',
  'META',
  'GOOGL',
  'AMD',
  'BTC',
  'ETH',
  'NIFTY',
  'BANKNIFTY',
  'RELIANCE',
  'TCS',
  'INFY',
  'HDFCBANK',
  'GOLD',
  'EURUSD',
];

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(regex);
  return match ? decodeXmlEntities(match[1]) : '';
}

function classifyMood(text: string): NewsMood {
  const lower = text.toLowerCase();
  let bull = 0;
  let bear = 0;
  for (const w of BULLISH_WORDS) {
    if (lower.includes(w)) bull += 1;
  }
  for (const w of BEARISH_WORDS) {
    if (lower.includes(w)) bear += 1;
  }
  if (bull > bear) return 'bullish';
  if (bear > bull) return 'bearish';
  return 'neutral';
}

function classifyImpact(text: string): NewsImpact {
  const lower = text.toLowerCase();
  for (const w of HIGH_IMPACT_WORDS) {
    if (lower.includes(w)) return 'high';
  }
  if (lower.includes('market') || lower.includes('stock') || lower.includes('index')) {
    return 'medium';
  }
  return 'low';
}

function extractTickers(text: string): string[] {
  const upper = text.toUpperCase();
  const found: string[] = [];
  for (const ticker of KNOWN_TICKERS) {
    const regex = new RegExp(`\\b${ticker}\\b`);
    if (regex.test(upper)) {
      found.push(ticker);
    }
  }
  return found.slice(0, 4);
}

function summarizeHeadline(desc: string, title: string): string {
  const clean = desc.trim();
  if (!clean || clean.toLowerCase() === title.toLowerCase()) {
    return title;
  }
  return clean.length > 140 ? `${clean.slice(0, 137)}...` : clean;
}

async function fetchRssFeed(url: string, sourceName: string): Promise<NewsItem[]> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'TradeJournal/1.0' },
    });
    clearTimeout(timeout);
    if (!res.ok) return [];
    const xml = await res.text();
    const items = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];

    return items.slice(0, 10).map((block, idx) => {
      const title = extractTag(block, 'title');
      const link = extractTag(block, 'link');
      const pubDate = extractTag(block, 'pubDate');
      const desc = extractTag(block, 'description');
      const combined = `${title} ${desc}`;
      const parsedDate = pubDate ? new Date(pubDate) : new Date();
      const isoDate = Number.isNaN(parsedDate.getTime())
        ? new Date().toISOString()
        : parsedDate.toISOString();

      return {
        id: `${sourceName.toLowerCase().replace(/\s+/g, '-')}-${idx}-${title.slice(0, 16)}`,
        title,
        source: sourceName,
        url: link || url,
        published_at: isoDate,
        tickers: extractTickers(combined),
        mood: classifyMood(combined),
        impact: classifyImpact(combined),
        summary: summarizeHeadline(desc, title),
      };
    }).filter((item) => item.title.length > 0);
  } catch {
    return [];
  }
}

async function fetchFinnhubNews(apiKey: string): Promise<NewsItem[]> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(
      `https://finnhub.io/api/v1/news?category=general&token=${encodeURIComponent(apiKey)}`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];

    return data.slice(0, 10).map((raw: Record<string, unknown>, idx: number) => {
      const title = String(raw.headline ?? '').trim();
      const summary = String(raw.summary ?? title).trim();
      const combined = `${title} ${summary}`;
      const ts = typeof raw.datetime === 'number' ? raw.datetime * 1000 : Date.now();
      return {
        id: `finnhub-${raw.id ?? idx}`,
        title,
        source: String(raw.source ?? 'Finnhub'),
        url: String(raw.url ?? 'https://finnhub.io'),
        published_at: new Date(ts).toISOString(),
        tickers: extractTickers(combined),
        mood: classifyMood(combined),
        impact: classifyImpact(combined),
        summary: summary.length > 140 ? `${summary.slice(0, 137)}...` : summary,
      };
    }).filter((i) => i.title.length > 0);
  } catch {
    return [];
  }
}

function buildEconomicCalendar(): EconomicEvent[] {
  return [
    {
      id: 'cal-us-open',
      title: 'US Market Open / Opening Range',
      currency: 'USD',
      impact: 'high',
      time_label: '09:30 EST',
      day_label: 'Daily',
    },
    {
      id: 'cal-cpi',
      title: 'US CPI / Core Inflation Watch',
      currency: 'USD',
      impact: 'high',
      time_label: '08:30 EST',
      day_label: 'Macro',
    },
    {
      id: 'cal-fomc',
      title: 'FOMC Rate Decision & Powell Presser',
      currency: 'USD',
      impact: 'high',
      time_label: '14:00 EST',
      day_label: 'Macro',
    },
    {
      id: 'cal-india-open',
      title: 'NSE / Nifty 50 Cash Open',
      currency: 'INR',
      impact: 'medium',
      time_label: '09:15 IST',
      day_label: 'Daily',
    },
    {
      id: 'cal-nfp',
      title: 'US Non-Farm Payrolls & Unemployment',
      currency: 'USD',
      impact: 'high',
      time_label: '08:30 EST',
      day_label: 'Macro',
    },
  ];
}

function computeMarketMood(items: NewsItem[]): MarketMood {
  if (items.length === 0) return 'neutral';
  let score = 0;
  for (const item of items) {
    if (item.mood === 'bullish') score += 1;
    else if (item.mood === 'bearish') score -= 1;
  }
  if (score >= 3) return 'risk_on';
  if (score <= -3) return 'risk_off';
  return 'neutral';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const finnhubKey = Deno.env.get('FINNHUB_API_KEY') ?? '';

    const supabaseAdmin = createClient(supabaseUrl, serviceKey);

    let forceRefresh = false;
    if (req.method === 'POST') {
      try {
        const body = await req.json();
        forceRefresh = Boolean(body?.force);
      } catch {
        // Ignore empty body
      }
    }

    // Check cache first
    const { data: cachedRow } = await supabaseAdmin
      .from('news_cache')
      .select('payload, fetched_at')
      .eq('id', 'market_pulse')
      .maybeSingle();

    if (!forceRefresh && cachedRow?.fetched_at && cachedRow?.payload) {
      const ageMs = Date.now() - new Date(cachedRow.fetched_at).getTime();
      if (Number.isFinite(ageMs) && ageMs < CACHE_TTL_MS) {
        return new Response(JSON.stringify(cachedRow.payload), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    // Fetch live feeds in parallel
    const feedPromises: Promise<NewsItem[]>[] = [
      fetchRssFeed('https://finance.yahoo.com/news/rssindex', 'Yahoo Finance'),
      fetchRssFeed(
        'https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms',
        'Economic Times'
      ),
      fetchRssFeed('https://www.moneycontrol.com/rss/marketreports.xml', 'Moneycontrol'),
    ];
    if (finnhubKey) {
      feedPromises.push(fetchFinnhubNews(finnhubKey));
    }

    const results = await Promise.all(feedPromises);
    const merged = results
      .flat()
      .sort(
        (a, b) =>
          new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
      );

    // Deduplicate by normalized title
    const seen = new Set<string>();
    const uniqueItems: NewsItem[] = [];
    for (const item of merged) {
      const key = item.title.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      uniqueItems.push(item);
      if (uniqueItems.length >= 30) break;
    }

    if (uniqueItems.length === 0 && cachedRow?.payload) {
      return new Response(JSON.stringify({ ...cachedRow.payload, degraded: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const payload: NewsPayload = {
      market_mood: computeMarketMood(uniqueItems),
      fetched_at: new Date().toISOString(),
      items: uniqueItems,
      economic_calendar: buildEconomicCalendar(),
      degraded: uniqueItems.length === 0,
    };

    await supabaseAdmin.from('news_cache').upsert(
      {
        id: 'market_pulse',
        payload,
        fetched_at: payload.fetched_at,
      },
      { onConflict: 'id' }
    );

    return new Response(JSON.stringify(payload), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Failed to fetch market news.',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
