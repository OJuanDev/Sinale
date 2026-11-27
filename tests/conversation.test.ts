import assert from "node:assert/strict";
import { test } from "node:test";
import { conversationLessons, type Gesture } from "../shared/conversation";
import { evaluateGesture, type GestureFrame } from "../shared/gesture-evaluation";
import type { Point } from "../shared/landmarks";
import { lessonTrack, nextInTrack } from "../shared/tracks";

type Shape = "round" | "pinky" | "open" | "index" | "index-middle";

function frame(shape: Shape, at: number, x: number, y: number, tilt = 0): GestureFrame {
  const fingers: Record<Shape, number[]> = {
    round: [], pinky: [3], open: [0, 1, 2, 3], index: [0], "index-middle": [0, 1],
  };
  const points: Point[] = [{ x: 0, y: 60 }, { x: -19, y: 47 }, { x: -25, y: 32 }, { x: -31, y: 20 }, { x: -20, y: 6 }];
  for (let finger = 0; finger < 4; finger++) {
    const px = (finger - 1) * 13;
    for (const py of fingers[shape].includes(finger) ? [0, -15, -30, -45] : [0, -18, -14, 5]) points.push({ x: px, y: py });
  }
  const rotate = (point: Point) => ({
    x: point.x * Math.cos(tilt) - point.y * Math.sin(tilt) + x,
    y: point.x * Math.sin(tilt) + point.y * Math.cos(tilt) + y,
  });
  return { at, points: points.map(rotate), joints: points, body: { nose: { x: 200, y: 70 },
    shoulders: [{ x: 100, y: 160 }, { x: 300, y: 160 }] } };
}

const examples: Record<Gesture, GestureFrame[]> = {
  oi: [frame("round", 0, 245, 188), frame("round", 100, 245, 180), frame("pinky", 270, 245, 148)],
  tchau: [0, 0.16, 0.32, 0.10, -0.24].map((tilt, index) => frame("open", 100 * index, 290, 100, tilt)),
  eu: [0, 100, 200].map(at => frame("index", at, 210, 242)),
  seu: [0, 100, 200].map(at => {
    const sample = frame("index", at, 250, 230);
    sample.joints = sample.joints.map((joint, index) => ({ ...joint, z: index >= 5 && index <= 8 ? (5 - index) * 16 : 0 }));
    return sample;
  }),
  nome: [224, 236, 245, 263].map((x, index) => frame("index-middle", index * 100, x, 196)),
};

for (const gesture of Object.keys(examples) as Gesture[]) {
  test(`${gesture} accepts an illustrative sequence and rejects a single frame`, () => {
    assert.ok(evaluateGesture(gesture, examples[gesture]).matches, gesture);
    assert.ok(!evaluateGesture(gesture, examples[gesture].slice(-1)).matches, gesture);
  });
}

test("body-relative motion does not advance when the camera moves with the hand", () => {
  const frames = [0, 30, 50, 70].map((x, index) => {
    const sample = frame("index-middle", index * 100, 224 + x, 196);
    sample.body.nose.x += x;
    for (const shoulder of sample.body.shoulders) shoulder.x += x;
    return sample;
  });
  assert.ok(!evaluateGesture("nome", frames).matches);
});

test("alphabet and conversation unlock independently", () => {
  const conversation = lessonTrack("sinal-oi")!;
  const alphabet = lessonTrack("letra-a")!;
  assert.equal(nextInTrack(conversation, [])?.id, "sinal-oi");
  assert.equal(nextInTrack(alphabet, ["sinal-oi"])?.id, "letra-a");
  assert.equal(nextInTrack(conversation, ["letra-a", "sinal-oi"])?.id, "sinal-tchau");
  assert.equal(nextInTrack(conversation, conversationLessons.map(lesson => lesson.id)), undefined);
});
