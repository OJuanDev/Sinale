"use client";

import { useEffect, useRef } from "react";
import { isMotionLetter, type Letter } from "@/shared/curriculum";
import { fingers, referenceMotion, referencePose, trajectories } from "@/shared/reference-hand";

const WIDTH = 440;
const HEIGHT = 320;
type Point = { x: number; y: number; depth: number };

export function drawHandReference(canvas: HTMLCanvasElement, letter: Letter, progress: number, angle: number, focus: number | null, override?: number[][]) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const moving = isMotionLetter(letter);
  const motion = moving ? referenceMotion(letter, progress) : { x: 0, y: 0, turn: 0 };
  const turn = angle + motion.turn;
  const pose = override ?? referencePose(letter);
  const depthCenter = pose[9][2];

  function project(px: number, py: number, pz: number): Point {
    const x = px - 77;
    const z = pz - depthCenter;
    return {
      x: WIDTH / 2 + (x * Math.cos(turn) + z * Math.sin(turn)) * 1.82 + motion.x,
      y: HEIGHT / 2 + (py - 81) * 1.82 + motion.y,
      depth: z * Math.cos(turn) - x * Math.sin(turn),
    };
  }

  if (moving) {
    const joint = letter === "J" ? 20 : letter === "X" || letter === "Z" ? 8 : 9;
    const [x, y, z] = pose[joint];
    const marker = project(x, y, z);
    const start = { x: marker.x - motion.x, y: marker.y - motion.y };
    if (letter !== "H") {
      ctx.beginPath();
      for (const [dx, dy] of trajectories[letter]) ctx.lineTo(start.x + dx, start.y + dy);
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#6960ab";
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  const points = pose.map(([x, y, z]) => project(x, y, z));
  const wrist = points[0];
  const index = points[5];
  const middle = points[9];
  const pinky = points[17];
  const length = Math.hypot(middle.x - wrist.x, middle.y - wrist.y) || 1;
  const vx = (middle.x - wrist.x) / length;
  const vy = (middle.y - wrist.y) / length;
  const cross = (index.x - pinky.x) * -vy + (index.y - pinky.y) * vx;
  const sign = cross >= 0 ? 1 : -1;
  const nx = -vy * sign;
  const ny = vx * sign;
  const palmWidth = Math.max(13, Math.min(28, Math.hypot(index.x - pinky.x, index.y - pinky.y) * 0.4));
  const wristEdge = (side: number, extension: number) => [
    wrist.x + nx * palmWidth * side - vx * extension,
    wrist.y + ny * palmWidth * side - vy * extension,
  ] as const;
  const palm = () => {
    const thumb = points[1];
    ctx.beginPath();
    ctx.moveTo(...wristEdge(0.8, 17));
    ctx.quadraticCurveTo(...wristEdge(1.1, 0), thumb.x + nx * 8, thumb.y + ny * 8);
    ctx.quadraticCurveTo(index.x + nx * 12, index.y + ny * 12, index.x, index.y);
    ctx.quadraticCurveTo(middle.x, middle.y - 4, pinky.x, pinky.y);
    ctx.quadraticCurveTo(pinky.x - nx * 15, pinky.y - ny * 15, ...wristEdge(-0.8, 17));
    ctx.closePath();
    const skin = ctx.createLinearGradient(index.x, index.y, wrist.x, wrist.y);
    skin.addColorStop(0, "#ffcf93");
    skin.addColorStop(1, "#e98d68");
    ctx.fillStyle = skin;
    ctx.strokeStyle = "#713e53";
    ctx.lineWidth = 4;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(thumb.x, thumb.y);
    ctx.quadraticCurveTo(wrist.x + nx * 17, wrist.y + ny * 17, wrist.x + vx * 11, wrist.y + vy * 11);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#a0556577";
    ctx.stroke();
  };

  const parts = fingers.map(({ joints, color, width }, finger) => ({
    depth: (points[joints[1]].depth + points[joints[3]].depth) / 2,
    paint() {
      const a = points[joints[0]], b = points[joints[1]], c = points[joints[2]], d = points[joints[3]];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(b.x, b.y, (b.x + c.x) / 2, (b.y + c.y) / 2);
      ctx.quadraticCurveTo(c.x, c.y, d.x, d.y);
      ctx.strokeStyle = "#713e53";
      ctx.lineWidth = width + 5;
      ctx.stroke();
      const skin = ctx.createLinearGradient(a.x, a.y, d.x + 1, d.y + 1);
      skin.addColorStop(0, color);
      skin.addColorStop(1, focus === finger ? "#7965e6" : "#ffe0ad");
      ctx.strokeStyle = skin;
      ctx.lineWidth = width;
      ctx.stroke();
    },
  }));
  parts.push({ depth: (wrist.depth + middle.depth) / 2, paint: palm });
  parts.sort((a, b) => b.depth - a.depth).forEach(part => part.paint());
  if (focus !== null) {
    const tip = points[fingers[focus].joints[3]];
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = "#5942c5";
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
  }
}

export default function HandReference({ letter, angle, focus, progress, pose }: {
  letter: Letter; angle: number; focus: number | null; progress: number; pose?: number[][];
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (canvas.current) drawHandReference(canvas.current, letter, progress, angle, focus, pose);
  }, [letter, angle, focus, progress, pose]);
  return <canvas ref={canvas} width={WIDTH * 2} height={HEIGHT * 2} role="img"
    aria-label={`Modelo ilustrado da mão para a letra ${letter}`} />;
}
