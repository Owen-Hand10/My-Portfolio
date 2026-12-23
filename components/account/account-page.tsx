import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./account.module.css";

export function AccountPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className={styles.page}>
      <div className={styles.cover}>
        <Link href="/" className={styles.brand}>Stillside</Link>
        <Image src="/studio/camera.webp" alt="" width={1700} height={1217} sizes="(max-width: 820px) 62vw, 50vw" preload />
        <p>Your work, your bookings and your plans in one place.</p>
      </div>
      <main className={styles.panel}>
        <h1>{title}</h1>
        <p className={styles.intro}>{intro}</p>
        {children}
      </main>
    </div>
  );
}
