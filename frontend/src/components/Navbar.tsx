import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bookmark,
  Compass,
  Film,
  Home,
  LogOut,
  Menu,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/recommendations', label: 'Recommendations', icon: Sparkles },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/watchlist', label: 'Watchlist', icon: Bookmark },
];

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    showToast('Signed out of REELVERSE.', 'info');
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.09] bg-[#080808]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          to="/"
          className="group flex items-center gap-2.5 focus:outline-none"
        >
          <div className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#17171B] shadow-[0_0_20px_rgba(229,9,38,0.2)] transition group-hover:border-[#E50926]/60">
            <Film className="h-4 w-4 text-[#E50926] transition-transform duration-300 group-hover:rotate-12" />
            <span className="absolute -right-0.5 -bottom-0.5 h-2 w-2 rounded-full bg-[#FF3448]" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-display text-lg font-bold tracking-[0.14em] text-[#F5F5F5]">
              REEL<span className="text-[#E50926]">VERSE</span>
            </span>
            <span className="font-mono text-[9px] tracking-[0.2em] text-[#98989F]">
              CINEMA INTELLIGENCE
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#17171B] text-[#F5F5F5] shadow-[inset_0_-2px_0_#E50926]'
                      : 'text-[#98989F] hover:bg-white/[0.04] hover:text-[#F5F5F5]'
                  }`
                }
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Auth Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          {isAuthenticated && user ? (
            <>
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-lg border border-white/[0.09] bg-[#17171B] px-3 py-1.5 text-sm text-[#F5F5F5] transition hover:border-[#E50926]/50"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E50926]/20 text-xs font-semibold text-[#FF3448]">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[130px] truncate font-medium">
                  {user.name.replace(' (Demo)', '')}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-lg border border-white/[0.09] px-3 py-2 text-xs font-medium text-[#98989F] transition hover:border-white/20 hover:text-white"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-[#98989F] transition hover:text-[#F5F5F5]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-[#E50926] px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(229,9,38,0.3)] transition hover:bg-[#FF3448]"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg border border-white/[0.09] bg-[#17171B] p-2 text-[#F5F5F5] md:hidden"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-white/[0.09] bg-[#101013] md:hidden"
          >
            <div className="space-y-1 px-4 py-4">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? 'bg-[#E50926]/15 text-[#FF3448]'
                          : 'text-[#98989F] hover:bg-white/[0.04] hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}

              <div className="mt-3 border-t border-white/[0.09] pt-3">
                {isAuthenticated && user ? (
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to="/profile"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2 rounded-lg bg-[#17171B] px-3 py-2 text-sm text-[#F5F5F5]"
                    >
                      <UserIcon className="h-4 w-4 text-[#E50926]" />
                      <span>{user.name}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="rounded-lg border border-white/10 px-3 py-2 text-xs text-[#98989F]"
                    >
                      Logout
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg border border-white/10 py-2.5 text-center text-sm font-medium text-[#F5F5F5]"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg bg-[#E50926] py-2.5 text-center text-sm font-semibold text-white"
                    >
                      Register
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
