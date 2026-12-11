import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  MapPin,
  Calendar,
  ShieldAlert,
  TrendingDown,
  Lock,
  CheckCircle2,
  Star,
  MessageSquare,
  Bookmark,
  FileText,
  Plus,
  Trash2,
  Send,
  Clock,
  Award,
  Sparkles,
} from 'lucide-react';
import api from '../services/api';
import { getSocket } from '../services/socket';
import { useAuthStore } from '../store/useAuthStore';
import CountdownTimer from '../components/CountdownTimer';
import Avatar from '../components/Avatar';
import { formatINR, statusBadgeStyle } from '../utils/format';
import { formatDistanceToNow } from 'date-fns';

export default function AuctionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, providerProfile } = useAuthStore();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [priceFlash, setPriceFlash] = useState(false);

  // Bid Form State
  const [amount, setAmount] = useState('');
  const [deliveryDays, setDeliveryDays] = useState('5');
  const [warranty, setWarranty] = useState('12-Month Service Warranty');
  const [message, setMessage] = useState('');
  const [lineItems, setLineItems] = useState([{ item: '', cost: '' }]);
  const [bidFiles, setBidFiles] = useState([]);
  const [submittingBid, setSubmittingBid] = useState(false);

  // Q&A State
  const [questionText, setQuestionText] = useState('');
  const [answerDrafts, setAnswerDrafts] = useState({});

  // Owner Extend / Clarification State
  const [extendHours, setExtendHours] = useState('12');
  const [clarification, setClarification] = useState('');

  // Award Confirm Modal
  const [awardTarget, setAwardTarget] = useState(null);
  const [awarding, setAwarding] = useState(false);

  const loadDetail = async () => {
    try {
      const res = await api.get(`/requirements/${id}`);
      const payload = res.data.data;
      setData(payload);
      if (payload.myBid) {
        setDeliveryDays(String(payload.myBid.deliveryDays || 5));
        setWarranty(payload.myBid.warranty || '');
        setMessage(payload.myBid.message || '');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load requirement');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [id, user?._id]);

  // Real-time Socket.io listeners for this auction room
  useEffect(() => {
    const socket = getSocket();
    socket.emit('auction:join', id);

    const onNewBid = (payload) => {
      if (payload.requirementId !== id) return;
      setPriceFlash(true);
      setTimeout(() => setPriceFlash(false), 1800);
      toast.success(
        payload.lowestBidAmount
          ? `New lower bid! Current lowest: ${formatINR(payload.lowestBidAmount)}`
          : 'New sealed quotation submitted!'
      );
      loadDetail();
    };

    const onExtended = (payload) => {
      if (payload.requirementId !== id) return;
      toast(`Anti-sniping triggered: Auction extended by ${payload.extendMinutes} mins!`, {
        icon: '⏱️',
      });
      loadDetail();
    };

    const onEnded = (payload) => {
      if (payload.requirementId !== id) return;
      toast('This auction has closed!', { icon: '🔔' });
      loadDetail();
    };

    const onAwarded = (payload) => {
      if (payload.requirementId !== id) return;
      toast.success('Auction has been awarded!');
      loadDetail();
    };

    const onQuestion = () => loadDetail();

    socket.on('bid:new', onNewBid);
    socket.on('auction:extended', onExtended);
    socket.on('auction:ended', onEnded);
    socket.on('auction:awarded', onAwarded);
    socket.on('question:new', onQuestion);
    socket.on('question:answered', onQuestion);

    return () => {
      socket.emit('auction:leave', id);
      socket.off('bid:new', onNewBid);
      socket.off('auction:extended', onExtended);
      socket.off('auction:ended', onEnded);
      socket.off('auction:awarded', onAwarded);
      socket.off('question:new', onQuestion);
      socket.off('question:answered', onQuestion);
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center text-sm text-slate-500">
        Loading auction room...
      </div>
    );
  }

  if (!data?.requirement) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center">
        <h2 className="font-display font-bold text-xl">Auction not found</h2>
        <Link to="/browse" className="text-sm text-brand-600 hover:underline mt-2 inline-block">
          Return to Browse Auctions
        </Link>
      </div>
    );
  }

  const { requirement, bids, myBid, questions, isWatchlisted } = data;
  const isOwner = user && requirement.customer?._id === user._id;
  const isProvider = user?.role === 'provider';
  const isVerifiedProvider = isProvider && providerProfile?.verificationStatus === 'verified';
  const isOpenForBidding = ['open', 'closing_soon'].includes(requirement.status) && new Date(requirement.endsAt) > new Date();

  const bidToBeat =
    requirement.auctionType === 'open' && requirement.lowestBidAmount
      ? Math.max(100, requirement.lowestBidAmount - 100)
      : Math.round(requirement.budgetMax * 0.9);

  const handleSubmitBid = async (e) => {
    e.preventDefault();
    setSubmittingBid(true);
    try {
      const formData = new FormData();
      formData.append('amount', amount);
      formData.append('deliveryDays', deliveryDays);
      formData.append('warranty', warranty);
      formData.append('message', message);
      const validLines = lineItems.filter((l) => l.item.trim() && Number(l.cost) > 0);
      if (validLines.length > 0) {
        formData.append('lineItems', JSON.stringify(validLines.map((l) => ({ item: l.item, cost: Number(l.cost) }))));
      }
      bidFiles.forEach((f) => formData.append('attachments', f));

      const res = await api.post(`/bids/requirement/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(res.data.message || 'Bid submitted!');
      setAmount('');
      setBidFiles([]);
      loadDetail();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit bid');
    } finally {
      setSubmittingBid(false);
    }
  };

  const handleToggleShortlist = async (bidId) => {
    try {
      await api.patch(`/bids/${bidId}/shortlist`);
      toast.success('Shortlist updated');
      loadDetail();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const handleConfirmAward = async () => {
    if (!awardTarget) return;
    setAwarding(true);
    try {
      const res = await api.post(`/bids/${awardTarget._id}/award`);
      toast.success('Job awarded & escrow order created!');
      setAwardTarget(null);
      navigate(`/orders/${res.data.data.order._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Award failed');
    } finally {
      setAwarding(false);
    }
  };

  const handleMessageProvider = async (providerUserId) => {
    try {
      const res = await api.post('/chat/conversations', {
        requirementId: requirement._id,
        participantId: providerUserId,
      });
      navigate(`/messages?conversation=${res.data.data._id}`);
    } catch {
      toast.error('Could not start conversation');
    }
  };

  const handleAskQuestion = async (e) => {
    e.preventDefault();
    if (!questionText.trim()) return;
    try {
      await api.post(`/questions/requirement/${id}`, { question: questionText });
      setQuestionText('');
      toast.success('Question posted');
      loadDetail();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post question');
    }
  };

  const handleAnswerQuestion = async (qId) => {
    const ans = answerDrafts[qId];
    if (!ans?.trim()) return;
    try {
      await api.patch(`/questions/${qId}/answer`, { answer: ans });
      toast.success('Answer published');
      loadDetail();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to answer');
    }
  };

  const handleOwnerUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/requirements/${id}`, {
        extendHours: Number(extendHours) || undefined,
        clarification: clarification.trim() || undefined,
      });
      setClarification('');
      toast.success('Requirement updated');
      loadDetail();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  const handleToggleWatchlist = async () => {
    if (!user) return toast.error('Log in to save to watchlist');
    try {
      const res = await api.post(`/requirements/${id}/watchlist`);
      setData((prev) => ({ ...prev, isWatchlisted: res.data.data.watchlisted }));
      toast.success(res.data.data.watchlisted ? 'Added to watchlist' : 'Removed from watchlist');
    } catch {
      toast.error('Failed to update watchlist');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        {/* LEFT COLUMN: Details, Attachments, Customer Comparison, Q&A */}
        <div className="lg:col-span-8 space-y-6">
          <div className="card-surface p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                  {requirement.category?.name}
                  {requirement.subcategory ? ` • ${requirement.subcategory}` : ''}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800">
                  {requirement.auctionType === 'sealed' ? (
                    <>
                      <Lock className="w-3 h-3" /> Sealed Auction
                    </>
                  ) : (
                    <>
                      <TrendingDown className="w-3 h-3 text-bid-500" /> Open Reverse Auction
                    </>
                  )}
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold border capitalize ${statusBadgeStyle(
                    requirement.status
                  )}`}
                >
                  {requirement.status.replace('_', ' ')}
                </span>
              </div>

              <button
                type="button"
                onClick={handleToggleWatchlist}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                  isWatchlisted
                    ? 'bg-bid-50 border-bid-400 text-bid-600'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isWatchlisted ? 'fill-current' : ''}`} />
                {isWatchlisted ? 'Saved' : 'Save'}
              </button>
            </div>

            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 dark:text-white">
              {requirement.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Avatar src={requirement.customer?.avatar} name={requirement.customer?.name} size="xs" />
                Posted by <strong className="text-slate-700 dark:text-slate-200">{requirement.customer?.name}</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-brand-500" /> {requirement.city}
              </span>
              {requirement.preferredStartDate && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Start:{' '}
                  {new Date(requirement.preferredStartDate).toLocaleDateString()}
                </span>
              )}
              <span>
                Budget: <strong>{formatINR(requirement.budgetMin)} – {formatINR(requirement.budgetMax)}</strong>
              </span>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <h2 className="font-display font-bold text-sm uppercase tracking-wider text-slate-400 mb-2">
                Scope & Requirements
              </h2>
              <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                {requirement.description}
              </p>
            </div>

            {requirement.attachments?.length > 0 && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Attachments
                </h3>
                <div className="flex flex-wrap gap-3">
                  {requirement.attachments.map((url, idx) =>
                    url.endsWith('.pdf') ? (
                      <a
                        key={idx}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50"
                      >
                        <FileText className="w-4 h-4 text-red-500" /> Document {idx + 1}
                      </a>
                    ) : (
                      <a key={idx} href={url} target="_blank" rel="noreferrer">
                        <img
                          src={url}
                          alt={`Attachment ${idx + 1}`}
                          className="w-24 h-24 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                        />
                      </a>
                    )
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Owner Controls: Extend / Clarify */}
          {isOwner && ['open', 'closing_soon', 'closed'].includes(requirement.status) && (
            <form onSubmit={handleOwnerUpdate} className="card-surface p-5 space-y-3 border-brand-200 dark:border-brand-800">
              <h3 className="font-display font-bold text-sm text-brand-700 dark:text-brand-300">
                Owner Controls — Extend Deadline or Add Clarification
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={extendHours}
                  onChange={(e) => setExtendHours(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                >
                  <option value="0">Do not extend</option>
                  <option value="6">+6 Hours</option>
                  <option value="12">+12 Hours</option>
                  <option value="24">+24 Hours</option>
                </select>
                <input
                  type="text"
                  value={clarification}
                  onChange={(e) => setClarification(e.target.value)}
                  placeholder="Optional scope clarification note..."
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
              >
                Apply Update
              </button>
            </form>
          )}

          {/* Customer Bid Comparison & Award Table */}
          {isOwner && (
            <div className="card-surface p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                    Compare Quotations ({bids.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Side-by-side comparison sorted by lowest price. Award any verified quote.
                  </p>
                </div>
              </div>

              {bids.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">No quotations received yet.</p>
              ) : (
                <div className="space-y-3">
                  {bids.map((b) => (
                    <div
                      key={b._id}
                      className={`p-4 rounded-2xl border transition-all ${
                        b.status === 'awarded'
                          ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20'
                          : b.status === 'shortlisted'
                          ? 'border-amber-400 bg-amber-50/40 dark:bg-amber-950/20'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <Avatar src={b.provider?.avatar} name={b.providerProfile?.businessName || b.provider?.name} />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                to={b.providerProfile ? `/providers/${b.providerProfile._id}` : '#'}
                                className="font-display font-bold text-base hover:text-brand-600"
                              >
                                {b.providerProfile?.businessName || b.provider?.name}
                              </Link>
                              {b.badges?.map((badge) => (
                                <span
                                  key={badge}
                                  className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                >
                                  {badge}
                                </span>
                              ))}
                              {b.status === 'shortlisted' && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                  Shortlisted
                                </span>
                              )}
                              {b.status === 'awarded' && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800">
                                  Awarded Winner
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
                              <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                {b.providerProfile?.ratingAvg?.toFixed(1) || 'New'}
                              </span>
                              <span>{b.deliveryDays} days delivery</span>
                              <span>{b.warranty || 'Standard terms'}</span>
                            </div>
                          </div>
                        </div>

                        <div className="text-left sm:text-right">
                          <p className="font-display font-extrabold text-xl text-slate-900 dark:text-white">
                            {formatINR(b.amount)}
                          </p>
                          {b.history?.length > 0 && (
                            <p className="text-[11px] text-emerald-600 font-medium">
                              Dropped from {formatINR(b.history[0].amount)}
                            </p>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-3">{b.message}</p>

                      {b.lineItems?.length > 0 && (
                        <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {b.lineItems.map((li, idx) => (
                            <div key={idx} className="text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 flex justify-between">
                              <span className="text-slate-500 truncate pr-2">{li.item}</span>
                              <span className="font-semibold">{formatINR(li.cost)}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {['open', 'closing_soon', 'closed'].includes(requirement.status) && (
                        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2 justify-end">
                          <button
                            type="button"
                            onClick={() => handleMessageProvider(b.provider._id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <MessageSquare className="w-3.5 h-3.5" /> Message
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleShortlist(b._id)}
                            className="px-3 py-1.5 rounded-xl border border-amber-300 text-amber-700 dark:text-amber-300 text-xs font-semibold hover:bg-amber-50"
                          >
                            {b.status === 'shortlisted' ? 'Unshortlist' : 'Shortlist'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setAwardTarget(b)}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
                          >
                            <Award className="w-3.5 h-3.5" /> Award Job
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Public Q&A Thread */}
          <div className="card-surface p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Clarifications & Q&A ({questions.length})
            </h2>

            {user && !isOwner && isOpenForBidding && (
              <form onSubmit={handleAskQuestion} className="flex gap-2">
                <input
                  type="text"
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="Ask the customer a public clarification question..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold inline-flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" /> Ask
                </button>
              </form>
            )}

            {questions.length === 0 ? (
              <p className="text-sm text-slate-500">No questions asked yet.</p>
            ) : (
              <div className="space-y-4">
                {questions.map((q) => (
                  <div key={q._id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        Q by {q.askedBy?.name || 'Provider'}
                      </span>
                      <span>{formatDistanceToNow(new Date(q.createdAt), { addSuffix: true })}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{q.question}</p>

                    {q.answer ? (
                      <div className="pl-3 border-l-2 border-emerald-500 text-sm text-slate-700 dark:text-slate-300 mt-2">
                        <span className="text-[11px] font-bold uppercase text-emerald-600 block">
                          Customer Answer
                        </span>
                        {q.answer}
                      </div>
                    ) : (
                      isOwner && (
                        <div className="flex gap-2 pt-2">
                          <input
                            type="text"
                            value={answerDrafts[q._id] || ''}
                            onChange={(e) =>
                              setAnswerDrafts((prev) => ({ ...prev, [q._id]: e.target.value }))
                            }
                            placeholder="Write public answer..."
                            className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleAnswerQuestion(q._id)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                          >
                            Reply
                          </button>
                        </div>
                      )
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT STICKY COLUMN: Countdown, Lowest Bid, Bid Form, Live Ladder */}
        <div className="lg:col-span-4 space-y-5">
          <div className="sticky top-24 space-y-5">
            {/* Live Price & Countdown Card */}
            <div className="card-surface p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Time Remaining
                </span>
                {requirement.extensionsCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    <Clock className="w-3 h-3" /> Extended {requirement.extensionsCount}x
                  </span>
                )}
              </div>

              <CountdownTimer endsAt={requirement.endsAt} />

              <AnimatePresence>
                <motion.div
                  animate={
                    priceFlash
                      ? { scale: [1, 1.04, 1], backgroundColor: ['rgba(16,185,129,0.08)', 'rgba(16,185,129,0.22)', 'rgba(16,185,129,0.08)'] }
                      : {}
                  }
                  transition={{ duration: 0.6 }}
                  className="p-4 rounded-2xl bg-gradient-to-br from-brand-950 to-brand-900 text-white"
                >
                  <div className="flex items-center justify-between text-xs text-indigo-200">
                    <span>
                      {requirement.auctionType === 'sealed' ? 'Sealed Quotes' : 'Current Lowest Bid'}
                    </span>
                    <span>{requirement.bidCount || 0} bids</span>
                  </div>
                  <p className="font-display font-extrabold text-3xl mt-1">
                    {requirement.auctionType === 'sealed' && !isOwner
                      ? `${requirement.bidCount || 0} Submitted`
                      : requirement.lowestBidAmount
                      ? formatINR(requirement.lowestBidAmount)
                      : 'No bids yet'}
                  </p>
                  {requirement.lowestBidAmount && requirement.auctionType === 'open' && (
                    <p className="text-xs text-emerald-300 mt-1 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      {Math.max(0, Math.round(((requirement.budgetMax - requirement.lowestBidAmount) / requirement.budgetMax) * 100))}% below max budget
                    </p>
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Provider Bid Form */}
              {isProvider && isOpenForBidding && !isOwner && (
                <>
                  {!isVerifiedProvider ? (
                    <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 flex gap-2.5">
                      <ShieldAlert className="w-5 h-5 shrink-0" />
                      <div>
                        <p className="font-bold">Verification Pending</p>
                        <p className="mt-0.5">
                          Only admin-verified providers can submit quotations. Complete your business profile and await approval.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitBid} className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between">
                        <h3 className="font-display font-bold text-sm">
                          {myBid ? 'Lower Your Quotation' : 'Submit Quotation'}
                        </h3>
                        <span className="text-[11px] font-semibold text-bid-600 dark:text-bid-400">
                          {myBid
                            ? `Must be < ${formatINR(myBid.amount)}`
                            : `Target to beat: ${formatINR(bidToBeat)}`}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">Quote (₹ INR)</label>
                          <input
                            type="number"
                            required
                            min={100}
                            max={myBid ? myBid.amount - 1 : undefined}
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder={String(myBid ? Math.max(100, myBid.amount - 500) : bidToBeat)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">Delivery (Days)</label>
                          <input
                            type="number"
                            required
                            min={1}
                            value={deliveryDays}
                            onChange={(e) => setDeliveryDays(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold mb-1">Warranty / Terms</label>
                        <input
                          type="text"
                          value={warranty}
                          onChange={(e) => setWarranty(e.target.value)}
                          placeholder="e.g., 12-Month Service Warranty"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold mb-1">Proposal Message</label>
                        <textarea
                          required
                          rows={3}
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          placeholder="Explain materials, team experience, and deliverables..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                        />
                      </div>

                      {/* Optional Line Items */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-slate-500">Line-item breakdown (optional)</span>
                          <button
                            type="button"
                            onClick={() => setLineItems([...lineItems, { item: '', cost: '' }])}
                            className="text-[11px] font-semibold text-brand-600 inline-flex items-center gap-0.5"
                          >
                            <Plus className="w-3 h-3" /> Add
                          </button>
                        </div>
                        {lineItems.map((li, idx) => (
                          <div key={idx} className="flex gap-1.5">
                            <input
                              type="text"
                              value={li.item}
                              onChange={(e) => {
                                const copy = [...lineItems];
                                copy[idx].item = e.target.value;
                                setLineItems(copy);
                              }}
                              placeholder="Item"
                              className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                            />
                            <input
                              type="number"
                              value={li.cost}
                              onChange={(e) => {
                                const copy = [...lineItems];
                                copy[idx].cost = e.target.value;
                                setLineItems(copy);
                              }}
                              placeholder="₹"
                              className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                            />
                            {lineItems.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setLineItems(lineItems.filter((_, i) => i !== idx))}
                                className="p-1 text-slate-400 hover:text-red-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold mb-1">Attachments (optional)</label>
                        <input
                          type="file"
                          multiple
                          accept="image/*,.pdf"
                          onChange={(e) => setBidFiles(Array.from(e.target.files || []).slice(0, 5))}
                          className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submittingBid}
                        className="w-full py-2.5 rounded-xl bg-bid-500 hover:bg-bid-600 text-slate-950 font-bold text-sm shadow-sm transition-colors"
                      >
                        {submittingBid
                          ? 'Submitting...'
                          : myBid
                          ? 'Submit Lower Bid'
                          : 'Place Competing Bid'}
                      </button>
                    </form>
                  )}
                </>
              )}

              {!user && isOpenForBidding && (
                <Link
                  to="/login"
                  className="block w-full text-center py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm"
                >
                  Log in as Provider to Bid
                </Link>
              )}
            </div>

            {/* Live Bid Ladder (Open Mode or My Bid) */}
            {!isOwner && (
              <div className="card-surface p-5 space-y-3">
                <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                  {requirement.auctionType === 'sealed' ? 'Your Sealed Bid' : 'Live Bid Ladder'}
                </h3>
                {bids.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    {requirement.auctionType === 'sealed'
                      ? 'Sealed auction: competitors’ quotes remain confidential.'
                      : 'No bids placed yet.'}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {bids.map((b, i) => (
                      <div
                        key={b._id}
                        className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs ${
                          b.isMine
                            ? 'bg-brand-50/70 border-brand-300 dark:bg-brand-950/40 dark:border-brand-700'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-100 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-[10px] font-bold flex items-center justify-center">
                            #{i + 1}
                          </span>
                          <div>
                            <p className="font-semibold">
                              {b.aliasLabel} {b.isMine && <span className="text-brand-600">(You)</span>}
                            </p>
                            <p className="text-[10px] text-slate-500">{b.deliveryDays} days delivery</p>
                          </div>
                        </div>
                        <span className="font-display font-bold text-sm text-emerald-700 dark:text-emerald-400">
                          {formatINR(b.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Award Confirmation Modal */}
      {awardTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="card-surface max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-xl">Confirm Job Award</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              You are awarding <strong>{requirement.title}</strong> to{' '}
              <strong>{awardTarget.providerProfile?.businessName || awardTarget.provider?.name}</strong> for{' '}
              <strong>{formatINR(awardTarget.amount)}</strong>. Other bidders will automatically be notified.
            </p>
            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setAwardTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={awarding}
                onClick={handleConfirmAward}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
              >
                {awarding ? 'Awarding...' : 'Confirm & Create Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
