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

  const photo = find("photo");
  const blurb = find("blurb");
  const dim = find("dim");
  const [focusX, focusY] = (photo?.dataset.focus ?? "50 50").split(" ").map((value) => clamp(Number(value) / 100, 0.02, 0.98));
  const name = find("name");
  const logo = find("logo");
  const caption = find("caption");
  const book = find("book");
  const stream = find("stream");
  const intro = find("intro");
  const pictures = [...root.querySelectorAll<HTMLElement>('[data-scene="picture"]')];
  const animated = [name, camera, view, photo, blurb, dim, logo, caption, book, intro, ...pictures].filter((element) => element !== null);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const top = (element: HTMLElement) => element.getBoundingClientRect().top + window.scrollY;

  /**
   * Into the lens, then out the other side: the round view opens into the whole picture while the camera passes by.
   * The subject is held in the middle of the lens for as long as the view is round.
   */
  function drawOpening(y: number, width: number, height: number) {
    const progress = clamp((y - top(open!)) / (open!.offsetHeight - height));
    const zoom = clamp(progress / 0.55);
    const leave = smooth(clamp((progress - 0.5) / 0.35));
    const mix = (from: number, to: number) => from + (to - from) * leave;

    const cameraWidth = camera!.offsetWidth;
    const lensY = camera!.offsetTop + camera!.offsetHeight * LENS_CENTER;
    const start = cameraWidth * LENS_RADIUS;
    const round = start * Math.exp(zoom * Math.log((Math.min(width, height) * 0.4) / start));
    const centerY = lensY + (height / 2 - lensY) * smooth(zoom);
    const scale = (round / start) * (1 + leave * 0.9);
    camera!.style.transform = `translateY(${centerY - lensY}px) scale(${scale})`;
    camera!.style.opacity = String(clamp(1 - leave * 1.5));
    camera!.style.visibility = leave < 0.67 ? "visible" : "hidden";
    if (dim) dim.style.opacity = String(leave);
    view!.style.opacity = String(clamp((progress - 0.07) / 0.16));

    if (photo) {
      // Where the picture comes to rest: beside the words on a wide screen, above them on a tall one.
      const ratio = Number(photo.getAttribute("width")) / Number(photo.getAttribute("height"));
      const beside = width > 820;
      const room = beside ? { width: width * 0.46, height: height * 0.78, x: width * 0.7, y: height * 0.52 }
        : { width: width * 0.88, height: height * 0.5, x: width / 2, y: height * 0.36 };
      const restWidth = Math.min(room.width, room.height * ratio);
      const restHeight = restWidth / ratio;
      const middle = { x: mix(width / 2, room.x), y: mix(centerY, room.y) };
      const half = { x: mix(round, restWidth / 2), y: mix(round, restHeight / 2) };

      // Just large enough to fill the lens around the subject, but never so close that the subject is lost.
      const edgeX = Math.min(focusX, 1 - focusX) * restWidth;
      const edgeY = Math.min(focusY, 1 - focusY) * restHeight;
      const fill = Math.min(round / Math.min(edgeX, edgeY), (round / (Math.min(restWidth, restHeight) / 2)) * 1.35);
      const size = mix(fill, 1);
      const x = middle.x + (0.5 - focusX) * restWidth * size * (1 - leave);
      const yy = middle.y + (0.5 - focusY) * restHeight * size * (1 - leave);
      photo.style.width = `${restWidth}px`;
      photo.style.height = `${restHeight}px`;
      photo.style.transform = `translate(${x - restWidth / 2}px,${yy - restHeight / 2}px) scale(${size})`;
      const radius = mix(round, Math.min(28, width * 0.03 + 8));
      view!.style.clipPath = `inset(${middle.y - half.y}px ${width - middle.x - half.x}px ${height - middle.y - half.y}px ${middle.x - half.x}px round ${radius}px)`;
    } else {
      view!.style.clipPath = `circle(${round * (1 - leave)}px at 50% ${centerY}px)`;
    }

    if (blurb) {
      const shown = smooth(clamp((progress - 0.66) / 0.2));
      blurb.style.opacity = String(shown);
      blurb.style.transform = `translateY(${(1 - shown) * 50}px)`;
      blurb.style.visibility = shown > 0 ? "visible" : "hidden";
    }
    if (name) {
      name.style.transform = `translateY(${-progress * height * 0.5}px)`;
      name.style.opacity = String(clamp(1.2 - progress * 4));
    }
    for (const element of [caption, logo, book]) if (element) element.style.opacity = String(clamp(1 - progress * 6));
    if (book) book.style.visibility = progress < 0.16 ? "visible" : "hidden";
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
      for (const property of ["transform", "opacity", "visibility", "clip-path", "width", "height"]) element.style.removeProperty(property);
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
