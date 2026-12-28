import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertCircle, Flag, PlusCircle, Trash2 } from 'lucide-react';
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
    <div className="dn-card p-5">
      <div className="mb-4 flex items-center gap-2">
        <Activity className="h-5 w-5 text-[#2563eb]" />
        <h2 className="text-base font-bold text-[#0b1f3a]">Recent Activity</h2>
      </div>

      {loading ? (
        <div className="space-y-3" aria-label="Loading recent activity">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full dn-skeleton shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3.5 w-40 dn-skeleton" />
                <div className="h-2.5 w-24 dn-skeleton" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div role="alert" className="dn-alert-error">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      ) : logs.length === 0 ? (
        <div className="py-6 text-center space-y-1">
          <p className="text-sm font-semibold text-[#0b1f3a]">No recent activity yet</p>
          <p className="text-xs text-slate-500">
            Polls you create or moderate will appear here.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {logs.map((log) => {
            const meta = getActionMeta(log);
            return (
              <li key={log.id} className="flex items-start justify-between gap-3 py-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100">
                    {meta.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{meta.label}</p>
                    {meta.detail && (
                      <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">{meta.detail}</p>
                    )}
                    <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
                      {new Date(log.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
                {meta.link && (
                  <Link
                    to={meta.link}
                    className="dn-btn-secondary !min-h-[44px] !px-3.5 text-xs shrink-0"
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
