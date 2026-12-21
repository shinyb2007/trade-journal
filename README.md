<div align="center">

# Trade Journal

**Log setups, track R:R, and review execution.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-2962FF?style=for-the-badge&logo=vercel&logoColor=FFFFFF)](https://trade-journal-six-eta.vercel.app)
[![React + Vite](https://img.shields.io/badge/React%20%2B%20Vite-18%20%2F%206-131722?style=for-the-badge&logo=vite&logoColor=2962FF)](https://vitejs.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-131722?style=for-the-badge&logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%2B%20RLS%20%2B%20Edge-131722?style=for-the-badge&logo=supabase&logoColor=089981)](https://supabase.com/)
[![Gemini Vision](https://img.shields.io/badge/Gemini%20Vision-gemini--3.5--flash--lite-131722?style=for-the-badge&logo=googlegemini&logoColor=2962FF)](https://ai.google.dev/)

<br />

<img src="assets/preview.png" alt="Trade Journal Preview" width="100%" />

</div>

---

## Why Trade Journal?

Manual trade logging breaks down the moment markets move fast. **Trade Journal** turns a TradingView screenshot into a structured trade record in seconds—extracting the ticker, timeframe, direction, entry, stop loss, take profit, R:R, and date—inside a crisp **TradingView Light** workspace (`#FFFFFF` panels, `#F0F3FA` canvas, `1px` `#E0E3EB` hairlines, `#2962FF` / `#089981` / `#F23645` accents, and `tabular-nums` alignment) so you can focus on execution and post-trade review.

---

## Key Features

- **Chart-to-Trade Extraction (`Ctrl + V` / Drag-and-Drop)** — Paste a screenshot directly from your clipboard or drop a JPG, PNG, or WebP chart image to extract setup parameters automatically.
- **Client-Side SHA-256 Deduplication & Downscaling** — Computes the SHA-256 digest of the original file bytes in-browser via `crypto.subtle.digest` and downscales images to a max 1024px longest edge before upload.
- **Server-Side Sanity Checks & Computed Metrics** — Validates extracted levels server-side and computes Risk:Reward (`R:R`) and `move_pct` consistently.
- **`Needs Review` Flags** — Automatically flags ambiguous or incomplete extractions with explicit `review_reasons` so unverified setups stand out in your log.
- **Month-Wise Equity Curve** — Interactive Recharts area/line chart tracking cumulative PnL over time across closed trades (`win`, `loss`, `breakeven`), with a month selector (`All Months` or individual months) and compact summary stats.
- **Mistake Tracking & Breakdown Graph** — Quick-toggle mistake tags (`FOMO`, `Overtrading`, `Moved SL`, `Early Exit`, `Late Entry`, `No Plan`, `Revenge Trade`, `Bad Sizing`), detailed `mistake_notes`, and a horizontal bar chart showing mistake frequency and PnL impact.
- **Reflections Log** — Dedicated `what_went_well` reflection notes linked to each trade's ticker and PnL inside a compact review feed.
- **TradingView Light Workspace & Slide-Over Edit Drawer** — High-density white panels separated by crisp `1px` borders, a horizontal KPI strip (Win Rate, Net PnL, Avg R:R, Total Trades), filterable trades table, and a slide-over drawer for updating `status`, `pnl`, `tags`, `notes`, and psychology reflections.
- **Supabase Auth + Row Level Security (RLS)** — Supports Google OAuth and Email/Password sign-in, with strict per-user data isolation in `public.trades`.
- **Atomic Quota Protection + Optional BYOK** — Server-side quota enforcement (`consume_quota` / `refund_quota`) protects shared API usage, with an optional **Bring Your Own Gemini API Key** setting stored exclusively in `localStorage`.

---

## How It Works

```text
  [ Chart Screenshot ] (JPG / PNG / WebP · Drag-and-Drop or Ctrl + V)
           │
           ▼
  [ Browser Client ]
     ├─ Compute SHA-256 hash of original bytes (crypto.subtle.digest)
     └─ Downscale longest edge to ≤ 1024px & encode base64
           │
           │  POST /functions/v1/analyze-trade
           │  Headers: Authorization: Bearer <jwt>, optional x-gemini-key
           ▼
  [ Supabase Edge Function ]
     ├─ Verify JWT & check SHA-256 deduplication
     ├─ Atomic quota check (consume_quota / refund_quota on failure)
     ├─ Call Gemini Vision (gemini-3.5-flash-lite)
     ├─ Run sanity checks, compute R:R & move_pct, set needs_review
     └─ Insert into public.trades (scoped by user_id & RLS)
           │
           ▼
  [ TradingView Light Workspace ]
     └─ KPI Strip, Equity Curve, Mistake Breakdown, Trades Table & Edit Drawer
```

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide Icons |
| **Auth & Database** | Supabase Auth (Google OAuth + Email/Password), PostgreSQL with RLS |
| **Serverless Backend** | Supabase Edge Functions (Deno / TypeScript) |
| **Vision Extraction** | Google Gemini Vision (`gemini-3.5-flash-lite`) |
| **Deployment** | Vercel (Frontend), Supabase (Auth, DB, Edge Functions) |

---

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/shinyb2007/trade-journal.git
cd trade-journal
npm install
```

### 2. Configure frontend environment variables

Create `.env.local` in the project root:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 3. Configure Supabase Edge Function secrets & Database Schema

Set the required secrets in your Supabase project for the `analyze-trade` Edge Function:

```bash
supabase secrets set GEMINI_API_KEY=your-gemini-api-key
supabase secrets set GEMINI_MODEL_LITE=gemini-3.5-flash-lite
supabase secrets set GEMINI_MODEL_FLASH=gemini-2.5-flash
```

**Database Schema Note (`public.trades`)**:
In addition to extracted setup fields (`ticker`, `timeframe`, `direction`, `entry`, `stop_loss`, `take_profit`, `risk_reward`, `move_pct`, `visible_date`, `status`, `pnl`, `tags`, `notes`, `image_hash`, `needs_review`, `review_reasons`), `public.trades` includes trading psychology columns:
- `mistake_tags text[]` (with a GIN index on `mistake_tags`)
- `mistake_notes text`
- `what_went_well text`

Authenticated users have column-level `UPDATE` grants on `status`, `pnl`, `tags`, `notes`, `mistake_tags`, `mistake_notes`, and `what_went_well`.

### 4. Run locally or build for production

```bash
# Start development server
npm run dev

# Typecheck and build production bundle
npm run build
```

---

## Security & Privacy

- **No secrets in the repository**: `.env.local` is gitignored and never committed; only `VITE_SUPABASE_URL` and the public `VITE_SUPABASE_ANON_KEY` are exposed to the browser.
- **Row Level Security (RLS)**: All reads and updates on `public.trades` are scoped to the authenticated user (`auth.uid()`), with column-level `UPDATE` grants restricted to `status`, `pnl`, `tags`, `notes`, `mistake_tags`, `mistake_notes`, and `what_went_well`.
- **Client-side BYOK isolation**: If you provide your own Gemini API key in **Settings**, it is saved only in your browser's `localStorage` (`trade_journal_gemini_api_key`), sent only via the `x-gemini-key` request header to `analyze-trade`, and never stored in the database.

---

## Authors & Contributors

- **Shreeya Routray** ([@shinyb2007](https://github.com/shinyb2007)) — Lead Developer *(this implementation)*
- **Biswajit Paikaray** ([@biswa4012](https://github.com/biswa4012)) — Co-creator, Contributor & Trader *(workflow, real-world chart testing & feedback)*

---

## License

This project is licensed under the [MIT License](LICENSE).
