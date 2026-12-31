import { useEffect, useState, useId } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  ChevronRight,
  MessageSquare,
  ShieldAlert,
  Settings as SettingsIcon,
} from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import Layout from '../components/Layout';
import HairlineEmptyState from '../components/HairlineEmptyState';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

function RouterLink({ href, ...props }) {
  return <Link to={href} {...props} />;
}

export default function Notifications() {
  const { user } = useAuth();
  const instanceId = useId();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const unreadCount = items.filter((n) => !n.is_read).length;

  useEffect(() => {
    if (!user?.id) {
      setItems([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError('');
      const { data, error: fetchError } = await supabase
        .from('notifications')
        .select('id, type, poll_id, title, body, is_read, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(40);

      if (cancelled) return;
      if (fetchError) {
        setError(fetchError.message || 'Could not load notifications.');
      } else {
        setItems(data || []);
      }
      setLoading(false);
    };

    load();

    const channel = supabase
      .channel(`notifications-page:${user.id}:${instanceId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          setItems((prev) => [payload.new, ...prev].slice(0, 40));
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [user?.id, instanceId]);

  const markAsRead = async (id) => {
    if (!user?.id) return;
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
    if (!user?.id || unreadCount === 0) return;
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
  };

  const formatTime = (ts) => {
    if (!ts) return '';
    const diff = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return new Date(ts).toLocaleDateString();
  };

  const getIcon = (type) => {
    if (type === 'comment') return <MessageSquare className="h-4 w-4 text-[#3F5CE0] dark:text-[#8FA2F6]" />;
    if (type === 'report') return <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />;
    return <Bell className="h-4 w-4 text-[#3F5CE0] dark:text-[#8FA2F6]" />;
  };

  return (
    <Layout>
      <div className="min-h-screen bg-white dark:bg-[#0B1120]">
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-[#E2E8F0] dark:border-[#1E293B] px-4 py-3">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1"
          >
            <Link
              to="/"
              className="inline-flex items-center min-h-[32px] px-1.5 -ml-1.5 rounded-lg hover:text-[#3F5CE0] dark:hover:text-[#8FA2F6] transition-colors dn-focus-ring"
            >
              Feed
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]" />
            <span className="text-[#1E293B] dark:text-[#F8FAFC] font-semibold px-1">Notifications</span>
          </nav>

          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="font-display text-lg font-bold tracking-tight text-[#1E293B] dark:text-[#F8FAFC]">
                Notifications
              </h1>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] dn-tabular">
                {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <Button
                  label="Mark all read"
                  variant="secondary"
                  icon={<CheckCheck className="h-4 w-4" aria-hidden="true" />}
                  onClick={markAllAsRead}
                />
              )}
              <Link
                to="/settings#notifications"
                aria-label="Notification settings"
                className="h-11 w-11 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] text-[#64748B] dark:text-[#94A3B8] hover:text-[#3F5CE0] dark:hover:text-[#8FA2F6] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] inline-flex items-center justify-center transition-colors dn-focus-ring"
              >
                <SettingsIcon className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-3">
          {loading ? (
            <div className="dn-card divide-y divide-[#E2E8F0] dark:divide-[#1E293B]" aria-label="Loading notifications">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full dn-skeleton shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-48 dn-skeleton" />
                    <div className="h-3 w-32 dn-skeleton" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div role="alert">
              <Banner status="error" title={error} />
            </div>
          ) : items.length === 0 ? (
            <HairlineEmptyState
              bordered
              title="No notifications yet"
              description="Replies, poll updates, and follow alerts will show up here"
              action={
                <Button as={RouterLink} href="/" label="Browse feed" variant="primary" />
              }
            />
          ) : (
            <div className="dn-card overflow-hidden divide-y divide-zinc-100">
              {items.map((n) => {
                const body = (
                  <div
                    className={`flex items-start gap-3 px-4 py-3.5 min-h-[60px] transition-colors hover:bg-zinc-50 ${
                      !n.is_read ? 'bg-[#526FF0]/[0.04]' : 'bg-white'
                    }`}
                  >
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-100">
                      {getIcon(n.type)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-zinc-900">{n.title}</p>
                      {n.body && (
                        <p className="mt-0.5 text-xs text-zinc-600 line-clamp-2">
                          {n.body}
                        </p>
                      )}
                      <p className="mt-1 text-[11px] text-zinc-400 tabular-nums">
                        {formatTime(n.created_at)}
                      </p>
                    </div>
                    {!n.is_read && (
                      <span
                        aria-label="Unread"
                        className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-[#526FF0]"
                      />
                    )}
                  </div>
                );

                return n.poll_id ? (
                  <Link
                    key={n.id}
                    to={`/poll/${n.poll_id}`}
                    onClick={() => markAsRead(n.id)}
                    className="block dn-focus-ring"
                  >
                    {body}
                  </Link>
                ) : (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => markAsRead(n.id)}
                    className="block w-full text-left dn-focus-ring"
                  >
                    {body}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
