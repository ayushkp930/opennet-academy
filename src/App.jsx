import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useOpenNet } from './context/OpenNetContext.jsx';
import NetworkCanvas from './components/NetworkCanvas.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import CheatSheetDrawer from './components/CheatSheetDrawer.jsx';

const HomePage = lazy(() => import('./pages/HomePage.jsx'));
const LearnPage = lazy(() => import('./pages/LearnPage.jsx'));
const StepPage = lazy(() => import('./pages/StepPage.jsx'));
const VerifyPage = lazy(() => import('./pages/VerifyPage.jsx'));
const AccountPage = lazy(() => import('./pages/AccountPage.jsx'));

function CanvasGate() {
  const { pathname } = useLocation();
  // Live background mesh only on Home and Path (Learn) views
  return pathname === '/' || pathname === '/learn' ? <NetworkCanvas /> : null;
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
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-400/25 border-t-cyan-400" />
    </div>
  );
}

function Toast() {
  const { toast } = useOpenNet();
  const Icon = toast?.tone === 'success' ? CheckCircle2 : toast?.tone === 'warning' ? AlertTriangle : Info;
  const cls =
    toast?.tone === 'success'
      ? 'border-emerald-400/40 bg-emerald-950/95 text-emerald-100'
      : toast?.tone === 'warning'
        ? 'border-amber-400/40 bg-amber-950/95 text-amber-100'
        : 'border-cyan-400/40 bg-slate-900/95 text-cyan-100';

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-2xl backdrop-blur-xl sm:text-sm ${cls}`}
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span>{toast.message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <HashRouter>
      <div className="relative flex min-h-screen flex-col">
        <CanvasGate />
        <QueryVerifyRedirect />
        <Navbar />
        <main className="relative z-10 flex-1">
          <Suspense fallback={<Loader />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/learn" element={<LearnPage />} />
              <Route path="/step/:num" element={<StepPage />} />
              <Route path="/verify" element={<VerifyPage />} />
              <Route path="/verify/:certId" element={<VerifyPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
        <CheatSheetDrawer />
        <Toast />
      </div>
    </HashRouter>
  );
}
