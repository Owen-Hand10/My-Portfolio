"use client";

import { useState } from "react";
import { MAX_MONTHS_AHEAD } from "@/lib/booking";
import { addMonths, formatDay, monthDays } from "@/lib/dates";
import styles from "./site.module.css";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** One month at a time. Days before `first` and days in `unavailable` cannot be picked. */
export function DayPicker({ first, unavailable, value, onChange }: { first: string; unavailable: string[]; value: string; onChange: (date: string) => void }) {
  const firstMonth = first.slice(0, 7);
  const [month, setMonth] = useState(firstMonth);
  const { blanks, days } = monthDays(month);

  return <>
    <div className={styles.months}>
      <span aria-live="polite">{formatDay(`${month}-01`, { month: "long", year: "numeric" })}</span>
      <button type="button" aria-label="Previous month" disabled={month <= firstMonth} onClick={() => setMonth(addMonths(month, -1))}>←</button>
      <button type="button" aria-label="Next month" disabled={month >= addMonths(firstMonth, MAX_MONTHS_AHEAD)} onClick={() => setMonth(addMonths(month, 1))}>→</button>
    </div>
    <div className={styles.calendar}>
      {WEEKDAYS.map((day) => <small key={day}>{day}</small>)}
      {Array.from({ length: blanks }, (_, index) => <span key={index} />)}
      {days.map((day) => day < first
        ? <span key={day} className={styles.past}>{Number(day.slice(8))}</span>
        : unavailable.includes(day) ? <span key={day} className={styles.taken} title="Not available"><span className={styles.hiddenText}>{formatDay(day)}, not available</span><s aria-hidden="true">{Number(day.slice(8))}</s></span>
        : <label key={day} className={styles.option}>
          <input type="radio" name="day" value={day} aria-label={formatDay(day)} checked={day === value} onChange={() => onChange(day)} />
          <span>{Number(day.slice(8))}</span>
        </label>)}
    </div>
  </>;
}
