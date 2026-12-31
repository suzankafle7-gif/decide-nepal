import { useEffect } from 'react';
import { AlertCircle, Database, RefreshCw, ShieldCheck } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import DecideNepalLogo from './DecideNepalLogo';
import ThemeToggle from './ThemeToggle';
import { supabaseConfigIssues } from '../lib/supabaseClient';
import {
  applyUiPrefs,
  readStoredUiPrefs,
  subscribeSystemThemeChanges,
} from '../lib/uiPreferences';

export default function SupabaseConfigFallback() {
  useEffect(() => {
    applyUiPrefs(readStoredUiPrefs());
    return subscribeSystemThemeChanges();
  }, []);

  const issues =
    supabaseConfigIssues.length > 0
      ? supabaseConfigIssues
      : ['Supabase environment variables are missing or invalid.'];

  return (
    <main className="min-h-screen bg-[#FFFFFF] dark:bg-[#0B1120] text-[#1E293B] dark:text-[#F8FAFC] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg space-y-6 dn-page-enter">
        <div className="flex flex-col items-center">
          <DecideNepalLogo variant="stacked" />
        </div>

        <section
          aria-labelledby="supabase-config-heading"
          className="dn-card overflow-hidden"
        >
          <div className="h-1 w-full bg-[#526FF0]" aria-hidden="true" />

          <div className="p-6 space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="h-10 w-10 rounded-xl bg-[#EEF2FF] dark:bg-[#526FF0]/15 border border-[#526FF0]/25 text-[#3F5CE0] dark:text-[#8FA2F6] flex items-center justify-center shrink-0">
                <Database className="h-5 w-5" aria-hidden="true" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <h1
                  id="supabase-config-heading"
                  className="font-display text-xl font-bold tracking-tight text-[#1E293B] dark:text-[#F8FAFC]"
                >
                  Supabase configuration required
                </h1>
                <p className="mt-1 text-sm leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                  Add your local Supabase URL and public anon key in{' '}
                  <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#F1F5F9] dark:bg-[#1E293B] text-[#1E293B] dark:text-[#F8FAFC]">
                    .env
                  </code>{' '}
                  to boot the app.
                </p>
              </div>
            </div>

            <div role="alert" className="dn-alert-error">
              <AlertCircle
                className="h-4 w-4 shrink-0 mt-0.5"
                aria-hidden="true"
                strokeWidth={1.75}
              />
              <div className="space-y-1">
                <p className="font-semibold">Missing or placeholder variables</p>
                <ul className="list-disc pl-4 space-y-0.5 font-normal">
                  {issues.map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                Local setup
              </h2>
              <ol className="space-y-3 text-sm text-[#334155] dark:text-[#E2E8F0]">
                <li className="flex gap-2.5">
                  <span className="h-5 w-5 rounded-full bg-[#EEF2FF] dark:bg-[#526FF0]/20 text-[#3F5CE0] dark:text-[#8FA2F6] text-xs font-semibold dn-tabular inline-flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <div className="min-w-0 flex-1 space-y-2">
                    <p>
                      Set your Supabase credentials in{' '}
                      <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#F1F5F9] dark:bg-[#1E293B] text-[#1E293B] dark:text-[#F8FAFC]">
                        .env
                      </code>{' '}
                      (see{' '}
                      <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#F1F5F9] dark:bg-[#1E293B] text-[#1E293B] dark:text-[#F8FAFC]">
                        .env.example
                      </code>
                      ):
                    </p>
                    <pre className="rounded-xl bg-[#1E293B] dark:bg-[#0B1120] border border-[#334155] dark:border-[#1E293B] text-[#F8FAFC] p-3.5 text-xs font-mono leading-relaxed overflow-x-auto">
                      <code>{`VITE_SUPABASE_URL=https://<project-ref>.supabase.co\nVITE_SUPABASE_ANON_KEY=<your-public-anon-key>`}</code>
                    </pre>
                  </div>
                </li>
                <li className="flex gap-2.5">
                  <span className="h-5 w-5 rounded-full bg-[#EEF2FF] dark:bg-[#526FF0]/20 text-[#3F5CE0] dark:text-[#8FA2F6] text-xs font-semibold dn-tabular inline-flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    Restart{' '}
                    <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#F1F5F9] dark:bg-[#1E293B] text-[#1E293B] dark:text-[#F8FAFC]">
                      npm run dev
                    </code>{' '}
                    and reload this page
                  </span>
                </li>
              </ol>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120]/70 px-3.5 py-2.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              <ShieldCheck
                className="h-4 w-4 text-[#3F5CE0] dark:text-[#8FA2F6] shrink-0 mt-0.5"
                aria-hidden="true"
                strokeWidth={1.75}
              />
              <span>
                Only use public <code className="font-mono">VITE_</code> keys
                here. Never add a <code className="font-mono">service_role</code>{' '}
                key or OAuth Client Secret to client code.
              </span>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-[#E2E8F0] dark:border-[#1E293B]">
              <div className="w-full sm:w-52">
                <ThemeToggle variant="segmented" />
              </div>
              <Button
                label="Reload app"
                variant="primary"
                size="lg"
                icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
                onClick={() => window.location.reload()}
              />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
