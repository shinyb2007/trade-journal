import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  CandlestickChart,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  Play,
  Sparkles,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export function AuthScreen() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!isSupabaseConfigured) {
      setError('Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local first.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signin') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setMessage('Account created. Check your inbox to confirm your email before signing in.');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setError(null);
    setMessage(null);

    if (!isSupabaseConfigured) {
      setError('Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local first.');
      return;
    }

    setOauthLoading(true);
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      });
      if (oauthError) throw oauthError;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
      setOauthLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-terminal-canvas flex items-center justify-center p-4 sm:p-6 lg:p-10">
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Panel: Floating Bento Auth Card */}
        <div className="lg:col-span-6 flex flex-col justify-center">
          <div className="bento-card rounded-3xl p-6 sm:p-8 lg:p-10 shadow-2xl shadow-black/60">
            {/* Glowing Acid-Lime Candlestick-Play Logo Mark */}
            <div className="flex items-center gap-3.5 mb-7">
              <div className="relative h-12 w-12 rounded-2xl bg-[#C8F135] text-[#0B0D0E] flex items-center justify-center shadow-[0_0_28px_rgba(200,241,53,0.35)]">
                <CandlestickChart className="h-6 w-6 stroke-[2.2]" />
                <span className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-[#0D0F12] border border-white/15 flex items-center justify-center text-[#C8F135]">
                  <Play className="h-2.5 w-2.5 fill-current ml-0.5" />
                </span>
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[#C8F135]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C8F135] animate-pulse" />
                  TERMINAL v2
                </span>
                <p className="text-xs text-slate-400 mt-1">AI-vision chart execution journal</p>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-50 leading-[1.15]">
              Capture charts.{' '}
              <span className="text-[#C8F135]">Track your edge.</span>
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Drop a TradingView screenshot, extract levels in seconds, and log every R:R.
            </p>

            {!isSupabaseConfigured && (
              <div className="mt-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-amber-300">Supabase environment not configured</p>
                  <p className="mt-0.5 text-amber-200/80">
                    Update <code className="font-mono text-amber-100">.env.local</code> with your{' '}
                    <code className="font-mono text-amber-100">VITE_SUPABASE_URL</code> and{' '}
                    <code className="font-mono text-amber-100">VITE_SUPABASE_ANON_KEY</code>.
                  </p>
                </div>
              </div>
            )}

            {/* Polished White Continue with Google Button */}
            <div className="mt-7">
              <button
                type="button"
                disabled={loading || oauthLoading}
                onClick={handleGoogleSignIn}
                className="w-full rounded-2xl bg-[#F5F7F2] hover:bg-white disabled:opacity-60 disabled:cursor-not-allowed text-[#0B0D0E] font-semibold text-sm py-3 px-4 transition-all shadow-lg shadow-black/30 hover:shadow-[#C8F135]/10 flex items-center justify-center gap-2.5"
              >
                {oauthLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#0B0D0E]" />
                ) : (
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.04v3.14C3.05 21.15 7.21 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.03 14.02A7.2 7.2 0 0 1 4.65 12c0-.7.13-1.38.38-2.02V6.84H1.04A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.04 5.16l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.79 0 3.4.62 4.67 1.82l3.5-3.5C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.85 1.04 6.84l3.99 3.14c.98-2.94 3.73-5.23 6.97-5.23Z"
                    />
                  </svg>
                )}
                <span>Continue with Google</span>
              </button>
            </div>

            {/* Clean Divider */}
            <div className="relative my-6 flex items-center">
              <div className="flex-grow border-t border-white/10" />
              <span className="mx-3 shrink-0 text-[11px] font-medium uppercase tracking-widest text-slate-500">
                or enter manually
              </span>
              <div className="flex-grow border-t border-white/10" />
            </div>

            {/* Mode Tabs */}
            <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#0D0F12] p-1 border border-white/5 mb-5">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                  setMessage(null);
                }}
                className={`rounded-xl py-2 text-xs font-semibold transition-colors ${
                  mode === 'signin'
                    ? 'bg-[#1E2228] text-slate-100 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setMessage(null);
                }}
                className={`rounded-xl py-2 text-xs font-semibold transition-colors ${
                  mode === 'signup'
                    ? 'bg-[#1E2228] text-slate-100 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Email
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="trader@terminal.io"
                    className="w-full rounded-2xl border border-white/10 bg-[#0D0F12] pl-10 pr-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[#C8F135]/70 focus:outline-none focus:ring-2 focus:ring-[#C8F135]/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-2xl border border-white/10 bg-[#0D0F12] pl-10 pr-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[#C8F135]/70 focus:outline-none focus:ring-2 focus:ring-[#C8F135]/20"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {message && (
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300 flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{message}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || oauthLoading}
                className="w-full rounded-2xl bg-[#C8F135] hover:bg-[#d5f754] disabled:opacity-60 disabled:cursor-not-allowed text-[#0B0D0E] font-bold text-sm py-3 transition-all shadow-[0_0_24px_rgba(200,241,53,0.2)] flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{mode === 'signin' ? 'Access Terminal' : 'Create Terminal'}</span>
                {!loading && <ArrowUpRight className="h-4 w-4 stroke-[2.5]" />}
              </button>
            </form>
          </div>
        </div>

        {/* Right Panel: Animated SVG + CSS Keyframes Trading Canvas */}
        <div className="lg:col-span-6 hidden lg:flex flex-col justify-between bento-card rounded-3xl p-8 relative overflow-hidden">
          {/* Subtle Horizontal Shimmer Scanline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-transparent via-[#C8F135]/10 to-transparent animate-shimmer-sweep"
          />

          {/* Top Floating Micro-Pills */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#C8F135] text-[#0B0D0E] px-3.5 py-1.5 text-xs font-bold shadow-[0_0_20px_rgba(200,241,53,0.25)] animate-float-pill">
              <ArrowUpRight className="h-3.5 w-3.5 stroke-[2.5]" />
              <span className="font-mono tabular-nums">+15.4% Win Streak</span>
            </div>

            <div
              className="inline-flex items-center gap-2 rounded-full bg-[#F5F7F2] text-[#0B0D0E] px-3.5 py-1.5 text-xs font-bold shadow-lg animate-float-pill"
              style={{ animationDelay: '0.8s' }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Vision</span>
            </div>
          </div>

          {/* Center SVG Candlestick + Self-Drawing Trajectory */}
          <div className="relative z-10 my-6 flex-1 flex items-center justify-center">
            <svg
              viewBox="0 0 460 300"
              className="w-full h-auto max-h-[340px] overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="limeGlow" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#C8F135" stopOpacity="1" />
                </linearGradient>
                <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Hairline horizontal price guides */}
              <line x1="20" y1="60" x2="440" y2="60" stroke="rgba(255,255,255,0.06)" strokeDasharray="4 6" />
              <line x1="20" y1="140" x2="440" y2="140" stroke="rgba(255,255,255,0.06)" strokeDasharray="4 6" />
              <line x1="20" y1="220" x2="440" y2="220" stroke="rgba(255,255,255,0.06)" strokeDasharray="4 6" />

              {/* Animated Candlesticks */}
              <g className="animate-candle-bob" style={{ animationDelay: '0s' }}>
                <line x1="56" y1="175" x2="56" y2="245" stroke="#F43F5E" strokeWidth="2" />
                <rect x="46" y="190" width="20" height="40" rx="5" fill="#F43F5E" fillOpacity="0.85" />
              </g>

              <g className="animate-candle-bob" style={{ animationDelay: '0.4s' }}>
                <line x1="104" y1="160" x2="104" y2="232" stroke="#10B981" strokeWidth="2" />
                <rect x="94" y="176" width="20" height="42" rx="5" fill="#10B981" />
              </g>

              <g className="animate-candle-bob" style={{ animationDelay: '0.8s' }}>
                <line x1="152" y1="150" x2="152" y2="215" stroke="#F43F5E" strokeWidth="2" />
                <rect x="142" y="165" width="20" height="34" rx="5" fill="#F43F5E" fillOpacity="0.85" />
              </g>

              <g className="animate-candle-bob" style={{ animationDelay: '1.2s' }}>
                <line x1="200" y1="125" x2="200" y2="195" stroke="#C8F135" strokeWidth="2" />
                <rect x="190" y="138" width="20" height="46" rx="5" fill="#C8F135" />
              </g>

              <g className="animate-candle-bob" style={{ animationDelay: '1.6s' }}>
                <line x1="248" y1="105" x2="248" y2="178" stroke="#10B981" strokeWidth="2" />
                <rect x="238" y="118" width="20" height="44" rx="5" fill="#10B981" />
              </g>

              <g className="animate-candle-bob" style={{ animationDelay: '2.0s' }}>
                <line x1="296" y1="98" x2="296" y2="155" stroke="#F43F5E" strokeWidth="2" />
                <rect x="286" y="110" width="20" height="28" rx="5" fill="#F43F5E" fillOpacity="0.85" />
              </g>

              <g className="animate-candle-bob" style={{ animationDelay: '2.4s' }}>
                <line x1="344" y1="62" x2="344" y2="140" stroke="#C8F135" strokeWidth="2" />
                <rect x="334" y="74" width="20" height="52" rx="5" fill="#C8F135" />
              </g>

              <g className="animate-candle-bob" style={{ animationDelay: '2.8s' }}>
                <line x1="392" y1="36" x2="392" y2="112" stroke="#C8F135" strokeWidth="2" />
                <rect x="382" y="48" width="20" height="48" rx="5" fill="#C8F135" />
              </g>

              {/* Glowing Self-Drawing Trajectory Curve + Arrowhead */}
              <path
                d="M 48 232 C 125 225, 170 160, 240 142 C 300 126, 345 88, 412 40"
                fill="none"
                stroke="url(#limeGlow)"
                strokeWidth="3.5"
                strokeLinecap="round"
                filter="url(#softGlow)"
                className="animate-draw-trajectory"
              />
              <circle cx="412" cy="40" r="6" fill="#C8F135" filter="url(#softGlow)" />
            </svg>
          </div>

          {/* Bottom Floating Micro-Pill & Caption */}
          <div className="relative z-10 flex items-center justify-between gap-4 pt-4 border-t border-white/5">
            <div>
              <p className="text-xs font-semibold text-slate-200">Instant Setup Extraction</p>
              <p className="text-xs text-slate-500 mt-0.5">
                SHA-256 deduplicated screenshots · RLS protected
              </p>
            </div>
            <div
              className="inline-flex items-center gap-2 rounded-full bg-[#0D0F12] border border-[#C8F135]/40 px-3.5 py-1.5 text-xs font-bold text-[#C8F135] font-mono tabular-nums animate-float-pill"
              style={{ animationDelay: '1.4s' }}
            >
              3.2x R:R
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
