import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import { ArrowRight, Search, ShieldCheck, MapPin, Clock3, HeartHandshake, PackageSearch, Plus, ClipboardList, Bell, MessageCircle, Users, BarChart3, ArrowUpRight, LayoutGrid } from "lucide-react";
import AuthForm from "./components/AuthForm";
import LostItemForm from "./components/LostItemForm";
import FoundItemForm from "./components/FoundItemForm";
import BrowseItems from "./components/BrowseItems";
import MyReports from "./components/MyReports";
import MyMatches from "./components/MyMatches";
import ClaimReview from "./components/ClaimReview";
import Notifications from "./components/Notifications";
import SafeHandover from "./components/SafeHandover";
import PrivateMessages from "./components/PrivateMessages";
import AdminModeration from "./components/AdminModeration";
import AdminUserManagement from "./components/AdminUserManagement";
import AdminAnalytics from "./components/AdminAnalytics";

const steps = [
  { number: "01", title: "Report an item", description: "Share a few details when something goes missing or when you find an item." },
  { number: "02", title: "Discover a match", description: "FindBack compares category, description, date and nearby location." },
  { number: "03", title: "Reconnect safely", description: "Verify ownership privately and coordinate a safe handover." },
];

const features = [
  { icon: PackageSearch, title: "Lost & found reports", description: "Create detailed reports for belongings you've lost or items you've found." },
  { icon: Search, title: "Rule-based matching", description: "Discover possible matches using item details, category, date and location." },
  { icon: MapPin, title: "Approximate locations", description: "Use area-based locations to connect relevant reports while respecting privacy." },
  { icon: ShieldCheck, title: "Private ownership claims", description: "Share verification details privately and review claims before returning an item." },
  { icon: HeartHandshake, title: "Private messaging", description: "Coordinate with the other person through conversations linked to approved claims." },
  { icon: Clock3, title: "Notifications", description: "Keep up with updates to reports, claims and conversations." },
  { icon: HeartHandshake, title: "Safe handover", description: "Confirm a successful return with a two-sided handover process." },
  { icon: ShieldCheck, title: "Admin moderation", description: "Dedicated tools help administrators review reports and manage the community." },
  { icon: PackageSearch, title: "Personal report dashboard", description: "Track your reports, possible matches, claims and handover activity in one place." },
];

function App() {
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("signup");
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [lostFormOpen, setLostFormOpen] = useState(false);
  const [foundFormOpen, setFoundFormOpen] = useState(false);
  const [browseOpen, setBrowseOpen] = useState(false);
  const [myReportsOpen, setMyReportsOpen] = useState(false);
  const [matchesOpen, setMatchesOpen] = useState(false);
  const [claimReviewOpen, setClaimReviewOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [handoverOpen, setHandoverOpen] = useState(false);
  const [messagesOpen, setMessagesOpen] = useState(false);
  const [adminModerationOpen, setAdminModerationOpen] = useState(false);
  const [adminUsersOpen, setAdminUsersOpen] = useState(false);
  const [adminAnalyticsOpen, setAdminAnalyticsOpen] = useState(false);

  useEffect(() => {
    let active = true;

    // Restore an existing Supabase session when the page loads or returns from OAuth.
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active || error) return;
      const currentUser = data.session?.user ?? null;
      setUser(currentUser);
      setDashboardOpen(Boolean(currentUser));
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);

      if (event === "SIGNED_IN" || event === "INITIAL_SESSION") {
        setAuthOpen(false);
        setPasswordRecovery(false);
        setDashboardOpen(Boolean(currentUser));
      }

      if (event === "SIGNED_OUT") {
        setDashboardOpen(false);
      }

      if (event === "PASSWORD_RECOVERY") {
        setPasswordRecovery(true);
        setAuthMode("login");
        setAuthOpen(true);
        setDashboardOpen(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    setIsAdmin(false);

    async function loadCurrentUserRole() {
      if (!user) return;
      const { data, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (active) setIsAdmin(!error && data?.role === "admin");
    }

    void loadCurrentUserRole();
    return () => { active = false; };
  }, [user?.id]);

  function openAuth(mode: "login" | "signup") {
    setAuthMode(mode);
    setAuthOpen(true);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setDashboardOpen(false);
  }

  if (user && dashboardOpen) {
    return (
      <main className="relative min-h-screen overflow-hidden bg-[#f3f7fc] px-4 py-6 text-[#17243b] sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-emerald-100/50 blur-3xl" />
        <div className="relative mx-auto max-w-6xl">
          <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/80 bg-white/80 px-5 py-4 shadow-sm backdrop-blur sm:px-6">
            <a href="#" className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#173b68] text-white shadow-md shadow-blue-950/15"><PackageSearch size={23} /></span>
              <span><span className="block text-lg font-extrabold tracking-tight">FindBack</span><span className="block text-xs font-medium text-slate-500">Your personal space</span></span>
            </a>
            <button onClick={handleSignOut} className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700">Sign out</button>
          </header>

          <section className="relative mt-6 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#173b68] via-[#245486] to-[#4779ad] px-6 py-8 text-white shadow-xl shadow-blue-950/10 sm:px-9 sm:py-10">
            <div className="pointer-events-none absolute -right-8 -top-12 h-56 w-56 rounded-full border-[32px] border-white/5" />
            <div className="pointer-events-none absolute -bottom-20 right-32 h-48 w-48 rounded-full bg-white/5 blur-2xl" />
            <div className="relative flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-blue-50"><span className="h-2 w-2 rounded-full bg-emerald-300" /> ACCOUNT ACTIVE</span>
                <p className="mt-5 text-sm font-medium text-blue-100">Welcome back</p>
                <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">Good to see you again.</h1>
                <p className="mt-3 max-w-xl break-all text-sm leading-6 text-blue-100/90">Signed in as {user.email}. Your FindBack activity and tools are ready.</p>
              </div>
              <div className="hidden h-24 w-24 items-center justify-center rounded-[1.75rem] border border-white/15 bg-white/10 text-white/90 sm:flex"><PackageSearch size={48} strokeWidth={1.4} /></div>
            </div>
          </section>

          {!lostFormOpen && !foundFormOpen && !browseOpen && !myReportsOpen && !matchesOpen && !claimReviewOpen && !notificationsOpen && !handoverOpen && !messagesOpen && !adminModerationOpen && !adminUsersOpen && !adminAnalyticsOpen ? (
            <>
              <section className="mt-9">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#4779ad]">Get started</p><h2 className="mt-1 text-2xl font-bold tracking-tight">What would you like to do?</h2></div>
                  <span className="text-sm text-slate-500">Choose an action to continue</span>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <button onClick={() => setLostFormOpen(true)} className="group relative overflow-hidden rounded-3xl border border-blue-100 bg-white p-6 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg sm:p-7">
                    <span className="absolute -right-5 -top-6 h-28 w-28 rounded-full bg-blue-50 transition group-hover:scale-125" />
                    <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-blue-100 text-[#245486]"><Plus size={24} /></span>
                    <span className="relative mt-5 block text-xl font-bold">Report a lost item</span><span className="relative mt-2 block max-w-sm text-sm leading-6 text-slate-500">Tell the community what you've misplaced and help it find its way back.</span>
                    <span className="relative mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#315c8b]">Create lost report <ArrowUpRight size={16} /></span>
                  </button>
                  <button onClick={() => setFoundFormOpen(true)} className="group relative overflow-hidden rounded-3xl border border-emerald-100 bg-white p-6 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg sm:p-7">
                    <span className="absolute -right-5 -top-6 h-28 w-28 rounded-full bg-emerald-50 transition group-hover:scale-125" />
                    <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-emerald-100 text-emerald-700"><PackageSearch size={24} /></span>
                    <span className="relative mt-5 block text-xl font-bold">Report a found item</span><span className="relative mt-2 block max-w-sm text-sm leading-6 text-slate-500">Share details of an item you've found and help reunite it with its owner.</span>
                    <span className="relative mt-5 inline-flex items-center gap-2 text-sm font-bold text-emerald-700">Create found report <ArrowUpRight size={16} /></span>
                  </button>
                </div>
              </section>

              <section className="mt-10">
                <div className="mb-4"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#4779ad]">Your workspace</p><h2 className="mt-1 text-2xl font-bold tracking-tight">Everything in one place</h2></div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <button onClick={() => setBrowseOpen(true)} className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700"><Search size={21} /></span><span className="min-w-0 flex-1"><span className="block font-semibold">Browse community reports</span><span className="mt-1 block text-xs text-slate-500">Explore lost and found items</span></span><ArrowUpRight size={16} className="text-slate-400 transition group-hover:text-[#315c8b]" /></button>
                  <button onClick={() => setMyReportsOpen(true)} className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700"><ClipboardList size={21} /></span><span className="min-w-0 flex-1"><span className="block font-semibold">My reports</span><span className="mt-1 block text-xs text-slate-500">Manage your submissions</span></span><ArrowUpRight size={16} className="text-slate-400 transition group-hover:text-[#315c8b]" /></button>
                  <button onClick={() => setMatchesOpen(true)} className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700"><Search size={21} /></span><span className="min-w-0 flex-1"><span className="block font-semibold">Possible matches</span><span className="mt-1 block text-xs text-slate-500">See reports that may match</span></span><ArrowUpRight size={16} className="text-slate-400 transition group-hover:text-[#315c8b]" /></button>
                  <button onClick={() => setClaimReviewOpen(true)} className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-700"><ShieldCheck size={21} /></span><span className="min-w-0 flex-1"><span className="block font-semibold">Ownership claims</span><span className="mt-1 block text-xs text-slate-500">Review private claim requests</span></span><ArrowUpRight size={16} className="text-slate-400 transition group-hover:text-[#315c8b]" /></button>
                  <button onClick={() => setNotificationsOpen(true)} className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-700"><Bell size={21} /></span><span className="min-w-0 flex-1"><span className="block font-semibold">Notifications</span><span className="mt-1 block text-xs text-slate-500">Stay up to date</span></span><ArrowUpRight size={16} className="text-slate-400 transition group-hover:text-[#315c8b]" /></button>
                  <button onClick={() => setHandoverOpen(true)} className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700"><HeartHandshake size={21} /></span><span className="min-w-0 flex-1"><span className="block font-semibold">Safe handover</span><span className="mt-1 block text-xs text-slate-500">Confirm a safe return</span></span><ArrowUpRight size={16} className="text-slate-400 transition group-hover:text-[#315c8b]" /></button>
                  <button onClick={() => setMessagesOpen(true)} className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-700"><MessageCircle size={21} /></span><span className="min-w-0 flex-1"><span className="block font-semibold">Private messages</span><span className="mt-1 block text-xs text-slate-500">Continue your conversations</span></span><ArrowUpRight size={16} className="text-slate-400 transition group-hover:text-[#315c8b]" /></button>
                  {isAdmin && <button onClick={() => setAdminModerationOpen(true)} className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-700"><ShieldCheck size={21} /></span><span className="min-w-0 flex-1"><span className="block font-semibold">Admin moderation</span><span className="mt-1 block text-xs text-slate-500">Review community activity</span></span><ArrowUpRight size={16} className="text-slate-400 transition group-hover:text-[#315c8b]" /></button>}
                  {isAdmin && <button onClick={() => setAdminUsersOpen(true)} className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-cyan-50 text-cyan-700"><Users size={21} /></span><span className="min-w-0 flex-1"><span className="block font-semibold">User management</span><span className="mt-1 block text-xs text-slate-500">Manage platform accounts</span></span><ArrowUpRight size={16} className="text-slate-400 transition group-hover:text-[#315c8b]" /></button>}
                  {isAdmin && <button onClick={() => setAdminAnalyticsOpen(true)} className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-fuchsia-50 text-fuchsia-700"><BarChart3 size={21} /></span><span className="min-w-0 flex-1"><span className="block font-semibold">Admin analytics</span><span className="mt-1 block text-xs text-slate-500">View platform insights</span></span><ArrowUpRight size={16} className="text-slate-400 transition group-hover:text-[#315c8b]" /></button>}
                </div>
              </section>
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-white/80 px-5 py-4 text-sm shadow-sm">
                <span className="flex items-center gap-2 text-slate-600"><LayoutGrid size={17} className="text-[#4779ad]" /> Your FindBack tools, all together.</span>
                <button onClick={() => setDashboardOpen(false)} className="font-semibold text-[#315c8b] transition hover:text-[#173b68]">Back to homepage <ArrowRight size={15} className="ml-1 inline" /></button>
              </div>
            </>
          ) : (
            <section className="mt-8 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
              {lostFormOpen && <LostItemForm userId={user.id} onBack={() => setLostFormOpen(false)} />}
              {foundFormOpen && <FoundItemForm userId={user.id} onBack={() => setFoundFormOpen(false)} />}
              {browseOpen && <><button onClick={() => setBrowseOpen(false)} className="mb-5 font-semibold text-[#315c8b]">← Back to dashboard</button><BrowseItems /></>}
              {myReportsOpen && <><button onClick={() => setMyReportsOpen(false)} className="mb-5 font-semibold text-[#315c8b]">← Back to dashboard</button><MyReports userId={user.id} /></>}
              {matchesOpen && <><button onClick={() => setMatchesOpen(false)} className="mb-5 font-semibold text-[#315c8b]">← Back to dashboard</button><MyMatches userId={user.id} /></>}
              {claimReviewOpen && <><button onClick={() => setClaimReviewOpen(false)} className="mb-5 font-semibold text-[#315c8b]">← Back to dashboard</button><ClaimReview /></>}
              {notificationsOpen && <><button onClick={() => setNotificationsOpen(false)} className="mb-5 font-semibold text-[#315c8b]">← Back to dashboard</button><Notifications userId={user.id} /></>}
              {handoverOpen && <><button onClick={() => setHandoverOpen(false)} className="mb-5 font-semibold text-[#315c8b]">← Back to dashboard</button><SafeHandover /></>}
              {messagesOpen && <><button onClick={() => setMessagesOpen(false)} className="mb-5 font-semibold text-[#315c8b]">← Back to dashboard</button><PrivateMessages userId={user.id} /></>}
              {adminModerationOpen && <><button onClick={() => setAdminModerationOpen(false)} className="mb-5 font-semibold text-[#315c8b]">← Back to dashboard</button><AdminModeration /></>}
              {adminUsersOpen && <><button onClick={() => setAdminUsersOpen(false)} className="mb-5 font-semibold text-[#315c8b]">← Back to dashboard</button><AdminUserManagement currentUserId={user.id} /></>}
              {adminAnalyticsOpen && <><button onClick={() => setAdminAnalyticsOpen(false)} className="mb-5 font-semibold text-[#315c8b]">← Back to dashboard</button><AdminAnalytics /></>}
            </section>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen overflow-hidden bg-gradient-to-b from-[#f3f8ff] via-[#f8fbff] to-white text-[#17243b]">
      {authOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="relative my-auto w-full max-w-md">
            <button
              type="button"
              onClick={() => setAuthOpen(false)}
              aria-label="Close sign in"
              className="absolute -right-2 -top-12 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow"
            >
              Close
            </button>
            <AuthForm initialMode={authMode} recoveryMode={passwordRecovery} onSuccess={() => { setAuthOpen(false); setPasswordRecovery(false); }} />
          </div>
        </div>
      )}
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-5 lg:px-10">
        <a href="#" className="flex items-center gap-2.5 font-bold tracking-tight text-xl">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#173b68] text-white"><PackageSearch size={22} /></span>
          FindBack
        </a>
        <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
          <a className="transition hover:text-[#173b68]" href="#how-it-works">How it works</a>
        </nav>
        <div className="flex items-center gap-3">
          <a href="#all-features" className="rounded-full px-3 py-2 text-sm font-semibold text-[#315c8b] transition hover:bg-blue-50 hover:text-[#173b68]">All features</a>
          {user ? (
            <>
              <button onClick={() => setDashboardOpen(true)} className="rounded-full px-4 py-2 text-sm font-semibold text-[#173b68]">Dashboard</button>
              <button onClick={handleSignOut} className="rounded-full bg-[#173b68] px-5 py-2.5 text-sm font-semibold text-white">Sign out</button>
            </>
          ) : (
            <>
              <button onClick={() => openAuth("login")} className="hidden rounded-full px-4 py-2 text-sm font-semibold text-[#173b68] hover:bg-blue-50 sm:inline-flex">Log in</button>
              <button onClick={() => openAuth("signup")} className="rounded-full bg-[#173b68] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#102d52]">Get started <ArrowRight className="ml-1 inline" size={15} /></button>
            </>
          )}
        </div>
      </header>

      <section className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 pb-20 pt-12 lg:grid-cols-[1.05fr_.95fr] lg:px-10 lg:pb-28 lg:pt-20">
        <div className="relative z-10">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3.5 py-2 text-xs font-semibold tracking-wide text-[#315c8b] shadow-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> A community-powered lost & found network
          </div>
          <h1 className="max-w-2xl text-5xl font-bold leading-[1.08] tracking-tight text-[#14233b] sm:text-6xl">
            Lost something?<br /><span className="text-[#4779ad]">Let’s bring it back.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
            FindBack connects people who have lost belongings with the people who have found them — making every reunion a little easier.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <button onClick={() => user ? setDashboardOpen(true) : openAuth("signup")} className="rounded-full bg-[#173b68] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/10 transition hover:-translate-y-0.5 hover:bg-[#102d52]">I lost something <ArrowRight className="ml-2 inline" size={16} /></button>
            <button onClick={() => user ? setDashboardOpen(true) : openAuth("signup")} className="rounded-full border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-[#173b68] transition hover:border-blue-200 hover:bg-blue-50">I found something</button>
            <a href="#all-features" className="inline-flex items-center rounded-full border border-[#d7e4f2] bg-white/80 px-6 py-3.5 text-sm font-semibold text-[#315c8b] shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:bg-blue-50">Explore all features <ArrowRight className="ml-2" size={16} /></a>
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-500">
            <span className="inline-flex items-center gap-2"><ShieldCheck size={17} className="text-emerald-600" /> Privacy-minded</span>
            <span className="inline-flex items-center gap-2"><HeartHandshake size={17} className="text-emerald-600" /> Community-first</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-xl">
          <div className="absolute -right-10 -top-12 h-56 w-56 rounded-full bg-blue-100/70 blur-3xl" />
          <div className="absolute -bottom-10 -left-10 h-48 w-48 rounded-full bg-emerald-100/70 blur-3xl" />
          <div className="relative rounded-[2rem] border border-white bg-white p-5 shadow-[0_24px_80px_-32px_rgba(23,59,104,0.28)] sm:p-7">
            <div className="flex items-center justify-between">
              <div><p className="text-sm font-semibold text-slate-500">Community board</p><h2 className="mt-1 text-xl font-bold">Recently reported</h2></div>
              <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">Preview</span>
            </div>
            <div className="mt-6 space-y-3">
              <article className="flex items-center gap-4 rounded-2xl border border-slate-100 p-3.5">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-amber-50 text-2xl">🎒</div>
                <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h3 className="font-semibold">Blue backpack</h3><span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-600">Lost</span></div><p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} /> Central area · Approximate</p></div>
                <span className="text-xs text-slate-400">2h ago</span>
              </article>
              <article className="flex items-center gap-4 rounded-2xl border border-slate-100 p-3.5">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-sky-50 text-2xl">🎧</div>
                <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h3 className="font-semibold">Wireless headphones</h3><span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">Found</span></div><p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} /> Riverside area · Approximate</p></div>
                <span className="text-xs text-slate-400">Yesterday</span>
              </article>
              <article className="flex items-center gap-4 rounded-2xl border border-slate-100 p-3.5">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-violet-50 text-2xl">🔑</div>
                <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h3 className="font-semibold">Key ring</h3><span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">Found</span></div><p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} /> Campus area · Approximate</p></div>
                <span className="text-xs text-slate-400">1d ago</span>
              </article>
            </div>
            <div className="mt-5 flex items-center justify-between rounded-xl bg-[#f4f7fb] px-4 py-3 text-sm"><span className="font-medium text-slate-600">Your next reunion could start here.</span><Clock3 size={17} className="text-[#4779ad]" /></div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="bg-white px-6 py-20 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center"><p className="text-sm font-bold uppercase tracking-[.18em] text-[#4779ad]">Simple by design</p><h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">From lost to found, in three steps</h2><p className="mt-4 leading-7 text-slate-600">A clear process that helps people find relevant reports and reconnect responsibly.</p></div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((step) => <article key={step.number} className="rounded-3xl border border-slate-100 bg-[#fbfcfe] p-7"><span className="text-sm font-bold tracking-widest text-[#4779ad]">{step.number}</span><h3 className="mt-5 text-xl font-bold">{step.title}</h3><p className="mt-3 leading-7 text-slate-600">{step.description}</p></article>)}
          </div>
        </div>
      </section>

      <section id="all-features" className="mx-auto max-w-7xl scroll-mt-8 px-6 py-20 lg:px-10">
        <div className="mx-auto max-w-2xl text-center"><p className="text-sm font-bold uppercase tracking-[.18em] text-[#4779ad]">Everything in one place</p><h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Explore all FindBack features.</h2><p className="mt-4 leading-7 text-slate-600">From the first report to a safe handover, FindBack brings the tools together to make reunions easier.</p></div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, description }) => <article key={title} className="rounded-3xl border border-slate-100 bg-white/90 p-7 shadow-[0_12px_36px_-28px_rgba(23,59,104,0.35)] transition duration-200 hover:-translate-y-1 hover:border-blue-100 hover:shadow-lg"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-[#315c8b]"><Icon size={22} /></span><h3 className="mt-5 text-lg font-bold">{title}</h3><p className="mt-2 leading-7 text-slate-600">{description}</p></article>)}
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white px-6 py-7 text-center text-sm text-slate-500">© {new Date().getFullYear()} FindBack. Reconnecting people with their belongings.</footer>
    </main>
  );
}

export default App;
