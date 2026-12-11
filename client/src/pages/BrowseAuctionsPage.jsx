import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { getSocket } from '../services/socket';
import AuctionCard from '../components/AuctionCard';
import { CardSkeleton, EmptyState } from '../components/Skeletons';
import { CITIES } from '../utils/format';
import { useAuthStore } from '../store/useAuthStore';

export default function BrowseAuctionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuthStore();

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    city: searchParams.get('city') || '',
    status: searchParams.get('status') || 'active',
    auctionType: searchParams.get('auctionType') || '',
    timeLeft: searchParams.get('timeLeft') || '',
    budgetMax: searchParams.get('budgetMax') || '',
    sort: searchParams.get('sort') || 'ending_soon',
    page: Number(searchParams.get('page')) || 1,
  });

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data.data || [])).catch(() => {});
  }, []);

  const fetchAuctions = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params.set(k, String(v));
      });
      params.set('limit', '9');
      const res = await api.get(`/requirements?${params.toString()}`);
      setItems(res.data.data || []);
      setMeta(res.data.meta || { page: 1, totalPages: 1, total: 0 });
    } catch {
      toast.error('Failed to load auctions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuctions();
  }, [filters]);

  useEffect(() => {
    const socket = getSocket();
    const onUpdated = (payload) => {
      setItems((prev) =>
        prev.map((item) =>
          item._id === payload.requirementId
            ? {
                ...item,
                lowestBidAmount:
                  payload.lowestBidAmount !== undefined
                    ? payload.lowestBidAmount
                    : item.lowestBidAmount,
                bidCount: payload.bidCount ?? item.bidCount,
                endsAt: payload.endsAt || item.endsAt,
                status: payload.status || item.status,
              }
            : item
        )
      );
    };
    socket.on('auction:updated', onUpdated);
    return () => socket.off('auction:updated', onUpdated);
  }, []);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const resetFilters = () => {
    setSearchParams({});
    setFilters({
      search: '',
      category: '',
      city: '',
      status: 'active',
      auctionType: '',
      timeLeft: '',
      budgetMax: '',
      sort: 'ending_soon',
      page: 1,
    });
  };

  const handleToggleWatchlist = async (reqId) => {
    if (!user) {
      toast.error('Please log in to save auctions to your watchlist.');
      return;
    }
    try {
      const res = await api.post(`/requirements/${reqId}/watchlist`);
      const watchlisted = res.data.data.watchlisted;
      setItems((prev) =>
        prev.map((x) => (x._id === reqId ? { ...x, isWatchlisted: watchlisted } : x))
      );
      toast.success(watchlisted ? 'Saved to watchlist' : 'Removed from watchlist');
    } catch {
      toast.error('Could not update watchlist');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            Browse Reverse Auctions
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {meta.total} service requirements matching your filters
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={filters.sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium"
          >
            <option value="ending_soon">Ending Soonest</option>
            <option value="newest">Newest First</option>
            <option value="highest_budget">Highest Budget</option>
            <option value="most_bids">Most Bids</option>
            <option value="lowest_bid">Lowest Current Bid</option>
          </select>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card-surface p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
            placeholder="Search title, skills, city..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
        </div>

        <select
          value={filters.category}
          onChange={(e) => updateFilter('category', e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={filters.city}
          onChange={(e) => updateFilter('city', e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
        >
          <option value="">All Cities</option>
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={filters.timeLeft}
          onChange={(e) => updateFilter('timeLeft', e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
        >
          <option value="">Any Time Left</option>
          <option value="1h">Under 1 Hour</option>
          <option value="6h">Under 6 Hours</option>
          <option value="24h">Under 24 Hours</option>
          <option value="3d">Under 3 Days</option>
        </select>

        <select
          value={filters.status}
          onChange={(e) => updateFilter('status', e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
        >
          <option value="active">Active (Open & Closing)</option>
          <option value="closed">Closed</option>
          <option value="awarded">Awarded</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title="No matching auctions found"
          description="Try clearing some filters or switching status to see other service requirements."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((reqDoc) => (
            <AuctionCard
              key={reqDoc._id}
              requirement={reqDoc}
              onToggleWatchlist={handleToggleWatchlist}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          {Array.from({ length: meta.totalPages }).map((_, idx) => {
            const p = idx + 1;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, page: p }))}
                className={`w-9 h-9 rounded-xl text-sm font-semibold transition-colors ${
                  meta.page === p
                    ? 'bg-brand-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-brand-500'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
