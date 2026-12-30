/**
 * Formatiert Sekunden als „m:ss“, negativ mit „-“ (Überzeit).
 * Positive Werte werden abgerundet, damit die Restzeit nicht zu früh springt;
 * negative aufgerundet, damit angebrochene Überzeit sofort sichtbar ist.
 */
export function formatDuration(seconds: number): string {
  const negative = seconds < 0;
  const whole = negative ? Math.ceil(-seconds) : Math.floor(seconds);
  const minutes = Math.floor(whole / 60);
  const rest = String(whole % 60).padStart(2, '0');
  return `${negative ? '-' : ''}${minutes}:${rest}`;
}

/**
 * Liest eine Dauer (M8-B): „m:ss“ (Minuten beliebig), „h:mm:ss“ oder ganze Minuten. Ungültig → `null`.
 * Grenzen (z. B. 0–3:00:00) prüft der Aufrufer.
 */
export function parseDuration(text: string): number | null {
  const t = text.trim();
  if (/^\d+$/.test(t)) return Number(t) * 60;
  const m = /^(\d+):([0-5]\d)$/.exec(t);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  const h = /^(\d+):([0-5]\d):([0-5]\d)$/.exec(t);
  if (h) return Number(h[1]) * 3600 + Number(h[2]) * 60 + Number(h[3]);
  return null;
}
