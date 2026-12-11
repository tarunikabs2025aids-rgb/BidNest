import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAppStore } from '../store/useAppStore';
import { formatDistanceToNow } from 'date-fns';

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { setUnreadNotifications } = useAppStore();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api
      .get('/notifications?limit=40')
      .then((res) => {
        setItems(res.data.data || []);
        setUnreadNotifications(res.data.meta?.unreadCount || 0);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleMarkAll = async () => {
    await api.patch('/notifications/read-all');
    setUnreadNotifications(0);
    setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
    toast.success('All notifications marked as read');
  };

  const handleClick = async (n) => {
    if (!n.isRead) {
      await api.patch(`/notifications/${n._id}/read`);
    }
    if (n.link) navigate(n.link);
    else load();
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-extrabold text-2xl">Notifications</h1>
        <button
          type="button"
          onClick={handleMarkAll}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <CheckCheck className="w-4 h-4 text-emerald-600" /> Mark All Read
        </button>
      </div>

      <div className="card-surface divide-y divide-slate-100 dark:divide-slate-800">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading notifications...</p>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-slate-400">
            <Bell className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">You are all caught up!</p>
          </div>
        ) : (
          items.map((n) => (
            <button
              key={n._id}
              type="button"
              onClick={() => handleClick(n)}
              className={`w-full text-left p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex items-start justify-between gap-4 ${
                !n.isRead ? 'bg-brand-50/40 dark:bg-brand-950/30' : ''
              }`}
            >
              <div>
                <p className="font-semibold text-sm">{n.title}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{n.message}</p>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                </span>
              </div>
              {!n.isRead && <span className="w-2.5 h-2.5 rounded-full bg-brand-600 shrink-0 mt-1.5" />}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
