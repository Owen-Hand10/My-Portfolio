import Image from "next/image";
import type { CSSProperties, MouseEvent } from "react";
import { splitTone, textWidth } from "@/lib/style";
import type { StudioSite } from "@/lib/tenant";
import { LensPicture } from "@/components/studio/lens-picture";
import type { WorkItem } from "@/components/studio/studio-experience";
import styles from "./site.module.css";

/** The opening: the studio's name, a camera, and one of their pictures waiting inside its lens. */
export function CameraCover({ site, lens, bookPath, onBook }: {
  site: StudioSite;
  lens: { wide: WorkItem; tall: WorkItem } | null;
  bookPath: string;
  onBook: (event: MouseEvent<HTMLElement>) => void;
}) {
  const { brandName, tagline, logoUrl } = site.settings;
  const words = brandName.trim().split(/\s+/);
  const [first, second] = splitTone(tagline);
  const nameSize = {
    "--name-width": textWidth(brandName).toFixed(2),
    "--word-width": Math.max(...words.map(textWidth)).toFixed(2),
    "--words": words.length,
  } as CSSProperties;

  return (
    <section data-scene="open" className={styles.open}>
      <div data-scene="stage" className={styles.stage}>
        <div className={styles.glow} /><div className={styles.shade} /><div className={styles.dots} />
        <div data-scene="logo" className={styles.logo}>{logoUrl ? <Image src={logoUrl} alt="" width={160} height={40} unoptimized /> : brandName}</div>
        <h1 data-scene="name" className={styles.name} style={nameSize}>{words.map((word, index) => <span key={index}>{word}{index < words.length - 1 && " "}</span>)}</h1>
        <Image data-scene="camera" src="/studio/camera.webp" alt="Black and silver film camera facing you" width={1700} height={1217} sizes="(max-width: 820px) 108vw, 80vw" preload className={styles.camera} />
        <div data-scene="view" className={styles.view} aria-hidden="true">
          {lens ? <LensPicture {...lens} /> : <div className={styles.lensGlass} />}
        </div>
        {tagline && <p data-scene="caption" className={styles.caption}>{first} {second && <span className={styles.soft}>{second}</span>}</p>}
        <a data-scene="book" href={bookPath} className={`${styles.button} ${styles.coverButton}`} onClick={onBook}>Book a shoot</a>
      </div>
    </section>
  );
}
