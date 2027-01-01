import { expect, test, type Page } from '@playwright/test';
import { choose, createGame, expectNoA11yViolations, fillPlayer, playThroughActionPhase, SAFE_AREA, simulateSafeArea, withoutAnnouncement, type TestPlayer } from './fixtures';

/**
 * M7-UI: Das iPad quer wird ausgenutzt (U1–U8). Gemessen in CSS-Pixeln (iPad Pro 11 quer: 1194 × 834).
 * U1: Der Inhalt der Hauptspalte reicht bis an den unteren Rand (abzüglich Rand von 2 rem + Toleranz).
 */
async function expectLandscapeUsed(page: Page, logo: string | null) {
  if (logo) await expect(page.locator(logo)).toBeVisible();
  const m = await page.evaluate(([logoSel, safe]) => {
    const main = document.querySelector('main.main')!;
    // Der Seitenrahmen (.layout) reicht absichtlich bis an den Rand (Hintergrund, A1) – gemessen wird der Inhalt darin.
    const visible = [...document.querySelectorAll('app-game-page .layout *')].filter(
      (e) => e.getClientRects().length > 0 && !e.closest('[role="dialog"]') && getComputedStyle(e).position !== 'fixed',
    );
    const top = Math.min(...visible.map((e) => e.getBoundingClientRect().top));
    const lowest = Math.max(...visible.map((e) => e.getBoundingClientRect().bottom));
    const bottoms = [...main.querySelectorAll('*')]
      // nur sichtbarer Inhalt: Elemente ohne Kinder oder mit Rahmen (gestreckte Hüllen zählen nicht)
      .filter((e) => e.getClientRects().length > 0 && !e.closest('[role="dialog"]'))
      .filter((e) => e.children.length === 0 || parseFloat(getComputedStyle(e).borderBottomWidth) > 0)
      .map((e) => e.getBoundingClientRect().bottom);
    const big = document.querySelector('app-countdown.large .time');
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const clipped = [...main.querySelectorAll<HTMLElement>('[data-testid$="faction"], [data-testid$="name"], .chip, .label')].filter(
      (e) => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > main.getBoundingClientRect().right + 1,
    );
    const mainRight = main.getBoundingClientRect().right;
    const overflow = [...main.querySelectorAll<HTMLElement>('*')]
      .filter((e) => e.getClientRects().length > 0 && !e.closest('[role="dialog"]') && e.getBoundingClientRect().right > mainRight + 1)
      .map((e) => e.getAttribute('data-testid') ?? e.className);
    return {
      rem,
      overflow,
      scroll: document.documentElement.scrollHeight - window.innerHeight,
      gap: window.innerHeight - safe.bottom - Math.max(...bottoms),
      top,
      lowest,
      clock: big ? parseFloat(getComputedStyle(big).fontSize) / rem : null,
      logo: logoSel ? (document.querySelector(logoSel)?.getBoundingClientRect().width ?? 0) : null,
      clipped: clipped.map((e) => e.textContent?.trim()),
    };
  }, [logo, SAFE_AREA] as const);
  expect(m.scroll, 'kein Scrollen').toBeLessThanOrEqual(0);
  // M8-A A1: nichts unter Statusleiste oder Home-Balken
  expect(m.top, 'nichts unter der Statusleiste (A1)').toBeGreaterThanOrEqual(SAFE_AREA.top);
  expect(m.lowest, 'nichts unter dem Home-Balken (A1)').toBeLessThanOrEqual(await page.evaluate(() => window.innerHeight) - SAFE_AREA.bottom);
  expect(m.gap, 'kein leerer Streifen unten (U1)').toBeLessThanOrEqual(56);
  if (m.clock !== null) expect(m.clock, 'Uhr ≥ 16 rem (U3)').toBeGreaterThanOrEqual(15.99); // krumme Grundgröße → Rundung
  // M8-S S3: Logo wächst mit der Grundgröße (96 px bei 18 px).
  if (m.logo !== null) expect(m.logo, 'Logo ≥ 96 px × Grundgröße/18 (U2, S3)').toBeGreaterThanOrEqual((96 * m.rem) / 18 - 0.5);
  expect(m.clipped, 'nichts abgeschnitten').toEqual([]);
  expect(m.overflow, 'nichts ragt über die Hauptspalte hinaus').toEqual([]);
}

const logoCount = (page: Page, chip: string) => page.getByTestId(chip).locator('img, .initials').count();

/** M8-S S2: iPad Pro 11", iPad 10./Air 11", iPad 9., iPad mini, Safari mit Adressleiste – jeweils quer. */
const SIZES = [
  { width: 1194, height: 834 },
  { width: 1180, height: 820 },
  { width: 1080, height: 810 },
  { width: 1133, height: 744 },
  { width: 1180, height: 750 },
];

for (const size of SIZES) test(`${size.width}×${size.height}: Grundgröße passt sich an, 14–18 px (S1)`, async ({ page }) => {
  await page.setViewportSize(size);
  await page.goto('./');
  const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
  if (size.height === 834) expect(rem).toBe(18);
  expect(rem).toBeGreaterThanOrEqual(14);
  expect(rem).toBeLessThanOrEqual(18);
  if (size.height < 834) expect(rem).toBeLessThan(18);
});

for (const size of SIZES) test(`${size.width}×${size.height} mit Statusleiste: alle Phasen nutzen den Platz, große Logos, Logos in Leisten und „Als Nächstes“ (U1–U6, U8, S2, A1, A2)`, async ({ page }) => {
  await page.setViewportSize(size);
  await simulateSafeArea(page);
  await createGame(page, 5);
  await expect(page.getByTestId('next-picker')).toBeInViewport({ ratio: 1 });
  await expectLandscapeUsed(page, '[data-testid="picker-logo"] img');
  await expect(page.getByTestId('next-picker').locator('img, .initials')).toHaveCount(1); // U5

  for (const card of [5, 8, 1, 4, 2]) await choose(page, card);
  await expectLandscapeUsed(page, '[data-testid="active-logo"] img');
  await expect(page.getByTestId('next-actor')).toBeInViewport({ ratio: 1 });
  expect(await logoCount(page, 'initiative-chip')).toBe(5); // U4
  await expect(page.getByTestId('next-actor').locator('img, .initials')).toHaveCount(1); // U5
  await expectNoA11yViolations(page);

  await page.getByTestId('card-badge-8').click();
  await page.getByRole('button', { name: 'Primär erledigt' }).click();
  await expectLandscapeUsed(page, null);
  expect(await logoCount(page, 'secondary-chip')).toBe(4);
  await page.getByRole('button', { name: 'Rest: alle Nein' }).click();

  await playThroughActionPhase(page);
  await page.getByRole('button', { name: 'Ja', exact: true }).click();
  await expectLandscapeUsed(page, null); // Status
  await page.getByRole('button', { name: 'Weiter', exact: true }).click();
  await expectLandscapeUsed(page, '[data-testid="speaker"] img');
  await page.getByRole('button', { name: 'Vorgelesen', exact: true }).click();
  await expectLandscapeUsed(page, null);
  expect(await logoCount(page, 'queue-chip')).toBe(5);
  await page.getByRole('button', { name: 'Niemand mehr' }).click();
  await expectLandscapeUsed(page, null); // Diskussion
  await page.getByRole('button', { name: 'Diskussion beendet', exact: true }).click();
  await page.getByRole('button', { name: 'Niemand mehr' }).click();
  await expectLandscapeUsed(page, '[data-testid="voter-logo"] img');
  expect(await logoCount(page, 'queue-chip')).toBe(5);
  await expectNoA11yViolations(page);
});

const EIGHT: readonly TestPlayer[] = [
  { name: 'Maximilian', color: 'Rot', search: 'jol', faction: 'The Universities of Jol-Nar' },
  { name: 'Ben', color: 'Schwarz', search: 'mahact', faction: 'The Mahact Gene-Sorcerers' },
  { name: 'Cem', color: 'Neonpink', search: 'vuil', faction: "The Vuil'raith Cabal" },
  { name: 'Dana', color: 'Gold', search: 'nomad', faction: 'The Nomad' },
  { name: 'Emil', color: 'Blau', search: 'keleres', faction: 'The Council Keleres' },
  { name: 'Fritzi', color: 'Grün', search: 'sol', faction: 'The Federation of Sol' },
  { name: 'Gustav', color: 'Lila', search: 'nekro', faction: 'The Nekro Virus' },
  { name: 'Hanne', color: 'Neonorange', search: 'hacan', faction: 'The Emirates of Hacan' },
];

for (const size of [SIZES[0]!, SIZES[3]!]) test(`${size.width}×${size.height} mit Statusleiste: 8 Spieler mit langen Volksnamen: nichts abgeschnitten, kein Scrollen (U8, S2, A2)`, async ({ page }) => {
  await page.setViewportSize(size);
  await simulateSafeArea(page);
  await withoutAnnouncement(page);
  await page.goto('./neues-spiel');
  await page.getByRole('button', { name: 'Weiter' }).click();
  for (let i = 3; i < 8; i++) await page.getByRole('button', { name: 'Spieler hinzufügen' }).click();
  for (let i = 0; i < 8; i++) await fillPlayer(page, i, EIGHT[i]!);
  await page.getByRole('button', { name: 'Weiter' }).click();
  await page.getByRole('button', { name: 'Spiel starten' }).click();
  await expect(page.getByTestId('picker')).toBeVisible();
  await expectLandscapeUsed(page, '[data-testid="picker-logo"] img');
  for (const card of [1, 2, 3, 4, 5, 6, 7, 8]) await choose(page, card);
  await expectLandscapeUsed(page, '[data-testid="active-logo"] img');
  expect(await logoCount(page, 'initiative-chip')).toBe(8);
  await expectNoA11yViolations(page);
});
