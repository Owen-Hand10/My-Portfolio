"use client";

import Image, { type ImageLoaderProps } from "next/image";
import { PICTURE_WIDTHS } from "@/lib/picture";
import type { WorkItem } from "@/components/studio/studio-experience";

const STORED = /\/studio-public-assets\/([0-9a-f-]{36})\/portfolio\/([0-9a-f-]{36}\.jpg)$/;
/** A client gallery's picture, which only opens for someone who has unlocked that gallery. */
const IN_GALLERY = /^\/api\/gallery\/[^/]+\/photos\/[^/]+\/view$/;

function loader({ src, width }: ImageLoaderProps) {
  const size = PICTURE_WIDTHS.find((candidate) => candidate >= width) ?? PICTURE_WIDTHS[PICTURE_WIDTHS.length - 1];
  if (IN_GALLERY.test(src)) return `${src}?w=${size}`;
  const match = STORED.exec(src);
  if (!match) return src;
  return `/api/picture/${match[1]}/${match[2]}?w=${size}`;
}

/** One of the photographer's own pictures, sharpened for the size it is shown at. */
export function Photo({ item, alt = item.altText, ...rest }: {
  item: Pick<WorkItem, "imageUrl" | "altText" | "width" | "height">;
  alt?: string;
  sizes: string;
  loading?: "eager" | "lazy";
} & Omit<React.ComponentProps<"img">, "src" | "srcSet" | "alt" | "width" | "height" | "loading" | "ref">) {
  return <Image {...rest} loader={loader} src={item.imageUrl} alt={alt} width={item.width} height={item.height} />;
}
