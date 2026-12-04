import { useEffect, useMemo, useState } from "react";
import { MapPin, Search, RefreshCw, ChevronDown, ChevronUp, Map as MapIcon, List } from "lucide-react";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { supabase } from "../lib/supabase";

type Report = {
  id: string;
  title: string;
  description: string;
  report_type: "lost" | "found";
  date_lost_found: string;
  categories: { name: string } | null;
  locations: { area_name: string; latitude: number | null; longitude: number | null } | null;
};

export default function BrowseItems() {
  const [reports, setReports] = useState<Report[]>([]);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState("");
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [photoLoadingId, setPhotoLoadingId] = useState("");
  const [mapView, setMapView] = useState(false);

  async function loadReports() {
    setLoading(true);
    setError("");
    const { data, error: fetchError } = await supabase
      .from("item_reports")
      .select("id,title,description,report_type,date_lost_found,categories(name),locations(area_name,latitude,longitude)")
      .eq("status", "active")
      .order("date_lost_found", { ascending: false })
      .limit(100);
    if (fetchError) setError(fetchError.message);
    else setReports((data ?? []) as unknown as Report[]);
    setLoading(false);
  }

  useEffect(() => { void loadReports(); }, []);

  async function reportListing(reportId: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError("Please sign in before reporting a listing.");
      return;
    }
    const reason = window.prompt("Why are you reporting this listing? (At least 5 characters)");
    if (reason === null) return;
    if (reason.trim().length < 5 || reason.length > 1000) {
      setError("Please enter a reason between 5 and 1000 characters.");
      return;
    }
    const { error: reportError } = await supabase.rpc("submit_moderation_report", {
      p_item_report_id: reportId,
      p_reason: reason.trim(),
    });
    if (reportError) setError(reportError.message);
    else window.alert("Thank you. Your report has been sent to the moderation team.");
  }

  async function toggleDetails(reportId: string) {
    if (expandedId === reportId) {
      setExpandedId("");
      return;
    }
    setExpandedId(reportId);
    if (photoUrls[reportId]) return;
    setPhotoLoadingId(reportId);
    const { data, error: imageQueryError } = await supabase.from("report_images")
      .select("image_path")
      .eq("report_id", reportId)
      .eq("is_primary", true)
      .maybeSingle();
    if (imageQueryError) {
      setError("Could not load this item's photo. Please try again.");
    } else if (data?.image_path) {
      const { data: signed, error: signedUrlError } = await supabase.storage.from("item-images").createSignedUrl(data.image_path, 900);
      if (signedUrlError) setError("This item photo is currently unavailable.");
      else if (signed?.signedUrl) setPhotoUrls(current => ({ ...current, [reportId]: signed.signedUrl }));
    }
    setPhotoLoadingId("");
  }

  const markerIcon = L.icon({ iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png", iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png", shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png", iconSize: [25, 41], iconAnchor: [12, 41] });

  const filtered = useMemo(() => reports.filter((report) => {
    const matchesKind = kind === "all" || report.report_type === kind;
    const haystack = [report.title, report.description, report.categories?.name, report.locations?.area_name].join(" ").toLowerCase();
    return matchesKind && haystack.includes(query.trim().toLowerCase());
  }), [reports, query, kind]);

  return (
    <section className="mx-auto mt-8 max-w-5xl rounded-3xl bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-sm font-bold uppercase tracking-widest text-[#4779ad]">Community listings</p><h2 className="mt-2 text-2xl font-bold">Browse reported items</h2><p className="mt-2 text-sm text-slate-600">Search active reports by item, category, description or approximate area.</p></div>
        <button onClick={() => void loadReports()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"><RefreshCw size={15}/> Refresh</button>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto]">
        <label className="relative block"><Search size={17} className="absolute left-3 top-3.5 text-slate-400"/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search items, areas or keywords" className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-[#4779ad]"/></label>
        <select value={kind} onChange={e => setKind(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"><option value="all">Lost & found</option><option value="lost">Lost items</option><option value="found">Found items</option></select>
      </div>
      <div className="mt-4 flex justify-end"><button onClick={() => setMapView(current => !current)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-[#315c8b]">{mapView ? <List size={16}/> : <MapIcon size={16}/>} {mapView ? "Show list" : "Show map"}</button></div>
      {loading ? <p className="py-10 text-center text-sm text-slate-500">Loading community reports…</p> : error ? <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</p> : filtered.length === 0 ? <p className="py-10 text-center text-sm text-slate-500">No active reports match this search yet.</p> : mapView ? (
        <div className="mt-5">
          <div className="h-[480px] overflow-hidden rounded-2xl border border-slate-200">
            <MapContainer center={[22.9734, 78.6569]} zoom={5} scrollWheelZoom className="h-full w-full">
              <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {filtered.filter(report => report.locations?.latitude != null && report.locations?.longitude != null).map(report => <Marker key={report.id} position={[report.locations!.latitude!, report.locations!.longitude!]} icon={markerIcon}><Popup><strong>{report.title}</strong><br />{report.report_type.toUpperCase()} · {report.locations?.area_name}</Popup></Marker>)}
            </MapContainer>
          </div>
          <p className="mt-2 text-xs text-slate-500">Only reports with an optional map pin appear here. Switch to list view for full report details.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {filtered.map(report => <article key={report.id} className="rounded-2xl border border-slate-200 p-5">
            <div className="flex items-start justify-between gap-3"><div><span className={report.report_type === "lost" ? "rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold uppercase text-rose-700" : "rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold uppercase text-emerald-700"}>{report.report_type}</span><h3 className="mt-3 text-lg font-bold">{report.title}</h3></div><span className="text-xs text-slate-500">{report.categories?.name ?? "Other"}</span></div>
            <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">{report.description}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500"><span className="inline-flex items-center gap-1"><MapPin size={13}/>{report.locations?.area_name ?? "Area not specified"}</span><span>{new Date(report.date_lost_found + "T00:00:00").toLocaleDateString()}</span></div>
            <button onClick={() => void toggleDetails(report.id)} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#315c8b]">{expandedId === report.id ? "Hide details" : "View details"}{expandedId === report.id ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}</button>
            <button onClick={() => void reportListing(report.id)} className="mt-4 ml-4 text-sm font-semibold text-rose-700">Report listing</button>
            {expandedId === report.id && <div className="mt-3 border-t border-slate-100 pt-3">
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{report.description}</p>
              {photoLoadingId === report.id && <p className="mt-3 text-xs text-slate-500">Loading item photo…</p>}
              {photoUrls[report.id] && <img src={photoUrls[report.id]} alt={report.title} className="mt-3 max-h-64 w-full rounded-xl object-contain bg-slate-50"/>}
            </div>}
          </article>)}
        </div>
      )}
    </section>
  );
}
