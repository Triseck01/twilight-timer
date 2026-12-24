import type { Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { formatDuration, presetConfig } from '@twilight-timer/domain';
import { Ticker } from '../core/ticker';
import { ActionView } from './action/action-view';
import { AgendaView } from './agenda/agenda-view';
import { at, fakeClock, gameProviders, startGame, TEST_CONFIG, toActionPhase, toAgendaIntro } from './game-test-helpers';
import type { GameSession } from './game-session';
import { StrategyView } from './strategy/strategy-view';

/** M7-V B1–B3: Bank des Spielers, dessen Uhr läuft, klein unten links – in jeder Phase. */
describe('Bank-Anzeige in allen Phasen (M7-V B1–B3)', () => {
  afterEach(() => localStorage.clear());

  let el: HTMLElement;
  let session: GameSession;

  async function render<T>(component: Type<T>): Promise<ComponentFixture<T>> {
    const fixture = TestBed.createComponent(component);
    el = fixture.nativeElement as HTMLElement;
    TestBed.inject(Ticker).refresh();
    await fixture.whenStable();
    return fixture;
  }
  const bank = (scope: string) => el.querySelector<HTMLElement>(`${scope} [data-testid="bank"]`);
  /** Erwarteter Text aus dem gespeicherten Bankstand (Gutschriften aus der Aktionsphase eingerechnet). */
  const expected = (id: string) => `Bank ${formatDuration(Math.round(session.game()!.players.find((p) => p.id === id)!.bankMs / 1000))}`;
  const go = (e: Parameters<GameSession['dispatch']>[0]) => at(session, (fakeClock.now += 1000), e);

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: gameProviders() });
  });

  it('Strategiephase: Bank des Wählenden in seiner Fläche (B1)', async () => {
    session = startGame();
    await render(StrategyView);
    expect(bank('[data-testid="picker"]')?.textContent?.trim()).toBe('Bank 30:00');
  });

  it('Strategiephase: Wahlzeit belastet die Bank nicht (B2)', async () => {
    session = startGame();
    fakeClock.now = 400_000; // 6:40 – Wahlzeit 5:00 überzogen
    await render(StrategyView);
    expect(bank('[data-testid="picker"]')?.textContent?.trim()).toBe('Bank 30:00');
  });

  it('negative Bank wird rot markiert (B3)', async () => {
    session = startGame();
    for (let i = 0; i < 31; i++) go({ type: 'adjustBank', playerId: 'p1', deltaMs: -60_000 });
    await render(StrategyView);
    const b = bank('[data-testid="picker"]')!;
    expect(b.textContent?.trim()).toBe('Bank -1:00');
    expect(b.classList).toContain('negative');
  });

  it('„Nur Zeiten“ (Startbank 0, ohne Gutschrift): keine Bank-Anzeige, solange die Bank 0 ist (B3)', async () => {
    session = startGame(undefined, { ...presetConfig('timesOnly'), announceSec: 0 });
    await render(StrategyView);
    expect(bank('[data-testid="picker"]')).toBeNull();
  });

  it('Sekundärphase: Bank des Gefragten in der Frage-Fläche (B1)', async () => {
    session = startGame(undefined, TEST_CONFIG);
    toActionPhase(session); // Ben am Zug
    go({ type: 'adjustBank', playerId: 'p3', deltaMs: 60_000 }); // Cem: 31:00
    go({ type: 'useCard', card: 8 });
    go({ type: 'primaryDone' }); // Sekundär: zuerst Cem
    await render(ActionView);
    expect(bank('.question')?.textContent?.trim()).toBe('Bank 31:00');
  });

  it('Agenda-Fenster: Bank des Gefragten (B1)', async () => {
    session = startGame();
    toAgendaIntro(session);
    go({ type: 'agendaRead' }); // „Sobald“ ab Sprecher Anna
    await render(AgendaView);
    expect(bank('.question')?.textContent?.trim()).toBe(expected('p1'));
  });

  it('Abstimmung: Bank des Abstimmenden in seiner Fläche (B1)', async () => {
    session = startGame();
    toAgendaIntro(session);
    go({ type: 'agendaRead' });
    go({ type: 'windowClose' });
    go({ type: 'discussionDone' });
    go({ type: 'windowClose' });
    await render(AgendaView);
    expect(bank('.voter')?.textContent?.trim()).toBe(expected('p2')); // links vom Sprecher Anna
  });

  it('Aktionsphase: Anzeige bleibt wie bisher (B1)', async () => {
    session = startGame();
    toActionPhase(session);
    await render(ActionView);
    expect(bank('section.active')?.textContent?.trim()).toBe('Bank 30:00');
  });
});
