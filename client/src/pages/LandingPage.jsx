import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  TrendingDown,
  ShieldCheck,
  Clock,
  Award,
  ChevronDown,
  Sparkles,
  CheckCircle2,
  Briefcase,
  Home,
  HardHat,
  Zap,
  Droplets,
  Paintbrush,
  Camera,
  Code2,
  Megaphone,
  PartyPopper,
  Truck,
  GraduationCap,
  Wrench,
} from 'lucide-react';
import api from '../services/api';
import AuctionCard from '../components/AuctionCard';
import { CardSkeleton } from '../components/Skeletons';
import { useAppStore } from '../store/useAppStore';
import { useAuthStore } from '../store/useAuthStore';
import { formatINR } from '../utils/format';

const ICON_MAP = {
  Home,
  HardHat,
  Zap,
  Droplets,
  Paintbrush,
  Camera,
  Code2,
  Megaphone,
  PartyPopper,
  Truck,
  GraduationCap,
  Wrench,
  Briefcase,
};

const FAQS = [
  {
    q: 'How does a reverse auction save me money?',
    a: 'Instead of calling 10 vendors and negotiating one by one, you post your requirement once with a budget range. Verified providers see the competition and lower their quotes in real time to win your project.',
  },
  {
    q: 'Are service providers verified before bidding?',
    a: 'Yes. Every provider submits business details, service areas, and certifications. Only admin-verified providers can place quotations on BidNest.',
  },
  {
    q: 'What is the difference between Open and Sealed auctions?',
    a: 'In Open auctions, providers see the current lowest bid (anonymized) and compete downward. In Sealed auctions, providers submit their best confidential quote without seeing competitors.',
  },
  {
    q: 'How does BidNest anti-sniping work?',
    a: 'If a lower bid arrives during the final 3 minutes of an auction, BidNest automatically extends the timer by 5 minutes (up to 3 extensions) so everyone gets a fair chance to respond.',
  },
];

export default function LandingPage() {
  const { t } = useAppStore();
  const { user } = useAuthStore();
  const [stats, setStats] = useState({
    activeAuctions: 18,
    verifiedProviders: 7,
    avgSavingsPercent: 24,
    completedJobs: 4,
  });
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    Promise.all([
      api.get('/analytics/public').catch(() => null),
      api.get('/categories').catch(() => null),
      api.get('/requirements?status=active&sort=ending_soon&limit=6').catch(() => null),
    ]).then(([statsRes, catsRes, featRes]) => {
      if (statsRes?.data?.data) setStats(statsRes.data.data);
      if (catsRes?.data?.data) setCategories(catsRes.data.data);
      if (featRes?.data?.data) setFeatured(featRes.data.data);
      setLoading(false);
    });
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-indigo-900 text-white">
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-brand-500 blur-3xl" />
          <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-bid-500 blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-bid-400">
              <Sparkles className="w-3.5 h-3.5" />
              {t('brandTagline')}
            </div>

            <h1 className="font-display font-extrabold text-3xl sm:text-5xl leading-[1.12] tracking-tight">
              {t('heroTitle')}
            </h1>

            <p className="text-base sm:text-lg text-indigo-100/90 max-w-2xl leading-relaxed">
              {t('heroSubtitle')}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to={user?.role === 'customer' ? '/customer/post' : '/register?role=customer'}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-bid-500 hover:bg-bid-400 text-slate-950 font-bold text-sm shadow-lg shadow-amber-500/20 transition-all"
              >
                {t('postNow')}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/browse"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm backdrop-blur transition-all"
              >
                {t('exploreLive')}
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-4 text-xs text-indigo-200">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Zero Listing Fee
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" /> Admin-Verified Providers
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-bid-400" /> Real-time Price Drops
              </span>
            </div>
          </motion.div>

          {/* Hero Live Reverse Auction Illustration Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="rounded-3xl bg-white/10 backdrop-blur-xl border border-white/20 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-bid-400">
                  Live Price Drop Simulation
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  Open Auction
                </span>
              </div>
              <div>
                <h3 className="font-display font-bold text-lg">2BHK Full Interior Painting</h3>
                <p className="text-xs text-indigo-200 mt-0.5">RS Puram, Coimbatore • Budget up to ₹32,000</p>
              </div>
              <div className="space-y-2">
                {[
                  { label: 'Provider #1 (Initial)', price: 30500, drop: '-5%' },
                  { label: 'Provider #3 (Outbid)', price: 26800, drop: '-16%' },
                  { label: 'Provider #2 (Current Lowest)', price: 22400, drop: '-30%', best: true },
                ].map((row) => (
                  <div
                    key={row.label}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${
                      row.best
                        ? 'bg-emerald-500/20 border-emerald-400/50'
                        : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <span className="text-xs font-medium">{row.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-sm">{formatINR(row.price)}</span>
                      <span className="text-[11px] px-1.5 py-0.5 rounded bg-emerald-400/20 text-emerald-300 font-semibold">
                        {row.drop}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="pt-2 flex items-center justify-between text-xs text-indigo-200 border-t border-white/10">
                <span>Customer Savings Achieved</span>
                <span className="font-display font-bold text-base text-emerald-400">₹9,600 Saved</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Live Stats Counters */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-8 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: t('activeAuctions'), value: stats.activeAuctions, icon: TrendingDown, color: 'text-brand-600' },
            { label: t('verifiedProviders'), value: stats.verifiedProviders, icon: ShieldCheck, color: 'text-emerald-600' },
            { label: t('avgSavings'), value: `${stats.avgSavingsPercent}%`, icon: Sparkles, color: 'text-bid-600' },
            { label: t('completedJobs'), value: stats.completedJobs, icon: Award, color: 'text-indigo-600' },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="card-surface p-5 flex items-center gap-4 shadow-md">
                <div className={`w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center ${stat.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
                    {stat.value}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Categories Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
              {t('categoriesTitle')}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Explore 12+ verified service verticals across South India
            </p>
          </div>
          <Link to="/browse" className="text-sm font-semibold text-brand-600 dark:text-brand-400 hover:underline">
            View all →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {categories.map((cat) => {
            const Icon = ICON_MAP[cat.icon] || Briefcase;
            return (
              <Link
                key={cat._id}
                to={`/browse?category=${cat._id}`}
                className="card-surface p-4 hover:border-brand-400 dark:hover:border-brand-600 hover:shadow-md transition-all group"
              >
                <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <Icon className="w-5 h-5" />
                </div>
                <p className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
                  {cat.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {cat.activeAuctionCount || 0} live auctions
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Live Auctions */}
      <section className="bg-slate-100/70 dark:bg-slate-900/40 py-16 border-y border-slate-200/70 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
                {t('featuredAuctions')}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Auctions ending soon—watch prices drop as providers compete
              </p>
            </div>
            <Link
              to="/browse"
              className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold hover:border-brand-500 transition-colors"
            >
              Browse All
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {loading
              ? Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)
              : featured.map((reqDoc) => <AuctionCard key={reqDoc._id} requirement={reqDoc} />)}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            {t('howItWorks')}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            Three simple steps from requirement posting to verified job completion
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              title: 'Post Your Requirement Once',
              desc: 'Describe the job, set your budget range, choose Open or Sealed bidding, and pick an auction duration.',
            },
            {
              step: '02',
              title: 'Verified Providers Compete Down',
              desc: 'Qualified local specialists submit quotes with timelines, warranties, and itemized breakdowns—driving prices down.',
            },
            {
              step: '03',
              title: 'Compare, Award & Pay Safely',
              desc: 'Compare bids side-by-side using Best Value badges, award the winner, and fund simulated escrow until work is done.',
            },
          ].map((item) => (
            <div key={item.step} className="card-surface p-6 relative">
              <span className="font-display font-extrabold text-4xl text-brand-100 dark:text-brand-950">
                {item.step}
              </span>
              <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white mt-2">
                {item.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials + FAQ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Trusted by Homeowners & Founders
          </h2>
          {[
            {
              quote:
                'We received 5 quotes for our 2BHK painting in RS Puram within 4 hours. The reverse auction dropped the price from ₹31,000 to ₹22,400!',
              author: 'Priya Nair',
              city: 'Coimbatore',
            },
            {
              quote:
                'As a verified agency, BidNest gives us direct access to high-intent clients without paying for fake leads.',
              author: 'Karthik Subramanian',
              city: 'Southern WebWorks, Bengaluru',
            },
          ].map((tItem) => (
            <div key={tItem.author} className="card-surface p-5">
              <p className="text-sm text-slate-700 dark:text-slate-300 italic">“{tItem.quote}”</p>
              <p className="text-xs font-bold text-brand-600 dark:text-brand-400 mt-3">
                — {tItem.author}, {tItem.city}
              </p>
            </div>
          ))}
        </div>

        <div className="lg:col-span-7 space-y-3">
          <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white mb-4">
            Frequently Asked Questions
          </h2>
          {FAQS.map((faq, idx) => (
            <div key={faq.q} className="card-surface overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-display font-semibold text-sm text-slate-900 dark:text-white"
              >
                {faq.q}
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform ${
                    openFaq === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openFaq === idx && (
                <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
