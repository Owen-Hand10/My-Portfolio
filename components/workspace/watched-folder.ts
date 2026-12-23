import { useCallback, useEffect, useRef, useState } from "react";

/** The parts of the File System Access API that TypeScript doesn't describe yet. Chrome and Edge have it; Safari and Firefox don't. */
type Folder = FileSystemDirectoryHandle & {
  values(): AsyncIterable<FileSystemDirectoryHandle | FileSystemFileHandle>;
  queryPermission(options: { mode: "read" }): Promise<PermissionState>;
  requestPermission(options: { mode: "read" }): Promise<PermissionState>;
};
type FolderPicker = (options: { id: string; mode: "read"; startIn: "pictures" }) => Promise<Folder>;

export type FolderPhoto = { key: string; file: File; thumbnail: string };
export type FolderState = "checking" | "unsupported" | "none" | "paused" | "watching" | "missing";

const LOOK_EVERY = 2500;
/** Lightroom can put a group of exported photos in a folder of its own. */
const DEEPEST = 2;
const NEWEST = 200;
const THUMBNAIL_WIDTH = 520;
const PHOTO = /\.(jpe?g|png|webp)$/i;
const OTHER_PHOTO = /\.(tiff?|dng|avif|jxl|heic|psd|cr[23]|nef|arw|raf)$/i;

/* A small store in this browser. It keeps the chosen folder and which photos were already added. */
function store<T>(mode: IDBTransactionMode, action: (items: IDBObjectStore) => IDBRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open("stillside-lightroom", 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore("items");
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const database = opening.result;
      const transaction = database.transaction("items", mode);
      const request = action(transaction.objectStore("items"));
      transaction.oncomplete = () => { database.close(); resolve(request.result as T); };
      transaction.onerror = () => { database.close(); reject(transaction.error); };
    };
  });
}
export const remembered = <T>(key: string) => store<T | undefined>("readonly", (items) => items.get(key));
export const remember = (key: string, value: unknown) => store<void>("readwrite", (items) => items.put(value, key));

async function thumbnailOf(file: File) {
  const picture = await createImageBitmap(file, { imageOrientation: "from-image", resizeWidth: THUMBNAIL_WIDTH, resizeQuality: "medium" });
  const canvas = document.createElement("canvas");
  canvas.width = picture.width;
  canvas.height = picture.height;
  canvas.getContext("2d")?.drawImage(picture, 0, 0);
  picture.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new Error("No thumbnail");
  return URL.createObjectURL(blob);
}

async function list(folder: Folder, path = "", depth = 0): Promise<{ files: Array<{ path: string; file: File }>; skipped: number }> {
  const files: Array<{ path: string; file: File }> = [];
  let skipped = 0;
  for await (const entry of folder.values()) {
    if (entry.kind === "directory") {
      if (depth >= DEEPEST) continue;
      const inside = await list(entry as Folder, `${path}${entry.name}/`, depth + 1);
      files.push(...inside.files);
      skipped += inside.skipped;
    } else if (PHOTO.test(entry.name)) {
      // A file can disappear between being listed and being read.
      const file = await entry.getFile().catch(() => null);
      if (file) files.push({ path: path + entry.name, file });
    } else if (OTHER_PHOTO.test(entry.name)) skipped++;
  }
  return { files, skipped };
}

/** Follows one folder on the photographer's computer and shows its photos, newest first. It only ever reads. */
export function useWatchedFolder(studioId: string, onArrive: (keys: string[]) => void) {
  const [state, setState] = useState<FolderState>("checking");
  const [folder, setFolder] = useState<Folder | null>(null);
  const [photos, setPhotos] = useState<FolderPhoto[]>([]);
  const [skipped, setSkipped] = useState(0);
  const arrived = useRef(onArrive);
  useEffect(() => { arrived.current = onArrive; });

  useEffect(() => {
    let current = true;
    void (async () => {
      if (!("showDirectoryPicker" in window)) return "unsupported" as const;
      const saved = await remembered<Folder>(`folder:${studioId}`).catch(() => undefined);
      if (!saved) return "none" as const;
      const permission = await saved.queryPermission({ mode: "read" });
      if (current) setFolder(saved);
      return permission === "granted" ? "watching" as const : "paused" as const;
    })().then((next) => { if (current) setState(next); }, () => { if (current) setState("none"); });
    return () => { current = false; };
  }, [studioId]);

  useEffect(() => {
    if (state !== "watching" || !folder) return;
    let current = true;
    let timer = 0;
    let first = true;
    const shown = new Map<string, FolderPhoto>();
    const unreadable = new Set<string>();
    let sizes = new Map<string, number>();

    async function look() {
      try {
        const found = await list(folder!);
        const newest = found.files.sort((a, b) => b.file.lastModified - a.file.lastModified).slice(0, NEWEST)
          .map(({ path, file }) => ({ key: `${path}|${file.lastModified}|${file.size}`, path, file }));
        const keys = new Set(newest.map((item) => item.key));
        const fresh: string[] = [];
        let changed = false;
        for (const [key, photo] of shown) if (!keys.has(key)) { URL.revokeObjectURL(photo.thumbnail); shown.delete(key); changed = true; }
        const publish = () => { if (current) setPhotos(newest.flatMap((item) => shown.get(item.key) ?? [])); };
        for (const { key, path, file } of newest) {
          if (!current) return;
          // Lightroom may still be writing the file, so it has to look the same twice. Photos from before are finished.
          if (shown.has(key) || unreadable.has(key) || !file.size || (!first && sizes.get(path) !== file.size)) continue;
          try {
            shown.set(key, { key, file, thumbnail: await thumbnailOf(file) });
            fresh.push(key);
            changed = true;
            if (fresh.length % 6 === 0) publish();
          } catch {
            // On the first look a file can still be half written, so it gets another chance.
            if (!first) unreadable.add(key);
          }
        }
        sizes = new Map(newest.map((item) => [item.path, item.file.size]));
        if (!current) return;
        setSkipped(found.skipped);
        if (changed) publish();
        if (!first && fresh.length) arrived.current(fresh);
        first = false;
        timer = window.setTimeout(look, LOOK_EVERY);
      } catch (reason) {
        if (current) setState(reason instanceof DOMException && reason.name === "NotAllowedError" ? "paused" : "missing");
      }
    }
    void look();
    return () => {
      current = false;
      window.clearTimeout(timer);
      for (const photo of shown.values()) URL.revokeObjectURL(photo.thumbnail);
      setPhotos([]);
    };
  }, [folder, state]);

  const choose = useCallback(async () => {
    let chosen: Folder;
    try {
      chosen = await (window as unknown as { showDirectoryPicker: FolderPicker }).showDirectoryPicker({ id: "lightroom", mode: "read", startIn: "pictures" });
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === "AbortError") return;
      throw reason;
    }
    await remember(`folder:${studioId}`, chosen).catch(() => {});
    setFolder(chosen);
    setState("watching");
  }, [studioId]);

  const resume = useCallback(async () => {
    if (folder && await folder.requestPermission({ mode: "read" }) === "granted") setState("watching");
  }, [folder]);

  return { state, folderName: folder?.name ?? "", photos, skipped, choose, resume };
}
