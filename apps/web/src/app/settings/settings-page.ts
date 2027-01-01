import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CONFIG_LIMITS, adjustConfig, formatDuration, parseDuration, presetConfig, updateConfig, type Lang, type PresetId } from '@twilight-timer/domain';
import { I18n } from '../core/i18n/i18n';
import { VersionFooter } from '../core/version-footer';
import { colorEdge, colorHex } from '../core/player-color';
import { SoundPrefs, TONES, type ToneId } from '../core/sound-prefs';
import { TonePlayer } from '../core/tone-player';
import { NewGameDraftStore } from '../new-game/new-game-draft-store';
import { resetBankOverrides, setBankOverride } from '../new-game/new-game-draft';
import type { MessageKey } from '../core/i18n/messages';
import { SettingsStore } from './settings-store';

type NumericKey = keyof typeof CONFIG_LIMITS;

/** Zeilen in Anzeige-Reihenfolge; der Feldname ist zugleich Wörterbuch-Schlüssel `settings.<feld>`. */
const ROWS: readonly NumericKey[] = ['turnSec', 'startBankSec', 'bankCapSec', 'strategyPickSec', 'agendaVoteSec', 'discussionSec', 'announceSec'];
const PRESETS: readonly PresetId[] = ['credit', 'hybrid', 'timesOnly', 'custom'];
/** Sprachnamen stehen immer in ihrer eigenen Sprache. */
const LANGUAGES: readonly { readonly id: Lang; readonly name: string }[] = [
  { id: 'de', name: 'Deutsch' },
  { id: 'en', name: 'English' },
];

/** Einstellungen der Zeiten vor dem Anlegen eines Spiels (Konzept §4, §5.1). */
@Component({
  selector: 'app-settings-page',
  imports: [RouterLink, VersionFooter],
  templateUrl: './settings-page.html',
  styleUrl: './settings-page.scss',
})
export class SettingsPage {
  private readonly store = inject(SettingsStore);
  private readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly lang = this.i18n.lang;
  /** Aus „Neues Spiel“ geöffnet → Rückweg dorthin mit allen Eingaben (M7-V R1). */
  protected readonly fromNewGame = inject(ActivatedRoute).snapshot.queryParamMap.get('von') === 'neues-spiel';
  protected readonly languages = LANGUAGES;
  protected readonly config = this.store.config;
  protected readonly presets = PRESETS;
  protected readonly limits = CONFIG_LIMITS;
  /** Obergrenze nur sinnvoll mit Gutschrift (Konzept §4.1). */
  protected readonly rows = computed(() => ROWS.filter((key) => key !== 'bankCapSec' || this.config().credit));

  protected rowLabel(key: NumericKey): string {
    return this.t(`settings.${key}` as MessageKey);
  }

  protected presetLabel(id: PresetId): string {
    return this.t(`settings.preset.${id}` as MessageKey);
  }

  protected setLang(lang: Lang): void {
    this.i18n.setLang(lang);
  }
  protected readonly format = formatDuration;

  protected selectPreset(id: PresetId): void {
    this.store.update(id === 'custom' ? { ...this.config(), preset: 'custom' } : presetConfig(id));
  }

  protected step(key: NumericKey, direction: 1 | -1): void {
    this.store.update(adjustConfig(this.config(), key, direction));
  }

  protected toggle(key: 'credit' | 'creditPass', value: boolean): void {
    this.store.update(updateConfig(this.config(), key, value));
  }

  protected reset(): void {
    this.store.reset();
  }

  // --- Warntöne (M8 W4, W5) ----------------------------------------------------------------
  protected readonly sound = inject(SoundPrefs);
  private readonly tonePlayer = inject(TonePlayer);
  protected readonly tones = TONES;

  protected toneLabel(id: ToneId): string {
    return this.t(`tone.${id}` as MessageKey);
  }

  protected preview(): void {
    this.tonePlayer.play(this.sound.tone());
  }

  // --- Startbank je Spieler (M8-B) ---------------------------------------------------------
  private readonly drafts = inject(NewGameDraftStore);
  protected readonly colorHex = colorHex;
  protected readonly colorEdge = colorEdge;
  protected readonly individualOpen = signal(false);
  /** Schlüssel des Spielers mit ungültiger Eingabe. */
  protected readonly bankError = signal<number | null>(null);
  protected readonly draftPlayers = computed(() => this.drafts.draft().players);

  protected bankText(key: number): string {
    return formatDuration(this.drafts.draft().bankOverrides[key] ?? this.config().startBankSec);
  }

  /** Übernimmt eine gültige Eingabe (0:00–3:00:00), sonst Hinweis und keine Änderung. */
  protected setBank(key: number, input: HTMLInputElement): void {
    const seconds = parseDuration(input.value);
    if (seconds === null || seconds > CONFIG_LIMITS.startBankSec.max) {
      this.bankError.set(key);
      return;
    }
    this.bankError.set(null);
    this.drafts.draft.update((d) => setBankOverride(d, key, seconds));
    input.value = this.bankText(key);
  }

  protected resetBanks(): void {
    this.bankError.set(null);
    this.drafts.draft.update(resetBankOverrides);
  }
}
