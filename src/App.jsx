import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useOpenNet } from './context/OpenNetContext.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import CheatSheetDrawer from './components/CheatSheetDrawer.jsx';

const HomePage = lazy(() => import('./pages/HomePage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const LearnPage = lazy(() => import('./pages/LearnPage.jsx'));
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
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/10 border-t-[#D9F269]" />
    </div>
  );
}

function Toast() {
  const { toast } = useOpenNet();
  const Icon = toast?.tone === 'success' ? CheckCircle2 : toast?.tone === 'warning' ? AlertTriangle : Info;
  const cls =
    toast?.tone === 'success'
      ? 'border-[#22C55E]/40 bg-[#121D16] text-[#DCFCE7]'
      : toast?.tone === 'warning'
        ? 'border-[#F59E0B]/40 bg-[#1E1911] text-[#FEF3C7]'
        : 'border-white/15 bg-[#17191C] text-[#F3F4F6]';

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
  const isLoginRoute = location.pathname === '/login';

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-[#0D0E10]">
      <QueryVerifyRedirect />
      {!isLoginRoute && <Navbar />}
      <main className={`relative z-10 flex-1 w-full ${isLoginRoute ? '' : 'md:pl-[60px]'}`}>
        <Suspense fallback={<Loader />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<HomeGate />} />
            <Route path="/learn" element={<LearnPage />} />
            <Route path="/lab" element={<Navigate to="/learn?tab=lab" replace />} />
            <Route path="/step/:num" element={<StepPage />} />
            <Route path="/verify" element={<VerifyPage />} />
            <Route path="/verify/:certId" element={<VerifyPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      {!isLoginRoute && <Footer />}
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
