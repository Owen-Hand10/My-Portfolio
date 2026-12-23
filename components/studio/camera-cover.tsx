import Image from "next/image";
import type { CSSProperties, MouseEvent } from "react";
import { splitTone, textWidth } from "@/lib/style";
import type { StudioSite } from "@/lib/tenant";
import Link from "next/link";
import { Photo } from "@/components/studio/photo";
import type { WorkItem } from "@/components/studio/studio-experience";
import styles from "./site.module.css";

/** The opening: the studio's name and a camera. The picture in its lens comes out whole, beside a few words about the photographer. */
export function CameraCover({ site, picture, focus, about, writeAboutHref, bookPath, onBook }: {
  site: StudioSite;
  picture?: WorkItem;
  /** Where the subject is, in percent of the picture. It stays in the middle of the lens. */
  focus: { x: number; y: number };
  about: { title: string; body: string };
  /** For the studio's own team, while there are no words about the photographer yet. */
  writeAboutHref: string | null;
  bookPath: string;
  onBook: (event: MouseEvent<HTMLElement>) => void;
}) {
  const { brandName, tagline, logoUrl } = site.settings;
  const words = brandName.trim().split(/\s+/);
  const [first, second] = splitTone(tagline);
  const [title, soft] = splitTone(about.title);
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
        <div data-scene="dim" className={styles.dim} />
        {tagline && <p data-scene="caption" className={styles.caption}>{first} {second && <span className={styles.soft}>{second}</span>}</p>}
        <a data-scene="book" href={bookPath} className={`${styles.button} ${styles.coverButton}`} onClick={onBook}>Book a shoot</a>
      </div>
      <div className={styles.about}>
        <div data-scene="view" className={styles.view}>
          <div className={styles.lensGlass} />
          {picture && <Photo item={picture} data-scene="photo" data-focus={`${focus.x} ${focus.y}`} sizes={`(max-width: 820px) min(88vw, ${(50 * picture.width / picture.height).toFixed(1)}vh), min(46vw, ${(78 * picture.width / picture.height).toFixed(1)}vh)`} loading="eager" fetchPriority="high" />}
        </div>
        <div data-scene="blurb" className={styles.blurb}>
          {title && <h2 className={styles.big}>{title} {soft && <span className={styles.soft}>{soft}</span>}</h2>}
          {about.body && <p>{about.body}</p>}
          {!title && !about.body && writeAboutHref && <p>Your introduction goes here. <Link href={writeAboutHref}>Write a few words about yourself</Link></p>}
        </div>
      </div>
    </section>
  );
}
