import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { I18n } from '../core/i18n/i18n';
import { STORAGE } from '../core/storage';
import { GameSession } from '../game/game-session';
import { gameProviders } from '../game/game-test-helpers';
import { SettingsPage } from '../settings/settings-page';
import { TonePlayer } from '../core/tone-player';
import { NewGamePage } from './new-game-page';

/** M8-B B1–B4: Startbank je Spieler im Reiter „Zeiten ändern“ aus „Neues Spiel“ Schritt 3. */
describe('Individuelle Startbank (M8-B)', () => {
  let harness: RouterTestingHarness;
  const el = () => harness.routeNativeElement!;
  const stable = () => harness.fixture.whenStable();
  const button = (name: string) =>
    [...el().querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent ?? '').trim() === name);
  const link = (name: string) => [...el().querySelectorAll<HTMLAnchorElement>('a')].find((a) => a.textContent?.trim() === name);
  const bankInput = (name: string) => el().querySelector<HTMLInputElement>(`input[aria-label="Startbank ${name}"]`);
  const click = async (b: HTMLElement | null | undefined, what: string) => {
    expect(b, `${what} fehlt`).toBeTruthy();
    b!.click();
    await stable();
  };
  async function enter(name: string, value: string) {
    const input = bankInput(name)!;
    input.value = value;
    input.dispatchEvent(new Event('change'));
    await stable();
  }

  async function fill(index: number, name: string, color: string, search: string, label: string) {
    const row = el().querySelectorAll<HTMLElement>('[data-testid="player-row"]')[index]!;
    const input = row.querySelector<HTMLInputElement>('input[type=text]')!;
    input.value = name;
    input.dispatchEvent(new Event('input'));
    row.querySelector<HTMLInputElement>(`input[type=radio][value="${color}"]`)!.click();
    await stable();
    row.querySelector<HTMLButtonElement>('[data-testid="choose-faction"]')!.click();
    await stable();
    const search$ = el().querySelector<HTMLInputElement>('[data-testid="faction-search"]')!;
    search$.value = search;
    search$.dispatchEvent(new Event('input'));
    await stable();
    [...el().querySelectorAll<HTMLButtonElement>('[data-testid="faction-option"]')].find((b) => b.textContent?.includes(label))!.click();
    await stable();
  }

  /** Neues Spiel mit Anna, Ben, Cem bis Schritt 3, dann „Zeiten ändern“ → „Individuell je Spieler“. */
  async function openIndividual() {
    await harness.navigateByUrl('/neues-spiel');
    await click(button('Weiter'), 'Weiter');
    await fill(0, 'Anna', 'red', 'sol', 'The Federation of Sol');
    await fill(1, 'Ben', 'black', 'naalu', 'The Naalu Collective');
    await fill(2, 'Cem', 'neon-pink', 'hacan', 'The Emirates of Hacan');
    await click(button('Weiter'), 'Weiter');
    await click(link('Zeiten ändern'), 'Zeiten ändern');
    await click(button('Individuell je Spieler'), 'Knopf „Individuell je Spieler“');
  }

  let play: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    localStorage.clear();
    play = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', children: [] },
          { path: 'neues-spiel', component: NewGamePage },
          { path: 'einstellungen', component: SettingsPage },
          { path: 'spiel', children: [] },
        ]),
        { provide: STORAGE, useValue: null },
        ...gameProviders(),
        { provide: TonePlayer, useValue: { play } },
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it('Knopf nur aus „Neues Spiel“, nicht aus dem Hauptmenü (B1)', async () => {
    await harness.navigateByUrl('/einstellungen');
    expect(button('Individuell je Spieler')).toBeUndefined();
  });

  it('Liste aller Spieler, vorausgefüllt mit der Startbank (B2)', async () => {
    await openIndividual();
    expect(bankInput('Anna')?.value).toBe('30:00');
    expect(bankInput('Ben')?.value).toBe('30:00');
    expect(bankInput('Cem')?.value).toBe('30:00');
  });

  it('sekundengenau übernehmen; Ungültiges mit Hinweis ablehnen (B2)', async () => {
    await openIndividual();
    await enter('Ben', '35:30');
    expect(bankInput('Ben')?.value).toBe('35:30');
    await enter('Cem', 'abc');
    expect(el().querySelector('[role="alert"]')?.textContent).toContain('0:00 bis 3:00:00');
    await enter('Cem', '3:00:01');
    expect(el().querySelector('[role="alert"]')).toBeTruthy();
    await enter('Cem', '3:00:00');
    expect(el().querySelector('[role="alert"]')).toBeNull();
    expect(bankInput('Cem')?.value).toBe('180:00');
  });

  it('normale Startbank geändert → Geänderte bleiben, übrige ziehen nach; „Alle auf Standard“ (B3)', async () => {
    await openIndividual();
    await enter('Ben', '35:30');
    await click(button('Startbank erhöhen'), 'Startbank erhöhen');
    expect(bankInput('Anna')?.value).toBe('35:00');
    expect(bankInput('Ben')?.value).toBe('35:30');
    await click(button('Alle auf Standard'), 'Alle auf Standard');
    expect(bankInput('Ben')?.value).toBe('35:00');
  });

  it('Zusammenfassung nennt Abweichungen; Spiel startet mit diesen Bänken (B4)', async () => {
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl');
    await openIndividual();
    await enter('Ben', '35:30');
    await click(link('← Zurück zu Neues Spiel'), 'Rückweg');
    expect(el().querySelector('[data-testid="summary"]')?.textContent).toContain('30:00 · Ben 35:30');
    await click(button('Spiel starten'), 'Spiel starten');
    expect(TestBed.inject(GameSession).game()!.players.map((p) => p.bankMs)).toEqual([1_800_000, 2_130_000, 1_800_000]);
  });

  it('auf Englisch (B6)', async () => {
    await openIndividual();
    TestBed.inject(I18n).setLang('en');
    await stable();
    expect(button('Individually per player')).toBeTruthy();
    expect(button('All to default')).toBeTruthy();
  });

  it('Schritt 3: Warnton wählen mit Probehören; bleibt über den Abstecher in die Einstellungen; Spiel startet damit (M8-T T2, T3)', async () => {
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl');
    await openIndividual();
    await click(link('← Zurück zu Neues Spiel'), 'Rückweg');
    const select = el().querySelector<HTMLSelectElement>('select#tone')!;
    expect(select, 'Auswahl fehlt').toBeTruthy();
    expect(select.value).toBe('bridge');
    expect(select.options).toHaveLength(18);
    select.value = 'choir';
    select.dispatchEvent(new Event('change'));
    await stable();
    await click(button('Probehören'), 'Probehören');
    expect(play).toHaveBeenCalledWith('choir');
    await click(link('Zeiten ändern'), 'Zeiten ändern');
    await click(link('← Zurück zu Neues Spiel'), 'Rückweg');
    expect(el().querySelector<HTMLSelectElement>('select#tone')!.value).toBe('choir');
    await click(button('Spiel starten'), 'Spiel starten');
    expect(TestBed.inject(GameSession).tone()).toBe('choir');
  });
});
