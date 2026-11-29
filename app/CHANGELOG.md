# Changelog

## [1.1.0] - 2026-11-29

### Added
- **Color Vision Deficiency (Colorblindness) Simulator (Free):**
  - Added exact linear-sRGB Viénot/Machado 3×3 matrix simulation (`simulateCvd`, `simulateAllCvd` in `src/core/colorMath.ts`) for **Protanopia**, **Deuteranopia**, **Tritanopia**, and **Achromatopsia**.
  - Added a 4-swatch **Colorblind Preview** strip directly in the Picker tab (click any simulated swatch to copy its HEX).

## [1.0.0] - 2026-11-27

### Added
- Cross-browser MV3 Eyedropper (`window.EyeDropper` + Firefox `captureVisibleTab` 11×11 Canvas loupe fallback), exact Björn Ottosson OKLCH conversion, reliable clipboard copy, 200-color persistent history, Page Palette Scanner, WCAG 2.2 + APCA `Lc` Contrast Auditor with OKLCH compliant shade solver, Design Token Exporter (Tailwind v4 `@theme` / CSS Vars / W3C JSON), and Swatch Boards.
