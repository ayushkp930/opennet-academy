import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="relative z-10 mt-16 border-t border-slate-800/75 bg-[#060913]/85">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-[#94A3B8] sm:flex-row sm:px-6">
        <span className="text-[#94A3B8]">OpenNet Academy — 100% free &amp; open-access networking curriculum.</span>
        <div className="flex items-center gap-5">
          <Link to="/learn" className="hover:text-cyan-300">24-Step Path</Link>
          <Link to="/verify" className="hover:text-cyan-300">Verify</Link>
          <Link to="/account" className="hover:text-cyan-300">Account</Link>
        </div>
      </div>
    </footer>
  );
}
