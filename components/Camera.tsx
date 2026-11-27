"use client";

import { useEffect, useRef, useState } from "react";
import { Camera as CameraIcon, VideoOff } from "lucide-react";
import { EDGES, normalize, type Point } from "@/shared/landmarks";
import { loadDetector } from "@/lib/vision";

import type { Body } from "@/shared/gesture-evaluation";
import type { Joint } from "@/shared/pose";

export type CameraFrame = { features: number[] | null; joints?: Joint[]; points?: Point[]; body?: Body; hint: string };
type Overlay = { points: Point[]; body?: Body; width: number; height: number; aligned: boolean };

export default function Camera({ onFrame, trackBody = false }: { onFrame: (frame: CameraFrame) => void; trackBody?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const callback = useRef(onFrame);
  useEffect(() => { callback.current = onFrame; }, [onFrame]);
  const [active, setActive] = useState(false);
  const [device, setDevice] = useState("");
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!active || !video.current) return;
    const element = video.current;
    let stopped = false;
    let stream: MediaStream | undefined;
    let detector: Awaited<ReturnType<typeof loadDetector>> | undefined;
    let frameId = 0;
    let estimating = false;
    let last = 0;
    const release = () => {
      stopped = true;
      cancelAnimationFrame(frameId);
      stream?.getTracks().forEach(track => { track.onended = null; track.stop(); });
      element.srcObject = null;
      if (!estimating) { detector?.dispose(); detector = undefined; }
    };
    const fail = (cause: unknown) => {
      if (stopped) return;
      const name = cause instanceof DOMException ? cause.name : "";
      const message = name === "NotAllowedError" ? "Permissão negada. Libere a câmera nas configurações do navegador."
        : name === "NotFoundError" || name === "OverconstrainedError" ? "Câmera indisponível. Escolha outro dispositivo."
        : name === "NotReadableError" ? "A câmera está ocupada ou não pôde ser lida."
        : "Não foi possível iniciar a câmera ou carregar a detecção. Verifique a conexão e tente novamente.";
      release();
      setError(message);
      setState("error");
      setActive(false);
      callback.current({ features: null, hint: message });
    };

    const tick = async (time: number) => {
      if (stopped || !detector) return;
      if (time - last >= 100 && element.readyState >= 2 && element.videoWidth > 0 && element.videoHeight > 0) {
        last = time;
        estimating = true;
        try {
          const { hand, body } = await detector.estimate(element);
          if (stopped) return;
          const { videoWidth: width, videoHeight: height } = element;
          const points = hand?.keypoints ?? [];
          const detected = points.length === 21 && points.every(p => Number.isFinite(p.x) && Number.isFinite(p.y));
          const fits = detected && points.every(p => p.x >= -2 && p.y >= -2 && p.x <= width + 2 && p.y <= height + 2);
          const features = hand && fits ? normalize(points, hand.handedness === "Left") : null;
          setOverlay(detected ? { points, body, width, height, aligned: Boolean(features && (!trackBody || body)) } : null);
          const hint = features ? trackBody && !body ? "Enquadre o rosto e os dois ombros." : "Mão enquadrada. Mantenha a configuração."
            : detected ? "Mostre toda a mão no centro do quadro, com boa iluminação."
            : "Posicione uma mão aberta à frente da câmera.";
          const world = hand?.keypoints3D;
          const joints = world?.length === 21 && world.every(p => [p.x, p.y, p.z].every(Number.isFinite))
            ? world : points;
          callback.current({ features, joints: features ? joints : undefined, points: features ? points : undefined, body, hint });
        } catch (cause) {
          fail(cause);
        } finally {
          estimating = false;
          if (stopped) { detector?.dispose(); detector = undefined; }
        }
      }
      if (!stopped) frameId = requestAnimationFrame(tick);
    };

    async function start() {
      setState("loading");
      callback.current({ features: null, hint: "Preparando câmera e detector…" });
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("Webcam indisponível");
        const opened = await navigator.mediaDevices.getUserMedia({ audio: false, video: device
          ? { deviceId: { exact: device } } : { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" } });
        if (stopped) { opened.getTracks().forEach(track => track.stop()); return; }
        stream = opened;
        stream.getVideoTracks().forEach(track => { track.onended = () => fail(new DOMException("", "NotFoundError")); });
        element.srcObject = stream;
        await element.play();
        if (stopped) return;
        const available = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        if (stopped) return;
        setDevices(available.filter(item => item.kind === "videoinput"));
        const loaded = await loadDetector(trackBody);
        if (stopped) { loaded.dispose(); return; }
        detector = loaded;
        setOverlay(null);
        setState("ready");
        frameId = requestAnimationFrame(tick);
      } catch (cause) {
        fail(cause);
      }
    }
    void start();
    return release;
  }, [active, device, trackBody]);

  return <>
    <div className="camera-stage">
      <video ref={video} muted playsInline aria-label="Imagem espelhada de sua câmera" />
      {state === "ready" && <>
        <div className={trackBody ? "camera-guide camera-guide-body" : "camera-guide"} aria-hidden="true" />
        {overlay && <svg className={overlay.aligned ? "camera-landmarks aligned" : "camera-landmarks"}
          viewBox={`0 0 ${overlay.width} ${overlay.height}`} aria-hidden="true">
          {overlay.body && <line className="camera-shoulders" x1={overlay.body.shoulders[0].x} y1={overlay.body.shoulders[0].y}
            x2={overlay.body.shoulders[1].x} y2={overlay.body.shoulders[1].y} />}
          {EDGES.map(([a, b]) => <line key={`${a}-${b}`} x1={overlay.points[a].x} y1={overlay.points[a].y}
            x2={overlay.points[b].x} y2={overlay.points[b].y} />)}
          {overlay.points.map((point, index) => <circle key={index} cx={point.x} cy={point.y} r={overlay.width * 0.007} />)}
        </svg>}
        <span className="camera-indicator">{overlay?.aligned ? trackBody ? "Mão e tronco enquadrados" : "Mão enquadrada" : overlay ? "Ajuste o enquadramento" : "Procurando mão"}</span>
      </>}
      {state !== "ready" && <div className="camera-placeholder"><VideoOff size={28} /><span>
        {state === "loading" ? "Preparando câmera e IA…" : "Câmera desligada"}
      </span></div>}
    </div>
    {error && state === "error" && <p role="alert">{error}</p>}
    <div className="actions">
      <button className="secondary" onClick={() => {
        setActive(!active);
        setState(active ? "idle" : "loading");
        setError("");
        if (active) callback.current({ features: null, hint: "Câmera desligada." });
      }}><CameraIcon size={17} />{active ? "Desligar câmera" : "Ativar câmera"}</button>
      {devices.length > 1 && <label>Câmera<select value={device} onChange={event => setDevice(event.target.value)}>
        <option value="">Automática</option>
        {devices.map((item, index) => <option key={item.deviceId} value={item.deviceId}>{item.label || `Câmera ${index + 1}`}</option>)}
      </select></label>}
    </div>
  </>;
}
