"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useRef, useState, type DragEvent, type FormEvent, type MouseEvent } from "react";
import { Photo } from "@/components/studio/photo";
import { preparePicture, titleFromFile } from "@/components/workspace/prepare-picture";
import { UNTITLED } from "@/lib/picture";
import { moved, send, useSave } from "@/components/workspace/use-save";
import styles from "./workspace.module.css";

export type WorkPicture = {
  id: string;
  title: string;
  description: string;
  altText: string;
  category: string;
  featured: boolean;
  visible: boolean;
  url: string;
  width: number;
  height: number;
};

/** The one inside the camera and the three that drift past. */
const OPENING_PICTURES = 4;
const BUCKET = "studio-public-assets";

export function WorkManager({ studioId, pictures, categories }: { studioId: string; pictures: WorkPicture[]; categories: string[] }) {
  const { busy, message, setMessage, save } = useSave();
  const [progress, setProgress] = useState("");
  const [dragging, setDragging] = useState(false);
  const [editing, setEditing] = useState<WorkPicture | null>(null);
  const [confirming, setConfirming] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const ids = pictures.map((picture) => picture.id);
  const [picked, setPicked] = useState<string[]>([]);
  const [lastPicked, setLastPicked] = useState("");
  const [sureToDelete, setSureToDelete] = useState(false);
  const [dragged, setDragged] = useState<string[]>([]);
  const [dropBefore, setDropBefore] = useState<number | null>(null);
  // Pictures deleted elsewhere never stay picked.
  const chosen = ids.filter((id) => picked.includes(id));
  const type = useRef<HTMLInputElement>(null);

  function pick(event: MouseEvent<HTMLInputElement>, id: string) {
    const on = event.currentTarget.checked;
    const range = event.shiftKey && lastPicked ? ids.slice(Math.min(ids.indexOf(id), ids.indexOf(lastPicked)), Math.max(ids.indexOf(id), ids.indexOf(lastPicked)) + 1) : [id];
    setPicked(on ? [...new Set([...chosen, ...range])] : chosen.filter((entry) => !range.includes(entry)));
    setLastPicked(id);
    setSureToDelete(false);
  }

  function changeChosen(changes: Record<string, unknown>, done: string) {
    return save(() => send("/api/admin/portfolio", "PATCH", { studioId, ids: chosen, ...changes }), `${chosen.length} ${chosen.length === 1 ? "picture" : "pictures"} ${done}`);
  }

  function saveOrder(next: string[]) {
    return save(() => send("/api/admin/portfolio", "PUT", { studioId, ids: next }), "Order saved.");
  }

  function dragOver(event: DragEvent<HTMLElement>, index: number) {
    if (!dragged.length) return;
    event.preventDefault();
    const box = event.currentTarget.getBoundingClientRect();
    setDropBefore(event.clientX > box.left + box.width / 2 ? index + 1 : index);
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    const at = dropBefore;
    setDragged([]);
    setDropBefore(null);
    if (at === null || !dragged.length) return;
    const stays = (id: string) => !dragged.includes(id);
    void saveOrder([...ids.slice(0, at).filter(stays), ...dragged, ...ids.slice(at).filter(stays)]);
  }

  function rename(picture: WorkPicture, value: string) {
    const title = value.trim() || UNTITLED;
    if (title !== picture.title) void save(() => send("/api/admin/portfolio", "PATCH", { studioId, ids: [picture.id], title }), "Name saved.");
  }

  async function addPicture(file: File, position: number) {
    const { blob, width, height } = await preparePicture(file);
    const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const path = `${studioId}/portfolio/${crypto.randomUUID()}.jpg`;
    const upload = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
    if (upload.error) throw new Error(`${file.name} could not be uploaded. Please try again.`);
    try {
      await send("/api/admin/portfolio", "POST", { studioId, path, width, height, title: titleFromFile(file.name), featured: position < OPENING_PICTURES });
    } catch (reason) {
      await supabase.storage.from(BUCKET).remove([path]);
      throw reason;
    }
  }

  async function addPictures(files: File[]) {
    if (!files.length || busy) return;
    const failed: string[] = [];
    await save(async () => {
      for (const [index, file] of files.entries()) {
        setProgress(files.length > 1 ? `Adding ${index + 1} of ${files.length}` : "Adding your picture");
        try {
          await addPicture(file, pictures.length + index);
        } catch (reason) {
          failed.push(reason instanceof Error ? reason.message : `${file.name} could not be added.`);
        }
      }
      setProgress("");
    }, "");
    const added = files.length - failed.length;
    const summary = added ? `${added === 1 ? "Picture" : `${added} pictures`} added. Type under a picture to name it.` : "";
    setMessage({ text: [summary, ...failed].filter(Boolean).join(" "), failed: failed.length > 0 });
  }

  function edit(picture: WorkPicture) {
    setEditing(picture);
    setConfirming(false);
    requestAnimationFrame(() => dialog.current?.showModal());
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const data = new FormData(event.currentTarget);
    const saved = await save(() => send(`/api/admin/portfolio/${editing.id}`, "PATCH", {
      title: data.get("title"),
      category: data.get("category"),
      description: data.get("description"),
      altText: data.get("altText"),
      featured: data.has("featured"),
      visible: data.has("visible"),
    }), "Picture saved.");
    if (saved) dialog.current?.close();
  }

  return <>
    <label
      className={`${styles.drop} ${dragging ? styles.dropActive : ""}`}
      onDragOver={(event) => { event.preventDefault(); if (!dragged.length) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => { event.preventDefault(); setDragging(false); void addPictures([...event.dataTransfer.files].filter((file) => file.type.startsWith("image/"))); }}
    >
      <input className={styles.fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={(event) => { void addPictures([...event.target.files ?? []]); event.target.value = ""; }} />
      <b>{progress || "Drop pictures here, or choose files"}</b>
      <span>JPG, PNG or WebP. They are resized for the web, and location details are removed.</span>
    </label>
    <p className={`${styles.status} ${message.failed ? styles.error : ""}`} role="status">{message.text}</p>

    {pictures.length > 0 && <div className={styles.pickRow}>
      <p>Drag pictures into the order you want. Tick several to change them together.</p>
      <button type="button" className={styles.quietButton} onClick={() => setPicked(chosen.length === ids.length ? [] : ids)}>{chosen.length === ids.length ? "Clear all" : "Select all"}</button>
    </div>}
    <div className={styles.pictures} onDrop={drop}>{pictures.map((picture, index) => <article
      key={picture.id}
      className={`${styles.card} ${chosen.includes(picture.id) ? styles.cardPicked : ""} ${dragged.includes(picture.id) ? styles.cardDragged : ""} ${dropBefore === index ? styles.dropBefore : dropBefore === index + 1 && index === pictures.length - 1 ? styles.dropAfter : ""}`}
      onDragOver={(event) => dragOver(event, index)}
    >
      <label className={styles.pick}><input type="checkbox" checked={chosen.includes(picture.id)} onClick={(event) => pick(event, picture.id)} onChange={() => {}} aria-label={`Select picture ${index + 1}, ${picture.title}`} /></label>
      <Photo
        item={{ imageUrl: picture.url, altText: picture.altText || picture.title, width: picture.width, height: picture.height }}
        sizes="(max-width: 600px) 50vw, 260px"
        loading="lazy"
        draggable={!busy}
        onDragStart={(event) => { event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", picture.id); setDragged(chosen.includes(picture.id) ? chosen : [picture.id]); }}
        onDragEnd={() => { setDragged([]); setDropBefore(null); }}
      />
      <div className={styles.cardBody}>
        <input key={picture.title} className={styles.name} defaultValue={picture.title === UNTITLED ? "" : picture.title} placeholder="Add a name" maxLength={120} aria-label={`Name of picture ${index + 1}`} onBlur={(event) => rename(picture, event.currentTarget.value)} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />
        <span>{[picture.category, picture.visible ? picture.featured && "Can open the site" : "Hidden"].filter(Boolean).join(", ") || "No type yet"}</span>
        <div className={styles.actions}>
          <button type="button" className={styles.quietButton} onClick={() => edit(picture)}>Edit</button>
          <button type="button" className={`${styles.quietButton} ${styles.square}`} aria-label={`Move ${picture.title} earlier`} disabled={busy || index === 0} onClick={() => saveOrder(moved(ids, picture.id, -1))}>←</button>
          <button type="button" className={`${styles.quietButton} ${styles.square}`} aria-label={`Move ${picture.title} later`} disabled={busy || index === pictures.length - 1} onClick={() => saveOrder(moved(ids, picture.id, 1))}>→</button>
        </div>
      </div>
    </article>)}</div>

    {chosen.length > 0 && <div className={styles.pickBar} role="region" aria-label="Change the selected pictures">
      <b>{chosen.length} selected</b>
      <form onSubmit={(event) => { event.preventDefault(); void changeChosen({ category: type.current?.value ?? "" }, "changed."); }}>
        <input ref={type} aria-label="Type for the selected pictures" placeholder="Type, such as Seniors" maxLength={40} list="picture-types" />
        <button className={styles.button} disabled={busy}>Set type</button>
      </form>
      <button type="button" className={styles.quietButton} disabled={busy} onClick={() => changeChosen({ featured: true }, "can open the site.")}>Use in opening</button>
      <button type="button" className={styles.quietButton} disabled={busy} onClick={() => changeChosen({ featured: false }, "taken out of the opening.")}>Not in opening</button>
      <button type="button" className={styles.quietButton} disabled={busy} onClick={() => changeChosen({ visible: true }, "on the site.")}>Show</button>
      <button type="button" className={styles.quietButton} disabled={busy} onClick={() => changeChosen({ visible: false }, "hidden.")}>Hide</button>
      <button type="button" className={styles.quietButton} disabled={busy} onClick={() => saveOrder([...chosen, ...ids.filter((id) => !chosen.includes(id))])}>Move to top</button>
      <button type="button" className={`${styles.quietButton} ${styles.danger}`} disabled={busy} onClick={async () => {
        if (!sureToDelete) return setSureToDelete(true);
        if (await save(() => send(`/api/admin/portfolio?studioId=${studioId}&ids=${chosen.join(",")}`, "DELETE"), "Pictures deleted.")) { setPicked([]); setSureToDelete(false); }
      }}>{sureToDelete ? `Delete ${chosen.length} for good` : "Delete"}</button>
      <button type="button" className={styles.quietButton} onClick={() => { setPicked([]); setSureToDelete(false); }}>Done</button>
    </div>}
    <datalist id="picture-types">{categories.map((name) => <option key={name} value={name} />)}</datalist>

    <dialog ref={dialog} className={styles.dialog} aria-labelledby="edit-picture">
      {editing && <form key={editing.id} onSubmit={submit}>
        <h2 id="edit-picture">Edit picture</h2>
        <label className={styles.field}>Name<input name="title" required maxLength={120} defaultValue={editing.title} /></label>
        <label className={styles.field}>Type<input name="category" maxLength={40} defaultValue={editing.category} list="picture-types" placeholder="Portraits, music, places" /><small>Visitors can filter your work by type.</small></label>
        <label className={styles.field}>Caption<textarea name="description" rows={3} maxLength={1000} defaultValue={editing.description} /><small>The first sentence shows under the picture. The rest shows when it is opened.</small></label>
        <label className={styles.field}>Describe the picture<input name="altText" maxLength={300} defaultValue={editing.altText} /><small>Read aloud to visitors who can’t see it.</small></label>
        <label className={styles.check}><input type="checkbox" name="featured" defaultChecked={editing.featured} /><span>Use in the opening. The first three drift past. Choose the one inside the camera on the Website page.</span></label>
        <label className={styles.check}><input type="checkbox" name="visible" defaultChecked={editing.visible} /><span>Show on the site</span></label>
        {message.failed && <p className={styles.error} role="alert">{message.text}</p>}
        <div className={styles.dialogEnd}>
          <button className={styles.button} disabled={busy}>{busy ? "Saving" : "Save"}</button>
          <button type="button" className={styles.quietButton} onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="button" className={`${styles.quietButton} ${styles.danger}`} disabled={busy} onClick={async () => {
            if (!confirming) return setConfirming(true);
            if (await save(() => send(`/api/admin/portfolio/${editing.id}`, "DELETE"), "Picture deleted.")) dialog.current?.close();
          }}>{confirming ? "Delete for good" : "Delete"}</button>
        </div>
      </form>}
    </dialog>
  </>;
}
