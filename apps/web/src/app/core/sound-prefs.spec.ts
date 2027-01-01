import { TestBed } from '@angular/core/testing';
import { memoryStorage } from './memory-storage';
import { DEFAULT_TONE, SOUND_KEY, SoundPrefs, TONES } from './sound-prefs';
import { STORAGE } from './storage';

/** M8 W5 / M8-T T1, T5: Warntöne an/aus (Gerät) und Standardton für neue Spiele. */
describe('SoundPrefs (M8, M8-T)', () => {
  function create(storage = memoryStorage()) {
    TestBed.configureTestingModule({ providers: [{ provide: STORAGE, useValue: storage }] });
    return TestBed.inject(SoundPrefs);
  }

  it('18 Töne, Standard Brücken-Glocke, Warntöne an (T1)', () => {
    const p = create();
    expect(TONES).toEqual([
      'bridge', 'holo', 'council', 'throne', 'archive', 'wormhole', 'naalu', 'hacan',
      'drum', 'brass', 'choir', 'alert', 'reactor', 'jump', 'transponder', 'relic', 'nekro', 'fracture',
    ]);
    expect(DEFAULT_TONE).toBe('bridge');
    expect([p.enabled(), p.tone()]).toEqual([true, 'bridge']);
  });

  it('Umschalten und Standardton bleiben nach dem Neuladen erhalten', () => {
    const storage = memoryStorage();
    const p = create(storage);
    p.toggle();
    p.setTone('drum');
    expect(JSON.parse(storage.getItem(SOUND_KEY)!)).toEqual({ enabled: false, tone: 'drum' });
    TestBed.resetTestingModule();
    const again = create(storage);
    expect([again.enabled(), again.tone()]).toEqual([false, 'drum']);
  });

  it('alter Ton aus M8 (z. B. „ping“) → Brücken-Glocke, an/aus bleibt erhalten (T5)', () => {
    const storage = memoryStorage();
    storage.setItem(SOUND_KEY, '{"enabled":false,"tone":"ping"}');
    const p = create(storage);
    expect([p.enabled(), p.tone()]).toEqual([false, 'bridge']);
  });

  it('beschädigte Daten → Standard', () => {
    const storage = memoryStorage();
    storage.setItem(SOUND_KEY, '{"enabled":"ja"');
    const p = create(storage);
    expect([p.enabled(), p.tone()]).toEqual([true, 'bridge']);
  });

  it('ohne Speicher: funktioniert für die Sitzung', () => {
    const p = create(null as never);
    p.setEnabled(false);
    expect(p.enabled()).toBe(false);
  });
});
