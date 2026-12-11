import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Users,
  Gavel,
  Wallet,
  PiggyBank,
  Download,
  ShieldCheck,
  Ban,
  Check,
  X,
  Flag,
} from 'lucide-react';
import api from '../services/api';
import { formatINR, statusBadgeStyle } from '../utils/format';

const PIE_COLORS = ['#4f46e5', '#f59e0b', '#10b981', '#0ea5e9', '#ec4899', '#8b5cf6'];

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/analytics')
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  const downloadCsv = async (type) => {
    try {
      const res = await api.get(`/admin/export?type=${type}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `bidnest-${type}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      toast.error('Export failed');
    }
  };

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading platform analytics...</div>;
  const s = data?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl">Admin Platform Analytics</h1>
          <p className="text-sm text-slate-500">Real-time marketplace KPIs, GMV, savings & exports</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => downloadCsv('orders')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" /> Export Orders CSV
          </button>
          <button
            type="button"
            onClick={() => downloadCsv('bids')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" /> Export Bids CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Users', value: s.totalUsers || 0, sub: `${s.verifiedProviders || 0} verified providers`, icon: Users },
          { label: 'Open Auctions', value: s.openAuctions || 0, sub: `${s.totalBids || 0} total bids`, icon: Gavel },
          { label: 'Marketplace GMV', value: formatINR(s.gmv || 0), sub: `Fees: ${formatINR(s.totalCommission || 0)}`, icon: Wallet },
          { label: 'Customer Savings', value: formatINR(s.totalSavings || 0), sub: `${s.openDisputes || 0} open disputes`, icon: PiggyBank },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="card-surface p-4 space-y-1">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-semibold">{k.label}</span>
                <Icon className="w-4 h-4 text-brand-600" />
              </div>
              <p className="font-display font-extrabold text-2xl">{k.value}</p>
              <p className="text-[11px] text-slate-500">{k.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-surface p-5 space-y-3">
          <h2 className="font-display font-bold text-base">7-Day Auctions & Bids Activity</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.dailyActivity || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="auctions" name="New Auctions" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="bids" name="New Bids" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-5 space-y-3">
          <h2 className="font-display font-bold text-base">Category Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={(data?.categoryDistribution || []).slice(0, 6)}
                  dataKey="count"
                  nameKey="name"
                  outerRadius={88}
                  label={(e) => e.name}
                >
                  {(data?.categoryDistribution || []).slice(0, 6).map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminVerificationsPage() {
  const [profiles, setProfiles] = useState([]);
  const [filter, setFilter] = useState('pending');

  const load = () => {
    api
      .get(`/admin/verifications${filter ? `?status=${filter}` : ''}`)
      .then((res) => setProfiles(res.data.data || []));
  };

  useEffect(() => {
    load();
  }, [filter]);

  const handleDecision = async (id, status) => {
    await api.patch(`/admin/verifications/${id}`, {
      status,
      note: status === 'verified' ? 'Approved by BidNest Admin' : 'Insufficient credentials',
    });
    toast.success(`Provider marked ${status}`);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-extrabold text-2xl">Provider Verification Queue</h1>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        >
          <option value="pending">Pending Approval</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
          <option value="">All</option>
        </select>
      </div>

      <div className="space-y-3">
        {profiles.length === 0 ? (
          <div className="card-surface p-8 text-center text-sm text-slate-500">
            No providers in this queue.
          </div>
        ) : (
          profiles.map((p) => (
            <div key={p._id} className="card-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-brand-600" />
                  <h3 className="font-display font-bold text-base">{p.businessName}</h3>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 uppercase">
                    {p.verificationStatus}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Owner: {p.user?.name} ({p.user?.email}) • {p.yearsOfExperience}y exp • Areas:{' '}
                  {(p.serviceAreas || []).join(', ')}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Certs: {(p.certifications || []).join(', ') || 'None'}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDecision(p._id, 'verified')}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                >
                  <Check className="w-3.5 h-3.5" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision(p._id, 'rejected')}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold"
                >
                  <X className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');

  const load = () => {
    api
      .get(`/admin/users${search ? `?search=${encodeURIComponent(search)}` : ''}`)
      .then((res) => setUsers(res.data.data || []));
  };

  useEffect(() => {
    load();
  }, [search]);

  const toggleBlock = async (id) => {
    try {
      const res = await api.patch(`/admin/users/${id}/block`);
      toast.success(res.data.message);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display font-extrabold text-2xl">Users Management</h1>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, city..."
          className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        />
      </div>

      <div className="card-surface overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">City</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {users.map((u) => (
              <tr key={u._id}>
                <td className="px-4 py-3">
                  <p className="font-semibold">{u.name}</p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </td>
                <td className="px-4 py-3 capitalize">{u.role}</td>
                <td className="px-4 py-3">{u.city}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${u.isBlocked ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                    {u.isBlocked ? 'Blocked' : 'Active'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {u.role !== 'admin' && (
                    <button
                      type="button"
                      onClick={() => toggleBlock(u._id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Ban className="w-3.5 h-3.5" /> {u.isBlocked ? 'Unblock' : 'Block'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminAuctionsPage() {
  const [items, setItems] = useState([]);

  const load = () => {
    api.get('/admin/auctions').then((res) => setItems(res.data.data || []));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleFlag = async (reqDoc) => {
    await api.patch(`/admin/auctions/${reqDoc._id}/flag`, {
      isFlagged: !reqDoc.isFlagged,
      flagReason: !reqDoc.isFlagged ? 'Flagged by moderator' : '',
    });
    toast.success('Auction moderation updated');
    load();
  };

  return (
    <div className="space-y-5">
      <h1 className="font-display font-extrabold text-2xl">Auctions Moderation</h1>
      <div className="space-y-3">
        {items.map((r) => (
          <div key={r._id} className="card-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${statusBadgeStyle(r.status)}`}>
                  {r.status}
                </span>
                {r.isFlagged && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-700">
                    Flagged
                  </span>
                )}
              </div>
              <p className="font-bold text-sm mt-1">{r.title}</p>
              <p className="text-xs text-slate-500">
                By {r.customer?.name} • {r.city} • {r.bidCount} bids
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleFlag(r)}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                r.isFlagged ? 'border-emerald-300 text-emerald-700' : 'border-red-300 text-red-600'
              }`}
            >
              <Flag className="w-3.5 h-3.5" /> {r.isFlagged ? 'Unflag' : 'Flag'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminCategoriesPage() {
  const [cats, setCats] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [subcategories, setSubcategories] = useState('');

  const load = () => {
    api.get('/categories?all=true').then((res) => setCats(res.data.data || []));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/categories', {
        name,
        description,
        subcategories: subcategories.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setName('');
      setDescription('');
      setSubcategories('');
      toast.success('Category added!');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const toggleActive = async (c) => {
    await api.put(`/categories/${c._id}`, { isActive: !c.isActive });
    toast.success('Category updated');
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display font-extrabold text-2xl">Categories Management</h1>

      <form onSubmit={handleCreate} className="card-surface p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold mb-1">Category Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Solar & EV"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Description</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="EV chargers & rooftop solar"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Subcategories (comma)</label>
          <input
            value={subcategories}
            onChange={(e) => setSubcategories(e.target.value)}
            placeholder="Home EV Charger, On-Grid"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
        </div>
        <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold">
          Add Category
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cats.map((c) => (
          <div key={c._id} className="card-surface p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base">{c.name}</h3>
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${c.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                  {c.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">{c.description}</p>
            </div>
            <button
              type="button"
              onClick={() => toggleActive(c)}
              className="text-xs font-semibold text-brand-600 hover:underline text-left"
            >
              {c.isActive ? 'Deactivate' : 'Activate'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminDisputesPage() {
  const [disputes, setDisputes] = useState([]);

  const load = () => {
    api.get('/disputes').then((res) => setDisputes(res.data.data || []));
  };

  useEffect(() => {
    load();
  }, []);

  const handleResolve = async (id, status) => {
    await api.patch(`/disputes/${id}`, { status, adminNotes: `Marked ${status} by admin` });
    toast.success(`Dispute ${status}`);
    load();
  };

  return (
    <div className="space-y-5">
      <h1 className="font-display font-extrabold text-2xl">Disputes & Reports</h1>
      <div className="space-y-3">
        {disputes.length === 0 ? (
          <div className="card-surface p-8 text-center text-sm text-slate-500">No disputes filed.</div>
        ) : (
          disputes.map((d) => (
            <div key={d._id} className="card-surface p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-brand-600">
                  Order #{d.order?.orderNumber}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 capitalize">
                  {d.status.replace('_', ' ')}
                </span>
              </div>
              <p className="font-bold text-sm">{d.reason}</p>
              <p className="text-xs text-slate-600 dark:text-slate-400">{d.description}</p>
              <p className="text-[11px] text-slate-400">
                Raised by {d.raisedBy?.name} against {d.againstUser?.name}
              </p>
              {d.status !== 'resolved' && d.status !== 'dismissed' && (
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleResolve(d._id, 'resolved')}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                  >
                    Resolve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolve(d._id, 'dismissed')}
                    className="px-3 py-1.5 rounded-xl border text-xs font-semibold"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const [commissionPercent, setCommissionPercent] = useState(5);
  const [antiSnipe, setAntiSnipe] = useState({ windowMinutes: 3, extendMinutes: 5, maxExtensions: 3 });
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    Promise.all([api.get('/admin/settings'), api.get('/admin/audit-logs')]).then(([sRes, lRes]) => {
      setCommissionPercent(sRes.data.data.commissionPercent);
      setAntiSnipe(sRes.data.data.antiSnipe);
      setLogs(lRes.data.data || []);
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    await api.put('/admin/settings', { commissionPercent: Number(commissionPercent), antiSnipe });
    toast.success('Platform settings saved!');
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display font-extrabold text-2xl">Platform Settings & Audit Log</h1>

      <form onSubmit={handleSave} className="card-surface p-6 space-y-4 max-w-2xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Platform Commission (%)</label>
            <input
              type="number"
              min={0}
              max={30}
              value={commissionPercent}
              onChange={(e) => setCommissionPercent(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Anti-Snipe Window (mins)</label>
            <input
              type="number"
              min={1}
              value={antiSnipe.windowMinutes}
              onChange={(e) => setAntiSnipe({ ...antiSnipe, windowMinutes: Number(e.target.value) })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Anti-Snipe Extension (mins)</label>
            <input
              type="number"
              min={1}
              value={antiSnipe.extendMinutes}
              onChange={(e) => setAntiSnipe({ ...antiSnipe, extendMinutes: Number(e.target.value) })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Max Extensions per Auction</label>
            <input
              type="number"
              min={1}
              value={antiSnipe.maxExtensions}
              onChange={(e) => setAntiSnipe({ ...antiSnipe, maxExtensions: Number(e.target.value) })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
        </div>
        <button type="submit" className="px-5 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold">
          Save Configuration
        </button>
      </form>

      <div className="card-surface p-5 space-y-3">
        <h2 className="font-display font-bold text-base">Recent Audit Log</h2>
        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {logs.map((l) => (
            <div key={l._id} className="py-2.5 flex items-center justify-between gap-4">
              <div>
                <span className="font-mono font-bold text-brand-600">{l.action}</span>
                <span className="text-slate-500 ml-2">by {l.actor?.name || 'System'}</span>
              </div>
              <span className="text-slate-400">{new Date(l.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
