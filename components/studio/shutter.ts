import { wantsLessMotion } from "@/components/studio/travel";

const CLOSE_MS = 150;
/** Long enough that repeated presses can never flash more than about once a second. */
const REST_MS = 900;
let restingUntil = 0;

/** Closes and opens the blades of a <Camera shutter>, with a soft flash over `flash`. Resolves as the blades close. */
export async function takePicture(camera: HTMLElement, flash: HTMLElement | null) {
  if (wantsLessMotion() || performance.now() < restingUntil) return;
  restingUntil = performance.now() + REST_MS;
  const open = { transform: "rotate(0deg) translateY(54px)" };
  const closed = { transform: "rotate(-38deg) translateY(0px)" };
  camera.animate([{ scale: 1 }, { scale: 0.965, offset: 0.25 }, { scale: 1.012, offset: 0.6 }, { scale: 1 }], { duration: 620, easing: "ease-out" });
  for (const blade of camera.querySelectorAll("[data-blade]")) {
    blade.animate([{ ...open, easing: "ease-in" }, { ...closed, offset: 0.24 }, { ...closed, offset: 0.36, easing: "cubic-bezier(.3, 0, .1, 1)" }, open], { duration: CLOSE_MS / 0.24 });
  }
  flash?.animate([{ opacity: 0 }, { opacity: 0.7, offset: 0.12, easing: "ease-out" }, { opacity: 0 }], { duration: 760, delay: CLOSE_MS });
  await new Promise((done) => setTimeout(done, CLOSE_MS));
}
