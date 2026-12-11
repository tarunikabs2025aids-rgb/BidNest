import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  Gavel,
  Trophy,
  Percent,
  Wallet,
  ShieldCheck,
  ShieldAlert,
  Star,
  Bookmark,
} from 'lucide-react';
import api from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { formatINR, statusBadgeStyle, CITIES } from '../utils/format';
import AuctionCard from '../components/AuctionCard';
import { EmptyState } from '../components/Skeletons';

export function ProviderDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/analytics/provider')
      .then((res) => setData(res.data.data))
      .catch(() => toast.error('Failed to load provider dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading provider dashboard...</div>;

  const stats = data?.stats || {};
  const profile = data?.profile;

  return (
    <div className="space-y-6">
      {/* Verification Banner */}
      {profile && profile.verificationStatus !== 'verified' && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-amber-800 dark:text-amber-300">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <div>
              <p className="font-bold text-sm">
                Verification Status: <span className="uppercase">{profile.verificationStatus}</span>
              </p>
              <p className="text-xs">
                Admin approval is required before placing bids. Make sure your business profile & certifications are complete.
              </p>
            </div>
          </div>
          <Link to="/provider/profile" className="px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold shrink-0">
            Update Profile
          </Link>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
              {profile?.businessName || 'Provider Workspace'}
            </h1>
            {profile?.verificationStatus === 'verified' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                <ShieldCheck className="w-3.5 h-3.5" /> Verified
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500">
            Rating: <strong>{stats.ratingAvg ? stats.ratingAvg.toFixed(1) : 'New'}</strong> ({stats.ratingCount || 0} reviews)
          </p>
        </div>
        <Link to="/browse" className="px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">
          Find Live Auctions
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Bids', value: stats.activeBids || 0, icon: Gavel, color: 'text-brand-600' },
          { label: 'Won Jobs', value: stats.wonJobs || 0, icon: Trophy, color: 'text-bid-600' },
          { label: 'Win Rate', value: `${stats.winRate || 0}%`, icon: Percent, color: 'text-sky-600' },
          { label: 'Net Earnings', value: formatINR(stats.totalEarnings || 0), icon: Wallet, color: 'text-emerald-600' },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="card-surface p-4 flex items-center gap-3.5">
              <div className={`w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center ${k.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display font-extrabold text-xl">{k.value}</p>
                <p className="text-xs text-slate-500">{k.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Earnings Chart */}
      <div className="card-surface p-5 space-y-3">
        <h2 className="font-display font-bold text-base">Recent Order Earnings</h2>
        {data?.earningsChart?.length > 0 ? (
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.earningsChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Area type="monotone" dataKey="earnings" stroke="#10b981" fill="#10b98133" name="Net Payout" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-xs text-slate-500 py-8 text-center">Complete won jobs to see your earnings trend.</p>
        )}
      </div>

      {/* Recommended Auctions */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-lg">Recommended for Your Skills & City</h2>
          <Link to="/browse" className="text-xs font-semibold text-brand-600 hover:underline">
            Browse all →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(data?.recommendedAuctions || []).map((reqDoc) => (
            <AuctionCard key={reqDoc._id} requirement={reqDoc} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProviderBidsPage() {
  const [bids, setBids] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/bids/my')
      .then((res) => setBids(res.data.data || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading your bids...</div>;

  return (
    <div className="space-y-5">
      <h1 className="font-display font-extrabold text-2xl">My Submitted Quotations</h1>
      {bids.length === 0 ? (
        <EmptyState
          title="No bids placed yet"
          description="Browse open reverse auctions and submit your first competitive quotation."
          action={
            <Link to="/browse" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold">
              Browse Auctions
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {bids.map((b) => (
            <div key={b._id} className="card-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${statusBadgeStyle(b.requirement?.status || 'open')}`}>
                    Auction: {b.requirement?.status?.replace('_', ' ')}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 capitalize">
                    Bid: {b.status.replace('_', ' ')}
                  </span>
                  {b.isLeading && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                      Leading Lowest!
                    </span>
                  )}
                </div>
                <Link to={`/auctions/${b.requirement?._id}`} className="font-display font-bold text-base hover:text-brand-600 block">
                  {b.requirement?.title}
                </Link>
                <p className="text-xs text-slate-500">
                  Your quote: <strong className="text-slate-900 dark:text-white">{formatINR(b.amount)}</strong> • Delivery:{' '}
                  {b.deliveryDays} days • Revisions: {b.history?.length || 0}
                </p>
              </div>
              <Link
                to={`/auctions/${b.requirement?._id}`}
                className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold shrink-0 text-center"
              >
                {['open', 'closing_soon'].includes(b.requirement?.status) ? 'Lower / View Bid' : 'View Details'}
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProviderWatchlistPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/requirements/watchlist')
      .then((res) => setItems((res.data.data || []).map((i) => ({ ...i, isWatchlisted: true }))))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleToggle = async (reqId) => {
    await api.post(`/requirements/${reqId}/watchlist`);
    toast.success('Removed from watchlist');
    setItems((prev) => prev.filter((x) => x._id !== reqId));
  };

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading watchlist...</div>;

  return (
    <div className="space-y-5">
      <h1 className="font-display font-extrabold text-2xl">Saved Watchlist Auctions</h1>
      {items.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Watchlist is empty"
          description="Bookmark interesting auctions while browsing to track countdowns here."
          action={
            <Link to="/browse" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold">
              Browse Auctions
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((r) => (
            <AuctionCard key={r._id} requirement={r} onToggleWatchlist={handleToggle} />
          ))}
        </div>
      )}
    </div>
  );
}

export function ProviderProfileEditPage() {
  const { setProviderProfile } = useAuthStore();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    businessName: '',
    bio: '',
    skillsText: '',
    certificationsText: '',
    categories: [],
    serviceAreas: [],
    yearsOfExperience: 1,
    isAvailable: true,
    portfolioImages: [],
    verificationStatus: 'pending',
  });

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/providers/me')])
      .then(([catRes, profRes]) => {
        setCategories(catRes.data.data || []);
        const p = profRes.data.data.profile;
        setForm({
          businessName: p.businessName || '',
          bio: p.bio || '',
          skillsText: (p.skills || []).join(', '),
          certificationsText: (p.certifications || []).join(', '),
          categories: (p.categories || []).map((c) => c._id || c),
          serviceAreas: p.serviceAreas || [],
          yearsOfExperience: p.yearsOfExperience || 1,
          isAvailable: p.isAvailable ?? true,
          portfolioImages: p.portfolioImages || [],
          verificationStatus: p.verificationStatus || 'pending',
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleItem = (field, val) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(val)
        ? prev[field].filter((x) => x !== val)
        : [...prev[field], val],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        businessName: form.businessName,
        bio: form.bio,
        skills: form.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        certifications: form.certificationsText.split(',').map((s) => s.trim()).filter(Boolean),
        categories: form.categories,
        serviceAreas: form.serviceAreas,
        yearsOfExperience: Number(form.yearsOfExperience),
        isAvailable: form.isAvailable,
      };
      const res = await api.put('/providers/me', payload);
      setProviderProfile(res.data.data.profile);
      toast.success('Business profile saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handlePortfolioUpload = async (e) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;
    const fd = new FormData();
    selected.forEach((f) => fd.append('images', f));
    try {
      const res = await api.post('/providers/me/portfolio', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, portfolioImages: res.data.data.portfolioImages }));
      toast.success('Portfolio images uploaded!');
    } catch {
      toast.error('Upload failed');
    }
  };

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading profile...</div>;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-extrabold text-2xl">Business Profile & Portfolio</h1>
          <p className="text-sm text-slate-500">
            Verification status:{' '}
            <span className="font-bold uppercase text-brand-600">{form.verificationStatus}</span>
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={form.isAvailable}
            onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
          />
          Available for work
        </label>
      </div>

      <form onSubmit={handleSave} className="card-surface p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Business Name</label>
            <input
              required
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Years of Experience</label>
            <input
              type="number"
              min={0}
              value={form.yearsOfExperience}
              onChange={(e) => setForm({ ...form, yearsOfExperience: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Bio / Agency Overview</label>
          <textarea
            rows={3}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Skills (comma separated)</label>
            <input
              value={form.skillsText}
              onChange={(e) => setForm({ ...form, skillsText: e.target.value })}
              placeholder="Interior Painting, Texture, Waterproofing"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Certifications (comma separated)</label>
            <input
              value={form.certificationsText}
              onChange={(e) => setForm({ ...form, certificationsText: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-2">Service Categories</label>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => {
              const active = form.categories.includes(c._id);
              return (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => toggleItem('categories', c._id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                    active
                      ? 'bg-brand-600 border-brand-600 text-white'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-2">Service Cities</label>
          <div className="flex flex-wrap gap-2">
            {CITIES.map((city) => {
              const active = form.serviceAreas.includes(city);
              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => toggleItem('serviceAreas', city)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                    active
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {city}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-2">Upload Portfolio Images</label>
          <input type="file" multiple accept="image/*" onChange={handlePortfolioUpload} className="text-xs" />
          {form.portfolioImages.length > 0 && (
            <div className="grid grid-cols-4 gap-2 mt-3">
              {form.portfolioImages.map((img, i) => (
                <img key={i} src={img} alt="Portfolio" className="h-20 w-full object-cover rounded-xl" />
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold"
        >
          {saving ? 'Saving...' : 'Save Business Profile'}
        </button>
      </form>
    </div>
  );
}
