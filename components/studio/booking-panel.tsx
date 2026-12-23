"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode, type RefObject } from "react";
import { Camera } from "@/components/studio/camera";
import { DayPicker } from "@/components/studio/day-picker";
import { grow, shrink } from "@/components/studio/grow";
import type { BookingStart } from "@/components/studio/studio-experience";
import { BOOKING_TIMES, GENERAL_ENQUIRY } from "@/lib/booking";
import { addDays, formatDay } from "@/lib/dates";
import { formatPrice } from "@/lib/style";
import type { StudioSite } from "@/lib/tenant";
import styles from "./site.module.css";

export function BookingPanel({ site, open, start, pressed, picture, onClose }: {
  site: StudioSite;
  open: boolean;
  start: BookingStart;
  /** The button the panel grows out of, and shrinks back into. */
  pressed: RefObject<HTMLElement | null>;
  picture: ReactNode;
  onClose: () => void;
}) {
  const { packages, today } = site;
  const brandName = site.settings.brandName;
  const panel = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const done = useRef<HTMLDivElement>(null);
  const [openAtFirst] = useState(open);
  const wasOpen = useRef(open);

  const [seenStart, setSeenStart] = useState(start);
  const [packageId, setPackageId] = useState(packages[0]?.id ?? "");
  const [date, setDate] = useState("");
  const [time, setTime] = useState<string>(BOOKING_TIMES[0]);
  const [idea, setIdea] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");

  if (start !== seenStart) {
    setSeenStart(start);
    if (start.packageId) setPackageId(start.packageId);
    if (start.idea && !idea) setIdea(start.idea);
    setSentTo("");
  }

  const chosen = packages.find((item) => item.id === packageId);
  const title = chosen?.title ?? GENERAL_ENQUIRY;
  const when = date ? `${formatDay(date)}, ${time.toLowerCase()}` : "Pick a day";
  const price = chosen ? [formatPrice(chosen.priceCents, chosen.currency), chosen.duration].filter(Boolean).join(", ") : "";

  useLayoutEffect(() => {
    const element = panel.current;
    if (!element || open === wasOpen.current) return;
    wasOpen.current = open;
    const button = pressed.current?.isConnected && pressed.current.getClientRects().length
      ? pressed.current
      : document.querySelector<HTMLElement>("[data-book-button]");
    const origin = button?.getBoundingClientRect() ?? null;
    if (open) {
      element.hidden = false;
      if (scroller.current) scroller.current.scrollTop = 0;
      grow(element, origin, scroller.current);
      element.focus({ preventScroll: true });
      return;
    }
    button?.focus({ preventScroll: true });
    const stop = shrink(element, origin, () => { element.hidden = true; });
    return stop;
  }, [open, pressed]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!sentTo) return;
    if (scroller.current) scroller.current.scrollTop = 0;
    done.current?.focus({ preventScroll: true });
  }, [sentTo]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? "").trim();
    const reference = value("reference");
    const problem = !date ? ["day", "Pick a day."]
      : !value("name") ? ["name", "Add your name."]
      : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value("email")) ? ["email", `Add an email address so ${brandName} can reply.`]
      : !idea.trim() ? ["idea", "Say a little about what you have in mind."]
      : reference && !/^https?:\/\/\S+$/.test(reference) ? ["reference", "The picture link should start with https://"]
      : null;
    setError(problem?.[1] ?? "");
    if (problem) {
      form.querySelector<HTMLElement>(`[name="${problem[0]}"]`)?.focus();
      return;
    }

    setSending(true);
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studioSlug: site.slug,
          sessionType: title,
          date,
          preferredTime: time,
          name: value("name"),
          email: value("email"),
          location: value("location"),
          notes: idea,
          reference,
          leaveEmpty: value("leave-empty"),
        }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Your request could not be sent. Please try again.");
      setSentTo(value("email"));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your request could not be sent. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return <>
    <div className={`${styles.veil} ${open ? styles.veilOn : ""}`} onClick={onClose} />
    <section ref={panel} hidden={!openAtFirst} className={`${styles.panel} ${styles.light}`} role="dialog" aria-modal="true" aria-label="Book a shoot" tabIndex={-1}>
      <button type="button" className={styles.close} onClick={onClose}>Close</button>
      <div ref={scroller} className={styles.panelScroll}>
        <div className={styles.booking}>
          {sentTo
            ? <div ref={done} className={styles.done} tabIndex={-1}>
              <div className={styles.doneCamera}><Camera sizes="260px" shutter="opens" /></div>
              <h2>Request sent</h2>
              <p>{title}. {when}.</p>
              <p>{brandName} will reply to {sentTo} to agree the details. Nothing is booked or charged until then.</p>
              <button type="button" className={styles.button} onClick={() => { setSentTo(""); setIdea(""); setDate(""); }}>Send another</button>
            </div>
            : <form className={styles.form} onSubmit={submit} noValidate>
              <h2>Book a shoot</h2>
              <p>Pick {packages.length ? "a session and a day" : "a day"}. {brandName} replies before anything is charged.</p>
              {packages.length > 0 && <fieldset>
                <legend>What are we shooting?</legend>
                <div className={styles.kinds}>{packages.map((item) => <label key={item.id} className={styles.option}>
                  <input type="radio" name="package" value={item.id} checked={item.id === packageId} onChange={() => setPackageId(item.id)} />
                  <span><b>{item.title}</b>{item.duration}<b>{formatPrice(item.priceCents, item.currency)}</b></span>
                </label>)}</div>
              </fieldset>}
              <fieldset>
                <legend>When would you like it?</legend>
                <DayPicker first={addDays(today, 1)} unavailable={site.unavailableDays} value={date} onChange={setDate} />
                <div className={styles.times} role="group" aria-label="Time of day">{BOOKING_TIMES.map((option) => <label key={option} className={styles.option}>
                  <input type="radio" name="time" value={option} checked={option === time} onChange={() => setTime(option)} />
                  <span>{option}</span>
                </label>)}</div>
              </fieldset>
              <fieldset>
                <legend>About you</legend>
                <div className={styles.two}>
                  <label className={styles.field}>Name<input name="name" autoComplete="name" maxLength={120} /></label>
                  <label className={styles.field}>Email<input name="email" type="email" autoComplete="email" maxLength={254} /></label>
                </div>
                <label className={styles.field}>What do you have in mind?<textarea name="idea" rows={4} maxLength={1500} value={idea} onChange={(event) => setIdea(event.target.value)} /></label>
                <div className={styles.two}>
                  <label className={styles.field}>Where (optional)<input name="location" maxLength={240} /></label>
                  <label className={styles.field}>Link to pictures you like (optional)<input name="reference" type="url" inputMode="url" maxLength={500} /></label>
                </div>
              </fieldset>
              <div hidden><input name="leave-empty" tabIndex={-1} autoComplete="off" aria-hidden="true" /></div>
              <p className={styles.error} role="alert">{error}</p>
              <button className={styles.button} disabled={sending}>{sending ? "Sending" : "Send request"}</button>
            </form>}
          <aside className={styles.side}><div>
            {picture}
            <div className={styles.summary} aria-live="polite"><p key={title}>{title}</p><p key={when + price}>{when}{price && `. ${price}`}</p></div>
          </div></aside>
        </div>
      </div>
    </section>
  </>;
}
