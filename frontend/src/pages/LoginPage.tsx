import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Film, KeyRound, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo =
    (location.state as { from?: string } | null)?.from || '/recommendations';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performLogin = async (targetEmail: string, targetPass: string) => {
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(targetEmail, targetPass);
      showToast(`Welcome back, ${user.name}!`, 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to sign in. Check credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const handleDemoLogin = async () => {
    setEmail('demo@reelverse.app');
    setPassword('Reelverse@2026');
    await performLogin('demo@reelverse.app', 'Reelverse@2026');
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-white/[0.09] bg-[#17171B] p-7 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#101013]">
            <Film className="h-4 w-4 text-[#E50926]" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#F5F5F5]">
              Sign In to REELVERSE
            </h1>
            <p className="text-xs text-[#98989F]">
              Access personalized recommendations &amp; watchlist
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-[#E50926]/50 bg-[#E50926]/10 px-4 py-3 text-xs text-[#FF8A95]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-medium text-[#D4D4D8]"
            >
              Email Address
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#98989F]" />
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-white/[0.09] bg-[#101013] py-2.5 pr-4 pl-10 text-sm text-[#F5F5F5] placeholder-[#98989F] focus:border-[#E50926] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-medium text-[#D4D4D8]"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#98989F]" />
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/[0.09] bg-[#101013] py-2.5 pr-4 pl-10 text-sm text-[#F5F5F5] placeholder-[#98989F] focus:border-[#E50926] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#E50926] py-3 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(229,9,38,0.3)] transition hover:bg-[#FF3448] disabled:opacity-50"
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        {/* Demo Account Convenience Card */}
        <div className="mt-6 rounded-xl border border-white/[0.09] bg-[#101013] p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] font-semibold text-[#FF3448]">
                DEMO ACCOUNT
              </p>
              <p className="mt-0.5 font-mono text-xs text-[#98989F]">
                demo@reelverse.app / Reelverse@2026
              </p>
            </div>
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E50926]/50 bg-[#E50926]/15 px-3 py-1.5 text-xs font-semibold text-[#FF3448] transition hover:bg-[#E50926] hover:text-white"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Demo Sign In</span>
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-[#98989F]">
          New to REELVERSE?{' '}
          <Link
            to="/register"
            className="font-semibold text-[#FF3448] hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
