import type { Letter } from "./curriculum";
import type { Point } from "./landmarks";

export type Joint = Point & { z?: number };
type Evaluation = { matches: boolean; hint: string };

export function jointDistance(a: Joint, b: Joint) {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
}

export function fingerReach(points: Joint[], base: number) {
  const [a, b, c, d] = points.slice(base, base + 4);
  const length = jointDistance(a, b) + jointDistance(b, c) + jointDistance(c, d);
  return length > 0 ? jointDistance(a, d) / length : NaN;
}

export function evaluatePose(letter: Letter, points: Joint[]): Evaluation {
  const fail = (hint: string) => ({ matches: false, hint });
  if (points.length !== 21 || points.some(({ x, y, z }) => ![x, y, z ?? 0].every(Number.isFinite))) {
    return fail("Mostre todos os dedos e o punho.");
  }
  const palm = jointDistance(points[0], points[9]);
  const fingers = [5, 9, 13, 17].map(base => fingerReach(points, base));
  const [index, ...others] = fingers;
  const thumb = fingerReach(points, 1);
  if (palm < 1e-6 || ![...fingers, thumb].every(Number.isFinite)) return fail("Mantenha a mão inteira visível.");

  const thumbGap = jointDistance(points[4], points[5]) / palm;
  const tipGap = jointDistance(points[4], points[8]) / palm;
  const folded = (finger: number) => finger < 0.73;
  const straight = (finger: number) => finger > 0.87;

  switch (letter) {
    case "A":
      if (!fingers.every(folded)) return fail("Feche os quatro dedos, deixando o polegar livre.");
      if (thumb < 0.83 || thumbGap < 0.18 || thumbGap > 0.95) return fail("Estenda o polegar junto à lateral do indicador.");
      break;
    case "B":
      if (!fingers.every(straight)) return fail("Estenda os quatro dedos para cima.");
      if (jointDistance(points[8], points[20]) / palm > 0.93) return fail("Una os quatro dedos.");
      if (thumbGap > 0.5 || jointDistance(points[4], points[9]) / palm > 0.66) return fail("Dobre o polegar sobre a palma.");
      break;
    case "C":
      if (!fingers.every(finger => finger >= 0.53 && finger <= 0.91)) return fail("Curve os quatro dedos sem fechar a mão.");
      if (tipGap < 0.23 || tipGap > 1.12 || thumbGap < 0.40) return fail("Deixe uma abertura entre o indicador e o polegar, formando um C.");
      break;
    case "L":
      if (!straight(index) || !others.every(folded)) return fail("Estenda só o indicador e feche os outros três dedos.");
      if (thumb < 0.85 || thumbGap < 0.65 || tipGap < 1.1) return fail("Abra o polegar para o lado para formar o L.");
      break;
    default:
      return fail("Aguarde o classificador do alfabeto.");
  }
  return { matches: true, hint: "Forma compatível. Mantenha a mão firme por um instante." };
}
