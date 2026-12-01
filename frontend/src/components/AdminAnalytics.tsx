import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type StatusRow = { report_type: string; report_status: string; report_count: number };
type TrendRow = { month_start: string; lost_reports: number; found_reports: number; completed_handovers: number };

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
  const [statusRows, setStatusRows] = useState<StatusRow[]>([]);
  const [trendRows, setTrendRows] = useState<TrendRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    if (fromDate && toDate && fromDate > toDate) {
      setError("Start date must be on or before end date.");
      setData(null);
      setLoading(false);
      return;
    }
    const params = { p_from_date: fromDate || null, p_to_date: toDate || null };
    const [{ data: result, error: resultError }, { data: statuses, error: statusError }, { data: trends, error: trendError }] = await Promise.all([
      supabase.rpc("get_admin_analytics_filtered", params),
      supabase.rpc("get_admin_report_status_breakdown", params),
      supabase.rpc("get_admin_monthly_recovery_trend", params),
    ]);
    if (resultError || statusError || trendError) {
      setError(resultError?.message || statusError?.message || trendError?.message || "Could not load analytics.");
      setData(null);
      setStatusRows([]);
      setTrendRows([]);
    } else {
      setStatusRows((statuses ?? []).map((row: any) => ({
        report_type: String(row.report_type),
        report_status: String(row.report_status),
        report_count: Number(row.report_count ?? 0),
      })));
      setTrendRows((trends ?? []).map((row: any) => ({
        month_start: String(row.month_start),
        lost_reports: Number(row.lost_reports ?? 0),
        found_reports: Number(row.found_reports ?? 0),
        completed_handovers: Number(row.completed_handovers ?? 0),
      })));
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
  }, [fromDate, toDate]);

  useEffect(() => { void loadAnalytics(); }, [loadAnalytics]);

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ["Metric", "Value"],
      ...metrics.map(metric => [metric.label, String(data[metric.key])]),
      ["Total reports", String(data.lost_reports + data.found_reports)],
      ...statusRows.map(row => [`${row.report_type} report status: ${row.report_status}`, String(row.report_count)]),
      ...trendRows.flatMap(row => [[`Monthly lost reports (${row.month_start})`, String(row.lost_reports)], [`Monthly found reports (${row.month_start})`, String(row.found_reports)], [`Monthly completed handovers (${row.month_start})`, String(row.completed_handovers)]]),
      ...(previousMonth && latestMonth ? comparisonMetrics.flatMap(metric => [
        [`Month comparison: ${metric.label} previous`, String(metric.previous)],
        [`Month comparison: ${metric.label} latest`, String(metric.current)],
        [`Month comparison: ${metric.label} change`, formatChange(metric.previous, metric.current)],
      ]) : []),
      ["Indicative handover ratio (%)", data.lost_reports > 0 ? ((data.completed_handovers / data.lost_reports) * 100).toFixed(1) : "0.0"],
      ["Report date range", `${fromDate || "Any"} to ${toDate || "Any"}`],
      ["Note", "User, pending claim, moderation and completed handover counts are all-time totals."],
      ["Exported at", new Date().toISOString()],
    ];
    const csv = rows.map(row => row.map(value => `"${value.replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `findback-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const reportTotal = data ? data.lost_reports + data.found_reports : 0;
  const maxReports = data ? Math.max(data.lost_reports, data.found_reports, 1) : 1;
  const maxStatusCount = Math.max(...statusRows.map(row => row.report_count), 1);
  const handoverRate = data && data.lost_reports > 0
    ? Math.min(100, (data.completed_handovers / data.lost_reports) * 100)
    : 0;
  const comparisonRows = trendRows.slice().sort((a, b) => a.month_start.localeCompare(b.month_start));
  const previousMonth = comparisonRows.length >= 2 ? comparisonRows[comparisonRows.length - 2] : null;
  const latestMonth = comparisonRows.length >= 2 ? comparisonRows[comparisonRows.length - 1] : null;
  const comparisonMetrics = previousMonth && latestMonth ? [
    { label: "Lost reports", previous: previousMonth.lost_reports, current: latestMonth.lost_reports },
    { label: "Found reports", previous: previousMonth.found_reports, current: latestMonth.found_reports },
    { label: "Completed handovers", previous: previousMonth.completed_handovers, current: latestMonth.completed_handovers },
  ] : [];
  const formatChange = (previous: number, current: number) => {
    if (previous === 0) return current === 0 ? "No change" : "New activity";
    const change = ((current - previous) / previous) * 100;
    return `${change > 0 ? "+" : ""}${change.toFixed(1)}%`;
  };

  return (
    <section className="mx-auto mt-8 max-w-5xl rounded-3xl bg-white p-6 shadow-sm sm:p-8">
      <p className="text-sm font-bold uppercase tracking-widest text-[#4779ad]">Administrator overview</p>
      <h2 className="mt-2 text-2xl font-bold">FindBack analytics</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Live aggregate totals from the FindBack database. Only administrator accounts can retrieve these figures.
      </p>
      <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 p-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">From report date
          <input type="date" value={fromDate} max={toDate || undefined} onChange={event => setFromDate(event.target.value)} className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2" />
        </label>
        <label className="text-sm font-medium text-slate-700">To report date
          <input type="date" value={toDate} min={fromDate || undefined} onChange={event => setToDate(event.target.value)} className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2" />
        </label>
        <p className="text-xs leading-5 text-slate-500 sm:col-span-2">The date range filters lost and found report counts by the date the item was lost or found. User, pending-work and completed-handover totals remain all-time.</p>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <button onClick={() => void loadAnalytics()} disabled={loading} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-[#315c8b] disabled:opacity-50">
          {loading ? "Refreshing…" : "Refresh analytics"}
        </button>
        <button onClick={() => { setFromDate(""); setToDate(""); }} disabled={loading || (!fromDate && !toDate)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50">Clear dates</button>
        <button onClick={exportCsv} disabled={loading || !data || Boolean(error)} className="rounded-xl bg-[#173b68] px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
          Export CSV
        </button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
      {loading ? (
        <p className="py-10 text-sm text-slate-500">Loading analytics…</p>
      ) : data && !error ? (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {metrics.map(metric => (
              <article key={metric.key} className="rounded-2xl border border-slate-200 bg-[#fbfcfe] p-5">
                <p className="text-sm font-medium text-slate-500">{metric.label}</p>
                <p className="mt-2 text-3xl font-bold tabular-nums text-[#173b68]">{data[metric.key].toLocaleString()}</p>
                <p className="mt-2 text-xs text-slate-500">{metric.description}</p>
              </article>
            ))}
          </div>
          <article className="mt-6 rounded-2xl border border-slate-200 p-5">
            <h3 className="font-semibold text-slate-800">Month-over-month comparison</h3>
            {previousMonth && latestMonth ? (
              <>
                <p className="mt-1 text-xs text-slate-500">
                  {new Date(previousMonth.month_start + "T00:00:00").toLocaleDateString(undefined, { month: "long", year: "numeric" })} compared with {new Date(latestMonth.month_start + "T00:00:00").toLocaleDateString(undefined, { month: "long", year: "numeric" })}.
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {comparisonMetrics.map(metric => {
                    const difference = metric.current - metric.previous;
                    const isUp = difference > 0;
                    const isDown = difference < 0;
                    return <div key={metric.label} className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs font-medium text-slate-500">{metric.label}</p>
                      <p className="mt-2 text-2xl font-bold tabular-nums text-[#173b68]">{metric.current.toLocaleString()}</p>
                      <p className="mt-1 text-xs text-slate-500">Previous: {metric.previous.toLocaleString()}</p>
                      <p className={`mt-2 text-sm font-semibold ${isUp ? "text-emerald-700" : isDown ? "text-rose-700" : "text-slate-600"}`}>
                        {formatChange(metric.previous, metric.current)} · {difference > 0 ? "+" : ""}{difference.toLocaleString()} {difference === 1 || difference === -1 ? "item" : "items"}
                      </p>
                    </div>;
                  })}
                </div>
                <p className="mt-3 text-xs leading-5 text-slate-500">An increase in lost reports is not necessarily positive. These figures show activity changes, not performance ratings.</p>
              </>
            ) : (
              <p className="mt-2 text-sm text-slate-500">Select a date range containing at least two months to compare monthly activity.</p>
            )}
          </article>
          <article className="mt-6 rounded-2xl border border-slate-200 p-5">
            <h3 className="font-semibold text-slate-800">Monthly recovery trends</h3>
            <p className="mt-1 text-xs text-slate-500">Lost and found reports are grouped by item date; completed handovers are grouped by completion date. With no date filters, the chart shows the latest six months.</p>
            {trendRows.length === 0 ? <p className="mt-4 text-sm text-slate-500">No monthly data for this date range.</p> : <div className="mt-5 space-y-4">
              {trendRows.map(row => {
                const maximum = Math.max(row.lost_reports, row.found_reports, row.completed_handovers, 1);
                return <div key={row.month_start} className="rounded-xl bg-slate-50 p-3">
                  <p className="mb-3 text-sm font-semibold text-slate-700">{new Date(row.month_start + "T00:00:00").toLocaleDateString(undefined, { month: "long", year: "numeric" })}</p>
                  {[{ label: "Lost", value: row.lost_reports, color: "#4779ad" }, { label: "Found", value: row.found_reports, color: "#4d9b82" }, { label: "Returned", value: row.completed_handovers, color: "#c18b45" }].map(series => <div key={series.label} className="mb-2 last:mb-0">
                    <div className="mb-1 flex justify-between text-xs text-slate-600"><span>{series.label}</span><strong>{series.value.toLocaleString()}</strong></div>
                    <div className="h-2 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full" style={{ width: `${series.value / maximum * 100}%`, backgroundColor: series.color }} /></div>
                  </div>)}
                </div>;
              })}
            </div>}
          </article>
          <article className="mt-6 rounded-2xl border border-slate-200 p-5">
            <h3 className="font-semibold text-slate-800">Report status breakdown</h3>
            <p className="mt-1 text-xs text-slate-500">Lost and found reports grouped by their current status for the selected date range.</p>
            {statusRows.length === 0 ? <p className="mt-4 text-sm text-slate-500">No reports found for this date range.</p> : <div className="mt-5 space-y-4">
              {statusRows.map(row => <div key={row.report_type + row.report_status}>
                <div className="mb-1 flex flex-wrap justify-between gap-2 text-sm"><span className="capitalize">{row.report_type} · {row.report_status.replace(/_/g, " ")}</span><strong>{row.report_count.toLocaleString()}</strong></div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#4779ad]" style={{ width: (row.report_count / maxStatusCount * 100) + "%" }} /></div>
              </div>)}
            </div>}
          </article>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <article className="rounded-2xl border border-slate-200 p-5">
              <h3 className="font-semibold text-slate-800">Lost vs found reports</h3>
              <p className="mt-1 text-xs text-slate-500">{reportTotal.toLocaleString()} reports in total</p>
              <div className="mt-5 space-y-4">
                <div>
                  <div className="mb-1 flex justify-between text-sm"><span>Lost</span><strong>{data.lost_reports.toLocaleString()}</strong></div>
                  <div className="h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#4779ad]" style={{ width: `${(data.lost_reports / maxReports) * 100}%` }} /></div>
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-sm"><span>Found</span><strong>{data.found_reports.toLocaleString()}</strong></div>
                  <div className="h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#4d9b82]" style={{ width: `${(data.found_reports / maxReports) * 100}%` }} /></div>
                </div>
              </div>
            </article>
            <article className="rounded-2xl border border-slate-200 p-5">
              <h3 className="font-semibold text-slate-800">Confirmed handovers</h3>
              {fromDate || toDate ? (
                <p className="mt-4 text-sm leading-6 text-slate-600">
                  {data.completed_handovers.toLocaleString()} handovers confirmed across all dates. Clear the report date filters to compare this all-time total with all lost reports.
                </p>
              ) : (
                <>
                  <p className="mt-1 text-xs text-slate-500">Compared with all lost reports</p>
                  <p className="mt-4 text-3xl font-bold tabular-nums text-[#173b68]">{handoverRate.toFixed(1)}%</p>
                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-[#4d9b82]" style={{ width: `${handoverRate}%` }} />
                  </div>
                  <p className="mt-3 text-xs leading-5 text-slate-500">{data.completed_handovers} confirmed handovers against {data.lost_reports} lost reports. This is an indicative ratio, not a unique-item recovery rate.</p>
                </>
              )}
            </article>
          </div>
        </>
      ) : !error ? (
        <p className="mt-5 rounded-xl bg-slate-50 p-5 text-sm text-slate-600">No analytics data was returned.</p>
      ) : null}
      <p className="mt-5 text-xs leading-5 text-slate-500">
        Report status counts show current statuses for reports whose lost/found date falls in the selected range. A completed handover is tracked separately from report status.
      </p>
    </section>
  );
}
