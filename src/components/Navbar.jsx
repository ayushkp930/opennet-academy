import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  HelpCircle,
  LayoutGrid,
  Menu,
  PanelLeft,
  Route,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useOpenNet } from '../context/OpenNetContext.jsx';
import { getMasterProgress } from '../utils/progress.js';
import { getEffectiveStreak } from '../utils/streak.js';
import { TOTAL_SLIDES, TOTAL_STEPS } from '../data/stepRegistry.js';

/**
 * Exact Haulix Command-Center Shell:
 * - Slim 60px icon-only left rail (`#131518`) with lime `#D9F269` top mark,
 *   white-circle active indicator, and 4 primary routes (Home | Learn | Verify | Account)
 *   plus Cheat Sheet drawer trigger at bottom.
 * - Top telemetry strip (`#0D0E10`) with back/forward chevrons, breadcrumbs,
 *   compact inline KPI pills, and profile avatar chip.
 */
const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: LayoutGrid, end: true },
  { to: '/learn', label: 'Learn', icon: Route },
  { to: '/verify', label: 'Verify', icon: ShieldCheck },
  { to: '/account', label: 'Account', icon: User },
];

export default function Navbar() {
  const { state, user, cloudEnabled, setDrawerOpen } = useOpenNet();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const mp = getMasterProgress(state);
  const streak = getEffectiveStreak(state.streak, new Date(), 7);

  const totalSlidesViewed = Object.values(state.steps || {}).reduce(
    (s, r) => s + (r.slidesVisited?.length || 0),
    0,
  );

  const routeLabel = (() => {
    const p = location.pathname;
    if (p === '/') return 'Overview';
    if (p.startsWith('/learn')) return 'Learning Path';
    if (p.startsWith('/step/')) return `Step ${p.replace('/step/', '').padStart(2, '0')}`;
    if (p.startsWith('/verify')) return 'Certificate Verification';
    if (p.startsWith('/account')) return 'Account & Security';
    return 'Overview';
  })();

  const displayLabel = state.learnerName?.trim()
    ? state.learnerName.trim()
    : user
      ? user.email?.split('@')[0]
      : state.guestMode
        ? 'Guest'
        : cloudEnabled
          ? 'Sign in'
          : 'Local Mode';

  const initials = (state.learnerName || user?.email || (state.guestMode ? 'GU' : 'OA'))
    .trim()
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      {/* Desktop Fixed Slim Icon-Only Left Rail (Haulix signature) */}
      <aside
        aria-label="Primary navigation rail"
        className="fixed inset-y-0 left-0 z-40 hidden w-[60px] flex-col items-center justify-between border-r border-white/[0.06] bg-[#131518] py-3.5 md:flex"
      >
        <div className="flex flex-col items-center gap-5">
          {/* Pale Lime-Yellow Brand Mark */}
          <Link
            to="/"
            title="OpenNet Academy"
            aria-label="OpenNet Academy Home"
            className="flex h-9 w-9 items-center justify-center rounded-xl transition hover:scale-105"
          >
            <svg viewBox="0 0 32 32" className="h-7 w-7" fill="none" aria-hidden="true">
              <path
                d="M16 4C18.5 4 19.5 10.5 21 12C22.5 13.5 28 14.5 28 16C28 17.5 22.5 18.5 21 20C19.5 21.5 18.5 28 16 28C13.5 28 12.5 21.5 11 20C9.5 18.5 4 17.5 4 16C4 14.5 9.5 13.5 11 12C12.5 10.5 13.5 4 16 4Z"
                fill="#D9F269"
              />
            </svg>
          </Link>

          {/* 4 Core Icon Links */}
          <nav className="flex flex-col items-center gap-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  title={item.label}
                  aria-label={item.label}
                  className={({ isActive }) =>
                    `flex h-10 w-10 items-center justify-center rounded-full transition ${
                      isActive
                        ? 'bg-white text-[#0D0E10] shadow-sm'
                        : 'text-[#6E737D] hover:bg-white/[0.06] hover:text-[#F3F4F6]'
                    }`
                  }
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility Icons */}
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            title="Command Cheat Sheets"
            aria-label="Open Command Cheat Sheets"
            onClick={() => setDrawerOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#6E737D] transition hover:bg-white/[0.06] hover:text-[#D9F269]"
          >
            <BookOpen className="h-[18px] w-[18px]" />
          </button>
          <Link
            to="/verify"
            title="Verification Help"
            aria-label="Certificate Verification"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#6E737D] transition hover:bg-white/[0.06] hover:text-[#F3F4F6]"
          >
            <HelpCircle className="h-[18px] w-[18px]" />
          </Link>
        </div>
      </aside>

      {/* Top Command Utility Strip */}
      <header className="sticky top-0 z-30 w-full border-b border-white/[0.06] bg-[#0D0E10]/95 backdrop-blur-md md:pl-[60px]">
        <div className="page-shell flex h-[54px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Left: Mobile trigger / History chevrons / Breadcrumb / Inline Telemetry KPI Pills */}
          <div className="flex min-w-0 items-center gap-2.5 lg:gap-4">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#17191C] text-[#F3F4F6] md:hidden"
            >
              {mobileOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
            </button>

            <div className="hidden items-center gap-1.5 text-[#7A808A] md:flex">
              <PanelLeft className="h-4 w-4 text-[#7A808A]" />
              <button
                type="button"
                aria-label="Go back"
                onClick={() => navigate(-1)}
                className="rounded p-1 hover:bg-white/[0.06] hover:text-[#F3F4F6]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Go forward"
                onClick={() => navigate(1)}
                className="rounded p-1 hover:bg-white/[0.06] hover:text-[#F3F4F6]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Mobile brand */}
            <Link to="/" className="flex items-center gap-2 md:hidden">
              <svg viewBox="0 0 32 32" className="h-5 w-5 shrink-0" fill="none" aria-hidden="true">
                <path
                  d="M16 4C18.5 4 19.5 10.5 21 12C22.5 13.5 28 14.5 28 16C28 17.5 22.5 18.5 21 20C19.5 21.5 18.5 28 16 28C13.5 28 12.5 21.5 11 20C9.5 18.5 4 17.5 4 16C4 14.5 9.5 13.5 11 12C12.5 10.5 13.5 4 16 4Z"
                  fill="#D9F269"
                />
              </svg>
              <span className="truncate text-sm font-semibold text-[#F3F4F6]">OpenNet</span>
            </Link>

            {/* Desktop breadcrumb + inline Haulix KPI pills */}
            <div className="hidden items-center gap-2 text-xs md:flex lg:hidden">
              <span className="text-[#7A808A]">OpenNet</span>
              <span className="text-[#4B5563]">/</span>
              <span className="font-medium text-[#F3F4F6]">{routeLabel}</span>
            </div>

            <div className="hidden items-center gap-2 lg:flex">
              <KpiPill icon={Flame} label="Streak" value={`${streak.current}d`} tone={streak.activeToday ? 'amber' : 'slate'} />
              <KpiPill icon={Activity} label="Steps" value={`${mp.completedSteps}/${TOTAL_STEPS}`} tone="emerald" />
              <div className="hidden items-center gap-2 xl:flex">
                <KpiPill icon={BookOpen} label="Slides" value={`${totalSlidesViewed}/${TOTAL_SLIDES}`} />
                <KpiPill icon={CheckCircle2} label="Quizzes ≥80%" value={`${mp.quizzesPassed}/${TOTAL_STEPS}`} />
                <KpiPill icon={ShieldCheck} label="Labs" value={`${mp.challengesPassed}/${TOTAL_STEPS}`} />
              </div>
              <KpiPill label="Avg" value={`${mp.overallScore}%`} tone={mp.overallScore >= 80 ? 'lime' : 'slate'} />
            </div>
          </div>

          {/* Right: Sync Status + Profile Chip */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="hidden items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#17191C] px-3 py-1.5 text-xs text-[#9CA3AF] transition hover:border-white/20 hover:text-[#F3F4F6] sm:inline-flex"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#D9F269]" />
              <span>Cheat Sheets</span>
            </button>

            <Link
              to={!user && cloudEnabled && !state.guestMode ? '/login' : '/account'}
              className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#17191C] py-1 pl-1 pr-3 transition hover:border-white/20"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#24282E] font-mono text-[10px] font-bold text-[#D9F269]">
                {initials}
              </span>
              <span className="hidden max-w-[110px] truncate text-xs font-medium text-[#F3F4F6] sm:inline">
                {displayLabel}
              </span>
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  user ? 'bg-[#22C55E]' : state.guestMode ? 'bg-[#22D3EE]' : cloudEnabled ? 'bg-[#7A808A]' : 'bg-[#F59E0B]'
                }`}
              />
            </Link>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-white/[0.07] bg-[#131518] px-4 py-3 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? 'bg-white text-[#0D0E10]'
                          : 'text-[#9CA3AF] hover:bg-white/[0.06] hover:text-[#F3F4F6]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setDrawerOpen(true);
                }}
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#9CA3AF] hover:bg-white/[0.06] hover:text-[#D9F269]"
              >
                <BookOpen className="h-4 w-4" />
                <span>Cheat Sheets</span>
              </button>
            </div>
          </nav>
        )}
      </header>
    </>
  );
}

function KpiPill({ icon: Icon, label, value, tone = 'slate' }) {
  const valueColor =
    tone === 'emerald'
      ? 'text-[#4ADE80]'
      : tone === 'lime'
        ? 'text-[#D9F269]'
        : tone === 'amber'
          ? 'text-[#FBBF24]'
          : 'text-[#F3F4F6]';

  return (
    <div className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-[#17191C] px-3 py-1.5 text-[11.5px] whitespace-nowrap">
      {Icon && <Icon className={`h-3 w-3 ${tone === 'amber' ? 'text-[#F59E0B]' : 'text-[#7A808A]'}`} />}
      <span className="text-[#8B919C]">{label}</span>
      <span className={`font-semibold tabular-nums ${valueColor}`}>{value}</span>
    </div>
  );
}
