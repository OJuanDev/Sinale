"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { playEffect, type Effect } from "@/shared/sound-effects";

const key = "sinale:sound";
const SoundContext = createContext<{
  enabled: boolean; toggle: () => void; play: (effect: Effect) => void;
}>({ enabled: true, toggle: () => {}, play: () => {} });

export function SoundProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(true);
  const preference = useRef(true);
  const context = useRef<AudioContext | null>(null);
  const output = useRef<GainNode | null>(null);

  const unlock = useCallback(async () => {
    if (!preference.current || typeof AudioContext === "undefined") return null;
    try {
      if (!context.current) {
        const audio = new AudioContext();
        const gain = audio.createGain();
        const limiter = audio.createDynamicsCompressor();
        limiter.threshold.value = -8;
        limiter.knee.value = 9;
        limiter.ratio.value = 6;
        limiter.attack.value = 0.003;
        limiter.release.value = 0.10;
        gain.connect(limiter).connect(audio.destination);
        output.current = gain;
        context.current = audio;
      }
      const audio = context.current;
      if (audio.state === "suspended") await audio.resume();
      return audio.state === "running" ? audio : null;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    try { preference.current = localStorage.getItem(key) !== "off"; } catch { /* Storage can be disabled. */ }
    setEnabled(preference.current);
    const onInteraction = () => {
      if (context.current?.state !== "running") void unlock();
    };
    document.addEventListener("click", onInteraction, { capture: true });
    return () => {
      document.removeEventListener("click", onInteraction, { capture: true });
      void context.current?.close().catch(() => {});
      context.current = null;
      output.current = null;
    };
  }, [unlock]);

  const play = useCallback((effect: Effect) => {
    if (!preference.current) return;
    void unlock().then(audio => {
      const master = output.current;
      if (!audio || !master || !preference.current) return;
      playEffect(audio, master, effect);
    }).catch(() => {});
  }, [unlock]);

  function toggle() {
    const next = !preference.current;
    preference.current = next;
    setEnabled(next);
    if (output.current) output.current.gain.value = next ? 1 : 0;
    try { localStorage.setItem(key, next ? "on" : "off"); } catch { /* Keep the preference for this visit. */ }
    if (next) play("correct");
  }

  return <SoundContext.Provider value={{ enabled, toggle, play }}>{children}</SoundContext.Provider>;
}

export function useSound() {
  return useContext(SoundContext).play;
}

export function SoundToggle() {
  const { enabled, toggle } = useContext(SoundContext);
  const Icon = enabled ? Volume2 : VolumeX;
  return <button className="sound-toggle" type="button" onClick={toggle} aria-pressed={enabled}
    aria-label="Efeitos sonoros" title={enabled ? "Silenciar efeitos sonoros" : "Ativar efeitos sonoros"}>
    <Icon size={20} aria-hidden="true" />
  </button>;
}
