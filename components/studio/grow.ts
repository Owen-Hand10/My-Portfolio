/** Panels and pictures grow out of whatever was pressed, and shrink back into it. */
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function insetFrom(element: HTMLElement, origin: DOMRect) {
  const box = element.getBoundingClientRect();
  const px = (value: number) => `${Math.max(0, value)}px`;
  return `inset(${px(origin.top - box.top)} ${px(box.right - origin.right)} ${px(box.bottom - origin.bottom)} ${px(origin.left - box.left)} round 24px)`;
}

export function grow(element: HTMLElement, origin: DOMRect | null, content?: HTMLElement | null) {
  if (!origin?.width || reducedMotion()) return;
  element.animate(
    [{ clipPath: insetFrom(element, origin) }, { clipPath: "inset(0 round 28px)" }],
    { duration: 680, easing: "cubic-bezier(.2,.9,.25,1)" },
  );
  if (element instanceof HTMLDialogElement) element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, pseudoElement: "::backdrop" });
  content?.animate(
    [{ opacity: 0, transform: "translateY(26px)" }, { opacity: 1, transform: "none" }],
    { duration: 480, delay: 130, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" },
  );
}

/** Runs `done` when the element is out of sight. The returned function stops the animation without finishing it. */
export function shrink(element: HTMLElement, origin: DOMRect | null, done: () => void) {
  if (!origin?.width || reducedMotion()) {
    done();
    return () => {};
  }
  const end = insetFrom(element, origin);
  const animation = element.animate(
    [{ clipPath: "inset(0 round 28px)", opacity: 1 }, { clipPath: end, opacity: 1, offset: 0.85 }, { clipPath: end, opacity: 0 }],
    { duration: 430, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" },
  );
  const backdrop = element instanceof HTMLDialogElement
    ? element.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 430, fill: "forwards", pseudoElement: "::backdrop" })
    : null;
  animation.onfinish = () => {
    done();
    animation.cancel();
    backdrop?.cancel();
  };
  return () => {
    animation.onfinish = null;
    animation.cancel();
  };
}

/** Closes an open picture back into the one it came from, or at once when that is out of sight. */
export function closeInto(dialog: HTMLDialogElement | null, from: Element | null | undefined) {
  if (!dialog?.open || dialog.dataset.closing) return;
  const box = from?.getBoundingClientRect();
  const inSight = box && box.bottom > 0 && box.top < window.innerHeight;
  dialog.dataset.closing = "true";
  shrink(dialog, inSight ? box : null, () => {
    delete dialog.dataset.closing;
    dialog.close();
  });
}
