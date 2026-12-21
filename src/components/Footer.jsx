import { Link } from 'react-router-dom';

export default function Footer({ collapsed = false }) {
  return (
    <footer
      className={`relative z-10 mt-6 w-full border-t border-slate-400/15 bg-[#070D19]/85 backdrop-blur-md transition-[padding] duration-200 ${
        collapsed ? 'lg:pl-[64px]' : 'lg:pl-[260px]'
      }`}
    >
      <div className="page-shell flex flex-col items-center justify-between gap-2.5 py-4 text-xs text-[#94A3B8] sm:flex-row">
        <span>OpenNet Academy · Free, open-access 30-step networking, Packet Tracer &amp; governance studio.</span>
        <div className="flex flex-wrap items-center gap-5">
          <Link to="/learn" className="transition hover:text-[#22D3EE]">Path</Link>
          <Link to="/tracer" className="transition hover:text-[#22D3EE]">Packet Tracer</Link>
          <Link to="/verify" className="transition hover:text-[#22D3EE]">Verify</Link>
          <Link to="/account" className="transition hover:text-[#22D3EE]">Account</Link>
        </div>
      </div>
    </footer>
  );
}
