"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { send } from "@/components/workspace/use-save";
import { formatDay } from "@/lib/dates";
import { MAX_CARDS, type CardLine, type PlanningCard } from "@/lib/planning";
import styles from "./board.module.css";
import workspace from "./workspace.module.css";

export type PlanningRequest = {
  id: string;
  name: string;
  email: string;
  session: string;
  date: string;
  time: string;
  place: string;
  idea: string;
  reference: string;
  status: "pending" | "confirmed" | "completed";
};
export type BoardPicture = { id: string; title: string; url: string; width: number; height: number };

const SAVE_DELAY = 700;
const NUDGE = 16;
const MIN_HEIGHT = 780;
const statusLabel = { pending: "Waiting for you", confirmed: "Confirmed", completed: "Finished" };
const when = (request: PlanningRequest) => `${formatDay(request.date)}, ${request.time.toLowerCase()}`;

export function PlanningBoard({ requests: initialRequests, boards: initialBoards, pictures, selectedId }: {
  requests: PlanningRequest[];
  boards: Record<string, PlanningCard[]>;
  pictures: BoardPicture[];
  selectedId: string;
}) {
  const [requests, setRequests] = useState(initialRequests);
  const [boards, setBoards] = useState(initialBoards);
  const [selected, setSelected] = useState(selectedId);
  const [message, setMessage] = useState<ReactNode>("Only your team sees this page. Move a card by its dots, or select the dots and use the arrow keys.");
  const [confirming, setConfirming] = useState(false);
  const [dragging, setDragging] = useState("");
  const chooser = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const lines = useRef<SVGSVGElement>(null);
  const unsaved = useRef(new Map<string, PlanningCard[]>());
  const timer = useRef(0);
  const saving = useRef(Promise.resolve());

  const request = requests.find((item) => item.id === selected) ?? requests[0];
  const cards = boards[request.id];

  /** Sends every changed board, one after another, so an older version can never land on top of a newer one. */
  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    saving.current = saving.current.then(async () => {
      for (const [id, next] of [...unsaved.current]) {
        try {
          await send(`/api/admin/planning/${id}`, "PUT", { cards: next });
          if (unsaved.current.get(id) === next) unsaved.current.delete(id);
          setMessage("Saved.");
        } catch (reason) {
          setMessage(`Not saved. ${reason instanceof Error ? reason.message : "Please try again."}`);
        }
      }
    });
  }, []);

  useEffect(() => {
    const waiting = unsaved.current;
    const onLeave = (event: BeforeUnloadEvent) => { if (waiting.size) { flush(); event.preventDefault(); } };
    window.addEventListener("beforeunload", onLeave);
    return () => {
      window.removeEventListener("beforeunload", onLeave);
      if (waiting.size) flush();
    };
  }, [flush]);

  function change(next: PlanningCard[]) {
    setBoards((current) => ({ ...current, [request.id]: next }));
    unsaved.current.set(request.id, next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, SAVE_DELAY);
  }
  const update = (id: string, fields: Partial<PlanningCard>) => change(cards.map((card) => card.id === id ? { ...card, ...fields } : card));

  const drawLines = useCallback(() => {
    const board = canvas.current;
    if (!board || !lines.current) return;
    const center = (id: string) => {
      const element = board.querySelector<HTMLElement>(`[data-card="${id}"]`);
      return element && [element.offsetLeft + element.offsetWidth / 2, element.offsetTop + element.offsetHeight / 2];
    };
    const paths = cards.flatMap((card) => {
      const start = card.from && center(card.from);
      const end = center(card.id);
      if (!start || !end) return [];
      const middle = (start[0] + end[0]) / 2;
      return [`M${start[0]} ${start[1]}C${middle} ${start[1]} ${middle} ${end[1]} ${end[0]} ${end[1]}`];
    });
    lines.current.firstElementChild!.setAttribute("d", paths.join(""));
    const lowest = Math.max(...[...board.querySelectorAll<HTMLElement>("[data-card]")].map((element) => element.offsetTop + element.offsetHeight));
    board.style.height = `${Math.max(MIN_HEIGHT, lowest + 60)}px`;
  }, [cards]);

  useLayoutEffect(() => {
    drawLines();
    const observer = new ResizeObserver(drawLines);
    canvas.current?.querySelectorAll("[data-card]").forEach((element) => observer.observe(element));
    if (canvas.current) observer.observe(canvas.current);
    return () => observer.disconnect();
  }, [drawLines]);

  /** Positions are kept as a share of the board's width, so a board looks the same on any computer. */
  function place(card: PlanningCard, left: number, top: number) {
    const x = Math.min(100 - card.w, Math.max(0, (left / canvas.current!.clientWidth) * 100));
    update(card.id, { x: Math.round(x * 100) / 100, y: Math.max(0, Math.round(top)) });
  }

  function drag(event: PointerEvent<HTMLDivElement>, card: PlanningCard) {
    if (event.button || !window.matchMedia("(min-width: 821px)").matches || (event.target as HTMLElement).closest("[data-remove]")) return;
    const grip = event.currentTarget;
    const element = grip.closest<HTMLElement>("[data-card]")!;
    const offset = { x: event.clientX - element.offsetLeft, y: event.clientY - element.offsetTop };
    grip.setPointerCapture(event.pointerId);
    setDragging(card.id);
    let latest = { x: element.offsetLeft, y: element.offsetTop };
    const move = (moveEvent: globalThis.PointerEvent) => {
      const width = canvas.current!.clientWidth;
      latest = {
        x: Math.min(width - element.offsetWidth, Math.max(0, moveEvent.clientX - offset.x)),
        y: Math.max(0, moveEvent.clientY - offset.y),
      };
      element.style.left = `${latest.x}px`;
      element.style.top = `${latest.y}px`;
      drawLines();
    };
    const end = () => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", end);
      grip.removeEventListener("pointercancel", end);
      setDragging("");
      const width = canvas.current!.clientWidth;
      element.style.left = `${(latest.x / width) * 100}%`;
      place(card, latest.x, latest.y);
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", end);
    grip.addEventListener("pointercancel", end);
  }

  function nudge(event: KeyboardEvent<HTMLButtonElement>, card: PlanningCard) {
    const step = { ArrowLeft: [-NUDGE, 0], ArrowRight: [NUDGE, 0], ArrowUp: [0, -NUDGE], ArrowDown: [0, NUDGE] }[event.key];
    const element = event.currentTarget.closest<HTMLElement>("[data-card]");
    if (!step || !element) return;
    event.preventDefault();
    place(card, element.offsetLeft + step[0], element.offsetTop + step[1]);
  }

  function add(fields: Partial<PlanningCard> & Pick<PlanningCard, "kind">) {
    if (cards.length >= MAX_CARDS) return setMessage("This board is full. Remove a card to add another.");
    const id = crypto.randomUUID().slice(0, 8);
    // Land where the person is looking, a little apart from the last one.
    const visibleTop = Math.max(0, -canvas.current!.getBoundingClientRect().top);
    const shift = (cards.length % 5) * 28;
    change([...cards, { id, x: 34 + (shift / 28) * 3, y: Math.round(visibleTop + 90 + shift), w: 25, title: "", text: "", ...fields }]);
    requestAnimationFrame(() => canvas.current?.querySelector<HTMLElement>(`[data-card="${id}"] :is(input, textarea)`)?.focus());
  }

  async function confirmDate() {
    setConfirming(true);
    try {
      const { emailed } = await send<{ emailed: boolean }>(`/api/admin/bookings/${request.id}`, "PATCH", { status: "confirmed" });
      setRequests((current) => current.map((item) => item.id === request.id ? { ...item, status: "confirmed" } : item));
      if (emailed) return setMessage(`Marked as confirmed for ${when(request)}. ${request.name} has been told by email.`);
      const subject = encodeURIComponent(`Your ${request.session.toLowerCase()} on ${formatDay(request.date)}`);
      setMessage(<>Marked as confirmed for {when(request)}. No email went out, so <a href={`mailto:${encodeURIComponent(request.email)}?subject=${subject}`}>write to {request.name}</a> to let them know.</>);
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "That didn't save. Please try again.");
    } finally {
      setConfirming(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(asText(request, cards, pictures));
      setMessage("Copied as text. Open your Milanote board and paste.");
    } catch {
      setMessage("Your browser blocked copying here.");
    }
  }

  function setLine(card: PlanningCard, index: number, fields: Partial<CardLine>) {
    update(card.id, { lines: (card.lines ?? []).map((line, at) => at === index ? { ...line, ...fields } : line) });
  }

  function content(card: PlanningCard) {
    if (card.kind === "request") return <>
      <h2>{request.name}</h2>
      <p>{request.session}<br />{when(request)}<br />{request.place}</p>
      {request.idea && <p>{request.idea}</p>}
      <p><a href={`mailto:${encodeURIComponent(request.email)}`}>{request.email}</a></p>
      {request.reference && <p><a href={request.reference} target="_blank" rel="noopener noreferrer nofollow">Pictures they like</a></p>}
    </>;
    if (card.kind === "picture") {
      const picture = pictures.find((item) => item.id === card.pictureId);
      return <>
        {picture ? <Image src={picture.url} alt={picture.title} width={picture.width} height={picture.height} sizes="40vw" onLoad={drawLines} /> : <p style={{ padding: "44px 16px 0" }}>This picture was deleted.</p>}
        <textarea aria-label="What to take from this picture" rows={1} maxLength={2000} placeholder="What do you like about it?" value={card.text} onChange={(event) => update(card.id, { text: event.target.value })} />
      </>;
    }
    return <>
      <input className={styles.cardTitle} aria-label="Card title" maxLength={120} placeholder="Title" value={card.title} onChange={(event) => update(card.id, { title: event.target.value })} />
      {card.kind === "note" && <textarea aria-label="Note" rows={2} maxLength={2000} placeholder="Write here" value={card.text} onChange={(event) => update(card.id, { text: event.target.value })} />}
      {card.lines?.map((line, index) => <div key={index} className={styles.line}>
        {card.kind === "list"
          ? <input type="checkbox" aria-label={`Done: ${line.text || `line ${index + 1}`}`} checked={Boolean(line.done)} onChange={(event) => setLine(card, index, { done: event.target.checked })} />
          : <input className={styles.time} aria-label={`Time for line ${index + 1}`} maxLength={12} placeholder="0:00" value={line.time ?? ""} onChange={(event) => setLine(card, index, { time: event.target.value })} />}
        <input className={line.done ? styles.doneLine : ""} aria-label={`Line ${index + 1}`} maxLength={200} placeholder="Add a line" value={line.text} onChange={(event) => setLine(card, index, { text: event.target.value })} />
      </div>)}
      {card.lines && card.lines.length < 40 && <button type="button" className={styles.addLine} onClick={(event) => {
        const box = event.currentTarget.parentElement!;
        update(card.id, { lines: [...card.lines!, card.kind === "plan" ? { time: "", text: "" } : { text: "" }] });
        requestAnimationFrame(() => box.querySelector<HTMLElement>(`.${styles.line}:last-of-type input:last-child`)?.focus());
      }}>Add a line</button>}
    </>;
  }

  return <>
    <div className={styles.bar}>
      <h1>{request.name}</h1>
      <button type="button" className={workspace.quietButton} onClick={() => add({ kind: "note" })}>Add note</button>
      {pictures.length > 0 && <button type="button" className={workspace.quietButton} onClick={() => chooser.current?.showModal()}>Add picture</button>}
      <button type="button" className={workspace.quietButton} onClick={() => add({ kind: "list", lines: [{ text: "" }] })}>Add list</button>
      <button type="button" className={workspace.quietButton} onClick={copy}>Copy for Milanote</button>
      <button type="button" className={workspace.button} disabled={request.status !== "pending" || confirming} onClick={confirmDate}>{request.status === "pending" ? "Confirm date" : "Date confirmed"}</button>
    </div>
    <p className={styles.message} role="status">{message}</p>
    <div className={styles.desk}>
      <aside className={styles.tray}>
        <h2>Requests from your site</h2>
        {requests.map((item) => <button key={item.id} type="button" className={styles.request} aria-pressed={item.id === request.id} onClick={() => { flush(); setSelected(item.id); }}>
          <b>{item.name}</b><span>{item.session}</span><span>{when(item)}</span><span>{statusLabel[item.status]}</span>
        </button>)}
      </aside>
      <div ref={canvas} key={request.id} className={styles.canvas} style={{ height: MIN_HEIGHT }}>
        <svg ref={lines} className={styles.lines} aria-hidden="true"><path fill="none" stroke="#ffe94a" strokeWidth="3" /></svg>
        {cards.map((card) => <section key={card.id} data-card={card.id} aria-label={card.kind === "request" ? "Request" : card.title || card.kind}
          className={`${styles.card} ${{ request: styles.requestCard, note: styles.noteCard, picture: styles.pictureCard, list: "", plan: "" }[card.kind]} ${dragging === card.id ? styles.dragging : ""}`}
          style={{ left: `${card.x}%`, top: card.y, width: `${card.w}%` }}>
          <div className={styles.grip} onPointerDown={(event) => drag(event, card)}>
            <button type="button" aria-label="Move this card with the arrow keys" onKeyDown={(event) => nudge(event, card)}>⠿</button>
            {card.kind !== "request" && <button type="button" data-remove aria-label="Remove this card" onClick={() => change(cards.filter((other) => other.id !== card.id))}>×</button>}
          </div>
          {content(card)}
        </section>)}
      </div>
    </div>

    <dialog ref={chooser} className={workspace.dialog} aria-labelledby="choose-picture">
      <h2 id="choose-picture">Add a picture</h2>
      <div className={styles.chooser}>{pictures.map((picture) => <button key={picture.id} type="button" aria-label={`Add ${picture.title}`} onClick={() => { chooser.current?.close(); add({ kind: "picture", pictureId: picture.id, w: 26 }); }}>
        <Image src={picture.url} alt="" width={picture.width} height={picture.height} sizes="200px" />
      </button>)}</div>
      <div className={workspace.dialogEnd}><button type="button" className={workspace.quietButton} onClick={() => chooser.current?.close()}>Cancel</button></div>
    </dialog>
  </>;
}

function asText(request: PlanningRequest, cards: PlanningCard[], pictures: BoardPicture[]) {
  const blocks = cards.map((card) => {
    if (card.kind === "request") return [request.name, `${request.session}, ${when(request)}`, request.place, request.email, "", request.idea, request.reference];
    if (card.kind === "picture") {
      const picture = pictures.find((item) => item.id === card.pictureId);
      return picture ? [`Picture: ${picture.title}`, picture.url, card.text] : [];
    }
    const rows = (card.lines ?? []).filter((line) => line.text.trim()).map((line) => card.kind === "plan" ? `${line.time ? `${line.time}  ` : ""}${line.text}` : `${line.done ? "[done] " : "- "}${line.text}`);
    return card.text || rows.length ? [card.title, card.text, ...rows] : [];
  });
  return blocks.map((block) => block.filter(Boolean).join("\n")).filter(Boolean).join("\n\n");
}
