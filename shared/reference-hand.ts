import poses from "../public/models/alfabeto/poses.json";
import type { Letter, MotionLetter } from "./curriculum";

export function referencePose(letter: Letter) {
  return poses[letter === "Ç" ? "C" : letter];
}

export const fingers = [
  { name: "Polegar", joints: [1, 2, 3, 4], color: "#f39a60", width: 19 },
  { name: "Indicador", joints: [5, 6, 7, 8], color: "#edaf60", width: 17 },
  { name: "Médio", joints: [9, 10, 11, 12], color: "#f6bd70", width: 18 },
  { name: "Anelar", joints: [13, 14, 15, 16], color: "#f4ae74", width: 16 },
  { name: "Mínimo", joints: [17, 18, 19, 20], color: "#f2957a", width: 14 },
] as const;

export const trajectories = {
  Ç: [[0, 0], [18, 0], [-18, 0], [15, 0], [-12, 0], [0, 0]],
  H: [[0, 0], [2, 0], [7, 0], [9, 0]],
  J: [[0, -22], [0, 10], [8, 28], [26, 31], [42, 12]],
  K: [[0, 24], [0, 14], [0, -7], [0, -31]],
  X: [[-21, 0], [0, 0], [24, 0]],
  Z: [[-43, -28], [43, -28], [-43, 27], [43, 27]],
} as const satisfies Record<MotionLetter, ReadonlyArray<readonly [number, number]>>;

export function referenceMotion(letter: MotionLetter, progress: number) {
  const trace = trajectories[letter];
  const travel = (trace.length - 1) * Math.max(0, Math.min(1, progress));
  const index = Math.min(trace.length - 2, Math.floor(travel));
  const mix = travel - index;
  return {
    x: trace[index][0] * (1 - mix) + trace[index + 1][0] * mix,
    y: trace[index][1] * (1 - mix) + trace[index + 1][1] * mix,
    turn: letter === "H" ? progress * 1.22 : letter === "J" ? -progress * 0.30 : 0,
  };
}
