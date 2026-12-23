import Image from "next/image";
import Link from "next/link";
import styles from "./platform-home.module.css";

/** Stillside's own front page. Every picture on it is a real screen of the product, showing a demo studio. */
export function PlatformHome() {
  return (
    <div className={styles.page}>
      <nav className={styles.nav} aria-label="Main">
        <Link href="/sign-in">Sign in</Link>
        <Link href="/sign-up" className={styles.accent}>Make your site</Link>
      </nav>
      <main>
        <section className={styles.cover}>
          <h1>Stillside</h1>
          <Image src="/studio/camera.webp" alt="Black and silver film camera facing you" width={1700} height={1217} sizes="(max-width: 820px) 108vw, 56vw" preload />
          <p>A website for photographers, <span>with bookings built in.</span></p>
          <Link href="/sign-up" className={styles.button}>Make your site</Link>
        </section>

        <section className={styles.light}>
          <div className={styles.words}>
            <h2>Visitors walk in through your lens.</h2>
            <p>One of your photographs waits inside the camera. It comes out whole, next to a few words about you, and your work follows.</p>
          </div>
          <Image src="/studio/home-site.webp" alt="A photographer's site: a framed photograph beside a short introduction" width={1440} height={810} sizes="92vw" quality={90} className={styles.screen} />
        </section>

        <div className={styles.pair}>
          <section className={styles.blue}>
            <h2>They pick a day. You say yes.</h2>
            <p>Close the days you’re away. A confirmed shoot closes its own.</p>
            <Image src="/studio/home-booking.webp" alt="The booking form with sessions, prices and a calendar" width={1100} height={900} sizes="(max-width: 820px) 92vw, 46vw" quality={90} />
          </section>
          <section className={styles.graphite}>
            <h2>Then plan it on a board.</h2>
            <p>Every request gets a board for pictures, a shot list and the running order.</p>
            <Image src="/studio/home-board.webp" alt="A planning board with pictures, notes and a shot list" width={1100} height={900} sizes="(max-width: 820px) 92vw, 46vw" quality={90} />
          </section>
        </div>

        <section className={styles.end}>
          <h2>Start with your <span>ten best pictures.</span></h2>
          <Link href="/sign-up" className={styles.button}>Make your site</Link>
          <footer><span>Stillside</span><Link href="/sign-in">Sign in</Link></footer>
        </section>
      </main>
    </div>
  );
}
