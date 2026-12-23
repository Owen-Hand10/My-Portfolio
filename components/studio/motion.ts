import { wantsLessMotion } from "@/components/studio/travel";

/**
 * How a studio site answers the visitor, for the whole page at once:
 *   any button or link  sends out a ring of light where it was pressed
 *   [data-near]         knows where the mouse is, as --x and --y in percent and --turn-x, --turn-y from -1 to 1
 *   [data-rise]         rises into place the first time it is scrolled to
 * Buttons get --x and --y without the attribute, so their colour can spread from the mouse.
 */
const PRESSABLE = "button, a, input[type=radio]";
const NEAR = "[data-near], a, button";
const EASE = "cubic-bezier(.2, .9, .25, 1)";
const RAYS = 9;
const STAGGER_MS = 70;
/** The furthest a picture glides when the list changes. From further away it would be off screen for most of the way. */
const GLIDE = 220;

function ring(x: number, y: number, host: Element) {
  const burst = document.createElement("span");
  burst.setAttribute("aria-hidden", "true");
  burst.style.cssText = `position:fixed;z-index:60;left:${x}px;top:${y}px;pointer-events:none`;
  const add = (css: string, frames: Keyframe[], duration: number) => {
    const part = burst.appendChild(document.createElement("i"));
    part.style.cssText = `position:absolute;${css}`;
    return part.animate(frames, { duration, easing: EASE, fill: "both" });
  };
  add("inset:-46px;border-radius:50%;border:3px solid var(--accent);box-shadow:0 0 0 1px #fff6,inset 0 0 0 1px #fff6", [{ transform: "scale(.15)", opacity: 1 }, { transform: "scale(1)", opacity: 0 }], 620);
  for (let ray = 0; ray < RAYS; ray++) {
    const turn = `rotate(${(ray * 360) / RAYS}deg)`;
    add("left:-1.5px;top:-8px;width:3px;height:16px;border-radius:2px;background:var(--accent);box-shadow:0 0 0 1px #fff6", [
      { transform: `${turn} translateY(-14px) scaleY(.3)`, opacity: 1 },
      { transform: `${turn} translateY(-58px) scaleY(1)`, opacity: 1, offset: 0.55 },
      { transform: `${turn} translateY(-70px) scaleY(0)`, opacity: 0 },
    ], 560);
  }
  host.append(burst);
  setTimeout(() => burst.remove(), 700);
}

export function startMotion(root: HTMLElement) {
  if (wantsLessMotion()) return () => {};

  const onClick = (event: MouseEvent) => {
    const pressed = (event.target as Element).closest<HTMLElement>(PRESSABLE);
    if (!pressed) return;
    // Arrow keys move through choices and "press" each one on the way.
    if (!event.detail && pressed instanceof HTMLInputElement) return;
    const box = pressed.getBoundingClientRect();
    const at = event.detail ? { x: event.clientX, y: event.clientY } : { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    // An open picture is drawn above everything else on the page, so its rings have to be inside it.
    ring(at.x, at.y, pressed.closest("dialog") ?? root);
  };

  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    for (let element = (event.target as Element).closest<HTMLElement>(NEAR); element; element = element.parentElement?.closest<HTMLElement>(NEAR) ?? null) {
      const box = element.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      element.style.setProperty("--x", `${(x * 100).toFixed(1)}%`);
      element.style.setProperty("--y", `${(y * 100).toFixed(1)}%`);
      if (!("near" in element.dataset)) continue;
      element.style.setProperty("--turn-x", (x * 2 - 1).toFixed(3));
      element.style.setProperty("--turn-y", (y * 2 - 1).toFixed(3));
    }
  };
  const onOut = (event: PointerEvent) => {
    const left = (event.target as Element).closest<HTMLElement>("[data-near]");
    if (!left || left.contains(event.relatedTarget as Node | null)) return;
    left.style.removeProperty("--turn-x");
    left.style.removeProperty("--turn-y");
  };

  // Each part waits in its first frame until it is scrolled to. Without this script nothing is hidden.
  const waiting = new Map<Element, Animation>();
  const seen = new WeakSet<Element>();
  const watcher = new IntersectionObserver((entries) => {
    let order = 0;
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      const animation = waiting.get(target);
      watcher.unobserve(target);
      waiting.delete(target);
      animation?.effect?.updateTiming({ delay: STAGGER_MS * order++ });
      animation?.play();
    }
  }, { rootMargin: "0px 0px -6% 0px" });
  const prepare = () => {
    for (const element of root.querySelectorAll("[data-rise]")) {
      if (seen.has(element)) continue;
      seen.add(element);
      const animation = element.animate([{ opacity: 0, transform: "translateY(64px) scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 760, easing: EASE, fill: "backwards" });
      animation.pause();
      waiting.set(element, animation);
      watcher.observe(element);
    }
  };
  prepare();
  const additions = new MutationObserver((changes) => { if (changes.some((change) => change.addedNodes.length)) prepare(); });
  additions.observe(root, { childList: true, subtree: true });

  root.addEventListener("click", onClick);
  root.addEventListener("pointermove", onMove, { passive: true });
  root.addEventListener("pointerout", onOut);
  return () => {
    root.removeEventListener("click", onClick);
    root.removeEventListener("pointermove", onMove);
    root.removeEventListener("pointerout", onOut);
    additions.disconnect();
    watcher.disconnect();
    waiting.forEach((animation) => animation.cancel());
  };
}

/** Where every child of `list` is, to pass to `settle` once it has been drawn again. */
export function placesIn(list: HTMLElement | null) {
  return new Map([...list?.children ?? []].map((child) => [child, child.getBoundingClientRect()]));
}

/** Children that were already there glide from their old place to the new one. */
export function settle(list: HTMLElement | null, before: Map<Element, DOMRect>) {
  if (!list || wantsLessMotion()) return;
  for (const child of list.children) {
    const old = before.get(child);
    const now = child.getBoundingClientRect();
    if (!old || (old.left === now.left && old.top === now.top)) continue;
    const left = old.left - now.left;
    const top = old.top - now.top;
    const part = Math.min(1, GLIDE / Math.hypot(left, top));
    child.animate([{ transform: `translate(${left * part}px, ${top * part}px)` }, { transform: "none" }], { duration: 620, easing: EASE });
  }
}

/** The picture on screen slides away while the next one comes in from the other side. */
export function sendAway(frame: HTMLElement | null | undefined, by: number) {
  const picture = frame?.querySelector("img");
  const host = frame?.closest("dialog");
  if (!frame || !picture || !host || wantsLessMotion()) return;
  const box = frame.getBoundingClientRect();
  const copy = picture.cloneNode() as HTMLImageElement;
  copy.alt = "";
  copy.style.cssText = `position:fixed;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;object-fit:contain;pointer-events:none;animation:none`;
  host.append(copy);
  copy.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${-by * 14}vw) scale(.94)` }], { duration: 360, easing: "ease-out", fill: "forwards" }).onfinish = () => copy.remove();
}
