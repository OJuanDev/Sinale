"use client";

import { useRef, useState } from "react";
import Camera, { type CameraFrame } from "./Camera";
import { letters } from "@/shared/curriculum";
import type { Sample } from "@/shared/landmarks";

export default function Collector() {
  const latest = useRef<{ frame: CameraFrame; at: number } | null>(null);
  const lastCapture = useRef(0);
  const [samples, setSamples] = useState<Sample[]>([]);
  const [label, setLabel] = useState("A");
  const [group, setGroup] = useState("");
  const [consent, setConsent] = useState(false);
  const [notice, setNotice] = useState("");

  function capture() {
    const reading = latest.current;
    if (!group.trim() || !reading?.frame.features || performance.now() - reading.at > 500) {
      setNotice("Preencha o código do participante e enquadre a mão.");
      return;
    }
    if (lastCapture.current === reading.at) {
      setNotice("Aguarde uma nova leitura e varie ligeiramente a posição.");
      return;
    }
    lastCapture.current = reading.at;
    setSamples(rows => [...rows, { label, group: group.trim(), features: reading.frame.features! }]);
    setNotice("Amostra coletada.");
  }

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(samples, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "amostras-sinale.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <div className="stack">
    <h1>Coleta de landmarks</h1>
    <div className="dual">
      <section className="panel">
        <h2>Webcam</h2><p>O navegador extrai 21 pontos da mão. O arquivo exportado contém pontos normalizados e rótulos.</p>
        <label className="check"><input type="checkbox" checked={consent} onChange={event => {
          setConsent(event.target.checked);
          latest.current = null;
        }} /> Tenho permissão da pessoa que participa da coleta.</label>
        {consent && <Camera onFrame={frame => { latest.current = { frame, at: performance.now() }; }} />}
      </section>
      <section className="panel">
        <h2>Identificar amostra</h2>
        <label>Código pseudônimo do participante<input value={group} onChange={event => setGroup(event.target.value)} maxLength={60} placeholder="Ex. p01" /></label>
        <label>Classe<select value={label} onChange={event => setLabel(event.target.value)}>
          {letters.filter(letter => letter !== "Ç").map(letter => <option key={letter}>{letter}</option>)}
          <option value="OUTRO">OUTRO · mão em configuração diferente</option>
        </select></label>
        <p>Use o mesmo código em todas as gravações da mesma pessoa. Para a forma de Ç, colete amostras em C. Esta ferramenta coleta quadros individuais.</p>
        <div className="actions"><button className="button" disabled={!consent} onClick={capture}>Capturar amostra</button>
          <button className="secondary" disabled={!samples.length} onClick={download}>Baixar JSON</button></div>
        <p role="status">{notice} {samples.length} amostras nesta sessão.</p>
      </section>
    </div>
  </div>;
}
