import Image from "next/image";
import type { CSSProperties } from "react";
import type { WorkItem } from "@/components/studio/studio-experience";
import { PICTURE_QUALITY } from "@/lib/picture";
import styles from "./site.module.css";

/** Pictures that drift past in one continuous stream as the visitor scrolls. */
export function PictureStream({ pictures, intro }: { pictures: WorkItem[]; intro: string }) {
  return (
    <section data-scene="stream" className={styles.stream} style={{ "--pictures": pictures.length } as CSSProperties}>
      <div className={styles.stage}>
        <p data-scene="intro" className={`${styles.big} ${styles.intro}`}>{intro}</p>
        {pictures.map((item) => <figure key={item.id} data-scene="picture" className={styles.picture} style={{ "--ratio": (item.width / item.height).toFixed(4) } as CSSProperties}>
          <Image src={item.imageUrl} alt={item.altText} width={item.width} height={item.height} quality={PICTURE_QUALITY} sizes={`min(88vw, calc((100vh - 170px) * ${(item.width / item.height).toFixed(4)}))`} loading="eager" />
          <figcaption>{item.title && <b>{item.title}</b>}{item.description && <span>{firstLine(item.description)}</span>}</figcaption>
        </figure>)}
      </div>
    </section>
  );
}

export function firstLine(text: string) {
  const line = text.split("\n")[0].match(/^.+?[.!?](?=\s|$)/)?.[0] ?? text.split("\n")[0];
  return line.length > 90 ? `${line.slice(0, 88).trimEnd()}…` : line;
}
