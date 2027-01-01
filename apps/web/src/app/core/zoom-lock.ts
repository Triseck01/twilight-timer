/**
 * Zoomsperre nur in der installierten App (M8-T Z2, Entscheidung des Nutzers): Am iPad reichte dort
 * `touch-action: manipulation` nicht gegen den Doppeltipp-Zoom. Im Safari-Tab bleibt Zwei-Finger-Zoom erlaubt (Z1).
 */
export const LOCKED_VIEWPORT = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover';

/** Vom Homescreen gestartet (Manifest `display: standalone`; `navigator.standalone` für ältere iPadOS). */
export function isStandalone(doc: Document): boolean {
  const win = doc.defaultView;
  if (!win) return false;
  const nav = win.navigator as Navigator & { standalone?: boolean };
  return win.matchMedia?.('(display-mode: standalone)').matches === true || nav.standalone === true;
}

/** Setzt in der installierten App einen nicht skalierbaren Viewport und fängt die Zoomgesten von Safari ab. */
export function lockZoomIfStandalone(doc: Document): boolean {
  if (!isStandalone(doc)) return false;
  doc.querySelector<HTMLMetaElement>('meta[name="viewport"]')?.setAttribute('content', LOCKED_VIEWPORT);
  const block = (e: Event) => e.preventDefault();
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) doc.addEventListener(type, block, { passive: false });
  return true;
}
