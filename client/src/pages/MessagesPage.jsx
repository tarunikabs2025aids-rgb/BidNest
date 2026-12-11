import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Send, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { getSocket } from '../services/socket';
import { useAuthStore } from '../store/useAuthStore';
import Avatar from '../components/Avatar';
import { formatDistanceToNow } from 'date-fns';

export default function MessagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeId = searchParams.get('conversation');
  const { user } = useAuthStore();

  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [typingUser, setTypingUser] = useState(null);
  const bottomRef = useRef(null);
  const typingTimerRef = useRef(null);

  const loadConversations = () => {
    api
      .get('/chat/conversations')
      .then((res) => {
        const list = res.data.data || [];
        setConversations(list);
        if (!activeId && list.length > 0) {
          setSearchParams({ conversation: list[0]._id });
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (!activeId) return;
    api
      .get(`/chat/conversations/${activeId}/messages`)
      .then((res) => {
        setMessages(res.data.data || []);
        setConversations((prev) =>
          prev.map((c) => (c._id === activeId ? { ...c, unreadCount: 0 } : c))
        );
      })
      .catch(() => toast.error('Failed to load messages'));

    const socket = getSocket();
    socket.emit('chat:join', activeId);

    const onMsg = (msg) => {
      if (msg.conversation === activeId) {
        setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      }
      loadConversations();
    };
    const onTyping = (payload) => {
      if (payload.conversationId === activeId && payload.userId !== user?._id) {
        setTypingUser(payload.userName || 'Someone');
      }
    };
    const onStopTyping = (payload) => {
      if (payload.conversationId === activeId) setTypingUser(null);
    };

    socket.on('chat:message', onMsg);
    socket.on('chat:typing', onTyping);
    socket.on('chat:stop_typing', onStopTyping);

    return () => {
      socket.emit('chat:leave', activeId);
      socket.off('chat:message', onMsg);
      socket.off('chat:typing', onTyping);
      socket.off('chat:stop_typing', onStopTyping);
    };
  }, [activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleTextChange = (val) => {
    setText(val);
    if (!activeId) return;
    const socket = getSocket();
    socket.emit('chat:typing', { conversationId: activeId, userName: user?.name });
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit('chat:stop_typing', { conversationId: activeId });
    }, 1500);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeId) return;
    const body = text.trim();
    setText('');
    try {
      const res = await api.post(`/chat/conversations/${activeId}/messages`, { text: body });
      const msg = res.data.data;
      setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      loadConversations();
    } catch {
      toast.error('Failed to send message');
    }
  };

  const activeConv = conversations.find((c) => c._id === activeId);

  return (
    <div className="card-surface overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[74vh]">
      {/* Left Conversation List */}
      <div className="md:col-span-4 border-r border-slate-200 dark:border-slate-800 flex flex-col overflow-y-auto">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 font-display font-bold text-base">
          Conversations
        </div>
        {conversations.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No conversations yet. Message a provider from an auction page or order.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {conversations.map((c) => (
              <button
                key={c._id}
                type="button"
                onClick={() => setSearchParams({ conversation: c._id })}
                className={`w-full p-3.5 text-left flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                  c._id === activeId ? 'bg-brand-50/70 dark:bg-brand-950/40' : ''
                }`}
              >
                <Avatar src={c.otherParticipant?.avatar} name={c.otherParticipant?.name} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <p className="font-semibold text-sm truncate">{c.otherParticipant?.name}</p>
                    {c.unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-brand-600 text-white text-[10px] font-bold">
                        {c.unreadCount}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-brand-600 truncate">{c.requirement?.title}</p>
                  <p className="text-xs text-slate-500 truncate mt-0.5">{c.lastMessage || 'Started chat'}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right Messages Pane */}
      <div className="md:col-span-8 flex flex-col h-full">
        {activeConv ? (
          <>
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
              <Avatar src={activeConv.otherParticipant?.avatar} name={activeConv.otherParticipant?.name} size="sm" />
              <div>
                <p className="font-display font-bold text-sm">{activeConv.otherParticipant?.name}</p>
                <p className="text-xs text-slate-500">{activeConv.requirement?.title}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50 dark:bg-slate-950/40">
              {messages.map((m) => {
                const isMine = m.sender?._id === user?._id || m.sender === user?._id;
                return (
                  <div key={m._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${
                        isMine
                          ? 'bg-brand-600 text-white rounded-br-sm'
                          : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-bl-sm'
                      }`}
                    >
                      <p>{m.text}</p>
                      <span className={`block text-[10px] mt-1 ${isMine ? 'text-indigo-200' : 'text-slate-400'}`}>
                        {formatDistanceToNow(new Date(m.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                );
              })}
              {typingUser && (
                <p className="text-xs italic text-slate-400">{typingUser} is typing...</p>
              )}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={handleSend} className="p-3 border-t border-slate-100 dark:border-slate-800 flex gap-2">
              <input
                type="text"
                value={text}
                onChange={(e) => handleTextChange(e.target.value)}
                placeholder="Write a message..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold inline-flex items-center gap-1.5"
              >
                <Send className="w-4 h-4" /> Send
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-6">
            <MessageSquare className="w-10 h-10 mb-2 opacity-40" />
            <p className="text-sm">Select a conversation to start messaging</p>
          </div>
        )}
      </div>
    </div>
  );
}
