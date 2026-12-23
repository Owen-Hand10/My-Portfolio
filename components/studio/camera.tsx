import Image from "next/image";
import { preload } from "react-dom";
import styles from "./camera.module.css";

const COLOR = "/studio/camera-color.webp";
const BLADES = [0, 1, 2, 3, 4, 5, 6];

/**
 * The studio's camera. The picture itself has no colour; a second one says how much of --accent belongs in
 * each spot, so the leather, glass and buttons take whatever colour the studio chose.
 */
export function Camera({ sizes, alt = "", eager = false, shutter }: {
  sizes: string;
  alt?: string;
  /** For the camera on a cover, which should be there from the first moment. */
  eager?: boolean;
  /** "opens" plays once as the camera appears; "ready" waits for takePicture(). */
  shutter?: "opens" | "ready";
}) {
  if (eager) preload(COLOR, { as: "image" });
  return (
    <span className={styles.camera} data-camera>
      <Image src="/studio/camera-body.webp" alt={alt} width={1700} height={1217} sizes={sizes} preload={eager} draggable={false} />
      <span className={styles.color} />
      {shutter && <svg className={`${styles.shutter} ${shutter === "opens" ? styles.opens : ""}`} viewBox="-50 -50 100 100" aria-hidden="true">
        {/* All the blades first, then their edges, so the last blade doesn't hide the edges of the others. */}
        {["M-120 0H120V120H-120Z", "M0 0H120"].map((shape) => BLADES.map((blade) => <g key={shape + blade} transform={`rotate(${(blade * 360) / BLADES.length})`}>
          <path data-blade className={shape.endsWith("Z") ? styles.blade : styles.edge} d={shape} />
        </g>))}
      </svg>}
    </span>
  );
}
