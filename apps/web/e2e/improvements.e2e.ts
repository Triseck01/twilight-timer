import { expect, test } from '@playwright/test';
import { choose, createGame, expectNoA11yViolations, fillPlayer, PLAYERS, withoutAnnouncement } from './fixtures';

/** M7-V: Verbesserungen nach dem Testspiel. */

test('Zeiten ändern aus „Neues Spiel“ und mit allen Eingaben zurück; Monuments+ (R1–R4, X1)', async ({ page }) => {
  await withoutAnnouncement(page);
  await page.goto('./neues-spiel');
  await page.getByRole('checkbox', { name: "Thunder's Edge" }).check();
  await page.getByRole('checkbox', { name: 'Monuments+' }).check();
  await page.getByRole('button', { name: 'Weiter' }).click();
  for (let i = 0; i < 3; i++) await fillPlayer(page, i, PLAYERS[i]!);
  await page.getByRole('button', { name: 'Weiter' }).click();
  await expect(page.getByTestId('summary')).toContainText('Bank mit Gutschrift');

  await page.getByRole('link', { name: 'Zeiten ändern' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Einstellungen');
  await expect(page.getByRole('link', { name: '← Start' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Hybrid' }).click();
  await expectNoA11yViolations(page);
  await page.getByRole('link', { name: '← Zurück zu Neues Spiel' }).click();

  const summary = page.getByTestId('summary');
  await expect(summary).toContainText('Hybrid');
  await expect(summary).toContainText('Anna');
  await expect(summary).toContainText('The Emirates of Hacan');
  await expect(summary).toContainText("Thunder's Edge");
  await expect(summary).toContainText('Monuments+');
  await page.getByRole('button', { name: 'Spiel starten' }).click();
  await expect(page).toHaveURL(/\/spiel$/);
});

test('Einstellungen aus dem Hauptmenü: weiter „← Start“ (R3)', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Einstellungen' }).click();
  await expect(page.getByRole('link', { name: '← Start' })).toBeVisible();
  await expect(page.getByRole('link', { name: '← Zurück zu Neues Spiel' })).toHaveCount(0);
});

test('„Eingriffe“ hält die Uhr an, solange das Fenster offen ist (E1, E3)', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-24T18:00:00Z') });
  await createGame(page, 5);
  const clock = page.getByTestId('picker').locator('app-countdown');
  await page.clock.runFor(10_000);
  await expect(clock).toHaveText(/4:5\d/);

  await page.getByRole('button', { name: 'Eingriffe' }).click();
  await page.clock.runFor(60_000);
  await expect(page.getByTestId('pause-overlay')).toHaveCount(0);
  await expect(clock).toHaveText(/4:[45]\d/); // ohne Anhalten stünde hier 3:5x
  await page.getByRole('dialog').getByRole('button', { name: 'Schließen' }).click();
  await page.clock.runFor(5_000);
  await expect(clock).toHaveText(/4:[45]\d/);
});

test('Bank in der Strategiephase unten links beim Wählenden (B1)', async ({ page }) => {
  await createGame(page, 5);
  await expect(page.getByTestId('picker').getByTestId('bank')).toHaveText('Bank 30:00');
  await expectNoA11yViolations(page);
  await choose(page, 5);
  await expect(page.getByTestId('picker').getByTestId('bank')).toHaveText('Bank 30:00');
});

test('Doppeltippen zoomt nicht, Zwei-Finger-Zoom bleibt erlaubt (Z1)', async ({ page }) => {
  await page.goto('./');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).touchAction)).toBe('manipulation');
  const viewport = await page.locator('meta[name="viewport"]').getAttribute('content');
  expect(viewport).not.toMatch(/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\D|$)/);
});

test('Doppeltippen zoomt auch in der Spielansicht nicht: jedes Element hat touch-action manipulation (Z1)', async ({ page }) => {
  await createGame(page, 5);
  const values = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('body, body *')]
      .filter((e) => e.getClientRects().length > 0 && !e.matches('input, select, textarea'))
      .map((e) => getComputedStyle(e).touchAction)
      .filter((v) => v !== 'manipulation'),
  );
  expect(values, 'Elemente ohne touch-action: manipulation').toEqual([]);
});

test('Eingabefelder behalten touch-action auto, damit die Tastatur erscheint (Z3)', async ({ page }) => {
  await page.goto('./neues-spiel');
  await page.getByRole('button', { name: 'Weiter' }).click();
  const input = page.getByTestId('player-row').first().getByRole('textbox');
  expect(await input.evaluate((e) => getComputedStyle(e).touchAction)).toBe('auto');
});

test('Installierte App (standalone): Zoom ganz aus (Z2)', async ({ page }) => {
  await page.addInitScript(() => {
    const original = window.matchMedia.bind(window);
    window.matchMedia = (q: string) =>
      q === '(display-mode: standalone)' ? ({ ...original(q), matches: true, media: q } as MediaQueryList) : original(q);
  });
  await page.goto('./');
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /maximum-scale=1.*user-scalable=no/);
});

test('Safari-Tab: Viewport bleibt skalierbar (Z1)', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', 'width=device-width, initial-scale=1, viewport-fit=cover');
});

test('Versionsanzeige nur auf Start und Einstellungen, nicht im Spiel; kein Nachfedern im Spiel (A3, A4)', async ({ page }) => {
  await page.goto('./');
  const version = page.getByTestId('build-version');
  await expect(version).toBeVisible();
  expect(await version.evaluate((e) => getComputedStyle(e.closest('footer')!).position)).not.toBe('fixed');
  await createGame(page, 3);
  await expect(page.getByTestId('build-version')).toHaveCount(0);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY)).toBe('none');
});
