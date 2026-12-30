import { TestBed } from '@angular/core/testing';
import { memoryStorage } from './memory-storage';
import { SOUND_KEY, SoundPrefs, TONES } from './sound-prefs';
import { STORAGE } from './storage';

/** M8 W4, W5: Warntöne an/aus und Ton-Auswahl, als Geräte-Einstellung gespeichert. */
describe('SoundPrefs (M8 W4, W5)', () => {
  function create(storage = memoryStorage()) {
    TestBed.configureTestingModule({ providers: [{ provide: STORAGE, useValue: storage }] });
    return TestBed.inject(SoundPrefs);
  }

  it('Standard: an, Sensor-Ping; fünf Töne', () => {
    const p = create();
    expect(p.enabled()).toBe(true);
    expect(p.tone()).toBe('ping');
    expect(TONES).toEqual(['ping', 'comm', 'gong', 'alarm', 'crystal']);
  });

  it('Umschalten und Ton wählen bleiben nach dem Neuladen erhalten', () => {
    const storage = memoryStorage();
    const p = create(storage);
    p.toggle();
    p.setTone('gong');
    expect(JSON.parse(storage.getItem(SOUND_KEY)!)).toEqual({ enabled: false, tone: 'gong' });
    TestBed.resetTestingModule();
    const again = create(storage);
    expect([again.enabled(), again.tone()]).toEqual([false, 'gong']);
  });

  it('beschädigte oder unbekannte Daten → Standard', () => {
    const storage = memoryStorage();
    storage.setItem(SOUND_KEY, '{"enabled":"ja","tone":"tröte"}');
    const p = create(storage);
    expect([p.enabled(), p.tone()]).toEqual([true, 'ping']);
  });

  it('ohne Speicher: funktioniert für die Sitzung', () => {
    const p = create(null as never);
    p.setEnabled(false);
    expect(p.enabled()).toBe(false);
  });
});
