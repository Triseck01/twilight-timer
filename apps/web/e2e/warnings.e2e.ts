import { expect, test, type Page } from '@playwright/test';
import { choose, createGame, expectNoA11yViolations, fillPlayer, PLAYERS, withoutAnnouncement } from './fixtures';

/** M8 / M8-B: Warnungen, Töne, Stummschalten, individuelle Startbank. */

/** Zählt erzeugte Töne (Oszillatoren) im Browser, ohne dass etwas zu hören sein muss. */
async function countTones(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __tones: number };
    w.__tones = 0;
    const original = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function (this: AudioContext) {
      w.__tones++;
      return original.call(this);
    };
  });
}
const tones = (page: Page) => page.evaluate(() => (window as unknown as { __tones: number }).__tones);

test('Strategie-Wahl: pulsiert ab 1:00, Ton bei 0:30; stumm über den Lautsprecher-Knopf (W1, W2, W5, W7)', async ({ page }) => {
  await countTones(page);
  await page.clock.install({ time: new Date('2026-12-30T18:00:00Z') });
  await createGame(page, 5);
  const picker = page.getByTestId('picker');
  await page.getByTestId('card-1').click(); // Berührung schaltet Ton frei (Safari)
  await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();

  await page.clock.runFor(235_000);
  await expect(picker).not.toHaveClass(/pulse/);
  await page.clock.runFor(6_000); // noch < 1:00
  await expect(picker).toHaveClass(/pulse/);
  await expectNoA11yViolations(page);
  const before = await tones(page);
  await page.clock.runFor(30_000); // 0:30 überschritten
  await expect.poll(() => tones(page)).toBeGreaterThan(before);

  const sound = page.getByRole('button', { name: 'Warntöne' });
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  const muted = await tones(page);
  await page.clock.runFor(35_000); // Ablauf (0:00) – stumm
  await expect(picker).toHaveClass(/pulse/);
  expect(await tones(page)).toBe(muted);
});

test('Individuelle Startbank aus „Zeiten ändern“; Spiel startet damit (B1–B6)', async ({ page }) => {
  await withoutAnnouncement(page);
  await page.goto('./neues-spiel');
  await page.getByRole('button', { name: 'Weiter' }).click();
  for (let i = 0; i < 3; i++) await fillPlayer(page, i, PLAYERS[i]!);
  await page.getByRole('button', { name: 'Weiter' }).click();
  await page.getByRole('link', { name: 'Zeiten ändern' }).click();

  await page.getByRole('button', { name: 'Individuell je Spieler' }).click();
  const ben = page.getByRole('textbox', { name: 'Startbank Ben' });
  await expect(ben).toHaveValue('30:00');
  await ben.fill('35:30');
  await ben.press('Tab');
  await page.getByRole('textbox', { name: 'Startbank Cem' }).fill('abc');
  await page.getByRole('textbox', { name: 'Startbank Cem' }).press('Tab');
  await expect(page.getByRole('alert')).toContainText('0:00 bis 3:00:00');
  await expectNoA11yViolations(page);
  await page.getByRole('textbox', { name: 'Startbank Cem' }).fill('30:00');
  await page.getByRole('textbox', { name: 'Startbank Cem' }).press('Tab');

  await page.getByRole('link', { name: '← Zurück zu Neues Spiel' }).click();
  await expect(page.getByTestId('start-bank')).toHaveText('30:00 · Ben 35:30');
  await page.getByRole('button', { name: 'Spiel starten' }).click();
  await choose(page, 5); // Anna wählt, Ben ist dran
  await expect(page.getByTestId('picker').getByTestId('bank')).toHaveText('Bank 35:30');
});

test('Einstellungen: Warntöne-Bereich barrierefrei, Standardton wählbar (W4, T5)', async ({ page }) => {
  await page.goto('./einstellungen');
  await expect(page.getByRole('checkbox', { name: 'Warntöne an' })).toBeChecked();
  await page.getByRole('button', { name: 'Chor der Lazax' }).click();
  await expect(page.getByRole('button', { name: 'Chor der Lazax' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Probehören' }).click();
  await expectNoA11yViolations(page);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Chor der Lazax' })).toHaveAttribute('aria-pressed', 'true');
});

test('Warnton je Spiel: beim Anlegen wählen, im Spiel über „Eingriffe“ ändern, bleibt nach dem Neuladen (T2–T4)', async ({ page }) => {
  await countTones(page);
  await withoutAnnouncement(page);
  await page.goto('./neues-spiel');
  await page.getByRole('button', { name: 'Weiter' }).click();
  for (let i = 0; i < 3; i++) await fillPlayer(page, i, PLAYERS[i]!);
  await page.getByRole('button', { name: 'Weiter' }).click();
  const select = page.getByRole('combobox', { name: 'Warnton' });
  await expect(select).toHaveValue('bridge');
  await select.selectOption({ label: 'Kriegstrommel der Flotte' });
  await page.getByRole('button', { name: 'Probehören' }).click();
  await expect.poll(() => tones(page)).toBeGreaterThan(0);
  await expectNoA11yViolations(page);
  await page.getByRole('button', { name: 'Spiel starten' }).click();

  await page.getByRole('button', { name: 'Eingriffe' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Warnton', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Kriegstrommel der Flotte' })).toHaveAttribute('aria-pressed', 'true');
  await expectNoA11yViolations(page);
  await dialog.getByRole('button', { name: 'Nekro-Signal' }).click();
  await expect(dialog.getByRole('button', { name: 'Nekro-Signal' })).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: 'Schließen' }).click();

  await page.reload(); // unter 5 min: Spiel läuft ohne Pause weiter (M7 P2)
  await page.getByRole('button', { name: 'Eingriffe' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Warnton', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Nekro-Signal' })).toHaveAttribute('aria-pressed', 'true');
});
