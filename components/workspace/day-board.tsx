"use client";

import { useState } from "react";
import { send, useSave } from "@/components/workspace/use-save";
import { MAX_MONTHS_AHEAD } from "@/lib/booking";
import { addMonths, formatDay, monthDays } from "@/lib/dates";
import type { RequestSummary } from "./request-list";
import styles from "./workspace.module.css";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** The month as visitors can book it. Pressing a day closes it or opens it again. */
export function DayBoard({ studioId, today, requests, closed, canEdit }: {
  studioId: string;
  today: string;
  requests: RequestSummary[];
  /** Every day visitors can't pick, whether closed by hand or by a confirmed shoot. */
  closed: string[];
  canEdit: boolean;
}) {
  const { busy, message, save } = useSave();
  const thisMonth = today.slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const { blanks, days } = monthDays(month);

  return <section className={styles.sheet}>
    <div className={styles.monthHead}>
      <h2 aria-live="polite">{formatDay(`${month}-01`, { month: "long", year: "numeric" })}</h2>
      <button type="button" className={`${styles.quietButton} ${styles.square}`} aria-label="Previous month" disabled={month <= thisMonth} onClick={() => setMonth(addMonths(month, -1))}>←</button>
      <button type="button" className={`${styles.quietButton} ${styles.square}`} aria-label="Next month" disabled={month >= addMonths(thisMonth, MAX_MONTHS_AHEAD)} onClick={() => setMonth(addMonths(month, 1))}>→</button>
    </div>
    <p className={styles.quiet}>{canEdit ? "Press a day to close it, so nobody can ask for it. Press again to open it. A confirmed shoot closes its day by itself." : "Closed days can't be booked."}</p>
    <div className={styles.dayGrid}>
      {WEEKDAYS.map((day) => <small key={day}>{day}</small>)}
      {Array.from({ length: blanks }, (_, index) => <span key={index} />)}
      {days.map((day) => {
        const shut = closed.includes(day);
        const booked = requests.filter((request) => request.date === day);
        const names = booked.map((request) => `${request.name}${request.status === "pending" ? ", waiting" : ", confirmed"}`).join(". ");
        return <button
          key={day}
          type="button"
          className={`${styles.day} ${shut ? styles.dayClosed : ""}`}
          aria-pressed={shut}
          aria-label={`${formatDay(day)}. ${shut ? "Closed" : "Open"}. ${names}`}
          disabled={busy || !canEdit || day < today}
          onClick={() => save(() => send("/api/admin/days", "PUT", { studioId, date: day, closed: !shut }), `${formatDay(day)} is ${shut ? "open" : "closed"}.`)}
        >
          <b>{Number(day.slice(8))}</b>
          {booked.slice(0, 2).map((request) => <span key={request.id} className={request.status === "pending" ? styles.dayWaiting : styles.dayBooked}>{request.name}</span>)}
          {booked.length > 2 && <span>and {booked.length - 2} more</span>}
          {shut && !booked.length && <span>Closed</span>}
        </button>;
      })}
    </div>
    <p className={`${styles.status} ${message.failed ? styles.error : ""}`} role="status">{message.text}</p>
  </section>;
}
