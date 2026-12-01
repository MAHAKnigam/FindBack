import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Analytics = {
  total_users: number;
  lost_reports: number;
  found_reports: number;
  pending_claims: number;
  pending_moderation: number;
  completed_handovers: number;
};

const metrics: { key: keyof Analytics; label: string; description: string }[] = [
  { key: "total_users", label: "Registered users", description: "Profiles in FindBack" },
  { key: "lost_reports", label: "Lost reports", description: "All lost-item reports" },
  { key: "found_reports", label: "Found reports", description: "All found-item reports" },
  { key: "pending_claims", label: "Pending claims", description: "Waiting for finder review" },
  { key: "pending_moderation", label: "Moderation reports", description: "Waiting for admin review" },
  { key: "completed_handovers", label: "Completed returns", description: "Confirmed by both participants" },
];

export default function AdminAnalytics() {
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data: result, error: resultError } = await supabase.rpc("get_admin_analytics");
    if (resultError) {
      setError(resultError.message);
      setData(null);
    } else {
      const row = Array.isArray(result) ? result[0] : result;
      setData(row ? {
        total_users: Number(row.total_users ?? 0),
        lost_reports: Number(row.lost_reports ?? 0),
        found_reports: Number(row.found_reports ?? 0),
        pending_claims: Number(row.pending_claims ?? 0),
        pending_moderation: Number(row.pending_moderation ?? 0),
        completed_handovers: Number(row.completed_handovers ?? 0),
      } : null);
    }
    setLoading(false);
  }, []);

  useEffect(() => { void loadAnalytics(); }, [loadAnalytics]);

  return (
    <section className="mx-auto mt-8 max-w-5xl rounded-3xl bg-white p-6 shadow-sm sm:p-8">
      <p className="text-sm font-bold uppercase tracking-widest text-[#4779ad]">Administrator overview</p>
      <h2 className="mt-2 text-2xl font-bold">FindBack analytics</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Live totals from the FindBack database. Only administrator accounts can retrieve these figures.
      </p>
      <button onClick={() => void loadAnalytics()} disabled={loading} className="mt-4 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-[#315c8b] disabled:opacity-50">
        {loading ? "Refreshing…" : "Refresh analytics"}
      </button>
      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
      {loading ? (
        <p className="py-10 text-sm text-slate-500">Loading analytics…</p>
      ) : data && !error ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {metrics.map((metric) => (
            <article key={metric.key} className="rounded-2xl border border-slate-200 bg-[#fbfcfe] p-5">
              <p className="text-sm font-medium text-slate-500">{metric.label}</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-[#173b68]">{data[metric.key].toLocaleString()}</p>
              <p className="mt-2 text-xs text-slate-500">{metric.description}</p>
            </article>
          ))}
        </div>
      ) : !error ? (
        <p className="mt-5 rounded-xl bg-slate-50 p-5 text-sm text-slate-600">No analytics data was returned.</p>
      ) : null}
      <p className="mt-5 text-xs leading-5 text-slate-500">
        These are aggregate counts, not performance ratings. Lost and found totals include reports in every status.
      </p>
    </section>
  );
}
