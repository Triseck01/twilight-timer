import { describe, expect, it } from 'vitest';
import { formatDuration, parseDuration } from './format';

describe('formatDuration', () => {
  it.each([
    [90, '1:30'],
    [0, '0:00'],
    [5, '0:05'],
    [1800, '30:00'],
    [3661, '61:01'],
    [-5, '-0:05'],
    [-75, '-1:15'],
  ])('%i s → %s', (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected);
  });

  it('rundet Sekundenbruchteile ab (Restzeit springt nicht zu früh)', () => {
    expect(formatDuration(89.9)).toBe('1:29');
  });

  it('zeigt bei negativen Bruchteilen bereits die angebrochene Überzeit', () => {
    expect(formatDuration(-0.4)).toBe('-0:01');
  });
});

describe('parseDuration (M8-B B2): Eingabe m:ss, h:mm:ss oder ganze Minuten', () => {
  it.each([
    ['30:00', 1800],
    ['32:15', 1935],
    ['0:05', 5],
    ['0:00', 0],
    ['180:00', 10_800],
    ['1:05:30', 3930],
    ['3:00:00', 10_800],
    ['45', 2700],
    [' 12:34 ', 754],
  ])('„%s“ → %i s', (text, seconds) => {
    expect(parseDuration(text)).toBe(seconds);
  });

  it.each(['', 'abc', '1:60', '1:5', '-1:00', '1:2:3', '1:00:60', '12:34:56:78', '1.5'])('„%s“ → null', (text) => {
    expect(parseDuration(text)).toBeNull();
  });
});
