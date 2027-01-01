import { afterNextRender, Component, computed, inject, Injector, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PLAYER_COLORS, availableFactions, colorLabel, factionLabel, formatDuration, type PresetId, type Variants } from '@twilight-timer/domain';
import { I18n } from '../core/i18n/i18n';
import type { MessageKey } from '../core/i18n/messages';
import { colorEdge, colorHex } from '../core/player-color';
import { GameSession } from '../game/game-session';
import { SettingsStore } from '../settings/settings-store';
import { FactionBadge } from '../core/faction-badge';
import { FactionPicker } from './faction-picker';
import { isTone, TONES, type ToneId } from '../core/sound-prefs';
import { TonePlayer } from '../core/tone-player';
import { NewGameDraftStore } from './new-game-draft-store';
import { addPlayer, maxPlayers, movePlayer, removePlayer, setPlayer, setVariant, step2Problems, toSetup } from './new-game-draft';

/** Neues Spiel in drei Schritten (M2: N1–N4). */
@Component({
  selector: 'app-new-game-page',
  imports: [RouterLink, FactionPicker, FactionBadge],
  templateUrl: './new-game-page.html',
  styleUrl: './new-game-page.scss',
})
export class NewGamePage {
  private readonly session = inject(GameSession);
  private readonly settings = inject(SettingsStore);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  /** Knopf, der die Völkerauswahl geöffnet hat – bekommt danach den Fokus zurück. */
  private opener: HTMLElement | null = null;

  private readonly store = inject(NewGameDraftStore);
  protected readonly step = this.store.step;
  protected readonly draft = this.store.draft;
  protected readonly tone = this.store.tone;
  protected readonly tones = TONES;
  private readonly tonePlayer = inject(TonePlayer);
  /** Schlüssel des Spielers, für den gerade das Volk gewählt wird. */
  protected readonly picking = signal<number | null>(null);
  protected readonly startError = signal<string | null>(null);

  protected readonly colors = PLAYER_COLORS;
  protected readonly config = this.settings.config;
  protected readonly presetLabel = computed(() => this.t(`settings.preset.${this.config().preset satisfies PresetId}` as MessageKey));

  protected colorLabel(id: string | null): string {
    return colorLabel(id ?? '', this.i18n.lang());
  }

  protected factionLabel(id: string | null): string {
    return factionLabel(id ?? '', this.i18n.lang());
  }
  protected readonly variantSwitches: readonly { key: keyof Variants; label: string }[] = [
    { key: 'pok', label: 'Prophecy of Kings' },
    { key: 'thundersEdge', label: "Thunder's Edge" },
    { key: 'discordantStars', label: 'Discordant Stars' },
    { key: 'monuments', label: 'Monuments+' },
  ];

  protected readonly max = computed(() => maxPlayers(this.draft()));
  protected readonly problems = computed(() => step2Problems(this.draft()));
  protected readonly factions = computed(() => availableFactions(this.draft().variants));
  protected readonly takenColors = computed(() => new Set(this.draft().players.map((p) => p.color).filter((c) => c !== null)));
  protected readonly takenFactions = computed(() => new Set(this.draft().players.map((p) => p.factionId).filter((f) => f !== null)));
  protected readonly pickingPlayer = computed(() => this.draft().players.find((p) => p.key === this.picking()) ?? null);
  protected readonly expansionsText = computed(() => {
    const v = this.draft().variants;
    return [this.t('newGame.baseGame'), v.pok && 'Prophecy of Kings', v.thundersEdge && "Thunder's Edge", v.discordantStars && 'Discordant Stars', v.monuments && 'Monuments+']
      .filter(Boolean)
      .join(', ');
  });

  /** Startbank mit Abweichungen je Spieler (M8-B B4), z. B. „30:00 · Ben 35:30“. */
  protected readonly startBankText = computed(() => {
    const standard = this.config().startBankSec;
    const { players, bankOverrides } = this.draft();
    const deviations = players
      .filter((p) => bankOverrides[p.key] !== undefined && bankOverrides[p.key] !== standard)
      .map((p) => `${p.name.trim()} ${formatDuration(bankOverrides[p.key]!)}`);
    return [formatDuration(standard), ...deviations].join(' · ');
  });

  protected readonly colorHex = colorHex;
  protected readonly colorEdge = colorEdge;

  constructor() {
    // Rückweg aus den Einstellungen (M7-V R2) behält die Eingaben; sonst beginnt „Neues Spiel“ frisch.
    if (!inject(ActivatedRoute).snapshot.queryParamMap.has('fortsetzen')) this.store.reset();
  }

  protected toneLabel(id: ToneId): string {
    return this.t(`tone.${id}` as MessageKey);
  }

  protected selectTone(value: string): void {
    if (isTone(value)) this.tone.set(value);
  }

  protected previewTone(): void {
    this.tonePlayer.play(this.tone());
  }

  protected openPicker(key: number, opener: HTMLElement): void {
    this.opener = opener;
    this.picking.set(key);
  }

  protected closePicker(): void {
    this.picking.set(null);
    const opener = this.opener;
    afterNextRender(() => opener?.focus(), { injector: this.injector });
  }

  protected setVariant(key: keyof Variants, value: boolean): void {
    this.draft.update((d) => setVariant(d, key, value));
  }
  protected setName(key: number, name: string): void {
    this.draft.update((d) => setPlayer(d, key, { name }));
  }
  protected setColor(key: number, color: string): void {
    this.draft.update((d) => setPlayer(d, key, { color }));
  }
  protected chooseFaction(factionId: string): void {
    const key = this.picking();
    if (key !== null) this.draft.update((d) => setPlayer(d, key, { factionId }));
    this.closePicker();
  }
  protected move(key: number, direction: -1 | 1): void {
    this.draft.update((d) => movePlayer(d, key, direction));
  }
  protected add(): void {
    this.draft.update(addPlayer);
  }
  protected remove(key: number): void {
    this.draft.update((d) => removePlayer(d, key));
  }

  protected start(): void {
    const result = this.session.start(toSetup(this.draft()), this.config(), Date.now(), this.tone());
    if (!result.ok) {
      this.startError.set(this.t('newGame.startError'));
      return;
    }
    void this.router.navigateByUrl('/spiel');
  }
}
