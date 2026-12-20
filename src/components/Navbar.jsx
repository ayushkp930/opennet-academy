import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

/**
 * Strictly 4 top links: Home | Learn | Verify | Account
 * Frosted glass bar (backdrop-blur-md) + 1px neon gradient bottom rule + cyan underline active pill.
 */
const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/learn', label: 'Learn' },
  { to: '/verify', label: 'Verify' },
  { to: '/account', label: 'Account' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[rgba(13,19,34,0.72)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" onClick={() => setOpen(false)} className="flex items-center gap-2.5 group">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/35 bg-[#060913]/80 transition group-hover:border-cyan-300/70">
            <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" aria-hidden="true">
              <circle cx="16" cy="16" r="10" stroke="#22D3EE" strokeWidth="2.1" />
              <circle cx="16" cy="6" r="2.3" fill="#34D399" />
              <circle cx="7.5" cy="21" r="2.3" fill="#A855F7" />
              <circle cx="24.5" cy="21" r="2.3" fill="#22D3EE" />
              <path
                d="M16 8.4V16L9.5 19.8M16 16L22.5 19.8"
                stroke="#22D3EE"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="text-sm font-bold tracking-tight text-[#F1F5F9] sm:text-base">
            OpenNet <span className="text-cyan-400">Academy</span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="hidden sm:flex items-center gap-1.5">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `relative rounded-lg px-4 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-cyan-400/10 text-[#F1F5F9]'
                    : 'text-[#94A3B8] hover:bg-white/5 hover:text-[#F1F5F9]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {l.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3 -bottom-[1px] h-[2px] rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700/80 bg-[#060913]/60 text-[#F1F5F9] sm:hidden"
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {open && (
        <nav className="border-t border-slate-800/80 bg-[#060913]/95 px-4 py-3 sm:hidden">
          <div className="flex flex-col gap-1">
            {LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `relative rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-cyan-400/12 text-[#F1F5F9] border-l-2 border-cyan-400'
                      : 'text-[#94A3B8] hover:bg-white/5 hover:text-[#F1F5F9]'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}

      {/* 1px neon gradient bottom hairline */}
      <div className="neon-nav-rule" aria-hidden="true" />
    </header>
  );
}
