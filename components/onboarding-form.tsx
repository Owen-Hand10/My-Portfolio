"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { AccountPage } from "@/components/account/account-page";
import styles from "@/components/account/account.module.css";

export function OnboardingForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [slug, setSlug] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const formData = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/studios/provision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          slug: formData.get("slug"),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Your studio could not be created.");
      router.replace("/dashboard");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your studio could not be created.");
      setPending(false);
    }
  }

  function updateSlug(event: ChangeEvent<HTMLInputElement>) {
    setSlug(event.currentTarget.value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 63));
  }

  return (
    <AccountPage title="Name your studio" intro="This is the name on your cover. You can change it later.">
      <form onSubmit={submit} className={styles.form}>
        <label className={styles.field}>Your name or studio name<input required minLength={2} maxLength={100} name="name" onChange={updateSlug} placeholder="Nico Vane" /></label>
        <label className={styles.field}>Site address<input required minLength={3} maxLength={63} name="slug" value={slug} onChange={(event) => setSlug(event.currentTarget.value)} pattern="[a-z0-9][a-z0-9\-]{1,61}[a-z0-9]" title="Small letters, numbers and dashes" placeholder="nico-vane" /><small>Your site will be at /s/{slug || "nico-vane"}</small></label>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <button disabled={pending} className={styles.button}>{pending ? "One moment" : "Create studio"}</button>
      </form>
    </AccountPage>
  );
}
