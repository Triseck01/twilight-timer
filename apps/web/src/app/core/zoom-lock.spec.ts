import { isStandalone, lockZoomIfStandalone, LOCKED_VIEWPORT } from './zoom-lock';

/** M8-T Z2: In der installierten App ist Zoom ganz aus; im Safari-Tab bleibt alles wie es ist. */
describe('Zoomsperre nur in der installierten App (Z2)', () => {
  function fakeDoc(standalone: { media?: boolean; nav?: boolean }) {
    const meta = document.createElement('meta');
    meta.name = 'viewport';
    meta.content = 'width=device-width, initial-scale=1, viewport-fit=cover';
    const listeners: Record<string, { fn: (e: Event) => void; opts: unknown }[]> = {};
    const doc = {
      querySelector: (sel: string) => (sel === 'meta[name="viewport"]' ? meta : null),
      addEventListener: (type: string, fn: (e: Event) => void, opts: unknown) => (listeners[type] ??= []).push({ fn, opts }),
      defaultView: {
        matchMedia: (q: string) => ({ matches: q === '(display-mode: standalone)' && !!standalone.media }),
        navigator: { standalone: standalone.nav },
      },
    } as unknown as Document;
    return { doc, meta, listeners };
  }

  it('erkennt die installierte App über display-mode oder navigator.standalone', () => {
    expect(isStandalone(fakeDoc({ media: true }).doc)).toBe(true);
    expect(isStandalone(fakeDoc({ nav: true }).doc)).toBe(true);
    expect(isStandalone(fakeDoc({}).doc)).toBe(false);
  });

  it('installierte App: Viewport nicht skalierbar, Zoomgesten werden abgefangen (nicht passiv)', () => {
    const { doc, meta, listeners } = fakeDoc({ media: true });
    expect(lockZoomIfStandalone(doc)).toBe(true);
    expect(meta.content).toBe(LOCKED_VIEWPORT);
    expect(LOCKED_VIEWPORT).toContain('maximum-scale=1');
    expect(LOCKED_VIEWPORT).toContain('user-scalable=no');
    expect(LOCKED_VIEWPORT).toContain('viewport-fit=cover');
    for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
      expect(listeners[type], type).toHaveLength(1);
      expect(listeners[type]![0]!.opts).toEqual({ passive: false });
      const event = new Event(type, { cancelable: true });
      listeners[type]![0]!.fn(event);
      expect(event.defaultPrevented).toBe(true);
    }
  });

  it('Safari-Tab: nichts geändert (Zwei-Finger-Zoom bleibt, Z1)', () => {
    const { doc, meta, listeners } = fakeDoc({});
    expect(lockZoomIfStandalone(doc)).toBe(false);
    expect(meta.content).toBe('width=device-width, initial-scale=1, viewport-fit=cover');
    expect(Object.keys(listeners)).toEqual([]);
  });
});
