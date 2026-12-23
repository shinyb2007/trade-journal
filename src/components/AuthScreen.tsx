import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export function AuthScreen() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function switchMode(nextMode: 'signin' | 'signup') {
    setMode(nextMode);
    setError(null);
    setMessage(null);
  }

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

  async function handleForgotPassword() {
    setError(null);
    setMessage(null);

    if (!isSupabaseConfigured) {
      setError('Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local first.');
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Enter your email address above to receive a password reset link.');
      return;
    }

    setResetLoading(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: window.location.origin,
      });
      if (resetError) throw resetError;
      setMessage('Password reset link sent. Check your inbox.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send password reset email.');
    } finally {
      setResetLoading(false);
    }
  }

  const isBusy = loading || oauthLoading || resetLoading;

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#F1F2F4] flex items-center justify-center px-5 py-6 sm:px-6 lg:px-8 font-sans antialiased">
      <div className="w-full max-w-[1100px] bg-[#101217] border border-[#252932] rounded-[10px] overflow-hidden grid grid-cols-1 md:grid-cols-[45fr_55fr]">
        {/* Left Panel — Authentication */}
        <div className="px-6 py-8 sm:px-8 sm:py-10 lg:px-12 lg:py-12 flex flex-col justify-between">
          <div className="w-full max-w-[400px] mx-auto flex-1 flex flex-col justify-center">
            {/* Minimal Trade Journal Logo & Wordmark */}
            <div className="flex items-center gap-2.5 mb-7 md:mb-9">
              <div className="h-7 w-7 rounded-md border border-[#252932] bg-[#14171D] flex items-center justify-center shrink-0">
                <svg
                  viewBox="0 0 20 20"
                  className="h-4 w-4 text-[#F1F2F4]"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <rect x="3.5" y="10" width="2.4" height="6" rx="0.6" opacity="0.65" />
                  <rect x="8.8" y="4" width="2.4" height="12" rx="0.6" />
                  <rect x="14.1" y="7" width="2.4" height="9" rx="0.6" opacity="0.82" />
                </svg>
              </div>
              <span className="text-[13px] font-medium tracking-[-0.01em] text-[#F1F2F4]">
                Trade Journal
              </span>
            </div>

            {/* Mobile-Only Compact Brand Intro */}
            <div className="md:hidden mb-7 pb-6 border-b border-[#252932]">
              <h2 className="text-[26px] leading-[1.18] tracking-[-0.025em]">
                <span className="font-[350] text-[#858B96]/85">Trade with </span>
                <span className="font-semibold text-[#F1F2F4]">intention.</span>
                <br />
                <span className="font-normal text-[#858B96]">Review with </span>
                <span className="font-[650] text-[#F1F2F4]">precision.</span>
              </h2>
              <p className="mt-2.5 text-[13.5px] leading-[1.6] text-[#858B96]">
                Document your decisions, understand your patterns, and build consistency one trade at
                a time.
              </p>
            </div>

            {/* Auth Heading & Supporting Copy */}
            <div className="mb-6">
              <h1 className="text-[26px] sm:text-[28px] leading-[1.2] tracking-[-0.025em] font-medium text-[#F1F2F4]">
                {mode === 'signin' ? 'Welcome back' : 'Create your account'}
              </h1>
              <p className="mt-2 text-[14px] leading-[1.5] text-[#858B96]">
                {mode === 'signin'
                  ? 'Pick up where you left off.'
                  : 'Start building a more disciplined trading process.'}
              </p>
            </div>

            {!isSupabaseConfigured && (
              <div className="mb-5 rounded-lg border border-[#252932] bg-[#14171D] px-3.5 py-2.5 text-[12.5px] text-[#858B96] flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#A5B4FC]" strokeWidth={1.5} />
                <div>
                  <p className="font-medium text-[#F1F2F4]">Supabase environment not configured</p>
                  <p className="mt-0.5 leading-relaxed">
                    Update <code className="font-mono text-[#F1F2F4]">.env.local</code> with{' '}
                    <code className="font-mono text-[#F1F2F4]">VITE_SUPABASE_URL</code> and{' '}
                    <code className="font-mono text-[#F1F2F4]">VITE_SUPABASE_ANON_KEY</code>.
                  </p>
                </div>
              </div>
            )}

            {/* Continue with Google */}
            <button
              type="button"
              disabled={isBusy}
              onClick={handleGoogleSignIn}
              className="w-full h-[46px] rounded-lg border border-[#252932] bg-[#14171D] hover:bg-[#191D25] active:bg-[#1E222B] disabled:opacity-50 disabled:cursor-not-allowed text-[#F1F2F4] text-[14px] font-medium transition-colors flex items-center justify-center gap-2.5"
            >
              {oauthLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#858B96]" strokeWidth={1.5} />
              ) : (
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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

            {/* Minimal OR Divider */}
            <div className="relative my-6 flex items-center">
              <div className="flex-grow border-t border-[#252932]" />
              <span className="mx-3.5 shrink-0 text-[11px] font-medium tracking-[0.08em] uppercase text-[#555D69]">
                or
              </span>
              <div className="flex-grow border-t border-[#252932]" />
            </div>

            {/* Email / Password Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-[12.5px] font-medium text-[#858B96] mb-1.5"
                >
                  Email address
                </label>
                <div className="relative group">
                  <Mail
                    className="h-4 w-4 text-[#555D69] group-focus-within:text-[#F1F2F4] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={1.5}
                  />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-[46px] rounded-lg border border-[#252932] bg-[#14171D] pl-10 pr-3.5 text-[14px] text-[#F1F2F4] placeholder:text-[#555D69] transition-colors focus:border-[#A5B4FC]/60 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="auth-password"
                    className="block text-[12.5px] font-medium text-[#858B96]"
                  >
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={handleForgotPassword}
                      className="text-[12px] font-medium text-[#858B96] hover:text-[#A5B4FC] transition-colors disabled:opacity-50"
                    >
                      {resetLoading ? 'Sending…' : 'Forgot password?'}
                    </button>
                  )}
                </div>
                <div className="relative group">
                  <LockKeyhole
                    className="h-4 w-4 text-[#555D69] group-focus-within:text-[#F1F2F4] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={1.5}
                  />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-[46px] rounded-lg border border-[#252932] bg-[#14171D] pl-10 pr-10 text-[14px] text-[#F1F2F4] placeholder:text-[#555D69] transition-colors focus:border-[#A5B4FC]/60 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#555D69] hover:text-[#F1F2F4] transition-colors focus:outline-none"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" strokeWidth={1.5} />
                    ) : (
                      <Eye className="h-4 w-4" strokeWidth={1.5} />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#F23645]/30 bg-[#F23645]/10 px-3.5 py-2.5 text-[12.5px] text-[#F1F2F4] flex items-start gap-2"
                >
                  <AlertCircle
                    className="h-4 w-4 shrink-0 mt-0.5 text-[#F23645]"
                    strokeWidth={1.5}
                  />
                  <span>{error}</span>
                </div>
              )}

              {message && (
                <div
                  role="status"
                  className="rounded-lg border border-[#252932] bg-[#14171D] px-3.5 py-2.5 text-[12.5px] text-[#F1F2F4] flex items-start gap-2"
                >
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 mt-0.5 text-[#A5B4FC]"
                    strokeWidth={1.5}
                  />
                  <span>{message}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isBusy}
                className="w-full h-[46px] mt-2 rounded-lg bg-[#FFFFFF] hover:bg-[#E8EAEE] active:bg-[#D8DCE3] disabled:opacity-50 disabled:cursor-not-allowed text-[#090A0D] text-[14px] font-medium transition-colors flex items-center justify-center gap-2"
              >
                {loading && (
                  <Loader2 className="h-4 w-4 animate-spin text-[#090A0D]" strokeWidth={1.5} />
                )}
                <span>{mode === 'signin' ? 'Sign in' : 'Create account'}</span>
              </button>
            </form>
          </div>

          {/* Mode Toggle Footer */}
          <div className="w-full max-w-[400px] mx-auto mt-8 pt-6 border-t border-[#252932] text-[13px] text-[#858B96] text-center">
            {mode === 'signin' ? (
              <>
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="font-medium text-[#F1F2F4] hover:text-[#A5B4FC] transition-colors"
                >
                  Sign up
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="font-medium text-[#F1F2F4] hover:text-[#A5B4FC] transition-colors"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right Panel — Editorial Typography-Led Branding */}
        <div className="hidden md:flex flex-col justify-center border-l border-[#252932] bg-[#0D0F14] px-10 py-10 lg:px-14 lg:py-12">
          <div className="max-w-[400px]">
            <h2 className="text-[clamp(2.2rem,3.5vw,3rem)] leading-[1.12] tracking-[-0.03em] text-left">
              <span className="block font-[350] text-[#858B96]/80">Trade with</span>
              <span className="block font-semibold text-[#F1F2F4]">intention.</span>
              <span className="block mt-3 font-normal text-[#858B96]">Review with</span>
              <span className="block font-[650] text-[#F1F2F4]">precision.</span>
            </h2>

            <p className="mt-7 text-[14px] font-normal leading-[1.7] text-[#858B96]">
              Every position has a lesson. Document your decisions, understand your patterns, and
              build consistency one trade at a time.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
