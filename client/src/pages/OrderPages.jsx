import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Package,
  ShieldCheck,
  Printer,
  CheckCircle2,
  Star,
  AlertTriangle,
  MessageSquare,
  Wallet,
} from 'lucide-react';
import api from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { formatINR, statusBadgeStyle } from '../utils/format';
import Avatar from '../components/Avatar';
import { EmptyState } from '../components/Skeletons';

export function OrdersListPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/orders')
      .then((res) => setOrders(res.data.data || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading orders...</div>;

  return (
    <div className="space-y-5">
      <h1 className="font-display font-extrabold text-2xl">Orders & Escrow Tracking</h1>

      {orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No orders yet"
          description="Orders are created automatically when a customer awards a winning quotation."
        />
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link
              key={o._id}
              to={`/orders/${o._id}`}
              className="card-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-brand-400 transition-all block"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-brand-600">{o.orderNumber}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${statusBadgeStyle(o.status)}`}>
                    {o.status.replace('_', ' ')}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 capitalize">
                    Escrow: {o.escrowStatus}
                  </span>
                </div>
                <h3 className="font-display font-bold text-base">{o.requirement?.title}</h3>
                <p className="text-xs text-slate-500">
                  Customer: {o.customer?.name} • Provider: {o.provider?.name}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="font-display font-extrabold text-lg">{formatINR(o.agreedAmount)}</p>
                <span className="text-xs font-semibold text-brand-600">Manage Order →</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeDesc, setDisputeDesc] = useState('');

  const loadOrder = () => {
    api
      .get(`/orders/${id}`)
      .then((res) => setData(res.data.data))
      .catch(() => toast.error('Failed to load order'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrder();
  }, [id]);

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading order details...</div>;
  if (!data?.order) return <div className="p-8 text-sm">Order not found.</div>;

  const { order, transactions, reviews, providerProfile } = data;
  const isCustomer = user?._id === order.customer?._id;
  const isProvider = user?._id === order.provider?._id;
  const alreadyReviewed = reviews.some((r) => r.reviewer?._id === user?._id);

  const handlePayEscrow = async () => {
    try {
      await api.post(`/orders/${id}/escrow/pay`);
      toast.success('Escrow funded (simulated)!');
      loadOrder();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment failed');
    }
  };

  const handleReleaseEscrow = async () => {
    try {
      await api.post(`/orders/${id}/escrow/release`);
      toast.success('Order completed & escrow released!');
      loadOrder();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Release failed');
    }
  };

  const handleMilestoneUpdate = async (mId, nextStatus) => {
    try {
      await api.patch(`/orders/${id}/milestones/${mId}`, { status: nextStatus });
      toast.success('Milestone updated');
      loadOrder();
    } catch {
      toast.error('Failed to update milestone');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/reviews/order/${id}`, { rating, comment });
      toast.success('Thank you for your review!');
      setComment('');
      loadOrder();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Review failed');
    }
  };

  const handleRaiseDispute = async (e) => {
    e.preventDefault();
    try {
      await api.post('/disputes', {
        orderId: order._id,
        reason: disputeReason,
        description: disputeDesc,
      });
      toast.success('Dispute raised. Admin will review shortly.');
      setDisputeOpen(false);
      loadOrder();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not raise dispute');
    }
  };

  const handleOpenChat = async () => {
    const otherId = isCustomer ? order.provider._id : order.customer._id;
    const res = await api.post('/chat/conversations', {
      requirementId: order.requirement._id,
      participantId: otherId,
    });
    navigate(`/messages?conversation=${res.data.data._id}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card-surface p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-brand-600">{order.orderNumber}</span>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${statusBadgeStyle(order.status)}`}>
              {order.status.replace('_', ' ')}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 capitalize">
              Escrow: {order.escrowStatus}
            </span>
          </div>
          <h1 className="font-display font-extrabold text-xl sm:text-2xl mt-2">
            {order.requirement?.title}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Customer: <strong>{order.customer?.name}</strong> • Provider:{' '}
            <strong>{providerProfile?.businessName || order.provider?.name}</strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2 no-print">
          <button
            type="button"
            onClick={handleOpenChat}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            <MessageSquare className="w-4 h-4" /> Chat
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            <Printer className="w-4 h-4" /> Print Invoice
          </button>
          {(isCustomer || isProvider) && order.status !== 'disputed' && (
            <button
              type="button"
              onClick={() => setDisputeOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-semibold"
            >
              <AlertTriangle className="w-4 h-4" /> Report / Dispute
            </button>
          )}
        </div>
      </div>

      {/* Escrow & Financial Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card-surface p-6 space-y-4">
          <h2 className="font-display font-bold text-lg">Job Milestones</h2>
          <div className="space-y-3">
            {order.milestones.map((m) => (
              <div
                key={m._id}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-sm">{m.title}</p>
                  <p className="text-xs text-slate-500 capitalize">Status: {m.status.replace('_', ' ')}</p>
                </div>
                {(isProvider || isCustomer) && order.status !== 'completed' && (
                  <div className="flex gap-1.5 no-print">
                    {['pending', 'in_progress', 'completed'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleMilestoneUpdate(m._id, st)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize ${
                          m.status === st
                            ? 'bg-brand-600 text-white'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {st.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Escrow Payment Box */}
        <div className="card-surface p-6 space-y-4">
          <div className="flex items-center gap-2 font-display font-bold text-lg">
            <Wallet className="w-5 h-5 text-brand-600" />
            Escrow & Invoice Summary
          </div>
          <div className="space-y-2 text-sm border-y border-slate-100 dark:border-slate-800 py-3">
            <div className="flex justify-between">
              <span className="text-slate-500">Agreed Quote</span>
              <span className="font-bold">{formatINR(order.agreedAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Platform Fee ({order.commissionPercent}%)</span>
              <span>{formatINR(order.commissionAmount)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="font-semibold">Net Provider Payout</span>
              <span className="font-display font-extrabold text-emerald-600">
                {formatINR(order.netProviderAmount)}
              </span>
            </div>
          </div>

          {isCustomer && order.escrowStatus === 'unpaid' && (
            <button
              type="button"
              onClick={handlePayEscrow}
              className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm no-print"
            >
              Pay to Simulated Escrow ({formatINR(order.agreedAmount)})
            </button>
          )}

          {isCustomer && order.escrowStatus !== 'released' && order.status !== 'cancelled' && (
            <button
              type="button"
              onClick={handleReleaseEscrow}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm no-print flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" /> Complete Job & Release Escrow
            </button>
          )}

          {order.escrowStatus === 'released' && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" /> Escrow released & order completed!
            </div>
          )}
        </div>
      </div>

      {/* Transactions Ledger */}
      {transactions.length > 0 && (
        <div className="card-surface p-6 space-y-3">
          <h2 className="font-display font-bold text-base">Transaction Records</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {transactions.map((tx) => (
              <div key={tx._id} className="py-2.5 flex items-center justify-between">
                <div>
                  <p className="font-semibold capitalize">{tx.type.replace('_', ' ')}</p>
                  <p className="text-xs text-slate-500">
                    Ref: <span className="font-mono">{tx.referenceId}</span> • {tx.description}
                  </p>
                </div>
                <span className="font-display font-bold">{formatINR(tx.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reviews Section */}
      {order.status === 'completed' && (
        <div className="card-surface p-6 space-y-4">
          <h2 className="font-display font-bold text-lg">Reviews & Ratings</h2>

          {!alreadyReviewed && (isCustomer || isProvider) && (
            <form onSubmit={handleReviewSubmit} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 space-y-3 no-print">
              <p className="text-sm font-semibold">Leave a review</p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRating(s)}
                    className="p-1"
                    aria-label={`Rate ${s} stars`}
                  >
                    <Star
                      className={`w-6 h-6 ${
                        s <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
              >
                Submit Review
              </button>
            </form>
          )}

          {reviews.map((r) => (
            <div key={r._id} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 flex items-start gap-3">
              <Avatar src={r.reviewer?.avatar} name={r.reviewer?.name} size="sm" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{r.reviewer?.name}</span>
                  <span className="text-xs font-bold text-amber-600">★ {r.rating}.0</span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{r.comment}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Dispute Modal */}
      {disputeOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 no-print">
          <form onSubmit={handleRaiseDispute} className="card-surface max-w-md w-full p-6 space-y-4">
            <h3 className="font-display font-bold text-lg">Raise a Dispute / Report Issue</h3>
            <input
              required
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              placeholder="Short reason (e.g., Delayed delivery)"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            <textarea
              required
              rows={3}
              value={disputeDesc}
              onChange={(e) => setDisputeDesc(e.target.value)}
              placeholder="Describe the issue for the BidNest admin team..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setDisputeOpen(false)}
                className="px-4 py-2 rounded-xl border text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold"
              >
                Submit Dispute
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
