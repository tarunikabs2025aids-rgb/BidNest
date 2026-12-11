import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, Users, Bookmark, Lock, ArrowDownRight, TrendingDown } from 'lucide-react';
import CountdownTimer from './CountdownTimer';
import { formatINR, statusBadgeStyle } from '../utils/format';
import { useAppStore } from '../store/useAppStore';

export default function AuctionCard({ requirement, onToggleWatchlist }) {
  const { t } = useAppStore();
  const isSealed = requirement.auctionType === 'sealed';
  const hasBids = requirement.bidCount > 0 && requirement.lowestBidAmount !== null;
  const savingsPct =
    hasBids && requirement.budgetMax > requirement.lowestBidAmount
      ? Math.round(((requirement.budgetMax - requirement.lowestBidAmount) / requirement.budgetMax) * 100)
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className="card-surface p-5 flex flex-col justify-between hover:shadow-md hover:border-brand-300 dark:hover:border-brand-700 transition-all"
    >
      <div>
        {/* Top Row: Category + Auction Type + Watchlist */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300 border border-brand-200/70 dark:border-brand-800">
              {requirement.category?.name || 'Service'}
            </span>
            {isSealed ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <Lock className="w-3 h-3" /> Sealed
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-bid-50 text-bid-600 dark:bg-amber-950/60 dark:text-amber-300">
                <TrendingDown className="w-3 h-3" /> Open
              </span>
            )}
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${statusBadgeStyle(
                requirement.status
              )}`}
            >
              {requirement.status.replace('_', ' ')}
            </span>
          </div>

          {onToggleWatchlist && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onToggleWatchlist(requirement._id);
              }}
              aria-label="Toggle watchlist"
              className={`p-1.5 rounded-lg border transition-colors ${
                requirement.isWatchlisted
                  ? 'bg-bid-50 border-bid-400 text-bid-600 dark:bg-amber-950/60 dark:border-amber-700 dark:text-amber-400'
                  : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${requirement.isWatchlisted ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        {/* Title & Location */}
        <Link to={`/auctions/${requirement._id}`} className="group block">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 line-clamp-2 transition-colors">
            {requirement.title}
          </h3>
        </Link>

        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-2">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-brand-500" />
            {requirement.city}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            {requirement.bidCount || 0} {t('bidsCount')}
          </span>
        </div>

        {/* Pricing Box */}
        <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>{t('budgetRange')}</span>
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {formatINR(requirement.budgetMin)} – {formatINR(requirement.budgetMax)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-700/70">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                {isSealed ? 'Sealed Quotes' : t('currentLowest')}
              </span>
              <span className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
                {isSealed
                  ? `${requirement.bidCount || 0} submitted`
                  : hasBids
                  ? formatINR(requirement.lowestBidAmount)
                  : t('noBidsYet')}
              </span>
            </div>
            {savingsPct > 0 && !isSealed && (
              <span className="inline-flex items-center gap-0.5 text-xs font-bold px-2 py-1 rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <ArrowDownRight className="w-3.5 h-3.5" />
                {savingsPct}% below max
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Footer: Countdown + CTA */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <CountdownTimer endsAt={requirement.endsAt} compact />
        <Link
          to={`/auctions/${requirement._id}`}
          className="inline-flex items-center justify-center px-3.5 py-2 rounded-xl text-xs font-semibold bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition-colors"
        >
          {['open', 'closing_soon'].includes(requirement.status) ? t('placeBid') : t('viewAuction')}
        </Link>
      </div>
    </motion.div>
  );
}
