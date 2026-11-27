export type Point = { x: number; y: number };
export const FEATURE_COUNT = 42;
export const MODEL_PATH = "/models/libras";
export const EDGES = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15],
  [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [17, 0],
] as const;

export function normalize(points: Point[], left: boolean): number[] | null {
  if (points.length !== 21 || points.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return null;
  const wrist = points[0];
  const scale = Math.max(...points.map(p => Math.hypot(p.x - wrist.x, p.y - wrist.y)));
  if (scale < 1e-6) return null;
  return points.flatMap(p => [(left ? -1 : 1) * (p.x - wrist.x) / scale, (p.y - wrist.y) / scale]);
}

export type Sample = { label: string; group: string; features: number[] };
