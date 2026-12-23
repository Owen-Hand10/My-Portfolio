/** The name a picture gets when its file name says nothing. The photographer sees it; visitors never do. */
export const UNTITLED = "Untitled";

/** Widths a photograph is served in. Close together, so the browser hardly has to resize what it gets. */
export const PICTURE_WIDTHS = [320, 480, 640, 800, 960, 1120, 1280, 1440, 1600, 1920, 2240, 2560, 3200, 3840];

/** Where the subject usually is in a photograph nobody has marked yet: centred, a little above the middle. */
export const DEFAULT_FOCUS = { x: 50, y: 40 };

/** Private storage for client galleries, and what it accepts. The bucket enforces the same limits. */
export const GALLERY_BUCKET = "gallery-images";
/** Long edge of the copy clients see in a gallery. The original is kept for downloads. */
export const GALLERY_PREVIEW_EDGE = 2048;
export const MAX_GALLERY_FILE = 25 * 1024 * 1024;
export const GALLERY_FILE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
