"use client";

import { FormEvent, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";

export function SignInForm({ initialCreateAccount = false }: { initialCreateAccount?: boolean }) {
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [createAccount, setCreateAccount] = useState(initialCreateAccount);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setPending(true);
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) {
      setError("Account access needs Supabase configured in the environment.");
      setPending(false);
      return;
    }

    const supabase = createBrowserClient(url, key);
    if (createAccount) {
      if (password.length < 8) {
        setError("Use a password with at least 8 characters.");
        setPending(false);
        return;
      }
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding` },
      });
      if (signUpError) {
        setError(signUpError.message);
        setPending(false);
        return;
      }
      if (!data.session) {
        setMessage("Check your email to confirm your account, then sign in to create your studio.");
        setPending(false);
        return;
      }
      router.replace("/onboarding");
      router.refresh();
      return;
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) {
      setError(signInError.message);
      setPending(false);
      return;
    }
    const next = new URLSearchParams(window.location.search).get("next");
    router.replace(next?.startsWith("/dashboard") ? next : "/dashboard");
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-5">
      <label className="eyebrow block text-ink/55">Email<input required type="email" name="email" autoComplete="username" className="mt-2 w-full border-b border-black/20 bg-transparent py-3 text-sm normal-case tracking-normal text-ink outline-none focus:border-orange" /></label>
      <label className="eyebrow block text-ink/55">Password<input required type="password" name="password" minLength={createAccount ? 8 : undefined} autoComplete={createAccount ? "new-password" : "current-password"} className="mt-2 w-full border-b border-black/20 bg-transparent py-3 text-sm normal-case tracking-normal text-ink outline-none focus:border-orange" /></label>
      {error && <p role="alert" className="text-sm text-orange">{error}</p>}
      {message && <p role="status" className="text-sm text-olive">{message}</p>}
      <button disabled={pending} className="w-full bg-ink px-5 py-4 text-[10px] font-semibold uppercase tracking-[.15em] text-paper transition hover:bg-orange disabled:opacity-60">{pending ? "Please wait..." : createAccount ? "Create your account" : "Sign in to studio"}</button>
      <button type="button" onClick={() => { setCreateAccount(!createAccount); setError(""); setMessage(""); }} className="w-full text-center text-xs text-ink/60 underline underline-offset-4 hover:text-orange">{createAccount ? "Already have an account? Sign in" : "New to Stillside? Create an account"}</button>
    </form>
  );
}
