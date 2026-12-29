/** "hello" as one pen stroke, for the strands to write when the page opens. */

type Curve = [number, number, number, number, number, number];
const START: [number, number] = [0, -6];
/** Cubic curves on a 266 by 104 grid. The baseline is y = 0 and up is negative. */
const CURVES: Curve[] = [
  // h
  [16, -10, 40, -52, 43, -86],
  [45, -103, 32, -104, 29, -86],
  [24, -56, 21, -26, 19, 0],
  [22, -24, 34, -45, 47, -43],
  [58, -41, 51, -20, 51, -10],
  [51, 2, 60, 4, 70, -3],
  // e
  [86, -12, 101, -24, 99, -36],
  [96, -48, 79, -45, 77, -23],
  [76, -4, 90, 4, 105, -3],
  // l
  [127, -14, 147, -60, 149, -87],
  [150, -104, 137, -104, 134, -86],
  [129, -58, 126, -32, 127, -13],
  [128, 1, 139, 4, 149, -4],
  // l
  [171, -16, 190, -60, 192, -87],
  [193, -104, 180, -104, 177, -86],
  [172, -58, 169, -32, 170, -13],
  [171, 1, 181, 4, 190, -5],
  // o
  [199, -15, 205, -43, 226, -43],
  [248, -43, 247, 1, 224, 1],
  [201, 1, 203, -36, 222, -42],
  [234, -46, 246, -33, 266, -40],
];
const STEPS = 40;
const CENTER: [number, number] = [133, -48];
const SCALE = 0.0195;

export const HELLO_POINTS = 112;

/** Evenly spaced points along the stroke, as x, y pairs in scene units. */
export function helloPath() {
  const points: [number, number][] = [];
  let [x, y] = START;
  for (const [x1, y1, x2, y2, x3, y3] of CURVES) {
    for (let step = 0; step < STEPS; step++) {
      const t = step / STEPS;
      const m = 1 - t;
      const [a, b, c, d] = [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t];
      points.push([
        a * x + b * x1 + c * x2 + d * x3,
        a * y + b * y1 + c * y2 + d * y3,
      ]);
    }
    [x, y] = [x3, y3];
  }
  points.push([x, y]);

  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    lengths.push(lengths[i - 1] + Math.hypot(bx - ax, by - ay));
  }

  const path = new Float32Array(HELLO_POINTS * 2);
  let from = 0;
  for (let i = 0; i < HELLO_POINTS; i++) {
    const target = (lengths[lengths.length - 1] * i) / (HELLO_POINTS - 1);
    while (from < points.length - 2 && lengths[from + 1] < target) from++;
    const span = lengths[from + 1] - lengths[from] || 1;
    const mix = (target - lengths[from]) / span;
    for (const axis of [0, 1] as const) {
      const value =
        points[from][axis] +
        (points[from + 1][axis] - points[from][axis]) * mix;
      path[i * 2 + axis] =
        (value - CENTER[axis]) * SCALE * (axis === 0 ? 1 : -1);
    }
  }
  return path;
}
