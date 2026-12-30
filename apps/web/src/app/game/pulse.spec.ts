import type { Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { Ticker } from '../core/ticker';
import { ActionView } from './action/action-view';
import { AgendaView } from './agenda/agenda-view';
import { at, fakeClock, gameProviders, startGame, toActionPhase, toAgendaIntro } from './game-test-helpers';
import type { GameSession } from './game-session';
import { StrategyView } from './strategy/strategy-view';

/** M8 W1: Die Fläche des Spielers (bzw. das Diskussionsfeld) pulsiert ab der Schwelle. */
describe('Pulsieren in den Ansichten (M8 W1)', () => {
  afterEach(() => localStorage.clear());

  let el: HTMLElement;
  let fixture: ComponentFixture<unknown>;
  let session: GameSession;

  async function render(component: Type<unknown>) {
    fixture = TestBed.createComponent(component);
    el = fixture.nativeElement as HTMLElement;
    await now(fakeClock.now);
  }
  async function now(ms: number) {
    fakeClock.now = ms;
    TestBed.inject(Ticker).refresh();
    await fixture.whenStable();
  }
  const pulsing = (selector: string) => el.querySelector(selector)!.classList.contains('pulse');
  const go = (e: Parameters<GameSession['dispatch']>[0]) => at(session, (fakeClock.now += 1000), e);

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: gameProviders() });
    session = startGame();
  });

  it('Strategie-Wahl: ab 1:00', async () => {
    await render(StrategyView);
    await now(239_000);
    expect(pulsing('[data-testid="picker"]')).toBe(false);
    await now(240_000);
    expect(pulsing('[data-testid="picker"]')).toBe(true);
  });

  it('Aktionsphase: Zugzeit ab 0:30', async () => {
    toActionPhase(session); // Ben ab 0
    await render(ActionView);
    await now(59_000);
    expect(pulsing('section.active')).toBe(false);
    await now(60_000);
    expect(pulsing('section.active')).toBe(true);
  });

  it('Diskussion: ganzes Feld ab 2:00; Abstimmung: ab 1:00', async () => {
    toAgendaIntro(session);
    go({ type: 'agendaRead' });
    go({ type: 'windowClose' });
    const start = fakeClock.now;
    await render(AgendaView);
    await now(start + 360_000);
    expect(pulsing('.panel.discussion')).toBe(true);
    go({ type: 'discussionDone' });
    go({ type: 'windowClose' });
    const voteStart = fakeClock.now;
    await now(voteStart + 59_000);
    expect(pulsing('.voter')).toBe(false);
    await now(voteStart + 60_000);
    expect(pulsing('.voter')).toBe(true);
  });
});
