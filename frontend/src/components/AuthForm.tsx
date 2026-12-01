import { useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";

type AuthMode = "login" | "signup" | "forgot";

export default function AuthForm({ onSuccess, initialMode = "signup", recoveryMode = false }: { onSuccess: () => void; initialMode?: "login" | "signup"; recoveryMode?: boolean }) {
  const [mode, setMode] = useState<AuthMode>(recoveryMode ? "forgot" : initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [isRecovery, setIsRecovery] = useState(recoveryMode);

  async function handleGoogleSignIn() {
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setMessage(error.message);
      setBusy(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      if (isRecovery) {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setMessage("Your password has been updated. You can now sign in with your new password.");
        setIsRecovery(false);
        setMode("login");
        setPassword("");
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        });
        if (error) throw error;
        setMessage("If an account exists for this email, a password reset link has been sent. Check your inbox.");
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;
        setMessage("Account created. Check your email to confirm your address before signing in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        setMessage("You are signed in successfully.");
        onSuccess();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-blue-950/5">
      <div className="mb-6 text-center">
        <p className="text-sm font-bold uppercase tracking-[.16em] text-[#4779ad]">Welcome to FindBack</p>
        <h1 className="mt-2 text-2xl font-bold text-[#17243b]">
          {isRecovery ? "Choose a new password" : mode === "signup" ? "Create your account" : mode === "forgot" ? "Reset your password" : "Welcome back"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          {isRecovery ? "Enter a new password for your FindBack account." : mode === "signup"
            ? "Join the community and help reunite people with their belongings."
            : mode === "forgot" ? "Enter your account email and we will send a password reset link."
            : "Sign in to manage your lost and found reports."}
        </p>
      </div>

      {!isRecovery && mode !== "forgot" && (
        <button
          type="button"
          onClick={() => void handleGoogleSignIn()}
          disabled={busy}
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
        >
          <span aria-hidden="true" className="text-base font-bold">G</span>
          {busy ? "Connecting…" : "Continue with Google"}
        </button>
      )}
      {!isRecovery && mode !== "forgot" && (
        <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
          <span className="h-px flex-1 bg-slate-200" />
          OR CONTINUE WITH EMAIL
          <span className="h-px flex-1 bg-slate-200" />
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "signup" && (
          <label className="block text-sm font-medium text-slate-700">
            Full name
            <input
              required
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-[#4779ad] focus:ring-2 focus:ring-blue-100"
              placeholder="Your full name"
            />
          </label>
        )}

        {!isRecovery && <label className="block text-sm font-medium text-slate-700">
          Email address
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-[#4779ad] focus:ring-2 focus:ring-blue-100"
            placeholder="you@example.com"
          />
        </label>}

        {mode !== "forgot" && <label className="block text-sm font-medium text-slate-700">
          {isRecovery ? "New password" : "Password"}
          <input
            required
            type="password"
            minLength={8}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-[#4779ad] focus:ring-2 focus:ring-blue-100"
            placeholder="At least 8 characters"
          />
        </label>}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-[#173b68] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#102d52] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Please wait…" : isRecovery ? "Update password" : mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}
        </button>
      </form>

      {message && (
        <p role="status" className="mt-4 rounded-xl bg-blue-50 px-4 py-3 text-sm leading-6 text-[#244b78]">
          {message}
        </p>
      )}

      {mode === "login" && !isRecovery && (
        <p className="mt-4 text-center text-sm">
          <button type="button" onClick={() => { setMode("forgot"); setMessage(""); }} className="font-semibold text-[#315c8b] hover:underline">
            Forgot password?
          </button>
        </p>
      )}
      <p className="mt-6 text-center text-sm text-slate-500">
        {mode === "signup" ? "Already have an account?" : mode === "forgot" || isRecovery ? "Remembered your password?" : "New to FindBack?"}{" "}
        <button
          type="button"
          onClick={() => {
            setMode(mode === "signup" || mode === "forgot" ? "login" : "signup");
            setIsRecovery(false);
            setMessage("");
          }}
          className="font-semibold text-[#315c8b] hover:underline"
        >
          {mode === "signup" || mode === "forgot" || isRecovery ? "Sign in" : "Create an account"}
        </button>
      </p>
    </section>
  );
}
