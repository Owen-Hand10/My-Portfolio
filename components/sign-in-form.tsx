"use client";

import { FormEvent, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";

export function SignInForm() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) {
      setError("Staff sign-in needs Supabase configured in the environment.");
      setPending(false);
      return;
    }

    const supabase = createBrowserClient(url, key);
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
      <label className="eyebrow block text-ink/55">Password<input required type="password" name="password" autoComplete="current-password" className="mt-2 w-full border-b border-black/20 bg-transparent py-3 text-sm normal-case tracking-normal text-ink outline-none focus:border-orange" /></label>
      {error && <p role="alert" className="text-sm text-orange">{error}</p>}
      <button disabled={pending} className="w-full bg-ink px-5 py-4 text-[10px] font-semibold uppercase tracking-[.15em] text-paper transition hover:bg-orange disabled:opacity-60">{pending ? "Signing in..." : "Sign in to studio"}</button>
    </form>
  );
}
