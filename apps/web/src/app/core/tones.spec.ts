import { TONES } from './sound-prefs';
import { TONE_DESIGNS } from './tones';

/** M8-T T1: Jeder wählbare Ton hat einen Klang, es gibt keine verwaisten Klänge. */
describe('Töne (M8-T T1)', () => {
  it('jeder Ton hat genau einen Entwurf', () => {
    expect(Object.keys(TONE_DESIGNS).sort()).toEqual([...TONES].sort());
  });
});
