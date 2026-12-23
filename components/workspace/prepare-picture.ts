import { UNTITLED } from "@/lib/picture";

/** Long edge of the pictures shown on the site. Large enough for a full-screen view on a sharp display. */
const LONG_EDGE = 3840;

type PrepareOptions = { longEdge?: number; quality?: number; watermark?: string };

/** Resizes a photo in the browser. Redrawing it also drops hidden details such as where it was taken. */
export async function preparePicture(file: File, { longEdge = LONG_EDGE, quality = 0.94, watermark = "" }: PrepareOptions = {}) {
  let source: ImageBitmap;
  try {
    source = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`${file.name} could not be opened. Save it as a JPG or PNG and try again.`);
  }
  const scale = Math.min(1, longEdge / Math.max(source.width, source.height));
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
  if (watermark) drawWatermark(context, watermark);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!blob) throw new Error(`${file.name} could not be prepared. Please try again.`);
  return { blob, width: canvas.width, height: canvas.height };
}

/** Writes the text once across the middle, sized to the photo. Light with a dark edge, so it shows on any picture. */
function drawWatermark(context: CanvasRenderingContext2D, text: string) {
  const { width, height } = context.canvas;
  const fontAt = (size: number) => `600 ${size}px system-ui, sans-serif`;
  context.font = fontAt(100);
  const size = Math.min(width * 0.6 / context.measureText(text).width * 100, height * 0.14);
  context.font = fontAt(size);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.lineWidth = size * 0.04;
  context.strokeStyle = "rgba(0, 0, 0, .3)";
  context.fillStyle = "rgba(255, 255, 255, .5)";
  context.strokeText(text, width / 2, height / 2);
  context.fillText(text, width / 2, height / 2);
}

/** "IMG_2041.jpg" says nothing to a visitor; "blue-hour_walk.jpg" becomes "Blue hour walk". */
export function titleFromFile(name: string) {
  const words = name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
  if (!words || /^(img|dsc|dscf|dscn|pxl|image|photo|screenshot|untitled|p)?\s*[\d\s().]*$/i.test(words)) return UNTITLED;
  return (words[0].toUpperCase() + words.slice(1)).slice(0, 120);
}
