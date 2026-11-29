import { describe, expect, it } from 'vitest';
import {
  oklchToRgb,
  parseColor,
  rgbToHex,
  rgbToOklch,
} from '../src/core/colorEngine';
import { simulateAllCvd, simulateCvd } from '../src/core/colorMath';
import { ColorHistoryStore } from '../src/core/historyStore';
import { aggregateScannedColors } from '../src/core/pageScanner';
import { createMemoryStorageAdapter } from '../src/licensing';

describe('Core: colorEngine (Björn Ottosson exact OKLCH + HEX/RGB/HSL)', () => {
  it('converts #0EA5E9 accurately to RGB, HSL, and OKLCH and round-trips OKLCH -> RGB', () => {
    const parsed = parseColor('#0ea5e9');
    expect(parsed).not.toBeNull();
    expect(parsed!.hex).toBe('#0EA5E9');
    expect(parsed!.rgb).toEqual({ r: 14, g: 165, b: 233, a: 1 });
    expect(parsed!.hsl.h).toBe(199);
    // Björn Ottosson exact sRGB->OKLCH for #0EA5E9 is oklch(0.6847 0.1479 237.3)
    expect(parsed!.oklch.l).toBeCloseTo(0.685, 2);
    expect(parsed!.oklch.c).toBeCloseTo(0.148, 2);
    expect(parsed!.oklch.h).toBeCloseTo(237.3, 0);

    const backRgb = oklchToRgb(parsed!.oklch);
    expect(Math.abs(backRgb.r - 14)).toBeLessThanOrEqual(1);
    expect(Math.abs(backRgb.g - 165)).toBeLessThanOrEqual(1);
    expect(Math.abs(backRgb.b - 233)).toBeLessThanOrEqual(1);
  });

  it('handles pure white, pure black, rgb(), and oklch() inputs cleanly', () => {
    expect(rgbToOklch({ r: 255, g: 255, b: 255, a: 1 }).l).toBeCloseTo(1, 3);
    expect(rgbToOklch({ r: 0, g: 0, b: 0, a: 1 }).l).toBeCloseTo(0, 3);
    expect(parseColor('rgb(255, 0, 128)')?.hex).toBe('#FF0080');
    const fromOklch = parseColor('oklch(0.685 0.169 237.3)');
    expect(fromOklch).not.toBeNull();
    expect(rgbToHex(fromOklch!.rgb)).toMatch(/^#[0-9A-F]{6}$/);
  });
});

describe('Core: pageScanner & historyStore', () => {
  it('deduplicates, counts frequency, tracks roles, and skips transparent samples', () => {
    const swatches = aggregateScannedColors([
      { color: 'rgb(15, 23, 42)', role: 'background' },
      { color: '#0f172a', role: 'border' },
      { color: 'rgba(0, 0, 0, 0)', role: 'background' },
      { color: 'rgb(14, 165, 233)', role: 'accent' },
    ]);
    expect(swatches).toHaveLength(2);
    expect(swatches[0].hex).toBe('#0F172A');
    expect(swatches[0].count).toBe(2);
    expect(swatches[0].roles).toContain('background');
    expect(swatches[0].roles).toContain('border');
  });

  it('persists color history and deduplicates repeated picks', async () => {
    const store = new ColorHistoryStore(createMemoryStorageAdapter());
    await store.add('#112233');
    await store.add('#445566');
    await store.add('#112233');
    const list = await store.list();
    expect(list).toHaveLength(2);
    expect(list[0].hex).toBe('#112233');
    await store.clear();
    expect(await store.list()).toHaveLength(0);
  });
});

describe('Core: colorMath (Color Vision Deficiency Simulator)', () => {
  it('preserves grayscale invariance across Protanopia, Deuteranopia, Tritanopia, and Achromatopsia', () => {
    const midGray = { r: 128, g: 128, b: 128, a: 1 };
    const results = simulateAllCvd(midGray);
    expect(results).toHaveLength(4);
    for (const entry of results) {
      expect(Math.abs(entry.rgb.r - 128)).toBeLessThanOrEqual(1);
      expect(Math.abs(entry.rgb.g - 128)).toBeLessThanOrEqual(1);
      expect(Math.abs(entry.rgb.b - 128)).toBeLessThanOrEqual(1);
    }
  });

  it('produces clamped [0, 255] distinct CVD outputs on saturated red, green, and blue', () => {
    const pureRed = { r: 255, g: 0, b: 0, a: 1 };
    const pureGreen = { r: 0, g: 255, b: 0, a: 1 };
    const pureBlue = { r: 0, g: 0, b: 255, a: 1 };

    for (const sample of [pureRed, pureGreen, pureBlue]) {
      const sims = simulateAllCvd(sample);
      for (const s of sims) {
        expect(s.rgb.r).toBeGreaterThanOrEqual(0);
        expect(s.rgb.r).toBeLessThanOrEqual(255);
        expect(s.rgb.g).toBeGreaterThanOrEqual(0);
        expect(s.rgb.g).toBeLessThanOrEqual(255);
        expect(s.rgb.b).toBeGreaterThanOrEqual(0);
        expect(s.rgb.b).toBeLessThanOrEqual(255);
        expect(s.hex).toMatch(/^#[0-9A-F]{6}$/);
      }
    }

    const redSims = simulateAllCvd(pureRed);
    const uniqueRedHexes = new Set(redSims.map((s) => s.hex));
    expect(uniqueRedHexes.size).toBe(4);

    // Achromatopsia produces equal R=G=B channels
    const achro = simulateCvd({ r: 14, g: 165, b: 233, a: 1 }, 'achromatopsia');
    expect(achro.r).toBe(achro.g);
    expect(achro.g).toBe(achro.b);
  });
});
