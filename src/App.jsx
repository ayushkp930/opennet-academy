import { lazy, Suspense, useEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useOpenNet } from './context/OpenNetContext.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import CheatSheetDrawer from './components/CheatSheetDrawer.jsx';
import NetworkCanvas from './components/NetworkCanvas.jsx';

const HomePage = lazy(() => import('./pages/HomePage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const LearnPage = lazy(() => import('./pages/LearnPage.jsx'));
const PacketTracerPage = lazy(() => import('./pages/PacketTracerPage.jsx'));
const StepPage = lazy(() => import('./pages/StepPage.jsx'));
const VerifyPage = lazy(() => import('./pages/VerifyPage.jsx'));
const AccountPage = lazy(() => import('./pages/AccountPage.jsx'));

function HomeGate() {
  const { state, user, authLoading } = useOpenNet();
  if (authLoading) return <Loader />;
  if (!user && !state.guestMode) {
    return <Navigate to="/login" replace />;
  }
  return <HomePage />;
}

function QueryVerifyRedirect() {
  const navigate = useNavigate();
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('verify');
    if (id) {
      params.delete('verify');
      const rest = params.toString();
      window.history.replaceState({}, '', `${window.location.pathname}${rest ? `?${rest}` : ''}${window.location.hash}`);
      navigate(`/verify/${encodeURIComponent(id)}`, { replace: true });
    }
  }, [navigate]);
  return null;
}

function Loader() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#22D3EE]/20 border-t-[#22D3EE]" />
    </div>
  );
}

function Toast() {
  const { toast } = useOpenNet();
  const Icon = toast?.tone === 'success' ? CheckCircle2 : toast?.tone === 'warning' ? AlertTriangle : Info;
  const cls =
    toast?.tone === 'success'
      ? 'border-[#34D399]/45 bg-[#0C1F1B] text-[#DCFCE7]'
      : toast?.tone === 'warning'
        ? 'border-[#FBBF24]/45 bg-[#1F1A10] text-[#FEF3C7]'
        : 'border-[#22D3EE]/30 bg-[#0E172A] text-[#F3F4F6]';

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-2xl sm:text-sm ${cls}`}
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span>{toast.message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AppShell() {
  const location = useLocation();
  const { sessionExpired, setSessionExpired, checkSessionExpiry } = useOpenNet();
  const isLoginRoute = location.pathname === '/login';
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem('opennet_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    checkSessionExpiry?.();
  }, [location.pathname, checkSessionExpiry]);

  useEffect(() => {
    try {
      window.localStorage.setItem('opennet_sidebar_collapsed', sidebarCollapsed ? '1' : '0');
    } catch {}
  }, [sidebarCollapsed]);

  const offsetClass = isLoginRoute ? '' : sidebarCollapsed ? 'lg:pl-[64px]' : 'lg:pl-[260px]';

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip">
      {!isLoginRoute && (
        <div className="pointer-events-none fixed inset-0 z-0 opacity-45" aria-hidden="true">
          <NetworkCanvas />
        </div>
      )}
      <QueryVerifyRedirect />
      {!isLoginRoute && (
        <Navbar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        />
      )}
      <main className={`relative z-10 flex-1 w-full transition-[padding] duration-200 ${offsetClass}`}>
        {sessionExpired && !isLoginRoute && (
          <div role="alert" className="border-b border-[#FBBF24]/40 bg-[#1F1A10]/95 px-4 py-2.5 text-center text-xs text-[#FEF3C7]">
            <span>Your 14-day session expired for security. </span>
            <Link to="/login" className="font-semibold text-[#22D3EE] underline">Sign in again</Link>
            <button type="button" onClick={() => setSessionExpired(false)} className="ml-3 text-[#94A3B8] hover:text-white">Dismiss</button>
          </div>
        )}
        <Suspense fallback={<Loader />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<HomeGate />} />
            <Route path="/learn" element={<LearnPage />} />
            <Route path="/tracer" element={<PacketTracerPage />} />
            <Route path="/lab" element={<Navigate to="/learn?tab=lab" replace />} />
            <Route path="/step/:num" element={<StepPage />} />
            <Route path="/verify" element={<VerifyPage />} />
            <Route path="/verify/:certId" element={<VerifyPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      {!isLoginRoute && <Footer collapsed={sidebarCollapsed} />}
      {!isLoginRoute && <CheatSheetDrawer />}
      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppShell />
    </HashRouter>
  );
}
