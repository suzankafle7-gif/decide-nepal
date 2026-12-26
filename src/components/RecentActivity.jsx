import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Flag, PlusCircle, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

export default function RecentActivity() {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchLogs = async () => {
      if (!user || !supabase) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      const { data, error: fetchError } = await supabase
        .from('activity_logs')
        .select('id, action, entity_type, entity_id, metadata, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (fetchError) {
        setError('Could not load recent activity.');
      } else {
        setLogs(data || []);
      }
      setLoading(false);
    };

    fetchLogs();
  }, [user?.id]);

  const getActionMeta = (log) => {
    const question = log.metadata?.question;
    switch (log.action) {
      case 'poll_created':
        return {
          label: 'Created a poll',
          detail: question || 'New community poll',
          icon: <PlusCircle className="h-4 w-4 text-emerald-600" />,
          link: log.entity_id ? `/poll/${log.entity_id}` : null,
        };
      case 'poll_deleted':
        return {
          label: 'Deleted a poll',
          detail: question || 'Removed poll',
          icon: <Trash2 className="h-4 w-4 text-rose-600" />,
          link: null,
        };
      case 'report_submitted':
        return {
          label: 'Submitted a report',
          detail: log.metadata?.reason ? `Reason: ${log.metadata.reason}` : 'Flagged a poll',
          icon: <Flag className="h-4 w-4 text-amber-600" />,
          link: log.entity_id ? `/poll/${log.entity_id}` : null,
        };
      default:
        return {
          label: log.action.replace(/_/g, ' '),
          detail: question || '',
          icon: <Activity className="h-4 w-4 text-[#0f294a]" />,
          link: null,
        };
    }
  };

  if (!user) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <Activity className="h-5 w-5 text-[#0f294a]" />
        <h2 className="text-base font-bold text-[#0f294a]">Recent Activity</h2>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading activity...</p>
      ) : error ? (
        <p className="text-sm text-rose-600">{error}</p>
      ) : logs.length === 0 ? (
        <p className="text-sm text-slate-500">No recent activity yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {logs.map((log) => {
            const meta = getActionMeta(log);
            return (
              <li key={log.id} className="flex items-start justify-between gap-3 py-3">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100">
                    {meta.icon}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{meta.label}</p>
                    {meta.detail && (
                      <p className="mt-0.5 text-xs text-slate-600">{meta.detail}</p>
                    )}
                    <p className="mt-1 text-[11px] text-slate-400">
                      {new Date(log.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
                {meta.link && (
                  <Link
                    to={meta.link}
                    className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-[#0f294a] hover:bg-slate-50"
                  >
                    View
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
