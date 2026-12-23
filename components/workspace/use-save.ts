"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export async function send<T = unknown>(url: string, method: "POST" | "PATCH" | "PUT" | "DELETE", body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const result = await response.json().catch(() => ({})) as T & { error?: string };
  if (!response.ok) throw new Error(result.error ?? "That didn't save. Please try again.");
  return result;
}

/** Runs one save at a time, then loads the saved version. `message` is what to tell the person. */
export function useSave() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ text: "", failed: false });

  async function save(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setMessage({ text: "", failed: false });
    try {
      await action();
      setMessage({ text: success, failed: false });
      router.refresh();
      return true;
    } catch (reason) {
      setMessage({ text: reason instanceof Error ? reason.message : "That didn't save. Please try again.", failed: true });
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, message, setMessage, save };
}

export function moved(ids: string[], id: string, by: number) {
  const next = ids.filter((entry) => entry !== id);
  next.splice(ids.indexOf(id) + by, 0, id);
  return next;
}
