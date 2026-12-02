import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Film, Lock, Mail, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register(name, email, password);
      showToast(
        `Account created! Welcome to REELVERSE, ${user.name}.`,
        'success'
      );
      navigate('/recommendations', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to complete registration.'
      );
    } finally {
      setSubmitting(false);
    }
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
              Create Account
            </h1>
            <p className="text-xs text-[#98989F]">
              Start rating films &amp; build your taste profile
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
              htmlFor="reg-name"
              className="block text-xs font-medium text-[#D4D4D8]"
            >
              Full Name
            </label>
            <div className="relative mt-1.5">
              <UserIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#98989F]" />
              <input
                id="reg-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full rounded-xl border border-white/[0.09] bg-[#101013] py-2.5 pr-4 pl-10 text-sm text-[#F5F5F5] placeholder-[#98989F] focus:border-[#E50926] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-email"
              className="block text-xs font-medium text-[#D4D4D8]"
            >
              Email Address
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#98989F]" />
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.com"
                className="w-full rounded-xl border border-white/[0.09] bg-[#101013] py-2.5 pr-4 pl-10 text-sm text-[#F5F5F5] placeholder-[#98989F] focus:border-[#E50926] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-password"
              className="block text-xs font-medium text-[#D4D4D8]"
            >
              Password (minimum 8 characters)
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#98989F]" />
              <input
                id="reg-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-white/[0.09] bg-[#101013] py-2.5 pr-4 pl-10 text-sm text-[#F5F5F5] placeholder-[#98989F] focus:border-[#E50926] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#E50926] py-3 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(229,9,38,0.3)] transition hover:bg-[#FF3448] disabled:opacity-50"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#98989F]">
          Already registered?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#FF3448] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
