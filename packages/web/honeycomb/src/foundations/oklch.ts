type Matrix = [number[], number[], number[]];

const times = (m: Matrix, v: number[]) =>
  m.map(row => row.reduce((sum, n, index) => sum + n * v[index], 0));

// Linear RGB to CIE XYZ (D65), per CSS Color 4.
const toXyz: Record<string, Matrix> = {
  'display-p3': [
    [0.4865709486, 0.2656676932, 0.1982172852],
    [0.2289745641, 0.6917385218, 0.0792869141],
    [0, 0.0451133819, 1.0439443689],
  ],
  srgb: [
    [0.4123907993, 0.3575843394, 0.1804807884],
    [0.2126390059, 0.7151686788, 0.0721923154],
    [0.0193308187, 0.1191947798, 0.9505321522],
  ],
};
const xyzToLms: Matrix = [
  [0.8189330101, 0.3618667424, -0.1288597137],
  [0.0329845436, 0.9293118715, 0.0361456387],
  [0.0482003018, 0.2643662691, 0.633851707],
];
const lmsToLab: Matrix = [
  [0.2104542553, 0.793617785, -0.0040720468],
  [1.9779984951, -2.428592205, 0.4505937099],
  [0.0259040371, 0.7827717662, -0.808675766],
];

const toLinear = (n: number) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);

/** A color's components in `colorSpace` as the arguments of a CSS `oklch()`. */
export function oklch(colorSpace: string, components: number[]): string {
  const lms = times(xyzToLms, times(toXyz[colorSpace], components.map(toLinear)));
  const [l, a, b] = times(lmsToLab, lms.map(Math.cbrt));
  const chroma = Math.hypot(a, b);
  const hue = (Math.atan2(b, a) * 180) / Math.PI;
  // A gray has no hue; the angle would only be rounding noise.
  const h = chroma < 0.0005 ? 'none' : ((hue + 360) % 360).toFixed(1);

  return `${l.toFixed(3)} ${chroma.toFixed(3)} ${h}`;
}
