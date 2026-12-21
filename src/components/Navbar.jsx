import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CreditCard,
  Flame,
  FlaskConical,
  Globe,
  Layers,
  LayoutGrid,
  Lock,
  Menu,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Route,
  Scale,
  Shield,
  ShieldCheck,
  Stethoscope,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useOpenNet } from '../context/OpenNetContext.jsx';
import { getMasterProgress, getStepGateStatus, isStepUnlocked } from '../utils/progress.js';
import { getEffectiveStreak } from '../utils/streak.js';
import { STEP_REGISTRY, TOTAL_STEPS } from '../data/stepRegistry.js';

export const VISUAL_SIM_LINKS = [
  { id: 'builder', label: 'Packet Builder', icon: Wrench, color: '#D9F269' },
  { id: 'osi', label: 'OSI Model', icon: Layers, color: '#22D3EE' },
  { id: 'tcpip', label: 'TCP/IP Model', icon: Activity, color: '#22D3EE' },
  { id: 'pcidss', label: 'PCI-DSS v4.0', icon: CreditCard, color: '#A855F7' },
  { id: 'gdpr', label: 'GDPR', icon: Globe, color: '#34D399' },
  { id: 'hipaa', label: 'HIPAA', icon: Stethoscope, color: '#34D399' },
  { id: 'iso27001', label: 'ISO/IEC 27001', icon: RefreshCw, color: '#FBBF24' },
  { id: 'soc2', label: 'SOC 2 Type II', icon: Award, color: '#34D399' },
  { id: 'nistcsf', label: 'NIST CSF 2.0', icon: Shield, color: '#22D3EE' },
  { id: 'dpdp', label: 'India DPDP Act', icon: Scale, color: '#A855F7' },
];

export default function Navbar({ collapsed = false, onToggleCollapse }) {
  const { state, user, cloudEnabled, setDrawerOpen } = useOpenNet();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [stepsOpen, setStepsOpen] = useState(false);
  const [labsOpen, setLabsOpen] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();

  const mp = getMasterProgress(state);
  const streak = getEffectiveStreak(state.streak, new Date(), 7);
  const activeSim = new URLSearchParams(location.search).get('sim') || 'builder';
  const onVisualLab = location.pathname === '/learn' && new URLSearchParams(location.search).get('tab') === 'lab';

  const routeLabel = (() => {
    const p = location.pathname;
    if (p === '/') return 'Dashboard';
    if (p.startsWith('/tracer')) return 'Packet Tracer Lab';
    if (onVisualLab) return 'Visual Lab';
    if (p.startsWith('/learn')) return 'Learning Path';
    if (p.startsWith('/step/')) return `Step ${p.replace('/step/', '').padStart(2, '0')}`;
    if (p.startsWith('/verify')) return 'Verify Certificate';
    if (p.startsWith('/account')) return 'Account & Security';
    return 'Dashboard';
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

  const renderSidebarContent = (isMobile = false) => {
    const mini = !isMobile && collapsed;
    const itemCls = ({ isActive }) =>
      `flex min-h-[42px] items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition ${
        mini ? 'justify-center px-0' : ''
      } ${
        isActive
          ? 'bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/35'
          : 'border border-transparent text-[#CBD5E1] hover:bg-white/[0.06] hover:text-white'
      }`;

    const closeIfMobile = () => {
      if (isMobile) setMobileOpen(false);
    };

    return (
      <div className="flex h-full flex-col">
        {/* Brand Header */}
        <div className={`flex h-14 shrink-0 items-center border-b border-slate-400/15 px-3 ${mini ? 'justify-center' : 'justify-between'}`}>
          <Link to="/" onClick={closeIfMobile} className="flex items-center gap-2.5 min-w-0">
            <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" fill="none" aria-hidden="true">
              <path
                d="M16 4C18.5 4 19.5 10.5 21 12C22.5 13.5 28 14.5 28 16C28 17.5 22.5 18.5 21 20C19.5 21.5 18.5 28 16 28C13.5 28 12.5 21.5 11 20C9.5 18.5 4 17.5 4 16C4 14.5 9.5 13.5 11 12C12.5 10.5 13.5 4 16 4Z"
                fill="#D9F269"
              />
            </svg>
            {!mini && (
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-[#F1F5F9]">OpenNet Studio</div>
                <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#22D3EE]">
                  30 Steps · Free
                </div>
              </div>
            )}
          </Link>

          {!isMobile && !mini && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-white/[0.06] hover:text-white"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation drawer"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-white/[0.06] hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Scrollable "What to Study" Navigation Tree */}
        <nav aria-label="Study workspace navigation" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
          {/* Core Workspace */}
          <div className="space-y-1">
            {!mini && <div className="px-2.5 pb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">Workspace</div>}
            <NavLink to="/" end onClick={closeIfMobile} className={itemCls} title="Dashboard / Home">
              <LayoutGrid className="h-4 w-4 shrink-0" />
              {!mini && <span>Dashboard</span>}
            </NavLink>
            <NavLink to="/tracer" onClick={closeIfMobile} className={itemCls} title="Packet Tracer Lab">
              <Network className="h-4 w-4 shrink-0 text-[#D9F269]" />
              {!mini && <span className="flex-1">Packet Tracer Lab</span>}
              {!mini && <span className="rounded bg-[#D9F269]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#D9F269]">LIVE</span>}
            </NavLink>
            <NavLink to={`/step/${mp.currentStep}?tab=drill`} onClick={closeIfMobile} className={itemCls} title="Outage Drills & Sandbox">
              <FlaskConical className="h-4 w-4 shrink-0 text-[#FBBF24]" />
              {!mini && <span>Outage Drills</span>}
            </NavLink>
          </div>

          {/* Learning Path (Steps 01–30 Accordion) */}
          <div className="space-y-1">
            {!mini ? (
              <div className="flex items-center justify-between px-1">
                <NavLink
                  to="/learn"
                  end
                  onClick={closeIfMobile}
                  className="flex items-center gap-2 rounded-lg px-1.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8] hover:text-white"
                >
                  <Route className="h-3.5 w-3.5 text-[#22D3EE]" />
                  <span>Path ({mp.completedSteps}/{TOTAL_STEPS})</span>
                </NavLink>
                <button
                  type="button"
                  aria-expanded={stepsOpen}
                  aria-label="Toggle 30-step list"
                  onClick={() => setStepsOpen((v) => !v)}
                  className="rounded p-1 text-[#94A3B8] hover:bg-white/[0.06] hover:text-white"
                >
                  {stepsOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              </div>
            ) : (
              <NavLink to="/learn" onClick={closeIfMobile} className={itemCls} title="Learning Path (Steps 01–30)">
                <Route className="h-4 w-4 shrink-0" />
              </NavLink>
            )}

            {!mini && stepsOpen && (
              <div className="max-h-60 overflow-y-auto space-y-0.5 rounded-xl border border-slate-400/10 bg-[#070D19]/70 p-1.5">
                {STEP_REGISTRY.map((meta) => {
                  const unlocked = isStepUnlocked(state, meta.number);
                  const done = getStepGateStatus(state, meta.number).complete;
                  const active = location.pathname === `/step/${meta.number}`;
                  return unlocked ? (
                    <Link
                      key={meta.number}
                      to={`/step/${meta.number}`}
                      onClick={closeIfMobile}
                      className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[11.5px] transition ${
                        active
                          ? 'bg-[#22D3EE]/18 text-[#22D3EE]'
                          : 'text-[#CBD5E1] hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <span className="truncate">
                        <span className="font-mono text-[10px] opacity-70">{String(meta.number).padStart(2, '0')}</span>{' '}
                        {meta.title}
                      </span>
                      {done && <CheckCircle2 className="h-3 w-3 shrink-0 text-[#34D399]" />}
                    </Link>
                  ) : (
                    <div
                      key={meta.number}
                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[11.5px] text-[#64748B]"
                      title={`Locked — complete Step ${meta.number - 1}`}
                    >
                      <span className="truncate">
                        <span className="font-mono text-[10px]">{String(meta.number).padStart(2, '0')}</span>{' '}
                        {meta.title}
                      </span>
                      <Lock className="h-3 w-3 shrink-0" />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Visual Lab (10 Simulators directly listed!) */}
          <div className="space-y-1">
            {!mini ? (
              <button
                type="button"
                aria-expanded={labsOpen}
                onClick={() => setLabsOpen((v) => !v)}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8] hover:text-white"
              >
                <span className="flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-[#A855F7]" />
                  Visual Lab (10)
                </span>
                {labsOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
            ) : (
              <Link to="/learn?tab=lab" onClick={closeIfMobile} className={itemCls({ isActive: onVisualLab })} title="Visual Lab (10 Simulators)">
                <Layers className="h-4 w-4 shrink-0 text-[#A855F7]" />
              </Link>
            )}

            {!mini && labsOpen && (
              <div className="space-y-0.5 pl-1">
                {VISUAL_SIM_LINKS.map((sim) => {
                  const Icon = sim.icon;
                  const isCurr = onVisualLab && activeSim === sim.id;
                  return (
                    <Link
                      key={sim.id}
                      to={`/learn?tab=lab&sim=${sim.id}`}
                      onClick={closeIfMobile}
                      className={`flex min-h-[36px] items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] transition ${
                        isCurr
                          ? 'bg-white/[0.08] font-semibold text-white border border-slate-400/20'
                          : 'border border-transparent text-[#94A3B8] hover:bg-white/[0.05] hover:text-[#F1F5F9]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: isCurr ? sim.color : '#64748B' }} />
                      <span className="truncate">{sim.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Utilities */}
          <div className="space-y-1 border-t border-slate-400/15 pt-3">
            {!mini && <div className="px-2.5 pb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">Tools</div>}
            <button
              type="button"
              onClick={() => { closeIfMobile(); setDrawerOpen(true); }}
              className={`flex min-h-[40px] w-full items-center gap-2.5 rounded-xl border border-transparent px-3 py-2 text-[13px] font-medium text-[#CBD5E1] transition hover:bg-white/[0.06] hover:text-[#D9F269] ${mini ? 'justify-center px-0' : ''}`}
              title="Cheat Sheets"
            >
              <BookOpen className="h-4 w-4 shrink-0" />
              {!mini && <span>Cheat Sheets</span>}
            </button>
            <NavLink to="/verify" onClick={closeIfMobile} className={itemCls} title="Verify Certificate">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              {!mini && <span>Verify</span>}
            </NavLink>
            <NavLink to="/account" onClick={closeIfMobile} className={itemCls} title="Account">
              <User className="h-4 w-4 shrink-0" />
              {!mini && <span>Account</span>}
            </NavLink>
          </div>
        </nav>

        {/* Bottom Expand Button when collapsed */}
        {!isMobile && mini && (
          <div className="border-t border-slate-400/15 p-2 flex justify-center">
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-white/[0.06] hover:text-white"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Desktop Expandable Left Sidebar */}
      <aside
        aria-label="Primary study sidebar"
        className={`fixed inset-y-0 left-0 z-40 hidden border-r border-slate-400/15 bg-[#0A1222]/95 backdrop-blur-xl transition-[width] duration-200 lg:block ${
          collapsed ? 'w-[64px]' : 'w-[260px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile & Tablet Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[#04070E]/80 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw] border-r border-slate-400/20 bg-[#0A1222] shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Slim Single-Row Sticky Top Utility Bar */}
      <header
        className={`sticky top-0 z-30 w-full border-b border-slate-400/15 bg-[#070D19]/88 backdrop-blur-xl transition-[padding] duration-200 ${
          collapsed ? 'lg:pl-[64px]' : 'lg:pl-[260px]'
        }`}
      >
        <div className="page-shell flex h-14 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-400/20 bg-[#0E172A] text-[#F1F5F9] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="hidden items-center gap-1 text-[#64748B] lg:flex">
              <button type="button" aria-label="Go back" onClick={() => navigate(-1)} className="rounded-lg p-1.5 hover:bg-white/[0.06] hover:text-white">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button type="button" aria-label="Go forward" onClick={() => navigate(1)} className="rounded-lg p-1.5 hover:bg-white/[0.06] hover:text-white">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <span className="truncate text-sm font-semibold text-[#F1F5F9]">{routeLabel}</span>

            <div className="ml-2 hidden items-center gap-1.5 sm:flex whitespace-nowrap">
              <KpiPill icon={Flame} label="Streak" value={`${streak.current}d`} tone={streak.activeToday ? 'amber' : 'slate'} />
              <KpiPill icon={Activity} label="Steps" value={`${mp.completedSteps}/${TOTAL_STEPS}`} tone="emerald" />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to={!user && cloudEnabled && !state.guestMode ? '/login' : '/account'}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-slate-400/20 bg-[#0E172A] py-1 pl-1 pr-3 transition hover:border-[#22D3EE]/50"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#131F38] font-mono text-[10px] font-bold text-[#D9F269]">
                {initials}
              </span>
              <span className="hidden max-w-[100px] truncate text-xs font-medium text-[#F1F5F9] sm:inline">
                {displayLabel}
              </span>
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  user ? 'bg-[#34D399]' : state.guestMode ? 'bg-[#22D3EE]' : 'bg-[#FBBF24]'
                }`}
              />
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}

function KpiPill({ icon: Icon, label, value, tone = 'slate' }) {
  const valueColor =
    tone === 'emerald'
      ? 'text-[#34D399]'
      : tone === 'amber'
        ? 'text-[#FBBF24]'
        : 'text-[#F1F5F9]';

  return (
    <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-400/15 bg-[#0E172A] px-2.5 py-1 text-[11px] whitespace-nowrap">
      {Icon && <Icon className={`h-3 w-3 ${tone === 'amber' ? 'text-[#FBBF24]' : 'text-[#64748B]'}`} />}
      <span className="hidden text-[#94A3B8] md:inline">{label}</span>
      <span className={`font-semibold tabular-nums ${valueColor}`}>{value}</span>
    </div>
  );
}
