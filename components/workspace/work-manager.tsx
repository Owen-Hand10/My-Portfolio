"use client";

import Image from "next/image";
import { createBrowserClient } from "@supabase/ssr";
import { useRef, useState, type FormEvent } from "react";
import { preparePicture, titleFromFile } from "@/components/workspace/prepare-picture";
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

const BUCKET = "studio-public-assets";

export function WorkManager({ studioId, pictures, categories }: { studioId: string; pictures: WorkPicture[]; categories: string[] }) {
  const { busy, message, setMessage, save } = useSave();
  const [progress, setProgress] = useState("");
  const [dragging, setDragging] = useState(false);
  const [editing, setEditing] = useState<WorkPicture | null>(null);
  const [confirming, setConfirming] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const ids = pictures.map((picture) => picture.id);

  async function addPicture(file: File) {
    const { blob, width, height } = await preparePicture(file);
    const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const path = `${studioId}/portfolio/${crypto.randomUUID()}.jpg`;
    const upload = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
    if (upload.error) throw new Error(`${file.name} could not be uploaded. Please try again.`);
    try {
      await send("/api/admin/portfolio", "POST", { studioId, path, width, height, title: titleFromFile(file.name), featured: pictures.length < 6 });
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
          await addPicture(file);
        } catch (reason) {
          failed.push(reason instanceof Error ? reason.message : `${file.name} could not be added.`);
        }
      }
      setProgress("");
    }, "");
    const added = files.length - failed.length;
    const summary = added ? `${added === 1 ? "Picture" : `${added} pictures`} added. Press Edit to name ${added === 1 ? "it" : "them"}.` : "";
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
      onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => { event.preventDefault(); setDragging(false); void addPictures([...event.dataTransfer.files].filter((file) => file.type.startsWith("image/"))); }}
    >
      <input className={styles.fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={(event) => { void addPictures([...event.target.files ?? []]); event.target.value = ""; }} />
      <b>{progress || "Drop pictures here, or choose files"}</b>
      <span>JPG, PNG or WebP. They are resized for the web, and location details are removed.</span>
    </label>
    <p className={`${styles.status} ${message.failed ? styles.error : ""}`} role="status">{message.text}</p>

    <div className={styles.pictures}>{pictures.map((picture, index) => <article key={picture.id} className={styles.card}>
      <Image src={picture.url} alt={picture.altText || picture.title} width={picture.width} height={picture.height} sizes="(max-width: 600px) 100vw, 340px" />
      <div className={styles.cardBody}>
        <b>{picture.title}</b>
        <span>{[picture.category, picture.visible ? picture.featured && "In the opening" : "Hidden"].filter(Boolean).join(", ") || "No type yet"}</span>
        <div className={styles.actions}>
          <button type="button" className={styles.quietButton} onClick={() => edit(picture)}>Edit</button>
          <button type="button" className={`${styles.quietButton} ${styles.square}`} aria-label={`Move ${picture.title} earlier`} disabled={busy || index === 0} onClick={() => save(() => send("/api/admin/portfolio", "PUT", { studioId, ids: moved(ids, picture.id, -1) }), "Order saved.")}>←</button>
          <button type="button" className={`${styles.quietButton} ${styles.square}`} aria-label={`Move ${picture.title} later`} disabled={busy || index === pictures.length - 1} onClick={() => save(() => send("/api/admin/portfolio", "PUT", { studioId, ids: moved(ids, picture.id, 1) }), "Order saved.")}>→</button>
        </div>
      </div>
    </article>)}</div>

    <dialog ref={dialog} className={styles.dialog} aria-labelledby="edit-picture">
      {editing && <form key={editing.id} onSubmit={submit}>
        <h2 id="edit-picture">Edit picture</h2>
        <label className={styles.field}>Name<input name="title" required maxLength={120} defaultValue={editing.title} /></label>
        <label className={styles.field}>Type<input name="category" maxLength={40} defaultValue={editing.category} list="picture-types" placeholder="Portraits, music, places" /><small>Visitors can filter your work by type.</small></label>
        <datalist id="picture-types">{categories.map((name) => <option key={name} value={name} />)}</datalist>
        <label className={styles.field}>Caption<textarea name="description" rows={3} maxLength={1000} defaultValue={editing.description} /><small>The first sentence shows under the picture. The rest shows when it is opened.</small></label>
        <label className={styles.field}>Describe the picture<input name="altText" maxLength={300} defaultValue={editing.altText} /><small>Read aloud to visitors who can’t see it.</small></label>
        <label className={styles.check}><input type="checkbox" name="featured" defaultChecked={editing.featured} /><span>Use in the opening. The first wide one fills the lens on computers, the first tall one on phones, and three more drift past.</span></label>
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
