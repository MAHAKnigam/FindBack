import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Report = {
  id: string;
  title: string;
  report_type: "lost" | "found";
  date_lost_found: string;
  status: string;
  description: string;
  category_id: string | null;
  categories: { name: string } | null;
  locations: { area_name: string } | null;
};

type Category = { id: string; name: string };
type EditValues = { title: string; description: string; date_lost_found: string; category_id: string };

export default function MyReports({ userId }: { userId: string }) {
  const [items, setItems] = useState<Report[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editingId, setEditingId] = useState("");
  const [editValues, setEditValues] = useState<EditValues>({ title: "", description: "", date_lost_found: "", category_id: "" });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");
    const [{ data, error: fetchError }, { data: categoryData, error: categoryError }] = await Promise.all([
      supabase.from("item_reports")
        .select("id,title,description,report_type,date_lost_found,status,category_id,categories(name),locations(area_name)")
        .eq("user_id", userId)
        .order("date_lost_found", { ascending: false }),
      supabase.from("categories").select("id,name").order("name"),
    ]);
    if (fetchError) setError(fetchError.message);
    else setItems((data ?? []) as unknown as Report[]);
    if (categoryError) setError(categoryError.message);
    else setCategories((categoryData ?? []) as Category[]);
    setLoading(false);
  }, [userId]);

  useEffect(() => { void loadReports(); }, [loadReports]);

  function startEditing(item: Report) {
    setEditingId(item.id);
    setEditValues({
      title: item.title,
      description: item.description,
      date_lost_found: item.date_lost_found,
      category_id: item.category_id ?? "",
    });
    setError("");
    setNotice("");
  }

  async function saveEdit(item: Report) {
    if (!editValues.title.trim() || !editValues.description.trim() || !editValues.date_lost_found || !editValues.category_id) {
      setError("Please complete all fields before saving.");
      return;
    }
    setBusyId(item.id);
    setError("");
    setNotice("");
    const { error: updateError } = await supabase.from("item_reports")
      .update({
        title: editValues.title.trim(),
        description: editValues.description.trim(),
        date_lost_found: editValues.date_lost_found,
        category_id: editValues.category_id,
      })
      .eq("id", item.id)
      .eq("user_id", userId);
    if (updateError) setError(updateError.message);
    else {
      setNotice("Report details updated.");
      setEditingId("");
      await loadReports();
    }
    setBusyId("");
  }

  async function changeStatus(item: Report, status: "active" | "closed") {
    setBusyId(item.id);
    setError("");
    setNotice("");
    const { error: updateError } = await supabase.from("item_reports")
      .update({ status })
      .eq("id", item.id)
      .eq("user_id", userId);
    if (updateError) setError(updateError.message);
    else {
      setItems(current => current.map(report => report.id === item.id ? { ...report, status } : report));
      setNotice(status === "closed" ? "Report closed." : "Report reopened.");
    }
    setBusyId("");
  }

  async function deleteReport(item: Report) {
    if (!window.confirm("Delete this report permanently? This cannot be undone.")) return;
    setBusyId(item.id);
    setError("");
    setNotice("");
    const { error: deleteError } = await supabase.from("item_reports")
      .delete()
      .eq("id", item.id)
      .eq("user_id", userId);
    if (deleteError) setError(deleteError.message);
    else {
      setItems(current => current.filter(report => report.id !== item.id));
      setNotice("Report deleted.");
    }
    setBusyId("");
  }

  return <section className="mx-auto mt-8 max-w-5xl rounded-3xl bg-white p-6 shadow-sm sm:p-8">
    <p className="text-sm font-bold uppercase tracking-widest text-[#4779ad]">Your activity</p>
    <div className="mt-2 flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-bold">My reports</h2><button onClick={() => void loadReports()} className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold">Refresh</button></div>
    <p className="mt-2 text-sm text-slate-600">Edit report details, or close a report when the item is no longer missing.</p>
    {notice && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
    {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {loading ? <p className="py-8 text-sm text-slate-500">Loading your reports…</p> : items.length === 0 ? <p className="py-8 text-sm text-slate-500">You have not submitted any reports yet.</p> : <div className="mt-6 space-y-3">
      {items.map(item => <article key={item.id} className="rounded-2xl border border-slate-200 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><span className={item.report_type === "lost" ? "text-xs font-bold uppercase text-rose-600" : "text-xs font-bold uppercase text-emerald-700"}>{item.report_type}</span><h3 className="mt-1 font-bold">{item.title}</h3></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-600">{item.status}</span></div>
        {editingId === item.id ? <div className="mt-4 space-y-3">
          <label className="block text-sm font-semibold text-slate-700">Item name<input value={editValues.title} onChange={event => setEditValues(current => ({ ...current, title: event.target.value }))} maxLength={120} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-normal" /></label>
          <label className="block text-sm font-semibold text-slate-700">Category<select value={editValues.category_id} onChange={event => setEditValues(current => ({ ...current, category_id: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-normal"><option value="">Choose category</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <label className="block text-sm font-semibold text-slate-700">Description<textarea value={editValues.description} onChange={event => setEditValues(current => ({ ...current, description: event.target.value }))} rows={3} maxLength={2000} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-normal" /></label>
          <label className="block text-sm font-semibold text-slate-700">Date lost/found<input type="date" value={editValues.date_lost_found} onChange={event => setEditValues(current => ({ ...current, date_lost_found: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-normal" /></label>
          <div className="flex flex-wrap gap-2"><button disabled={busyId === item.id} onClick={() => void saveEdit(item)} className="rounded-lg bg-[#173b68] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{busyId === item.id ? "Saving…" : "Save changes"}</button><button onClick={() => setEditingId("")} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold">Cancel</button></div>
        </div> : <>
          <p className="mt-2 text-sm text-slate-600">{item.description}</p>
          <p className="mt-3 text-xs text-slate-500">{item.categories?.name ?? "Other"} · {item.locations?.area_name ?? "Area not specified"} · {new Date(item.date_lost_found + "T00:00:00").toLocaleDateString()}</p>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
            <button disabled={busyId === item.id} onClick={() => startEditing(item)} className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-800 disabled:opacity-50">Edit details</button>
            {item.status === "active" ? <button disabled={busyId === item.id} onClick={() => void changeStatus(item, "closed")} className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50">Close report</button> : <button disabled={busyId === item.id} onClick={() => void changeStatus(item, "active")} className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 disabled:opacity-50">Reopen report</button>}
            <button disabled={busyId === item.id} onClick={() => void deleteReport(item)} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-50">Delete</button>
          </div>
        </>}
      </article>)}
    </div>}
  </section>;
}
