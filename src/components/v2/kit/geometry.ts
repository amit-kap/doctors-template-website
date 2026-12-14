/**
 * The v2 graphic language: one kit of four elements (arch, disc, orbit, markers) in four compositions.
 * Numbers are the Duet drawing's, in px, measured from the box's top-left in the RTL drawing
 * (x = Duet `left`). The components turn them into rem and logical properties.
 *
 * Rules (Duet sheet "Graphic language v2", docs/v2-plan.md):
 * - Arch: round top, radius half its width; bottom corners about 9% of the width.
 * - Disc: one tint circle, about 5/6 of the arch width, behind the arch's bottom-left corner.
 * - Orbit: two 2px rings with one centre, outer = 1.17 × inner. A doctor photo has the inner ring only.
 *   Sky at 40% (inner) and 28% (outer) on cream or white; white at 90% and 60% on a tint.
 * - Markers sit on a ring: the coral dot on the outer ring, the teal ring on the inner ring,
 *   filled with the surface under it.
 */
export interface Circle { size: number; x: number; y: number }
export interface Orbit extends Circle { radii: number[] }
export interface Teal extends Circle { line: number }
export interface Figure {
  box: [number, number];
  disc: Circle;
  orbit: Orbit;
  arch: { w: number; h: number; x: number; y: number; top: number; bottom: number };
  dot?: Circle;
  teal: Teal;
}

/** Arch compositions: a generated scene (two rings, both markers) or a doctor photo (one ring, teal only). */
export const FIGURES = {
  /** Home hero, desktop. */
  hero: {
    box: [520, 640],
    disc: { size: 352, x: -43, y: 313 },
    orbit: { size: 560, x: -20, y: -44, radii: [278, 238] },
    arch: { w: 424, h: 592, x: 48, y: 24, top: 212, bottom: 40 },
    dot: { size: 20, x: 0, y: 104 },
    teal: { size: 32, x: 481, y: 195, line: 4 },
  },
  /** Home hero, phone. */
  heroSm: {
    box: [350, 384],
    disc: { size: 216, x: -20, y: 152 },
    orbit: { size: 344, x: 3, y: -28, radii: [168, 144] },
    arch: { w: 256, h: 356, x: 47, y: 16, top: 128, bottom: 28 },
    dot: { size: 16, x: 16, y: 62 },
    teal: { size: 24, x: 306, y: 117, line: 3 },
  },
  /** Page head with a generated image (Treatment areas, Appointment, Accessibility, Privacy). Desktop only. */
  head: {
    box: [360, 400],
    disc: { size: 248, x: -33, y: 171 },
    orbit: { size: 392, x: -16, y: -48, radii: [194, 166] },
    arch: { w: 296, h: 384, x: 32, y: 0, top: 148, bottom: 28 },
    dot: { size: 16, x: -2, y: 55 },
    teal: { size: 24, x: 333, y: 119, line: 3 },
  },
  /** Page head with the doctor (About, topic pages), desktop. */
  doctor: {
    box: [420, 480],
    disc: { size: 300, x: -46, y: 202 },
    orbit: { size: 408, x: 8, y: -24, radii: [202] },
    arch: { w: 360, h: 460, x: 32, y: 0, top: 180, bottom: 32 },
    teal: { size: 24, x: 401, y: 147, line: 3 },
  },
  /** Doctor page head, phone (About). */
  doctorSm: {
    box: [300, 372],
    disc: { size: 212, x: -33, y: 173 },
    orbit: { size: 290, x: 5, y: -17, radii: [143] },
    arch: { w: 256, h: 356, x: 22, y: 0, top: 128, bottom: 28 },
    teal: { size: 20, x: 282, y: 103, line: 3 },
  },
  /** Doctor page head, phone, shorter arch (topic pages). */
  doctorSmShort: {
    box: [300, 336],
    disc: { size: 212, x: -33, y: 137 },
    orbit: { size: 290, x: 5, y: -17, radii: [143] },
    arch: { w: 256, h: 320, x: 22, y: 0, top: 128, bottom: 28 },
    teal: { size: 20, x: 282, y: 103, line: 3 },
  },
  /** Home about panel portrait, desktop (a caption sits under the arch). */
  portrait: {
    box: [392, 520],
    disc: { size: 300, x: -62, y: 182 },
    orbit: { size: 408, x: -8, y: -24, radii: [202] },
    arch: { w: 360, h: 440, x: 16, y: 0, top: 180, bottom: 32 },
    teal: { size: 24, x: 385, y: 147, line: 3 },
  },
  /** Home about panel portrait, phone. */
  portraitSm: {
    box: [260, 288],
    disc: { size: 184, x: -12, y: 114 },
    orbit: { size: 254, x: 21, y: -15, radii: [125] },
    arch: { w: 224, h: 272, x: 36, y: 0, top: 112, bottom: 24 },
    teal: { size: 20, x: 262, y: 89, line: 3 },
  },
} satisfies Record<string, Figure>;
export type FigureName = keyof typeof FIGURES;

/** Tinted-panel compositions: orbit on the top-left corner, a peach disc clipped bottom-right, both markers. */
export interface Panel {
  orbit: Orbit;
  /** Disc: x and y are its distance outside the bottom-right corner (Duet right / bottom). */
  disc: { size: number; right: number; bottom: number };
  dot: Circle;
  teal: Teal;
}
export const PANELS = {
  /** Closing panel, desktop (1248 × 632). */
  panel: {
    orbit: { size: 776, x: -388, y: -388, radii: [386, 330] },
    disc: { size: 360, right: -96, bottom: -136 },
    dot: { size: 20, x: 363, y: 90 },
    teal: { size: 32, x: 108, y: 290, line: 4 },
  },
  /** Closing panel, phone. */
  panelSm: {
    orbit: { size: 378, x: -189, y: -189, radii: [187, 160] },
    disc: { size: 220, right: -80, bottom: -96 },
    dot: { size: 16, x: 173, y: 40 },
    teal: { size: 24, x: 2, y: 147, line: 3 },
  },
  /** The small sample on the graphic-language sheet (360 × 220). */
  sample: {
    orbit: { size: 304, x: -152, y: -152, radii: [150, 128] },
    disc: { size: 140, right: -40, bottom: -52 },
    dot: { size: 12, x: 139, y: 33 },
    teal: { size: 18, x: 39, y: 110, line: 3 },
  },
} satisfies Record<string, Panel>;
export type PanelName = keyof typeof PANELS;

/** Tinted-card orbit: centred on the corner opposite the icon badge (bottom-left in RTL), clipped by the card. */
export const CARD_ORBITS = {
  /** Tall card (home, desktop, 282 × 376). */
  tall: { size: 236, radii: [117, 100] },
  /** Row card (home phone, Treatment areas). */
  row: { size: 154, radii: [75, 64] },
} as const;
export type CardOrbitName = keyof typeof CARD_ORBITS;

export const rem = (px: number) => `${px / 16}rem`;
