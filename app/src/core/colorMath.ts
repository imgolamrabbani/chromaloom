import {
  linearToSrgbChannel,
  rgbToHex,
  srgbChannelToLinear,
} from './colorEngine';
import type { RgbColor } from './types';

export type CvdMode =
  | 'protanopia'
  | 'deuteranopia'
  | 'tritanopia'
  | 'achromatopsia';

export interface CvdSimulationEntry {
  mode: CvdMode;
  label: string;
  rgb: RgbColor;
  hex: string;
}

// Machado / Viénot linear-sRGB 3x3 simulation matrices (row sums = 1.0 -> grayscale invariant)
const CVD_MATRICES: Record<CvdMode, readonly [number, number, number, number, number, number, number, number, number]> = {
  protanopia: [
    0.152286, 1.052583, -0.204868,
    0.114503, 0.786281, 0.099216,
    -0.003882, -0.048116, 1.051998,
  ],
  deuteranopia: [
    0.367322, 0.860646, -0.227968,
    0.280085, 0.672501, 0.047413,
    -0.01182, 0.04294, 0.968881,
  ],
  tritanopia: [
    1.255528, -0.076749, -0.178779,
    -0.078411, 0.930809, 0.147602,
    0.004733, 0.691367, 0.3039,
  ],
  achromatopsia: [
    0.2126, 0.7152, 0.0722,
    0.2126, 0.7152, 0.0722,
    0.2126, 0.7152, 0.0722,
  ],
};

const CVD_LABELS: Record<CvdMode, string> = {
  protanopia: 'Protanopia',
  deuteranopia: 'Deuteranopia',
  tritanopia: 'Tritanopia',
  achromatopsia: 'Achromatopsia',
};

/**
 * Simulates Color Vision Deficiency (Protanopia, Deuteranopia, Tritanopia, Achromatopsia)
 * in linear sRGB space with strict [0, 255] channel clamping.
 */
export function simulateCvd(rgb: RgbColor, mode: CvdMode): RgbColor {
  const rLin = srgbChannelToLinear(rgb.r);
  const gLin = srgbChannelToLinear(rgb.g);
  const bLin = srgbChannelToLinear(rgb.b);

  const m = CVD_MATRICES[mode];
  const outR = m[0] * rLin + m[1] * gLin + m[2] * bLin;
  const outG = m[3] * rLin + m[4] * gLin + m[5] * bLin;
  const outB = m[6] * rLin + m[7] * gLin + m[8] * bLin;

  return {
    r: linearToSrgbChannel(outR),
    g: linearToSrgbChannel(outG),
    b: linearToSrgbChannel(outB),
    a: rgb.a,
  };
}

export function simulateAllCvd(rgb: RgbColor): CvdSimulationEntry[] {
  const modes: CvdMode[] = [
    'protanopia',
    'deuteranopia',
    'tritanopia',
    'achromatopsia',
  ];
  return modes.map((mode) => {
    const simRgb = simulateCvd(rgb, mode);
    return {
      mode,
      label: CVD_LABELS[mode],
      rgb: simRgb,
      hex: rgbToHex(simRgb),
    };
  });
}
