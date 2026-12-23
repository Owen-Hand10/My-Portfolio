/**
 * Moving between the tabs: the pressed button grows to fill the screen, first in the studio's accent colour (the
 * element before the curtain) and close behind it in the colour of the place it leads to,
 * its name already standing where that section's heading is, and then the content rises in underneath.
 */
const EASE = "cubic-bezier(.2, .9, .25, 1)";
const COVER_MS = 560;
const BEHIND_MS = 110;

export const wantsLessMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Set just before going to another page of the site, so that page can finish the movement. */
let arriving = false;
export const markArriving = () => { arriving = true; };
export const takeArriving = () => {
  const value = arriving;
  arriving = false;
  return value;
};

export async function cover(curtain: HTMLElement, from: DOMRect) {
  curtain.hidden = false;
  const { clientWidth: width, clientHeight: height } = curtain;
  const start = `inset(${from.top}px ${Math.max(0, width - from.right)}px ${Math.max(0, height - from.bottom)}px ${from.left}px round 24px)`;
  curtain.firstElementChild?.animate(
    [{ opacity: 0, transform: "translateY(36px)" }, { opacity: 1, transform: "none" }],
    { duration: 420, delay: 140, easing: EASE, fill: "backwards" },
  );
  const spread = [{ clipPath: start }, { clipPath: "inset(0 round 0px)" }];
  const timing = { duration: COVER_MS, easing: "cubic-bezier(.6, 0, .15, 1)" };
  const edge = curtain.previousElementSibling as HTMLElement;
  edge.hidden = false;
  edge.animate(spread, timing);
  await curtain.animate(spread, { ...timing, delay: BEHIND_MS, fill: "backwards" }).finished;
  edge.hidden = true;
}

export async function uncover(curtain: HTMLElement, rising: Element[]) {
  for (const element of rising) {
    element.animate([{ transform: "translateY(70px)" }, { transform: "none" }], { duration: 720, easing: EASE });
  }
  await curtain.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, easing: "ease-out" }).finished;
  curtain.hidden = true;
}
