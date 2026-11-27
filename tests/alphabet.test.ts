import assert from "node:assert/strict";
import { test } from "node:test";
import { letters, lessons, type MotionLetter } from "../shared/curriculum";
import { referenceMotion, referencePose, trajectories } from "../shared/reference-hand";
import { hasMotion, type MotionSample } from "../shared/motion";

function trajectory(xs: number[], ys: number[]): MotionSample[] {
  return xs.map((x, index) => ({
    at: index * 100, compatible: true, palm: 50,
    points: Array.from({ length: 21 }, () => ({ x, y: ys[index] })),
  }));
}

test("the curriculum includes the full alphabet and preserves existing lesson order", () => {
  assert.equal(letters.length, 27);
  assert.equal(lessons.length, 27);
  assert.deepEqual(new Set(lessons.map(lesson => lesson.letter)), new Set(letters));
  assert.deepEqual(lessons.slice(0, 4).map(lesson => lesson.id), ["letra-a", "letra-b", "letra-c", "letra-l"]);
});

const still = trajectory([50, 50, 50, 50, 50], [50, 50, 50, 50, 50]);
const wristTurn = still.map((frame, index) => {
  const points = [...frame.points];
  points[0] = { x: 50, y: 100 };
  points[5] = { x: 70 - index * 9, y: 50 };
  points[17] = { x: 35 + index * 8, y: 50 };
  return { ...frame, points };
});
const samples: Record<MotionLetter, MotionSample[]> = {
  Ç: trajectory([50, 61, 68, 58, 50], [50, 50, 50, 50, 50]),
  H: wristTurn,
  J: trajectory([50, 50, 52, 60, 73], [50, 58, 72, 75, 64]),
  K: trajectory([50, 50, 50, 50, 50], [72, 68, 63, 57, 49]),
  X: trajectory([50, 55, 59, 62, 68], [50, 50, 50, 50, 50]),
  Z: trajectory([50, 69, 86, 53, 40, 59, 80], [50, 51, 52, 62, 70, 73, 74]),
};

for (const letter of Object.keys(samples) as MotionLetter[]) {
  test(`${letter} requires both movement and a compatible handshape`, () => {
    assert.ok(hasMotion(letter, samples[letter]));
    assert.ok(!hasMotion(letter, samples[letter].map(sample => ({ ...sample, compatible: false }))));
    assert.ok(!hasMotion(letter, still));
  });
}


test("each letter has a valid local 3D hand", () => {
  for (const letter of letters) {
    const pose = referencePose(letter);
    assert.equal(pose.length, 21, letter);
    assert.ok(pose.every(point => point.length === 3 && point.every(Number.isFinite)), letter);
  }
});

test("reference animations follow their endpoints and preserve the wrist turn", () => {
  for (const letter of Object.keys(trajectories) as MotionLetter[]) {
    const [x, y] = trajectories[letter].at(-1)!;
    const end = referenceMotion(letter, 1);
    assert.deepEqual([end.x, end.y], [x, y], letter);
  }
  assert.ok(referenceMotion("H", 1).turn > 1);
});
