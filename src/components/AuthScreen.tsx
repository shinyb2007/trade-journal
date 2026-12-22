import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Lock, Mail } from 'lucide-react';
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
    <div className="min-h-screen bg-[#F0F3FA] dark:bg-[#131722] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Panel: Clean Auth Form */}
        <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
          {/* Flat Geometric Candlestick Logo Mark */}
          <div className="flex items-center gap-3 mb-6">
            <div className="h-9 w-9 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                <line x1="6" y1="4" x2="6" y2="20" stroke="#F23645" strokeWidth="1.75" />
                <rect x="4" y="8" width="4" height="8" rx="0.75" fill="#F23645" />
                <line x1="12" y1="3" x2="12" y2="19" stroke="#089981" strokeWidth="1.75" />
                <rect x="10" y="6" width="4" height="9" rx="0.75" fill="#089981" />
                <line x1="18" y1="5" x2="18" y2="21" stroke="#2962FF" strokeWidth="1.75" />
                <rect x="16" y="9" width="4" height="7" rx="0.75" fill="#2962FF" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-[#131722] dark:text-[#D1D4DC]">
                Trade Journal
              </h1>
              <p className="text-xs text-[#787B86]">
                Log setups, track R:R, and review execution.
              </p>
            </div>
          </div>

          {!isSupabaseConfigured && (
            <div className="mb-5 rounded-md border border-[#F59E0B]/40 bg-[#FEF3C7] dark:bg-[#F59E0B]/15 px-3.5 py-2.5 text-xs text-[#92400E] dark:text-[#FBBF24] flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Supabase environment not configured</p>
                <p className="mt-0.5">
                  Update <code className="font-mono">.env.local</code> with your{' '}
                  <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>.
                </p>
              </div>
            </div>
          )}

          {/* Outlined Google Button */}
          <button
            type="button"
            disabled={loading || oauthLoading}
            onClick={handleGoogleSignIn}
            className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] disabled:opacity-60 disabled:cursor-not-allowed text-[#131722] dark:text-[#D1D4DC] font-medium text-sm py-2.5 px-4 transition-colors flex items-center justify-center gap-2.5"
          >
            {oauthLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#787B86]" />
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

          {/* Simple "or" Divider */}
          <div className="relative my-5 flex items-center">
            <div className="flex-grow border-t border-[#E0E3EB] dark:border-[#2A2E39]" />
            <span className="mx-3 shrink-0 text-xs text-[#787B86]">or</span>
            <div className="flex-grow border-t border-[#E0E3EB] dark:border-[#2A2E39]" />
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 rounded-md bg-[#F0F3FA] dark:bg-[#131722] p-1 border border-[#E0E3EB] dark:border-[#2A2E39] mb-4">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
                setMessage(null);
              }}
              className={`rounded py-1.5 text-xs font-semibold transition-colors ${
                mode === 'signin'
                  ? 'bg-white dark:bg-[#2A2E39] text-[#131722] dark:text-[#D1D4DC] border border-[#E0E3EB] dark:border-transparent'
                  : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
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
              className={`rounded py-1.5 text-xs font-semibold transition-colors ${
                mode === 'signup'
                  ? 'bg-white dark:bg-[#2A2E39] text-[#131722] dark:text-[#D1D4DC] border border-[#E0E3EB] dark:border-transparent'
                  : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                Email
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-[#787B86] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] pl-9 pr-3 py-2 text-sm text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#787B86] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] pl-9 pr-3 py-2 text-sm text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-md border border-[#F23645]/30 bg-[#FDECEF] dark:bg-[#F23645]/10 px-3 py-2 text-xs text-[#F23645] flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {message && (
              <div className="rounded-md border border-[#089981]/30 bg-[#E6F5F2] dark:bg-[#26A69A]/15 px-3 py-2 text-xs text-[#089981] dark:text-[#26A69A] flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{message}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || oauthLoading}
              className="w-full rounded-md bg-[#2962FF] hover:bg-[#1E53E5] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm py-2.5 transition-colors flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{mode === 'signin' ? 'Sign In' : 'Create Account'}</span>
            </button>
          </form>
        </div>

        {/* Right Panel: Minimal TradingView-Style Chart Illustration */}
        <div className="lg:col-span-6 hidden lg:flex flex-col justify-between bg-[#F8F9FD] dark:bg-[#131722]/60 border-l border-[#E0E3EB] dark:border-[#2A2E39] p-8">
          <div className="flex items-center justify-between text-xs text-[#787B86]">
            <span className="font-medium text-[#131722] dark:text-[#D1D4DC]">
              Chart &amp; Execution Log
            </span>
            <span>SHA-256 Verified</span>
          </div>

          <div className="my-6 flex-1 flex items-center justify-center">
            <svg viewBox="0 0 420 260" className="w-full h-auto" aria-hidden="true">
              {/* Crisp Chart Grid */}
              <line x1="16" y1="45" x2="404" y2="45" className="stroke-[#E0E3EB] dark:stroke-[#2A2E39]" strokeWidth="1" />
              <line x1="16" y1="95" x2="404" y2="95" className="stroke-[#E0E3EB] dark:stroke-[#2A2E39]" strokeWidth="1" />
              <line x1="16" y1="145" x2="404" y2="145" className="stroke-[#E0E3EB] dark:stroke-[#2A2E39]" strokeWidth="1" />
              <line x1="16" y1="195" x2="404" y2="195" className="stroke-[#E0E3EB] dark:stroke-[#2A2E39]" strokeWidth="1" />

              <line x1="80" y1="20" x2="80" y2="230" className="stroke-[#E0E3EB] dark:stroke-[#2A2E39]" strokeWidth="1" />
              <line x1="160" y1="20" x2="160" y2="230" className="stroke-[#E0E3EB] dark:stroke-[#2A2E39]" strokeWidth="1" />
              <line x1="240" y1="20" x2="240" y2="230" className="stroke-[#E0E3EB] dark:stroke-[#2A2E39]" strokeWidth="1" />
              <line x1="320" y1="20" x2="320" y2="230" className="stroke-[#E0E3EB] dark:stroke-[#2A2E39]" strokeWidth="1" />

              {/* Candlesticks */}
              <g>
                <line x1="46" y1="158" x2="46" y2="212" stroke="#F23645" strokeWidth="1.5" />
                <rect x="40" y="168" width="12" height="32" rx="1" fill="#F23645" />

                <line x1="82" y1="146" x2="82" y2="202" stroke="#089981" strokeWidth="1.5" />
                <rect x="76" y="158" width="12" height="34" rx="1" fill="#089981" />

                <line x1="118" y1="138" x2="118" y2="188" stroke="#F23645" strokeWidth="1.5" />
                <rect x="112" y="148" width="12" height="26" rx="1" fill="#F23645" />

                <line x1="154" y1="118" x2="154" y2="176" stroke="#089981" strokeWidth="1.5" />
                <rect x="148" y="128" width="12" height="38" rx="1" fill="#089981" />

                <line x1="190" y1="108" x2="190" y2="158" stroke="#089981" strokeWidth="1.5" />
                <rect x="184" y="118" width="12" height="30" rx="1" fill="#089981" />

                <line x1="226" y1="112" x2="226" y2="152" stroke="#F23645" strokeWidth="1.5" />
                <rect x="220" y="120" width="12" height="22" rx="1" fill="#F23645" />

                <line x1="262" y1="84" x2="262" y2="142" stroke="#089981" strokeWidth="1.5" />
                <rect x="256" y="96" width="12" height="34" rx="1" fill="#089981" />

                <line x1="298" y1="68" x2="298" y2="124" stroke="#089981" strokeWidth="1.5" />
                <rect x="292" y="78" width="12" height="34" rx="1" fill="#089981" />

                <line x1="334" y1="72" x2="334" y2="112" stroke="#F23645" strokeWidth="1.5" />
                <rect x="328" y="80" width="12" height="22" rx="1" fill="#F23645" />

                <line x1="370" y1="42" x2="370" y2="96" stroke="#089981" strokeWidth="1.5" />
                <rect x="364" y="54" width="12" height="32" rx="1" fill="#089981" />
              </g>

              {/* Clean Blue Trendline */}
              <path
                d="M 42 198 L 118 170 L 190 140 L 262 114 L 334 92 L 382 54"
                fill="none"
                stroke="#2962FF"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="382" cy="54" r="3.5" fill="#2962FF" />
            </svg>
          </div>

          <div className="pt-4 border-t border-[#E0E3EB] dark:border-[#2A2E39] flex items-center justify-between text-xs text-[#787B86]">
            <span>Entry · Stop Loss · Take Profit · R:R</span>
            <span>Private per account</span>
          </div>
        </div>
      </div>
    </div>
  );
}
