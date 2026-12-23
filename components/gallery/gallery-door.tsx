import type { CSSProperties, FormEvent } from "react";
import { Camera } from "@/components/studio/camera";
import type { Door } from "@/components/gallery/client-gallery";
import type { GalleryStudio } from "@/lib/gallery-studio";
import { textWidth } from "@/lib/style";
import site from "@/components/studio/site.module.css";
import styles from "./gallery.module.css";

/** What a client sees before the gallery opens. It names the studio, never the gallery. */
export function GalleryDoor({ door, studio, busy, error, onOpen }: {
  door: Door;
  studio: GalleryStudio | null;
  busy: boolean;
  error: string;
  onOpen: (password: string) => void;
}) {
  const name = studio?.brandName ?? "Stillside";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onOpen(String(new FormData(event.currentTarget).get("password") ?? ""));
  }

  return (
    <div className={styles.door}>
      <div className={styles.front}>
        <p className={`${site.big} ${styles.studio}`} style={{ "--name-width": textWidth(name).toFixed(2) } as CSSProperties}>{name}</p>
        <div className={styles.camera}>
          <Camera sizes="(max-width: 820px) 70vw, 56vw" eager shutter="opens" />
          <span data-lens className={styles.lens} />
        </div>
      </div>
      <main className={styles.panel}>
        {door === "missing" ? <>
          <h1>Nothing here.</h1>
          <p>This link may be old or incomplete. Ask whoever sent it for a new one.</p>
        </> : door === "locked" ? <>
          <h1>Your pictures are ready.</h1>
          <p>Enter the password {studio?.brandName ?? "your photographer"} gave you.</p>
          <form className={error ? styles.refused : undefined} onSubmit={submit}>
            <label className={site.field}>Password
              <input name="password" type="password" required maxLength={200} autoComplete="current-password" aria-invalid={Boolean(error)} aria-describedby="door-error" />
            </label>
            <p id="door-error" role="alert" className={site.error}>{error}</p>
            <button className={site.button} disabled={busy}>{busy ? "Opening" : "Open gallery"}</button>
          </form>
        </> : <>
          <h1>Your pictures are ready.</h1>
          {error
            ? <><p role="alert" className={site.error}>{error}</p><button type="button" className={site.button} disabled={busy} onClick={() => onOpen("")}>Try again</button></>
            : <p role="status">Opening the gallery.</p>}
        </>}
      </main>
    </div>
  );
}
