"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { gestureGuide, type Gesture } from "@/shared/conversation";
import { referencePose } from "@/shared/reference-hand";
import HandReference from "./HandReference";

const stance = {
  oi: { letter: "O", x: 65, y: 59, rotation: 0, angle: 0 },
  tchau: { letter: "B", x: 77, y: 41, rotation: 0, angle: 0 },
  eu: { letter: "D", x: 54, y: 68, rotation: "-96deg", angle: 0.9 },
  seu: { letter: "G", x: 59, y: 63, rotation: "20deg", angle: -0.92 },
  nome: { letter: "U", x: 52, y: 66, rotation: "52deg", angle: 0.32 },
} as const;

const openHand = referencePose("B").map((joint, index) => {
  const thumb = [[89, 123, -3], [101, 105, -6], [114, 90, -7], [126, 75, -8]];
  if (index >= 1 && index <= 4) return thumb[index - 1];
  const spread = index >= 5 ? (1.5 - Math.floor((index - 5) / 4)) * ((index - 5) % 4) * 1.4 : 0;
  return [joint[0] + spread, joint[1], joint[2]];
});
const round = referencePose("O");
const pinky = referencePose("I");

export default function GestureReference({ gesture }: { gesture: Gesture }) {
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const [progress, setProgress] = useState(0);
  const cursor = useRef(0);
  const guide = gestureGuide[gesture];
  const { letter, x, y, rotation, angle } = stance[gesture];

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last: number | undefined;
    function advance(time: number) {
      cursor.current = Math.min(1, cursor.current + Math.min(60, time - (last ?? time)) / (slow ? 3300 : 1650));
      last = time;
      setProgress(cursor.current);
      if (cursor.current < 1) frame = requestAnimationFrame(advance);
      else setPlaying(false);
    }
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [playing, slow]);

  const lift = gesture === "oi" ? Math.max(0, Math.min(1, (progress - 0.15) / 0.62)) : 0;
  const pose = gesture === "oi" ? round.map((joint, i) =>
    joint.map((value, axis) => value + (pinky[i][axis] - value) * lift)) : gesture === "tchau" ? openHand : undefined;
  const wave = gesture === "tchau" ? Math.sin(progress * Math.PI * 4) * 30 : 0;
  const shift = gesture === "nome" ? 15 * progress : 0;
  return <section className="panel">
    <h2>Como sinalizar {guide.title}</h2>
    <div className="gesture-stage">
      <div className="gesture-avatar" aria-hidden="true"><i /><b /><span /></div>
      <span className={`gesture-anchor ${gesture === "tchau" ? "near-face" : ""}`} aria-hidden="true" />
      <div className="gesture-hand" style={{ left: `${x + shift}%`, top: `${y - lift * 22}%`,
        transform: `translate(-50%, -50%) rotate(${wave ? `${wave}deg` : rotation || "0deg"})` }}>
        <HandReference letter={letter} angle={angle} focus={gesture === "eu" || gesture === "seu" ? 1 : null} progress={0} pose={pose} />
      </div>
    </div>
    {gesture !== "eu" && gesture !== "seu" && <>
      <div className="actions">
        <button className="button" onClick={() => {
          if (!playing && cursor.current >= 1) { cursor.current = 0; setProgress(0); }
          setPlaying(!playing);
        }}>
          {playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
          {playing ? "Pausar" : "Ver movimento"}
        </button>
        <button className="secondary" aria-pressed={slow} onClick={() => setSlow(!slow)}>Câmera lenta</button>
      </div>
      <label>Posição no movimento<input type="range" min={0} max={100} value={Math.round(progress * 100)} onChange={event => {
        setPlaying(false);
        cursor.current = Number(event.target.value) / 100;
        setProgress(cursor.current);
      }} /></label>
    </>}
    <dl><dt>Mão</dt><dd>{guide.hand}</dd><dt>Onde</dt><dd>{guide.location}</dd><dt>Movimento</dt><dd>{guide.movement}</dd></dl>
  </section>;
}
