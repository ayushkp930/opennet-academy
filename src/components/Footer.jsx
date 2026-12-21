import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="relative z-10 mt-10 w-full border-t border-white/[0.06] bg-[#0D0E10] md:pl-[60px]">
      <div className="page-shell flex flex-col items-center justify-between gap-2.5 px-4 py-5 text-xs text-[#7A808A] sm:flex-row sm:px-6 lg:px-8">
        <span>OpenNet Academy · Free, open-access 30-step computer networking &amp; governance platform.</span>
        <div className="flex flex-wrap items-center gap-5">
          <Link to="/learn" className="hover:text-[#F3F4F6] transition">Path</Link>
          <Link to="/verify" className="hover:text-[#F3F4F6] transition">Verify</Link>
          <Link to="/account" className="hover:text-[#F3F4F6] transition">Account</Link>
        </div>
      </div>
    </footer>
  );
}
