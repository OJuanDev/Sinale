import type { MotionLetter } from "./curriculum";
import type { Point } from "./landmarks";

export type MotionSample = {
  at: number;
  points: Point[];
  palm: number;
  compatible: boolean;
};

function displacement(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function phases(values: number[], threshold: number) {
  const turns: number[] = [];
  let anchor = values[0];
  for (const value of values.slice(1)) {
    const delta = value - anchor;
    if (Math.abs(delta) < threshold) continue;
    const direction = Math.sign(delta);
    if (turns.at(-1) !== direction) turns.push(direction);
    anchor = value;
  }
  return turns;
}

export function hasMotion(letter: MotionLetter, samples: MotionSample[]) {
  if (samples.length < 5 || samples.at(-1)!.at - samples[0].at < 350) return false;
  if (samples.filter(sample => sample.compatible).length < Math.max(4, samples.length * 0.55)) return false;
  const palm = samples.map(sample => sample.palm).sort((a, b) => a - b)[Math.floor(samples.length / 2)];
  if (palm < 8) return false;
  const joint = letter === "J" ? 20 : letter === "X" || letter === "Z" ? 8 : 9;
  const path = samples.map(sample => sample.points[joint]);
  const first = path[0];
  const last = path.at(-1)!;
  const ys = path.map(point => point.y);
  const xTurns = phases(path.map(point => point.x), palm * (letter === "Z" ? 0.32 : 0.10));
  const spanY = Math.max(...ys) - Math.min(...ys);
  switch (letter) {
    case "Ç": return xTurns.length >= 2;
    case "H": {
      const vector = ({ points }: MotionSample) => {
        const a = points[5], b = points[17], wrist = points[0], middle = points[9];
        return ((a.x - b.x) * (middle.y - wrist.y) - (a.y - b.y) * (middle.x - wrist.x)) / (palm * palm);
      };
      const orientations = samples.map(vector);
      return Math.max(...orientations) - Math.min(...orientations) > 0.32;
    }
    case "J": {
      const bottom = ys.indexOf(Math.max(...ys));
      return bottom > 0 && bottom < path.length - 1 && ys[bottom] - first.y > palm * 0.27 &&
        ys[bottom] - last.y > palm * 0.10 && Math.abs(path[bottom].x - last.x) > palm * 0.19;
    }
    case "K": return first.y - last.y > palm * 0.36;
    case "X": return displacement(first, last) > palm * 0.30;
    case "Z": return xTurns.length >= 3 && spanY > palm * 0.34 && last.y > first.y + palm * 0.23;
  }
}
