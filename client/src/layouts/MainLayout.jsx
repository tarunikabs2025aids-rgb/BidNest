import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Logo from '../components/Logo';
import { useAppStore } from '../store/useAppStore';

export default function MainLayout() {
  const { t } = useAppStore();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="bg-brand-950 text-slate-300 border-t border-brand-900 mt-16 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="bg-white/10 inline-flex p-2 rounded-xl">
              <Logo showText={false} />
            </div>
            <p className="font-display font-bold text-lg text-white">BidNest</p>
            <p className="text-sm text-slate-400">{t('brandTagline')}</p>
          </div>
          <div>
            <h4 className="font-display font-semibold text-white mb-3">Marketplace</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/browse" className="hover:text-white">Live Reverse Auctions</Link></li>
              <li><Link to="/providers" className="hover:text-white">Verified Providers</Link></li>
              <li><Link to="/register?role=customer" className="hover:text-white">Post a Requirement</Link></li>
              <li><Link to="/register?role=provider" className="hover:text-white">Join as Provider</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-display font-semibold text-white mb-3">Popular Cities</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/browse?city=Coimbatore" className="hover:text-white">Coimbatore</Link></li>
              <li><Link to="/browse?city=Chennai" className="hover:text-white">Chennai</Link></li>
              <li><Link to="/browse?city=Bengaluru" className="hover:text-white">Bengaluru</Link></li>
              <li><Link to="/browse?city=Madurai" className="hover:text-white">Madurai</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-display font-semibold text-white mb-3">Trust & Escrow</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Every service provider undergoes manual verification. BidNest holds payments in simulated escrow until your milestones are completed.
            </p>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} BidNest Reverse Auction Marketplace. Built with MERN + Socket.io.
        </div>
      </footer>
    </div>
  );
}
