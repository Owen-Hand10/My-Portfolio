import { UNTITLED } from "@/lib/picture";

/** Long edge of the pictures shown on the site. Large enough for a full-screen view on a sharp display. */
const LONG_EDGE = 3200;

/** Resizes a photo in the browser. Redrawing it also drops hidden details such as where it was taken. */
export async function preparePicture(file: File) {
  let source: ImageBitmap;
  try {
    source = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`${file.name} could not be opened. Save it as a JPG or PNG and try again.`);
  }
  const scale = Math.min(1, LONG_EDGE / Math.max(source.width, source.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can't prepare pictures. Try a recent version of Chrome, Edge or Safari.");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  source.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
  if (!blob) throw new Error(`${file.name} could not be prepared. Please try again.`);
  return { blob, width: canvas.width, height: canvas.height };
}

/** "IMG_2041.jpg" says nothing to a visitor; "blue-hour_walk.jpg" becomes "Blue hour walk". */
export function titleFromFile(name: string) {
  const words = name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
  if (!words || /^(img|dsc|dscf|dscn|pxl|image|photo|screenshot|untitled|p)?\s*[\d\s().]*$/i.test(words)) return UNTITLED;
  return (words[0].toUpperCase() + words.slice(1)).slice(0, 120);
}
