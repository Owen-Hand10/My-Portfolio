"use client";

import { useRef, useState, type FormEvent } from "react";
import { moved, send, useSave } from "@/components/workspace/use-save";
import { formatPrice } from "@/lib/style";
import styles from "./workspace.module.css";

export type Session = {
  id: string;
  title: string;
  description: string;
  duration: string;
  priceCents: number | null;
  currency: string;
  visible: boolean;
};

const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "NZD", "MXN", "INR", "ZAR"];
const blank: Session = { id: "", title: "", description: "", duration: "", priceCents: null, currency: "USD", visible: true };

export function SessionsManager({ studioId, sessions }: { studioId: string; sessions: Session[] }) {
  const { busy, message, setMessage, save } = useSave();
  const [editing, setEditing] = useState<Session | null>(null);
  const [confirming, setConfirming] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const ids = sessions.map((session) => session.id);

  function edit(session: Session) {
    setEditing(session);
    setConfirming(false);
    setMessage({ text: "", failed: false });
    requestAnimationFrame(() => dialog.current?.showModal());
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const data = new FormData(event.currentTarget);
    const body = {
      studioId,
      title: data.get("title"),
      description: data.get("description"),
      duration: data.get("duration"),
      price: data.get("price"),
      currency: data.get("currency"),
      visible: data.has("visible"),
    };
    const saved = await save(() => editing.id
      ? send(`/api/admin/sessions/${editing.id}`, "PATCH", body)
      : send("/api/admin/sessions", "POST", body), "Session saved.");
    if (saved) dialog.current?.close();
  }

  const reorder = (id: string, by: number) => save(() => send("/api/admin/sessions", "PUT", { studioId, ids: moved(ids, id, by) }), "Order saved.");

  return <>
    <p><button type="button" className={styles.button} onClick={() => edit({ ...blank, currency: sessions[0]?.currency ?? blank.currency })}>Add a session</button></p>
    <p className={`${styles.status} ${message.failed ? styles.error : ""}`} role="status" style={{ marginTop: 14 }}>{message.text}</p>
    {!sessions.length && <p className={styles.empty}>No sessions yet. Until you add one, visitors can still send you a general enquiry.</p>}
    <div className={styles.sessionList}>{sessions.map((session, index) => <article key={session.id} className={styles.sessionRow}>
      <div>
        <h2>{session.title}</h2>
        <p>{[session.duration, session.description].filter(Boolean).join(". ")}{!session.visible && " (hidden)"}</p>
      </div>
      <p className={styles.price}>{formatPrice(session.priceCents, session.currency)}</p>
      <div className={styles.actions}>
        <button type="button" className={styles.quietButton} onClick={() => edit(session)}>Edit</button>
        <button type="button" className={`${styles.quietButton} ${styles.square}`} aria-label={`Move ${session.title} up`} disabled={busy || index === 0} onClick={() => reorder(session.id, -1)}>↑</button>
        <button type="button" className={`${styles.quietButton} ${styles.square}`} aria-label={`Move ${session.title} down`} disabled={busy || index === sessions.length - 1} onClick={() => reorder(session.id, 1)}>↓</button>
      </div>
    </article>)}</div>

    <dialog ref={dialog} className={styles.dialog} aria-labelledby="edit-session" onClose={() => setEditing(null)}>
      {editing && <form onSubmit={submit}>
        <h2 id="edit-session">{editing.id ? "Edit session" : "Add a session"}</h2>
        <label className={styles.field}>Name<input name="title" required maxLength={80} defaultValue={editing.title} placeholder="Portrait session" /></label>
        <label className={styles.field}>What people get<textarea name="description" rows={2} maxLength={300} defaultValue={editing.description} placeholder="One person, one place, 20 finished pictures." /></label>
        <label className={styles.field}>Length<input name="duration" maxLength={60} defaultValue={editing.duration} placeholder="90 minutes" /></label>
        <div className={styles.two}>
          <label className={styles.field}>Price<input name="price" inputMode="decimal" maxLength={12} defaultValue={editing.priceCents === null ? "" : String(editing.priceCents / 100)} placeholder="420" /><small>Leave empty to show “Ask for a price”.</small></label>
          <label className={styles.field}>Currency<select name="currency" defaultValue={editing.currency}>{[...new Set([editing.currency, ...CURRENCIES])].map((code) => <option key={code}>{code}</option>)}</select></label>
        </div>
        <label className={styles.check}><input type="checkbox" name="visible" defaultChecked={editing.visible} /><span>Show on the site</span></label>
        {message.failed && <p className={styles.error} role="alert">{message.text}</p>}
        <div className={styles.dialogEnd}>
          <button className={styles.button} disabled={busy}>{busy ? "Saving" : "Save"}</button>
          <button type="button" className={styles.quietButton} onClick={() => dialog.current?.close()}>Cancel</button>
          {editing.id && <button type="button" className={`${styles.quietButton} ${styles.danger}`} disabled={busy} onClick={async () => {
            if (!confirming) return setConfirming(true);
            if (await save(() => send(`/api/admin/sessions/${editing.id}`, "DELETE"), "Session deleted.")) dialog.current?.close();
          }}>{confirming ? "Delete for good" : "Delete"}</button>}
        </div>
      </form>}
    </dialog>
  </>;
}
