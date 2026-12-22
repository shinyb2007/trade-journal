# Trade Journal

A matte, TradingView-inspired trade journaling and discipline workspace built with **React, Vite, TypeScript, Tailwind CSS, Recharts, and Supabase**. It combines AI chart screenshot parsing, manual trade entry, rule-based analytics, daily check-in/shutdown rituals, risk math, and a cached market news pulse in a single distraction-free interface.

**Live App:** https://trade-journal-six-eta.vercel.app

---

## Screenshots

Screenshots coming soon. Tip: enable **Hide $** before capturing from a personal account.

<!--
| Workspace | Analytics |
| :---: | :---: |
| ![Dashboard Overview](assets/dashboard-overview.png) | ![Analytics Overview](assets/analytics-overview.png) |

| Playbook & Timing | Manual Entry |
| :---: | :---: |
| ![Playbook & Timing](assets/analytics-playbook.png) | ![Manual Entry](assets/manual-entry.png) |

| Market News Pulse | Risk Calculator |
| :---: | :---: |
| ![Market News Pulse](assets/news-pulse.png) | ![Risk Calculator](assets/risk-calculator.png) |
-->

---

## Features

### Trade Logging
- **Upload Screenshot (AI Parsing):** Drop or paste a chart screenshot to extract ticker, direction, timeframe, entry, stop loss, take profit, and R:R via the `analyze-trade` Supabase Edge Function, with a **Pre-Save Review & Tag** step before saving.
- **Manual Entry:** Dedicated `Manual Entry` button alongside `Upload Screenshot` to type trade details directly, with live R:R calculation.
- **Rich Trade Metadata:** Direction (`LONG`/`SHORT`), outcome (`Open`/`Win`/`Loss`/`Breakeven`), Good Loss vs. Bad Loss classification, emotion, setup tag, mistake tags, execution stars (`1–3`), fees, hold time, and reflection notes.

### Smart Analytics & Risk Math
All analytics are computed client-side from `public.trades`:
- **Overview Tab:** Actual vs. **"What-If" Disciplined Equity Curve** (excludes trades with mistakes, bad losses, or bypassed rules), Gross vs. Net PnL toggle, Rule Violation Leak counter, 0–100% Discipline Score, and an auto-generated *"What's My Edge?"* summary.
- **Playbook & Timing Tab:** Setup Leaderboard with health badges (`Hot`, `Cooling`, `Hibernating`), Hold-Time Comparison (avg win vs. avg loss hold), Time-of-Day PnL breakdown, and a 12-week GitHub-style Calendar Heatmap.
- **Galleries Tab:** **Hall of Fame** (best disciplined winners) vs. **Chart Graveyard** (worst losses / rule breaks) plus a Before/After screenshot slider and Trade Card PNG export in the edit drawer.
- **Fun & Sim Tab:** 4-bar **Trader Skill Tree** (`Patience`, `Precision`, `Grit`, `Consistency`), **The Mirror** (inverse-habit PnL impact), and a 1,000-run client-side **Coin Flip Challenge**.
- **Risk Calculator:** Position sizing from account balance, risk %, entry, and stop loss; consecutive-loss half-risk warning; and drawdown recovery `%` math.
- **Tilt / Revenge Flag:** Highlights trades logged within 15 minutes of a previous loss.

### Daily Journaling & Focus Tools
- **Pre-Market Check-In & Off-Day Logging:** Track daily energy, morning bias, and pinned focus rule in `public.daily_logs`. Logging a **No-Trade / Off-Day** preserves your discipline streak.
- **End-of-Day Shutdown Ritual:** 2-minute closing mood recap and a *Note for Tomorrow* displayed the next morning.
- **Cooling-Off Timer & Speed Bump:** Optional 15-minute cooldown banner after losses and a 3-second breathe countdown if 3+ trades are logged within 15 minutes.
- **Time Machine Note:** Optional note-to-future-self shown above the save button on the next trade.
- **Alter Ego Personas:** Switch between **Zen Monk**, **Strict Coach**, and **Brutal Roaster** in Settings for persona-matched greetings, loading messages, and empty states.
- **Privacy & View Toggles:** `Hide $` / `Show $` balance blur mode and `R-Mode` (R-multiple only view).
- **Keyboard Shortcuts:** `N` (log trade), `J`/`K` (navigate rows), `Enter` (open edit drawer), `P` (setup cheat sheet), `Ctrl+K` / `Cmd+K` (command bar).
- **Export:** Filtered CSV download and print-ready PDF view.
- **First-Time Onboarding Tour:** 5-step guided walkthrough shown once on first login (replayable from Settings).

### Live Market News Pulse
- Powered by the `fetch-news` Supabase Edge Function and cached in `public.news_cache`.
- Includes a **Market Mood Gauge** (`Risk-On` / `Neutral` / `Risk-Off`), economic calendar mini-strip, `All` vs. `My Tickers` filter, custom muted keywords, a 3-bullet pre-market brief, and a post-mortem news link inside the trade edit drawer.

---

## Tech Stack

- **Frontend:** React, Vite, TypeScript, Tailwind CSS, Recharts
- **Backend / Database:** Supabase (Auth, Postgres with RLS, Storage, Edge Functions)
- **Hosting:** Vercel
- **Design System:** Flat, matte TradingView-inspired Light / Dark / System theme (`#089981` emerald, `#F23645` coral, `#2962FF` steel blue, `tabular-nums`)

---

## Project Setup

### 1. Clone & install

```bash
git clone https://github.com/shinyb2007/trade-journal.git
cd trade-journal
npm install
```

### 2. Environment variables

Create `.env.local` in the project root:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 3. Database & Edge Functions

Deploy the Supabase schema (`public.trades`, `public.daily_logs`, `public.news_cache`) and Edge Functions (`analyze-trade`, `fetch-news`), then configure your server-side secrets:

```bash
supabase secrets set GEMINI_API_KEY=your-gemini-api-key
supabase secrets set GEMINI_MODEL_LITE=gemini-3.5-flash-lite
supabase secrets set GEMINI_MODEL_FLASH=gemini-2.5-flash
supabase secrets set FINNHUB_API_KEY=your-optional-finnhub-key
```

### 4. Run locally

```bash
npm run dev
```

### 5. Build for production

```bash
npm run build
```

---

## Security & Privacy

- **Row Level Security (RLS):** All reads and updates on `public.trades` and `public.daily_logs` are scoped to the authenticated user (`auth.uid()`).
- **Server-Side Secrets:** API keys (`GEMINI_API_KEY`, `FINNHUB_API_KEY`) live strictly in Supabase Edge Function secrets and are never exposed in client-side code. Optional BYOK Gemini keys in Settings are stored only in browser `localStorage`.
- **Private Screenshot Storage:** Chart images are stored in a private `trade-screenshots` bucket and accessed via short-lived signed URLs.

---

## Contributors

- **Shreeya Routray** — [@shinyb2007](https://github.com/shinyb2007)
- **Biswajit Paikaray** — [@biswa4012](https://github.com/biswa4012)
