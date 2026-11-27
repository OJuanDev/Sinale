import type { Gesture } from "./conversation";
import type { Point } from "./landmarks";
import { jointDistance, fingerReach, type Joint } from "./pose";

export type Body = { nose: Point; shoulders: [Point, Point] };
export type GestureFrame = { at: number; points: Point[]; joints: Joint[]; body: Body };
type Reading = { at: number; x: number; y: number; indexX: number; chestY: number; noseY: number; earGap: number;
  lean: number; extendsIndex: boolean; middleTogether: boolean; open: boolean; round: boolean; pinky: boolean; pointsInward: boolean; pointsForward: boolean };

function describe({ at, points, joints, body }: GestureFrame): Reading | null {
  if (points.length !== 21 || joints.length !== 21) return null;
  const [left, right] = body.shoulders;
  const scale = Math.hypot(right.x - left.x, right.y - left.y);
  if (!Number.isFinite(scale) || scale < 35) return null;
  const center = (left.x + right.x) / 2;
  const level = (left.y + right.y) / 2;
  const [wrist, index, middle, tip] = [points[0], points[8], points[9], points[12]];
  const [indexReach, middleReach, ringReach, pinkyReach] = [5, 9, 13, 17].map(base => fingerReach(joints, base));
  const palm = jointDistance(joints[0], joints[9]);
  if (!Number.isFinite(palm) || palm <= 0 || ![indexReach, middleReach, ringReach, pinkyReach].every(Number.isFinite)) return null;
  const x = (middle.x - center) / scale;
  const y = (middle.y - level) / scale;
  const indexX = (index.x - center) / scale;
  const indexY = (index.y - level) / scale;
  const noseY = (body.nose.y - level) / scale;
  const tilt = Math.atan2(middle.x - wrist.x, wrist.y - middle.y);
  return {
    at, x, y, indexX, chestY: indexY, noseY, earGap: (middle.x - body.nose.x) / scale, lean: tilt,
    extendsIndex: indexReach > 0.80 && [middleReach, ringReach, pinkyReach].every(finger => finger < 0.74),
    middleTogether: Math.min(indexReach, middleReach) > 0.78 && Math.max(ringReach, pinkyReach) < 0.78 &&
      jointDistance(joints[8], joints[12]) / palm < 0.55 && Math.hypot(index.x - tip.x, index.y - tip.y) / scale < 0.19,
    open: Math.min(indexReach, middleReach, ringReach, pinkyReach) > 0.82,
    round: Math.max(indexReach, middleReach, ringReach, pinkyReach) < 0.92 && jointDistance(joints[4], joints[8]) / palm < 0.37,
    pinky: pinkyReach > 0.83 && Math.max(indexReach, middleReach, ringReach) < 0.78,
    pointsForward: typeof joints[5].z === "number" && typeof joints[8].z === "number" &&
      (joints[5].z - joints[8].z) / palm > 0.31,
    pointsInward: Math.abs(indexX) <= Math.abs((wrist.x - center) / scale) + 0.08,
  };
}

function changedDirection(values: number[], min: number) {
  let extreme = values[0];
  let direction = 0;
  for (const value of values.slice(1)) {
    const delta = value - extreme;
    if (!direction && Math.abs(delta) >= min) { direction = Math.sign(delta); extreme = value; continue; }
    if (direction && delta * direction >= 0) extreme = value;
    if (direction && delta * direction <= -min) return true;
  }
  return false;
}

export function evaluateGesture(gesture: Gesture, frames: GestureFrame[]) {
  const readings = frames.map(describe);
  const current = readings.at(-1);
  const fail = (hint: string) => ({ matches: false, hint });
  const pass = { matches: true, hint: "Sinal reconhecido." };
  if (!current) return fail("Enquadre o rosto, os dois ombros e a mão que está sinalizando.");
  const recent = readings.filter((item): item is Reading => item !== null);
  const chestLevel = (sample: Reading) => sample.y > -0.27 && sample.y < 0.71;
  switch (gesture) {
    case "eu": {
      const pointsToChest = (sample: Reading) => sample.extendsIndex && sample.pointsInward &&
        Math.abs(sample.indexX) < 0.35 && sample.chestY > -0.04 && sample.chestY < 0.64;
      if (!current.extendsIndex) return fail("Estenda o indicador e recolha o médio, o anelar e o mínimo.");
      if (!pointsToChest(current)) return fail("Aponte o indicador para o centro do seu peito.");
      const held = recent.slice(-3);
      return held.length === 3 && current.at - held[0].at >= 180 && held.every(pointsToChest)
        ? pass : fail("Sustente o apontamento por um instante.");
    }
    case "oi": {
      const start = recent.find(sample => sample.round && chestLevel(sample) &&
        current.at - sample.at >= 170 && current.y < sample.y - 0.11 && Math.abs(current.x - sample.x) < 0.50);
      if (start && current.pinky) return pass;
      return fail(current.round || recent.some(sample => sample.round)
        ? "Suba a mão e estenda o dedo mínimo, terminando em I."
        : "Comece com a mão em O à frente do peito.");
    }
    case "tchau": {
      const openNearFace = (sample: Reading) => sample.open && Math.abs(sample.earGap) > 0.23 &&
        Math.abs(sample.earGap) < 1.14 && sample.y >= sample.noseY - 0.42 && sample.y < 0.30 && Math.abs(sample.lean) < 1.5;
      if (!current.open) return fail("Abra a mão e estenda os dedos.");
      if (!openNearFace(current)) return fail("Leve a mão aberta para o lado do rosto.");
      const wave = recent.filter(openNearFace);
      const tilt = wave.map(sample => sample.lean);
      return wave.length >= 5 && current.at - wave[0].at >= 350 && changedDirection(tilt, 0.18)
        ? pass : fail("Balance a mão para um lado e volte, com a palma para a frente.");
    }
    case "seu": {
      const pointsToPerson = (sample: Reading) => sample.extendsIndex && sample.pointsForward &&
        Math.abs(sample.indexX) < 0.56 && sample.chestY > -0.38 && sample.chestY < 0.69;
      if (!current.extendsIndex) return fail("Estenda o indicador e recolha o médio, o anelar e o mínimo.");
      if (!pointsToPerson(current)) return fail("Mantenha a mão à altura do peito e aponte para a câmera.");
      const held = recent.slice(-3);
      return held.length === 3 && current.at - held[0].at >= 180 && held.every(pointsToPerson)
        ? pass : fail("Mantenha o indicador apontado para o interlocutor por um instante.");
    }
    case "nome": {
      const valid = (sample: Reading) => sample.middleTogether && chestLevel(sample);
      if (!current.middleTogether) return fail("Estenda o indicador e o médio juntos, com os outros dedos dobrados.");
      if (!chestLevel(current)) return fail("Posicione a mão à altura do peito.");
      const start = recent.slice(0, -1).find(sample => valid(sample) && current.at - sample.at >= 180 &&
        Math.abs(current.y - sample.y) < 0.19 && Math.abs(current.x) - Math.abs(sample.x) > 0.13);
      return start && recent.filter(valid).length >= 3 ? pass : fail("Deslize a mão um pouco para fora, na altura do peito.");
    }
  }
}
