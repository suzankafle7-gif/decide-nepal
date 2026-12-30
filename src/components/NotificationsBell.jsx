import { useEffect, useState, useRef, useId } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, MessageSquare, ShieldAlert, Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

export default function NotificationsBell() {
  const { user } = useAuth();
  const instanceId = useId();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);

  const unreadCount = items.filter((n) => !n.is_read).length;

  const fetchNotifications = async () => {
    if (!user || !supabase) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('notifications')
      .select('id, type, poll_id, title, body, is_read, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(15);

    if (!error && data) {
      setItems(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!user || !supabase) {
      setItems([]);
      return;
    }

    fetchNotifications();

    const channel = supabase
      .channel(`notifications:${user.id}:${instanceId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          setItems((prev) => [payload.new, ...prev].slice(0, 15));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const markAsRead = async (id) => {
    if (!user || !supabase) return;
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
      .eq('user_id', user.id);
  };

  const markAllAsRead = async () => {
    if (!user || !supabase || unreadCount === 0) return;
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
  };

  if (!user) return null;

  const formatTime = (ts) => {
    if (!ts) return '';
    const diff = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return new Date(ts).toLocaleDateString();
  };

  const getIcon = (type) => {
    if (type === 'comment') return <MessageSquare className="h-4 w-4 text-[#526FF0]" />;
    if (type === 'report') return <ShieldAlert className="h-4 w-4 text-amber-600" />;
    return <Sparkles className="h-4 w-4 text-[#526FF0]" />;
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifications"
        aria-expanded={open}
        className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] text-[#1E293B] dark:text-[#F8FAFC] transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] hover:border-[#526FF0]/50 dn-focus-ring"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#526FF0] px-1 text-[10px] font-bold text-white tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="dn-modal-surface absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827]">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1E293B] px-4 py-2">
            <h3 className="text-sm font-bold text-[#1E293B] dark:text-[#F8FAFC]">Notifications</h3>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="min-h-[44px] px-2 -mr-2 flex items-center gap-1 text-xs font-semibold text-[#526FF0] hover:text-[#3F5CE0] rounded-lg dn-focus-ring"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {loading && items.length === 0 ? (
              <div className="p-4 space-y-2.5" aria-label="Loading notifications">
                {[0, 1].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full dn-skeleton shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 w-36 dn-skeleton" />
                      <div className="h-2.5 w-24 dn-skeleton" />
                    </div>
                  </div>
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No notifications yet.
              </div>
            ) : (
              items.map((n) => {
                const content = (
                  <div
                    className={`flex gap-3 px-4 py-3 transition hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60 ${
                      !n.is_read ? 'bg-[#EEF2FF]/70 dark:bg-[#526FF0]/16' : 'bg-white dark:bg-[#111827]'
                    }`}
                  >
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] dark:bg-[#1E293B]">
                      {getIcon(n.type)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#1E293B] dark:text-[#F8FAFC]">
                        {n.title}
                      </p>
                      {n.body && (
                        <p className="mt-0.5 line-clamp-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                          {n.body}
                        </p>
                      )}
                      <p className="mt-1 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        {formatTime(n.created_at)}
                      </p>
                    </div>
                    {!n.is_read && (
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#526FF0]" />
                    )}
                  </div>
                );

                return n.poll_id ? (
                  <Link
                    key={n.id}
                    to={`/poll/${n.poll_id}`}
                    onClick={() => {
                      markAsRead(n.id);
                      setOpen(false);
                    }}
                    className="block"
                  >
                    {content}
                  </Link>
                ) : (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => markAsRead(n.id)}
                    className="block w-full text-left"
                  >
                    {content}
                  </button>
                );
              })
            )}
          </div>
          <div className="border-t border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 py-1">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="min-h-[44px] w-full flex items-center justify-center text-xs font-semibold text-[#526FF0] hover:underline rounded-lg dn-focus-ring"
            >
              View all notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
