import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  PlusCircle,
  Gavel,
  PiggyBank,
  Package,
  FileText,
  Trash2,
  ExternalLink,
  TrendingDown,
  Lock,
} from 'lucide-react';
import api from '../services/api';
import { formatINR, statusBadgeStyle, CITIES } from '../utils/format';
import CountdownTimer from '../components/CountdownTimer';
import { EmptyState } from '../components/Skeletons';

export function CustomerDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/analytics/customer')
      .then((res) => setData(res.data.data))
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 text-sm text-slate-500">Loading customer dashboard...</div>;
  }

  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
            Customer Overview
          </h1>
          <p className="text-sm text-slate-500">
            Track live bids, compare savings, and manage active orders
          </p>
        </div>
        <Link
          to="/customer/post"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-bid-500 hover:bg-bid-600 text-slate-950 font-bold text-sm shadow-sm"
        >
          <PlusCircle className="w-4 h-4" /> Post New Requirement
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Auctions', value: stats.activeAuctions || 0, icon: Gavel, color: 'text-brand-600' },
          { label: 'Bids Received', value: stats.totalBidsReceived || 0, icon: FileText, color: 'text-bid-600' },
          { label: 'Savings Achieved', value: formatINR(stats.totalSavings || 0), icon: PiggyBank, color: 'text-emerald-600' },
          { label: 'Active Orders', value: stats.activeOrders || 0, icon: Package, color: 'text-sky-600' },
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

      {/* Spending vs Budget Chart */}
      <div className="card-surface p-5 space-y-3">
        <h2 className="font-display font-bold text-base">Budget vs Awarded Spend by Category</h2>
        {data?.spendingChart?.length > 0 ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.spendingChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Bar dataKey="budget" name="Max Budget" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="paid" name="Awarded Price" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-xs text-slate-500 py-8 text-center">
            Award a requirement to visualize your category savings chart.
          </p>
        )}
      </div>

      {/* Recent Requirements */}
      <div className="card-surface p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-base">Recent Requirements</h2>
          <Link to="/customer/requirements" className="text-xs font-semibold text-brand-600 hover:underline">
            View all
          </Link>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {(data?.recentRequirements || []).map((r) => (
            <div key={r._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <Link to={`/auctions/${r._id}`} className="font-semibold text-sm hover:text-brand-600">
                  {r.title}
                </Link>
                <p className="text-xs text-slate-500">
                  {r.category?.name} • {r.city} • {r.bidCount || 0} bids • Lowest:{' '}
                  <strong>{r.lowestBidAmount ? formatINR(r.lowestBidAmount) : '—'}</strong>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${statusBadgeStyle(r.status)}`}>
                  {r.status.replace('_', ' ')}
                </span>
                <Link
                  to={`/auctions/${r._id}`}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold hover:bg-brand-50"
                >
                  Open
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const postSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters'),
  category: z.string().min(1, 'Select a category'),
  subcategory: z.string().optional(),
  budgetMin: z.coerce.number().min(100, 'Minimum budget must be at least ₹100'),
  budgetMax: z.coerce.number().min(100, 'Maximum budget must be at least ₹100'),
  city: z.string().min(2),
  preferredStartDate: z.string().optional(),
  durationHours: z.coerce.number().min(1),
  auctionType: z.enum(['open', 'sealed']),
  description: z.string().min(15, 'Provide a clear description (min 15 chars)'),
});

export function PostRequirementPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(postSchema),
    defaultValues: {
      city: 'Coimbatore',
      durationHours: 24,
      auctionType: 'open',
      budgetMin: 10000,
      budgetMax: 25000,
    },
  });

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data.data || []));
  }, []);

  const selectedCatId = watch('category');
  const selectedAuctionType = watch('auctionType');
  const selectedCat = categories.find((c) => c._id === selectedCatId);

  const submitForm = async (values, status = 'open') => {
    if (values.budgetMin > values.budgetMax) {
      toast.error('Minimum budget cannot exceed maximum budget.');
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      Object.entries(values).forEach(([k, v]) => {
        if (v !== undefined && v !== '') formData.append(k, String(v));
      });
      formData.append('status', status);
      files.forEach((f) => formData.append('attachments', f));

      const res = await api.post('/requirements', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(status === 'draft' ? 'Saved as draft!' : 'Reverse auction is now LIVE!');
      navigate(`/auctions/${res.data.data._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post requirement');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
          Post a Service Requirement
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Verified providers will submit competing quotations to drive your price down.
        </p>
      </div>

      <form onSubmit={handleSubmit((v) => submitForm(v, 'open'))} className="card-surface p-6 space-y-5">
        <div>
          <label className="block text-xs font-semibold mb-1.5">Requirement Title</label>
          <input
            {...register('title')}
            placeholder="e.g., Need 2BHK Home Interior Painting in RS Puram"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title.message}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Category</label>
            <select
              {...register('category')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="">Select category...</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
            {errors.category && <p className="text-xs text-red-500 mt-1">{errors.category.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Subcategory</label>
            <select
              {...register('subcategory')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="">General</option>
              {(selectedCat?.subcategories || []).map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Min Budget (₹)</label>
            <input
              type="number"
              {...register('budgetMin')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            {errors.budgetMin && <p className="text-xs text-red-500 mt-1">{errors.budgetMin.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Max Budget (₹)</label>
            <input
              type="number"
              {...register('budgetMax')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            {errors.budgetMax && <p className="text-xs text-red-500 mt-1">{errors.budgetMax.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">City</label>
            <select
              {...register('city')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Auction Duration</label>
            <select
              {...register('durationHours')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value={1}>1 Hour (Flash Auction)</option>
              <option value={6}>6 Hours</option>
              <option value={24}>24 Hours (1 Day)</option>
              <option value={72}>3 Days</option>
              <option value={168}>7 Days</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Preferred Start Date</label>
            <input
              type="date"
              {...register('preferredStartDate')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
        </div>

        {/* Auction Type Selector */}
        <div>
          <label className="block text-xs font-semibold mb-1.5">Auction Format</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                id: 'open',
                title: 'Open Reverse Auction',
                desc: 'Providers see the lowest bid and compete downward in real time.',
                icon: TrendingDown,
              },
              {
                id: 'sealed',
                title: 'Sealed Quotation',
                desc: 'Providers only see their own quote; only you see all prices.',
                icon: Lock,
              },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = selectedAuctionType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setValue('auctionType', opt.id)}
                  className={`p-3.5 rounded-2xl border text-left transition-all ${
                    active
                      ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/50'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-display font-bold text-sm">
                    <Icon className={`w-4 h-4 ${active ? 'text-brand-600' : 'text-slate-400'}`} />
                    {opt.title}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">Detailed Scope & Expectations</label>
          <textarea
            rows={4}
            {...register('description')}
            placeholder="Describe dimensions, materials, timeline expectations, and site details..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          {errors.description && <p className="text-xs text-red-500 mt-1">{errors.description.message}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">Attachments (up to 5 images/PDFs)</label>
          <input
            type="file"
            multiple
            accept="image/*,.pdf"
            onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 5))}
            className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700"
          />
        </div>

        <div className="flex flex-wrap gap-3 pt-2 justify-end">
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit((v) => submitForm(v, 'draft'))}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold"
          >
            Save as Draft
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold shadow-sm"
          >
            {submitting ? 'Publishing...' : 'Publish Live Auction'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function MyRequirementsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const load = () => {
    setLoading(true);
    api
      .get(`/requirements/my${statusFilter ? `?status=${statusFilter}` : ''}`)
      .then((res) => setItems(res.data.data || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleCancel = async (id) => {
    try {
      await api.delete(`/requirements/${id}`);
      toast.success('Requirement cancelled');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot cancel');
    }
  };

  const handlePublishDraft = async (id) => {
    try {
      await api.put(`/requirements/${id}`, { status: 'open' });
      toast.success('Draft published live!');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to publish');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display font-extrabold text-2xl">My Requirements</h1>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="closing_soon">Closing Soon</option>
            <option value="closed">Closed</option>
            <option value="awarded">Awarded</option>
            <option value="completed">Completed</option>
            <option value="draft">Draft</option>
          </select>
          <Link
            to="/customer/post"
            className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
          >
            + Post New
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-sm text-slate-500">Loading requirements...</div>
      ) : items.length === 0 ? (
        <EmptyState
          title="No requirements yet"
          description="Post your first service requirement and let verified providers compete."
          action={
            <Link to="/customer/post" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold">
              Post Requirement
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((r) => (
            <div key={r._id} className="card-surface p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${statusBadgeStyle(r.status)}`}>
                    {r.status.replace('_', ' ')}
                  </span>
                  <span className="text-xs text-slate-500">{r.category?.name} • {r.city}</span>
                </div>
                <Link to={`/auctions/${r._id}`} className="font-display font-bold text-base hover:text-brand-600 block">
                  {r.title}
                </Link>
                <p className="text-xs text-slate-500">
                  Budget: {formatINR(r.budgetMin)}–{formatINR(r.budgetMax)} • Bids: <strong>{r.bidCount || 0}</strong> •
                  Lowest: <strong className="text-emerald-600">{r.lowestBidAmount ? formatINR(r.lowestBidAmount) : '—'}</strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {['open', 'closing_soon'].includes(r.status) && <CountdownTimer endsAt={r.endsAt} compact />}
                {r.status === 'draft' && (
                  <button
                    type="button"
                    onClick={() => handlePublishDraft(r._id)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                  >
                    Publish Live
                  </button>
                )}
                {r.bidCount === 0 && !['awarded', 'completed', 'cancelled'].includes(r.status) && (
                  <button
                    type="button"
                    onClick={() => handleCancel(r._id)}
                    className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50"
                    title="Cancel requirement"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <Link
                  to={`/auctions/${r._id}`}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
                >
                  Compare & Manage <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
