type Ease = 'linear' | 'ease-in' | 'ease-out';

/** One keyframe of the bee: where it is, then how long and on what curve it takes to reach the next. */
type Frame = readonly [x: number, y: number, seconds: number, ease: Ease];

// The 35 keyframes of Illustration / Empty hive in Figma (Components / Layouts), in a 216 by 144 box.
// The bee flies into the door, eases back, rests while it sweats twice, then loops over the hive.
export const bee: readonly Frame[] = [
  [186, 54, 0.144, 'linear'],
  [180, 72, 0.193, 'linear'],
  [162, 90, 0.164, 'linear'],
  [144, 102, 0.3, 'ease-in'],
  [108, 108, 0.45, 'ease-out'],
  [126, 102, 0.18, 'ease-out'],
  [126, 102, 0.32, 'ease-out'],
  [126, 102, 0, 'linear'],
  [126, 102, 0.18, 'ease-out'],
  [126, 102, 0.32, 'ease-out'],
  [126, 102, 0, 'linear'],
  [126, 102, 0.35, 'ease-in'],
  [138, 84, 0.164, 'linear'],
  [156, 72, 0.164, 'linear'],
  [174, 60, 0.164, 'linear'],
  [186, 42, 0.144, 'linear'],
  [180, 24, 0.164, 'linear'],
  [162, 12, 0.187, 'linear'],
  [138, 6, 0.187, 'linear'],
  [114, 0, 0.182, 'linear'],
  [90, 0, 0.187, 'linear'],
  [66, 6, 0.164, 'linear'],
  [48, 18, 0.164, 'linear'],
  [36, 36, 0.164, 'linear'],
  [24, 54, 0.136, 'linear'],
  [24, 72, 0.102, 'linear'],
  [30, 84, 0.144, 'linear'],
  [36, 66, 0.144, 'linear'],
  [42, 48, 0.164, 'linear'],
  [54, 30, 0.193, 'linear'],
  [72, 12, 0.203, 'linear'],
  [96, 0, 0.227, 'linear'],
  [126, 0, 0.232, 'linear'],
  [156, 6, 0.227, 'linear'],
  [180, 24, 0.232, 'linear'],
];

/** Where the bee rests, and the frames (counted from 0) in which a burst of sweat starts. */
export const rest = { x: 126, y: 102, bursts: [5, 8] } as const;

/** How far each of the three sweat pixels is from the bee's middle when it shows, and when it is gone. */
export const sweat = [
  { shown: [-6, -7], gone: [-10, -11] },
  { shown: [1, -10], gone: [2, -16] },
  { shown: [8, -6], gone: [13, -10] },
] as const;
