import { Link } from 'react-router-dom';
import { Film, ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-white/[0.09] bg-[#101013]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#17171B]">
                <Film className="h-4 w-4 text-[#E50926]" />
              </div>
              <span className="font-display text-lg font-bold tracking-[0.14em] text-[#F5F5F5]">
                REEL<span className="text-[#E50926]">VERSE</span>
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#98989F]">
              Movie Recommendation &amp; Ratings Analysis System combining
              hybrid filtering algorithms, real-time community ratings, and
              interactive data visualization.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-white/[0.09] bg-[#17171B] px-3 py-1.5 text-xs text-[#98989F]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#E50926]" />
              <span>
                BCA Cybersecurity Academic Mini-Project · JWT + bcrypt + Zod +
                Prisma SQLite
              </span>
            </div>
          </div>

          <div>
            <h3 className="font-mono text-xs font-semibold tracking-widest text-[#F5F5F5] uppercase">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#98989F]">
              <li>
                <Link to="/discover" className="transition hover:text-white">
                  Explore Movies
                </Link>
              </li>
              <li>
                <Link
                  to="/recommendations"
                  className="transition hover:text-white"
                >
                  Hybrid Recommendations
                </Link>
              </li>
              <li>
                <Link to="/analytics" className="transition hover:text-white">
                  Ratings Analytics
                </Link>
              </li>
              <li>
                <Link to="/watchlist" className="transition hover:text-white">
                  Personal Watchlist
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-mono text-xs font-semibold tracking-widest text-[#F5F5F5] uppercase">
              Account
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#98989F]">
              <li>
                <Link to="/login" className="transition hover:text-white">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="transition hover:text-white">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/profile" className="transition hover:text-white">
                  User Profile
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/[0.09] pt-6 text-xs text-[#98989F] sm:flex-row sm:items-center">
          <p>
            &copy; {new Date().getFullYear()} REELVERSE. Built for academic
            demonstration and cinema intelligence research.
          </p>
          <p className="font-mono text-[11px] text-[#98989F]">
            Content-Based + Item Collaborative Hybrid Engine
          </p>
        </div>
      </div>
    </footer>
  );
}
