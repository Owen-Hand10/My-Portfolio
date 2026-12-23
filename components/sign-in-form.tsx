"use client";

import { FormEvent, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "@/components/account/account.module.css";

export function SignInForm({ createAccount = false }: { createAccount?: boolean }) {
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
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
        setMessage("Check your email and open the link in this browser to confirm your account.");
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
    <form onSubmit={submit} className={styles.form}>
      <label className={styles.field}>Email<input required type="email" name="email" autoComplete="username" /></label>
      <label className={styles.field}>Password<input required type="password" name="password" minLength={createAccount ? 8 : undefined} autoComplete={createAccount ? "new-password" : "current-password"} />{createAccount && <small>At least 8 characters.</small>}</label>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {message && <p role="status">{message}</p>}
      <button disabled={pending} className={styles.button}>{pending ? "One moment" : createAccount ? "Create your account" : "Sign in"}</button>
      <Link href={createAccount ? "/sign-in" : "/sign-up"} className={styles.link}>{createAccount ? "Already have an account? Sign in" : "New here? Create an account"}</Link>
    </form>
  );
}
