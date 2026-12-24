import { Component, computed, inject, input } from '@angular/core';
import { formatDuration } from '@twilight-timer/domain';
import { I18n } from '../core/i18n/i18n';
import { GameSession } from './game-session';

/**
 * Bank eines Spielers, klein unten links in seiner Fläche (M4, ab M7-V in jeder Phase).
 * Nur Anzeige des gespeicherten Stands; außerhalb der Aktionsphase belastet nichts die Bank.
 * Ohne Bank im Zeitmodell (Startbank 0, keine Gutschrift) und bei Stand 0 entfällt die Anzeige.
 */
@Component({
  selector: 'app-bank-line',
  template: `
    @if (bank(); as b) {
      <span class="bank" data-testid="bank" [class.negative]="b.negative">{{ b.text }}</span>
    }
  `,
  styles: `
    .bank {
      font-size: 1.5rem;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .negative {
      color: var(--tt-danger);
      font-weight: 700;
    }
  `,
})
export class BankLine {
  private readonly session = inject(GameSession);
  private readonly t = inject(I18n).t;
  readonly playerId = input.required<string>();

  protected readonly bank = computed(() => {
    const g = this.session.game();
    const player = g?.players.find((p) => p.id === this.playerId());
    if (!g || !player) return null;
    const noBank = g.config.startBankSec === 0 && !g.config.credit;
    if (noBank && player.bankMs === 0) return null;
    return {
      text: this.t('action.bankValue', { time: formatDuration(Math.round(player.bankMs / 1000)) }),
      negative: player.bankMs < 0,
    };
  });
}
