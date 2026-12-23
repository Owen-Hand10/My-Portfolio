/**
 * The two scroll-driven parts of a studio site: travelling into the camera lens, then the stream of pictures.
 * The page scrolls natively and the scene eases after it. Elements are found by their data-scene names.
 */
const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (value: number) => value * value * (3 - 2 * value);

/** Lens position and radius in camera.webp, as fractions of its height and width. */
const LENS_CENTER = 0.645;
const LENS_RADIUS = 0.17;
/** How far ahead of the first picture the stream starts, in pictures. Must match .stream in site.module.css. */
const LEAD = 0.6;

export function startScrollScene(root: HTMLElement) {
  const find = (name: string) => root.querySelector<HTMLElement>(`[data-scene="${name}"]`);
  const open = find("open");
  const stage = find("stage");
  const camera = find("camera");
  const view = find("view");
  if (!open || !stage || !camera || !view) return () => {};

  const viewContent = view.firstElementChild as HTMLElement;
  const name = find("name");
  const logo = find("logo");
  const caption = find("caption");
  const book = find("book");
  const stream = find("stream");
  const intro = find("intro");
  const pictures = [...root.querySelectorAll<HTMLElement>('[data-scene="picture"]')];
  const animated = [name, camera, view, viewContent, logo, caption, book, intro, ...pictures].filter((element) => element !== null);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const top = (element: HTMLElement) => element.getBoundingClientRect().top + window.scrollY;

  function drawOpening(y: number, width: number, height: number) {
    const progress = clamp((y - top(open!)) / (open!.offsetHeight - height));
    const zoom = clamp(progress / 0.8);
    const cameraWidth = camera!.offsetWidth;
    const scale = Math.exp(zoom * Math.log((Math.hypot(width, height) * 0.62) / (cameraWidth * LENS_RADIUS)));
    const lensY = camera!.offsetTop + camera!.offsetHeight * LENS_CENTER;
    const centerY = lensY + (height / 2 - lensY) * clamp(zoom * 1.6);
    const radius = cameraWidth * LENS_RADIUS * scale;

    camera!.style.transform = `translateY(${centerY - lensY}px) scale(${scale})`;
    camera!.style.visibility = zoom < 1 ? "visible" : "hidden";
    view!.style.clipPath = zoom < 1 ? `circle(${radius}px at 50% ${centerY}px)` : "none";
    view!.style.opacity = String(clamp((progress - 0.1) / 0.22));
    const cover = Math.max((Math.min(radius, Math.max(centerY, height - centerY)) * 2) / height, (Math.min(radius, width / 2) * 2) / width);
    viewContent.style.transform = `translateY(${centerY - height / 2}px) scale(${cover + 0.02 + clamp((progress - 0.8) * 5) * 0.05})`;

    if (name) {
      name.style.transform = `translateY(${-progress * height * 0.5}px)`;
      name.style.opacity = String(clamp(1.2 - progress * 3));
    }
    for (const element of [caption, logo, book]) if (element) element.style.opacity = String(clamp(1 - progress * 5));
    if (book) book.style.visibility = progress < 0.2 ? "visible" : "hidden";
  }

  /** One stream tied to the scroll. It never stops or jumps; it only slows as each picture reaches the middle. */
  function drawStream(y: number, width: number, height: number) {
    if (!stream) return;
    const steps = clamp((y - top(stream)) / (stream.offsetHeight - height)) * (pictures.length - 1 + LEAD) - LEAD;
    const position = steps - (0.74 * Math.sin(2 * Math.PI * steps)) / (2 * Math.PI);
    const gap = Math.min(height * 0.88, width * 0.62 + height * 0.36);

    const place = (element: HTMLElement, distance: number, side: number, centered: boolean) => {
      if (Math.abs(distance) > 1.7) {
        element.style.opacity = "0";
        return;
      }
      const scale = Math.exp(distance * (distance < 0 ? 0.62 : 0.2));
      const x = side * Math.sin(distance * 1.5) * width * 0.07;
      const offset = -distance * gap - (centered ? 24 : 0);
      element.style.opacity = String(distance < 0 ? smooth(clamp((distance + 1.5) / 0.8)) : smooth(clamp((1.7 - distance) / 0.6)));
      element.style.transform = `${centered ? "translate(-50%,-50%) " : ""}translate3d(${x.toFixed(2)}px,${offset.toFixed(2)}px,0) rotate(${(side * distance * 1.6).toFixed(3)}deg) scale(${scale.toFixed(4)})`;
    };

    if (intro) place(intro, position + LEAD, -1, false);
    pictures.forEach((picture, index) => {
      const distance = position - index;
      place(picture, distance, index % 2 ? -1 : 1, true);
      const text = picture.lastElementChild as HTMLElement;
      text.style.opacity = String(smooth(clamp(1.25 - Math.abs(distance) * 2.4)));
    });
  }

  let current = window.scrollY;
  let velocity = 0;
  let running = false;
  let last = 0;
  let frame = 0;

  /** A critically damped spring, so mouse wheel steps blend into one movement. */
  function tick(time: number) {
    // Following a link jumps across the page; the scene goes there at once instead of racing through everything between.
    if (Math.abs(window.scrollY - current) > window.innerHeight * 1.5) {
      current = window.scrollY;
      velocity = 0;
    }
    const elapsed = clamp((time - last) / 1000, 0.001, 0.05);
    last = time;
    const stiffness = 9.5;
    const decay = Math.exp(-stiffness * elapsed);
    const distance = current - window.scrollY;
    const step = (velocity + stiffness * distance) * elapsed;
    current = window.scrollY + (distance + step) * decay;
    velocity = (velocity - stiffness * step) * decay;
    if (Math.abs(window.scrollY - current) < 0.15 && Math.abs(velocity) < 2) {
      current = window.scrollY;
      velocity = 0;
    }
    const width = document.documentElement.clientWidth;
    drawOpening(current, width, stage!.clientHeight);
    drawStream(current, width, stage!.clientHeight);
    running = current !== window.scrollY;
    if (running) frame = requestAnimationFrame(tick);
  }

  function reset() {
    animated.forEach((element) => {
      for (const property of ["transform", "opacity", "visibility", "clip-path"]) element.style.removeProperty(property);
    });
    pictures.forEach((picture) => (picture.lastElementChild as HTMLElement).style.removeProperty("opacity"));
  }

  function wake() {
    if (reducedMotion.matches) return reset();
    if (running) return;
    running = true;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  // Get every picture ready before it is needed, so none is decoded while the stream is moving.
  root.querySelectorAll<HTMLImageElement>('[data-scene="picture"] img').forEach((image) => { image.decode().catch(() => {}); });

  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", wake);
  reducedMotion.addEventListener("change", wake);
  wake();
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", wake);
    window.removeEventListener("resize", wake);
    reducedMotion.removeEventListener("change", wake);
    reset();
  };
}
