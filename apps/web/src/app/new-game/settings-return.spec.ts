import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { I18n } from '../core/i18n/i18n';
import { STORAGE } from '../core/storage';
import { SettingsPage } from '../settings/settings-page';
import { NewGamePage } from './new-game-page';

/** M7-V R1–R3: Aus „Neues Spiel“ in die Einstellungen und mit allen Eingaben zurück. */
describe('Einstellungen aus „Neues Spiel“ (M7-V R1–R3)', () => {
  let harness: RouterTestingHarness;
  const el = () => harness.routeNativeElement!;
  const stable = () => harness.fixture.whenStable();
  const button = (name: string) =>
    [...el().querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent ?? '').trim() === name)!;
  const link = (name: string) => [...el().querySelectorAll<HTMLAnchorElement>('a')].find((a) => a.textContent?.trim() === name);
  const rows = () => [...el().querySelectorAll<HTMLElement>('[data-testid="player-row"]')];

  async function fillPlayer(index: number, name: string, color: string, search: string, label: string) {
    const row = rows()[index]!;
    const input = row.querySelector<HTMLInputElement>('input[type=text]')!;
    input.value = name;
    input.dispatchEvent(new Event('input'));
    row.querySelector<HTMLInputElement>(`input[type=radio][value="${color}"]`)!.click();
    await stable();
    row.querySelector<HTMLButtonElement>('[data-testid="choose-faction"]')!.click();
    await stable();
    const searchBox = el().querySelector<HTMLInputElement>('[data-testid="faction-search"]')!;
    searchBox.value = search;
    searchBox.dispatchEvent(new Event('input'));
    await stable();
    [...el().querySelectorAll<HTMLButtonElement>('[data-testid="faction-option"]')].find((b) => b.textContent?.includes(label))!.click();
    await stable();
  }

  async function follow(a: HTMLAnchorElement | undefined) {
    expect(a, 'Link fehlt').toBeTruthy();
    a!.click();
    await stable();
  }

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', children: [] },
          { path: 'neues-spiel', component: NewGamePage },
          { path: 'einstellungen', component: SettingsPage },
        ]),
        { provide: STORAGE, useValue: null },
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it('Rückweg zu Schritt 3 mit allen Eingaben; Zusammenfassung zeigt die neuen Zeiten (R1, R2)', async () => {
    await harness.navigateByUrl('/neues-spiel');
    (el().querySelector<HTMLInputElement>('input[name="thundersEdge"]')!).click();
    (el().querySelector<HTMLInputElement>('input[name="monuments"]')!).click();
    await stable();
    button('Weiter').click();
    await stable();
    await fillPlayer(0, 'Anna', 'red', 'sol', 'The Federation of Sol');
    await fillPlayer(1, 'Ben', 'black', 'naalu', 'The Naalu Collective');
    await fillPlayer(2, 'Cem', 'neon-pink', 'bastion', 'The Last Bastion');
    button('Weiter').click();
    await stable();

    await follow(link('Zeiten ändern'));
    expect(el().querySelector('h1')?.textContent).toContain('Einstellungen');
    expect(link('← Start')).toBeUndefined();
    button('Hybrid').click();
    await stable();
    await follow(link('← Zurück zu Neues Spiel'));

    expect(el().querySelector('h2')?.textContent).toContain('3/3');
    const summary = el().querySelector('[data-testid="summary"]')!.textContent!;
    expect(summary).toMatch(/Anna[\s\S]*Ben[\s\S]*Cem/);
    expect(summary).toContain('The Last Bastion');
    expect(summary).toContain("Thunder's Edge");
    expect(summary).toContain('Monuments+');
    expect(summary).toContain('Hybrid');
  });

  it('aus dem Hauptmenü geöffnet: weiter „← Start“ (R3)', async () => {
    await harness.navigateByUrl('/einstellungen');
    expect(link('← Start')).toBeTruthy();
    expect(link('← Zurück zu Neues Spiel')).toBeUndefined();
  });

  it('„Neues Spiel“ ohne Rückweg beginnt frisch bei Schritt 1', async () => {
    await harness.navigateByUrl('/neues-spiel');
    button('Weiter').click();
    await stable();
    await harness.navigateByUrl('/');
    await harness.navigateByUrl('/neues-spiel');
    expect(el().querySelector('h2')?.textContent).toContain('1/3');
  });

  it('auf Englisch: „← Back to new game“ (R4)', async () => {
    TestBed.inject(I18n).setLang('en');
    await harness.navigateByUrl('/einstellungen?von=neues-spiel');
    expect(link('← Back to new game')).toBeTruthy();
  });
});
