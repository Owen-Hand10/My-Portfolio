"use client";

import Link from "next/link";
import { send, useSave } from "@/components/workspace/use-save";
import { formatDay } from "@/lib/dates";
import styles from "./workspace.module.css";

export type RequestSummary = { id: string; name: string; session: string; date: string; time: string; place: string; status: string };

/** Requests waiting for an answer first, then the confirmed shoots. */
export function RequestList({ studioId, requests, canAnswer }: { studioId: string; requests: RequestSummary[]; canAnswer: boolean }) {
  const { busy, message, setMessage, save } = useSave();
  const waiting = requests.filter((request) => request.status === "pending");
  const confirmed = requests.filter((request) => request.status === "confirmed");

  async function reply(request: RequestSummary, status: "confirmed" | "cancelled") {
    let emailed = false;
    const saved = await save(async () => {
      ({ emailed } = await send<{ emailed: boolean }>(`/api/admin/bookings/${request.id}`, "PATCH", { status }));
    }, "");
    if (saved) setMessage({ text: emailed ? `Confirmed, and ${request.name} has been told by email.` : `${status === "confirmed" ? "Confirmed" : "Declined"}. Write to ${request.name} to let them know.`, failed: false });
  }

  const row = (request: RequestSummary) => <li key={request.id} className={styles.request}>
    <div>
      <b>{request.name}</b>
      <p>{formatDay(request.date)}, {request.time.toLowerCase()}. {request.session}. {request.place}</p>
    </div>
    <div className={styles.requestActions}>
      <Link className={styles.quietButton} href={`/dashboard/planning?studioId=${studioId}&booking=${request.id}`}>Plan</Link>
      {canAnswer && request.status === "pending" && <>
        <button type="button" className={styles.quietButton} disabled={busy} onClick={() => reply(request, "cancelled")}>Decline</button>
        <button type="button" className={styles.button} disabled={busy} onClick={() => reply(request, "confirmed")}>Confirm</button>
      </>}
    </div>
  </li>;

  return <section className={styles.sheet}>
    <h2>{waiting.length ? `${waiting.length} ${waiting.length === 1 ? "request needs" : "requests need"} an answer` : "No requests waiting"}</h2>
    {waiting.length ? <ul>{waiting.map(row)}</ul> : <p className={styles.quiet}>When someone books on your site, the request shows up here.</p>}
    {confirmed.length > 0 && <><h3 className={styles.subhead}>Confirmed</h3><ul>{confirmed.map(row)}</ul></>}
    <p className={`${styles.status} ${message.failed ? styles.error : ""}`} role="status">{message.text}</p>
  </section>;
}
