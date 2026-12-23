import { getImageProps } from "next/image";
import type { WorkItem } from "@/components/studio/studio-experience";
import { PICTURE_QUALITY } from "@/lib/picture";

/** The full-screen picture in the lens: a wide one on wide screens and a tall one on phones, so neither is stretched to fit. */
export function LensPicture({ wide, tall }: { wide: WorkItem; tall: WorkItem }) {
  const props = (item: WorkItem) => getImageProps({
    src: item.imageUrl,
    alt: "",
    width: item.width,
    height: item.height,
    quality: PICTURE_QUALITY,
    loading: "eager",
    fetchPriority: "high",
    // The picture covers the screen, so a wide one on a tall screen is drawn wider than the screen itself.
    sizes: `max(100vw, ${(100 * item.width / item.height).toFixed(1)}vh)`,
  }).props;
  const { srcSet: tallSources, sizes: tallSizes } = props(tall);
  const { alt, ...rest } = props(wide);
  return (
    <picture>
      <source media="(orientation: portrait)" srcSet={tallSources} sizes={tallSizes} />
      <img {...rest} alt={alt} />
    </picture>
  );
}
