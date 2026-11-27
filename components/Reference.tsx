"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { isMotionLetter, motionHints, signs, type Letter } from "@/shared/curriculum";
import { fingers } from "@/shared/reference-hand";
import HandReference from "./HandReference";

export default function Reference({ letter }: { letter: Letter }) {
  const moving = isMotionLetter(letter);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const [progress, setProgress] = useState(0);
  const [angle, setAngle] = useState(0);
  const [finger, setFinger] = useState<number | null>(null);
  const cursor = useRef(0);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last: number | undefined;
    function advance(time: number) {
      const elapsed = Math.min(50, time - (last ?? time));
      last = time;
      cursor.current = Math.min(1, cursor.current + elapsed / (slow ? 3500 : 1750));
      setProgress(cursor.current);
      if (cursor.current < 1) frame = requestAnimationFrame(advance);
      else setPlaying(false);
    }
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [playing, slow]);

  function seek(value: number) {
    cursor.current = value;
    setProgress(value);
  }

  return <section className="panel reference-panel">
    <h2>Referência visual</h2>
    <div className="reference-stage">
      <span className="reference-letter" aria-hidden="true">{letter}</span>
      <HandReference {...{ letter, angle, progress }} focus={finger} />
    </div>
    <div className="reference-angles" role="group" aria-label="Ângulo da mão">
      <button className="secondary" aria-pressed={angle === 0} onClick={() => setAngle(0)}>Frente</button>
      <button className="secondary" aria-pressed={angle !== 0} onClick={() => setAngle(0.64)}>Vista em ângulo</button>
    </div>
    {moving && <div className="reference-motion">
      <div className="actions">
        <button className="button" onClick={() => {
          if (playing) { setPlaying(false); return; }
          if (cursor.current === 1) seek(0);
          setPlaying(true);
        }}>
          {playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
          {playing ? "Pausar" : "Ver movimento"}
        </button>
        <button className="secondary" aria-pressed={slow} onClick={() => setSlow(!slow)}>Câmera lenta</button>
        <button className="secondary" aria-label="Voltar ao início do movimento" onClick={() => { setPlaying(false); seek(0); }}>
          <RotateCcw size={17} aria-hidden="true" />
        </button>
      </div>
      <label>Posição no movimento<input type="range" min={0} max={100} step={1} value={Math.round(progress * 100)}
        onChange={event => { setPlaying(false); seek(Number(event.target.value) / 100); }} /></label>
    </div>}
    <div className="reference-notes">
      <h3>Observe a mão</h3>
      <p>{signs[letter]}</p>
      {moving && <p><strong>Movimento</strong> · {motionHints[letter]}</p>}
    </div>
    <details className="reference-fingers">
      <summary>Destacar um dedo</summary>
      <div className="actions" role="group" aria-label="Dedo destacado">
        {fingers.map(({ name }, index) => <button key={name} className="secondary" aria-pressed={finger === index}
          onClick={() => setFinger(finger === index ? null : index)}>{name}</button>)}
      </div>
    </details>
  </section>;
}
