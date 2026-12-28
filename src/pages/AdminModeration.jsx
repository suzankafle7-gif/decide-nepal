import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  CheckCircle2,
  EyeOff,
  ShieldAlert,
  Trash2,
  XCircle,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

const ADMIN_EMAILS = (import.meta.env.VITE_ADMIN_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export default function AdminModeration() {
  const { user, loading: authLoading } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [filter, setFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);

  const isAdmin =
    user &&
    user.email &&
    ADMIN_EMAILS.includes(user.email.trim().toLowerCase());

  const fetchReports = async () => {
    if (!supabase || !isAdmin) return;
    setLoading(true);
    setError('');

    const { data, error: fetchError } = await supabase
      .from('reports')
      .select(`
        id,
        poll_id,
        reason,
        details,
        created_at,
        user_id,
        polls (
          id,
          question,
          is_hidden,
          moderation_status,
          category,
          vote_count
        )
      `)
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message || 'Failed to load reports.');
    } else {
      setReports(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!authLoading && isAdmin) {
      fetchReports();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, isAdmin]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-slate-500">
        Checking access...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-600" />
          <h1 className="mt-4 text-xl font-bold text-[#0f294a]">Access Denied</h1>
          <p className="mt-2 text-sm text-slate-600">
            This moderation dashboard is restricted to Decide Nepal administrators.
          </p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-xl bg-[#0f294a] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const updatePollModeration = async (reportId, pollId, updates, msg) => {
    if (!supabase) return;
    setBusyId(reportId);
    setError('');
    setActionMessage('');
    const { error: updateError } = await supabase
      .from('polls')
      .update(updates)
      .eq('id', pollId);

    if (updateError) {
      setError(updateError.message || 'Action blocked by permissions.');
    } else {
      setReports((prev) =>
        prev.map((r) =>
          r.poll_id === pollId
            ? { ...r, polls: r.polls ? { ...r.polls, ...updates } : r.polls }
            : r
        )
      );
      setActionMessage(msg);
    }
    setBusyId(null);
  };

  const deletePoll = async (reportId, pollId) => {
    if (!supabase) return;
    if (!window.confirm('Permanently delete this poll and its reports?')) return;
    setBusyId(reportId);
    setError('');
    setActionMessage('');

    const { error: deleteError } = await supabase
      .from('polls')
      .delete()
      .eq('id', pollId);

    if (deleteError) {
      setError(deleteError.message || 'Failed to delete poll.');
    } else {
      setReports((prev) => prev.filter((r) => r.poll_id !== pollId));
      setActionMessage('Poll deleted.');
    }
    setBusyId(null);
  };

  const dismissReport = async (reportId) => {
    if (!supabase) return;
    setBusyId(reportId);
    setError('');
    setActionMessage('');

    const { error: deleteError } = await supabase
      .from('reports')
      .delete()
      .eq('id', reportId);

    if (deleteError) {
      setError(deleteError.message || 'Failed to dismiss report.');
    } else {
      setReports((prev) => prev.filter((r) => r.id !== reportId));
      setActionMessage('Report dismissed.');
    }
    setBusyId(null);
  };

  const filteredReports = reports.filter((r) => {
    if (filter === 'hidden') return r.polls?.is_hidden;
    if (filter === 'approved') return r.polls && !r.polls.is_hidden;
    return true;
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0f294a]">Admin Moderation</h1>
          <p className="mt-1 text-sm text-slate-600">
            Review reported polls and manage community safety.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchReports}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-[#0f294a] hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      <div className="mb-5 flex gap-2">
        {[
          { id: 'all', label: `All (${reports.length})` },
          {
            id: 'hidden',
            label: `Hidden (${reports.filter((r) => r.polls?.is_hidden).length})`,
          },
          {
            id: 'approved',
            label: `Visible (${reports.filter((r) => r.polls && !r.polls.is_hidden).length})`,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              filter === tab.id
                ? 'bg-[#0f294a] text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {actionMessage && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {actionMessage}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading reports...
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No reports in this queue.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReports.map((report) => {
            const poll = report.polls;
            const isBusy = busyId === report.id;
            return (
              <div
                key={report.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                        {report.reason}
                      </span>
                      {poll?.is_hidden ? (
                        <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                          Hidden
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          Visible
                        </span>
                      )}
                      <span className="text-xs text-slate-400">
                        {new Date(report.created_at).toLocaleString()}
                      </span>
                    </div>

                    <h3 className="mt-2 text-base font-bold text-[#0f294a]">
                      {poll ? (
                        <Link
                          to={`/poll/${poll.id}`}
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          {poll.question}
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        'Poll unavailable'
                      )}
                    </h3>

                    {report.details && (
                      <p className="mt-1 text-sm text-slate-600">{report.details}</p>
                    )}
                    <p className="mt-1 text-xs text-slate-400">
                      Reporter: {report.user_id || 'Anonymous'}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  {poll && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          updatePollModeration(
                            report.id,
                            poll.id,
                            { is_hidden: false, moderation_status: 'approved' },
                            'Poll approved and visible.'
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve / Restore
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          updatePollModeration(
                            report.id,
                            poll.id,
                            { is_hidden: true, moderation_status: 'flagged' },
                            'Poll hidden from public feed.'
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                        Hide Poll
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => deletePoll(report.id, poll.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete Poll
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => dismissReport(report.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Dismiss Report
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
