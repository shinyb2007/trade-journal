<div align="center">

# Trade Journal

*Stop guessing why you lose. Measure your discipline.*

[![Live App](https://img.shields.io/badge/Live%20App-Vercel-2962FF?style=flat-square&logo=vercel&logoColor=FFFFFF)](https://trade-journal-six-eta.vercel.app)
[![React](https://img.shields.io/badge/React-18-1E222D?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-1E222D?style=flat-square&logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-1E222D?style=flat-square&logo=vite&logoColor=FFD62E)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-1E222D?style=flat-square&logo=tailwindcss&logoColor=06B6D4)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%2B%20RLS%20%2B%20Edge-089981?style=flat-square&logo=supabase&logoColor=FFFFFF)](https://supabase.com/)
[![Vercel](https://img.shields.io/badge/Hosted%20on-Vercel-1E222D?style=flat-square&logo=vercel&logoColor=FFFFFF)](https://vercel.com/)

<br />

[Live Demo](https://trade-journal-six-eta.vercel.app) · [Features](#core-capabilities) · [Architecture](#architecture) · [Setup](#quick-start) · [Contributors](#contributors)

</div>

---

## Screenshots

### Dark Mode Workspace

![Dark Mode Workspace](assets/photo_6147922217812039017_w.jpg)

| Overview: Disciplined Equity Curve & Rule Leak | Playbook & Timing Leaderboard |
| :---: | :---: |
| ![Overview: Disciplined Equity Curve & Rule Leak](assets/photo_6147922217812039011_w.jpg) | ![Playbook & Timing Leaderboard](assets/photo_6147922217812039013_w.jpg) |

| Skill Tree, The Mirror & Coin Flip Challenge | Market News Pulse & Macro Calendar |
| :---: | :---: |
| ![Skill Tree, The Mirror & Coin Flip Challenge](assets/photo_6147922217812039014_w.jpg) | ![Market News Pulse & Macro Calendar](assets/photo_6147922217812039018_w.jpg) |

| Manual Trade Entry with Live R:R | AI Screenshot Extraction Modal |
| :---: | :---: |
| ![Manual Trade Entry with Live R:R](assets/photo_6147922217812039016_y.jpg) | ![AI Screenshot Extraction Modal](assets/photo_6147922217812039019_y.jpg) |

| Risk & Reality Check Calculator | 5-Step First-Time Onboarding Tour |
| :---: | :---: |
| ![Risk & Reality Check Calculator](assets/photo_6147922217812039015_x.jpg) | ![5-Step First-Time Onboarding Tour](assets/photo_6147922217812039012_w.jpg) |

---

## Why Trade Journal?

| Typical Spreadsheets | Trade Journal |
| :--- | :--- |
| Manual copy-pasting of prices and R:R | **AI screenshot parsing** (`analyze-trade`) with a **Pre-Save Review** step + **Manual Entry** |
| Raw equity curve with no behavioral context | **Actual vs. Disciplined ghost equity curve** showing the exact cost of rule-breaking trades |
| Guessing which habits hurt your account | **Rule Violation Leak** counter, **15-minute Tilt flag**, and **Mistake Breakdown** chart |
| Empty, silent days break tracking habits | **Pre-Market Check-In**, **Off-Day** streak protection, and **End-of-Day Shutdown** rituals |

---

## Core Capabilities

### Logging & Execution
- **Upload Screenshot (`analyze-trade`):** Drop or paste (`Ctrl+V`) a TradingView screenshot to extract ticker, direction, timeframe, entry, stop loss, take profit, and R:R, followed by a **Pre-Save Review & Tag** step.
- **Manual Entry:** Dedicated button alongside `Upload Screenshot` to type trade details directly with live R:R calculation.
- **Execution Metadata:** `LONG`/`SHORT` direction, outcome (`Open`/`Win`/`Loss`/`Breakeven`), **Good Loss vs. Bad Loss** classification, emotion pills, setup tag, mistake tags, execution stars (`1–3`), fees, hold time, and reflection notes.

### Analytics & Risk Math
All analytics compute client-side from `public.trades`:
- **Overview:** Actual vs. **"What-If" Disciplined Equity Curve**, Gross vs. Net PnL toggle, Rule Violation Leak counter, 0–100% Discipline Score, and an auto-generated *"What's My Edge?"* summary.
- **Playbook & Timing:** Setup Leaderboard with health badges (`Hot`, `Cooling`, `Hibernating`), Hold-Time Comparison (avg win vs. avg loss hold), Time-of-Day PnL breakdown, and a 12-week GitHub-style Calendar Heatmap.
- **Galleries:** **Hall of Fame** (best disciplined winners) vs. **Chart Graveyard** (worst losses / rule breaks), plus a Before/After screenshot slider and PNG Trade Card export in the edit drawer.
- **Fun & Sim:** 4-bar **Trader Skill Tree** (`Patience`, `Precision`, `Grit`, `Consistency`), **The Mirror** (inverse-habit PnL impact), and a 1,000-run **Coin Flip Challenge**.
- **Risk Calculator & Tilt Flag:** Position sizing from balance, risk %, entry, and stop loss; consecutive-loss half-risk warning; drawdown recovery `%` math; and automatic `Tilt?` flags on trades logged within 15 minutes of a loss.

### Discipline & Daily Rituals
- **Daily Logs (`public.daily_logs`):** Pre-Market **Check-In** (energy, morning bias, pinned focus rule), **Off-Day** logging (preserves your discipline streak), and **End-of-Day Shutdown** (closing mood + *Note for Tomorrow* shown the next morning).
- **Recovery & Focus:** 15-minute **Cooling-Off Timer** after losses, 3-second anti-tilt **Speed Bump** when logging 3+ trades in 15 minutes, and **Time Machine Note** to your future self.
- **Alter Ego Personas:** Switch between **Zen Monk**, **Strict Coach**, and **Brutal Roaster** in Settings for persona-matched greetings, loading lines, and empty states.
- **Workspace Controls:** `Hide $` / `Show $` privacy blur, `R-Mode` (R-multiples only), keyboard shortcuts (`N` log trade, `J`/`K` + `Enter` row navigation, `P` setup cheat sheet, `Ctrl+K` / `Cmd+K` command bar), filtered CSV export, print-ready PDF view, and a 5-step first-time onboarding tour.

### Market News Pulse
- Powered by the `fetch-news` Supabase Edge Function and cached in `public.news_cache`.
- Features a **Market Mood Gauge** (`Risk-On` / `Neutral` / `Risk-Off`), horizontal Economic Calendar mini-strip, `All` vs. `My Tickers` filter, custom muted keywords, a 3-bullet pre-market brief, and a post-mortem news lookup inside the trade edit drawer.

---

## Architecture

```text
  Browser (React + Vite + Tailwind CSS + Recharts)
     │
     ▼
  Supabase Auth & Row Level Security (RLS)
     │
     ├──► Postgres
     │       ├─ public.trades       (extracted levels, psychology, fees, status)
     │       ├─ public.daily_logs   (check-in, off-day, shutdown mood & notes)
     │       └─ public.news_cache   (20-min cached market pulse & macro calendar)
     │
     ├──► Edge Functions (Deno)
     │       ├─ analyze-trade       (Gemini Vision parsing, sanity checks, quota)
     │       └─ fetch-news          (RSS + Finnhub aggregation & mood scoring)
     │
     └──► Private Storage
             └─ trade-screenshots   (signed URLs for entry & exit charts)
```

---

## Quick Start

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

### 3. Deploy Edge Functions & set secrets

```bash
supabase functions deploy analyze-trade
supabase functions deploy fetch-news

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
- **Server-Side Secrets:** API keys (`GEMINI_API_KEY`, `FINNHUB_API_KEY`) stay strictly inside Supabase Edge Function secrets and are never exposed in client-side code. Optional BYOK Gemini keys in Settings are stored only in browser `localStorage`.
- **Private Screenshot Storage:** Chart images live in the private `trade-screenshots` bucket and are served via short-lived signed URLs.
- **Matte TradingView Design System:** Built on a flat, zero-glow Light / Dark / System palette (`#0F131A` dark canvas, `#1E222D` panels, `#2962FF` steel blue, `#089981` emerald, `#F23645` coral, `tabular-nums`).

---

## Contributors

<div align="center">

| Contributor | GitHub | Role |
| :--- | :--- | :--- |
| **Shreeya Routray** | [@shinyb2007](https://github.com/shinyb2007) | Lead Developer |
| **Biswajit Paikaray** | [@biswa4012](https://github.com/biswa4012) | Co-creator, Contributor & Trader |

</div>
