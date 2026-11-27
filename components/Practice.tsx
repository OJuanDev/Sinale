"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ScanLine } from "lucide-react";
import Camera, { type CameraFrame } from "./Camera";
import Reference from "./Reference";
import LessonResult from "./LessonResult";
import type { CompletionReward } from "@/shared/rewards";
import GestureReference from "./GestureReference";
import { gestureGuide, type ConversationLesson } from "@/shared/conversation";
import { evaluateGesture, type GestureFrame } from "@/shared/gesture-evaluation";
import type { allLessons } from "@/shared/tracks";
import { useSound } from "./Sound";
import { evaluatePose } from "@/shared/pose";
import { loadClassifier } from "@/lib/vision";
import { hasMotion, type MotionSample } from "@/shared/motion";
import { isMotionLetter, letters, motionHints, signs, type Letter } from "@/shared/curriculum";

type State = "aguardando_camera" | "observando_sinal" | "avaliando" | "feedback_positivo" | "tentar_novamente";
const stages = {
  learn: { label: "1 de 3 · Observe", description: "Observe a configuração da mão antes de praticar." },
  practice: { label: "2 de 3 · Pratique", description: "Compare sua execução com a referência." },
  answer: { label: "3 de 3 · Responda", description: "Confirme o que aprendeu sobre a configuração da mão." },
};
const motionAnchors: Partial<Record<Letter, string[]>> = { H: ["K", "P"], J: ["I"], K: ["H", "P"], Z: ["D"] };
const prompts: Record<State, string> = {
  aguardando_camera: "Aguardando câmera",
  observando_sinal: "Observando o sinal",
  avaliando: "Avaliando o sinal",
  feedback_positivo: "Sinal reconhecido",
  tentar_novamente: "Ajuste e tente novamente",
};

export default function Practice({ lesson, signedIn, next, free }: {
  lesson: (typeof allLessons)[number]; signedIn: boolean; next?: string; free: boolean;
}) {
  const play = useSound();
  const { id } = lesson;
  const letter = "letter" in lesson ? lesson.letter : null;
  const conversation: ConversationLesson | null = "gestures" in lesson ? lesson : null;
  const [gestureIndex, setGestureIndex] = useState(0);
  const gesture = conversation?.gestures[gestureIndex];
  const gestureFrames = useRef<GestureFrame[]>([]);
  const [step, setStep] = useState<keyof typeof stages | "done">("learn");
  const [state, setState] = useState<State>("aguardando_camera");
  const [hint, setHint] = useState("Ative a câmera para enquadrar a mão.");
  const [score, setScore] = useState<number | null>(null);
  const [modelState, setModelState] = useState<"loading" | "ready" | "missing">("loading");
  const [choice, setChoice] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reward, setReward] = useState<CompletionReward | null>(null);
  const classifier = useRef<Awaited<ReturnType<typeof loadClassifier>> | null>(null);
  const streak = useRef(0);
  const motion = useRef<MotionSample[]>([]);
  const weakest = useRef(1);
  const previousSource = useRef<"model" | "geometry">("geometry");
  const latched = useRef(false);
  const verified = useRef<number | null>(null);
  const question = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (step !== "practice" || !letter) return;
    const abort = new AbortController();
    setModelState("loading");
    const requested = letter === "Ç" ? "C" : letter;
    async function resolveModel() {
      const custom = await loadClassifier(abort.signal).catch(() => null);
      if (custom?.labels.includes(requested)) return custom;
      custom?.dispose();
      return loadClassifier(abort.signal, true);
    }
    void resolveModel().then(model => {
      if (abort.signal.aborted) { model.dispose(); return; }
      classifier.current = model;
      setModelState(model.labels.includes(requested) ? "ready" : "missing");
    }).catch(() => {
      if (!abort.signal.aborted) setModelState("missing");
    });
    return () => {
      abort.abort();
      classifier.current?.dispose();
      classifier.current = null;
    };
  }, [step, letter]);

  useEffect(() => {
    if (step === "answer") question.current?.focus();
  }, [step]);

  function observe(frame: CameraFrame) {
    if (latched.current) return;
    if (gesture) {
      if (!frame.points || !frame.joints || !frame.body) {
        gestureFrames.current = [];
        setHint(frame.hint);
        setState(frame.features ? "observando_sinal" : "aguardando_camera");
        return;
      }
      const at = performance.now();
      gestureFrames.current = [...gestureFrames.current.filter(sample => at - sample.at < 2500),
        { at, points: frame.points, joints: frame.joints, body: frame.body }];
      const result = evaluateGesture(gesture, gestureFrames.current);
      setHint(result.hint);
      setState(result.matches ? "feedback_positivo" : "avaliando");
      if (result.matches) { latched.current = true; play("correct"); }
      return;
    }
    if (!letter) return;
    setHint(frame.hint);
    if (!frame.features || !frame.joints) {
      streak.current = 0;
      motion.current = [];
      setScore(null);
      setState(frame.hint.includes("Posicione") || frame.hint.includes("Mostre")
        ? "observando_sinal" : "aguardando_camera");
      return;
    }
    const model = classifier.current;
    const target = letter === "Ç" ? "C" : letter;
    const result = model?.labels.includes(target) ? model.classify(frame.features, target) : null;
    if (isMotionLetter(letter)) {
      if (!frame.points || !result) {
        setState("observando_sinal");
        setHint("A avaliação desta letra precisa do classificador do alfabeto.");
        return;
      }
      const compatible = (result.label === target || Boolean(motionAnchors[letter]?.includes(result.label))) && result.margin >= 0.1;
      const now = performance.now();
      const [wrist, middle] = [frame.points[0], frame.points[9]];
      const palm = Math.hypot(wrist.x - middle.x, wrist.y - middle.y);
      motion.current = [...motion.current.filter(sample => now - sample.at < 2100), { at: now, points: frame.points, compatible, palm }];
      setScore(null);
      const matched = compatible && motion.current.some((_, start, samples) => hasMotion(letter, samples.slice(start)));
      if (matched) {
        latched.current = true;
        setState("feedback_positivo");
        play("correct");
        setHint("Configuração e movimento reconhecidos.");
      } else {
        setState(compatible ? "avaliando" : "tentar_novamente");
        setHint(compatible ? motionHints[letter] : "Ajuste os dedos conforme a referência e repita o movimento.");
      }
      return;
    }
    const source = result ? "model" : "geometry";
    if (source !== previousSource.current) {
      streak.current = 0;
      previousSource.current = source;
    }
    const confidence = result && Number.isFinite(result.confidence) ? result.confidence : null;
    const evaluation = result ? {
      matches: result.label === letter && confidence !== null && confidence >= 0.8 && confidence <= 1 && result.margin >= 0.15,
      hint: result.label === letter ? "Mantenha a mão firme e compare com a referência."
        : "Compare a posição dos dedos com a referência.",
    } : evaluatePose(letter, frame.joints);
    setScore(confidence);
    setHint(evaluation.hint);
    if (!evaluation.matches) {
      streak.current = 0;
      setState("tentar_novamente");
      return;
    }
    if (!streak.current) weakest.current = 1;
    if (confidence !== null) weakest.current = Math.min(weakest.current, confidence);
    streak.current++;
    setState("avaliando");
    if (streak.current >= 5) {
      verified.current = source === "model" ? weakest.current : null;
      latched.current = true;
      setState("feedback_positivo");
      play("correct");
      setHint("Acerto confirmado em cinco leituras consecutivas.");
    }
  }

  const letterPosition = letter ? letters.indexOf(letter) : 0;
  const alphabetAnswers = [letters[(letterPosition + 1) % letters.length], letters[(letterPosition + 3) % letters.length]];
  if (letter) alphabetAnswers.splice(letterPosition % 3, 0, letter);
  const answers = conversation?.options ?? alphabetAnswers.map(value => signs[value]);
  const correct = conversation?.correct ?? letterPosition % 3;

  function continuePractice() {
    if (!latched.current) return;
    if (conversation && gestureIndex + 1 < conversation.gestures.length) {
      latched.current = false;
      gestureFrames.current = [];
      setGestureIndex(gestureIndex + 1);
      setHint("Prepare a próxima configuração.");
      setState("observando_sinal");
    } else {
      setStep("answer");
    }
  }

  async function finish() {
    if (step !== "answer" || !latched.current || choice !== correct || busy) return;
    setError("");
    setBusy(true);
    try {
      if (signedIn && !free) {
        const response = await fetch("/api/progress", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lesson: id, confidence: verified.current }) });
        const result = await response.json() as { error?: string; reward?: CompletionReward };
        if (!response.ok || !result.reward) throw new Error(result.error || "Não foi possível salvar.");
        setReward(result.reward);
      }
      setStep("done");
      play("finish");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível salvar.");
    } finally {
      setBusy(false);
    }
  }

  if (step === "done") return <LessonResult id={id} title={lesson.title} next={next} reward={reward} free={free} />;

  return <div className="stack lesson-workspace">
    <div className="section-title lesson-heading">
      <div><Link href="/">Trilhas</Link><h1>{lesson.title}</h1>
        <p>{free && "Prática livre · "}{stages[step].description}</p>
      </div>
      <div className="lesson-progress"><span>{stages[step].label}</span>
        <div aria-hidden="true">{Object.keys(stages).map((key, index) =>
          <i key={key} className={index <= Object.keys(stages).indexOf(step) ? "filled" : ""} />)}</div>
      </div>
    </div>
    {step === "answer" ? <section className="panel form-panel answer-panel">
      <h2 ref={question} tabIndex={-1}>Responda</h2>
      <p>{conversation?.question ?? `Qual descrição corresponde à configuração da letra ${letter}?`}</p>
      <div className="quiz-options" role="group" aria-label="Opções de resposta">
        {answers.map((answer, value) => <button key={answer} type="button" className="secondary" disabled={busy}
          aria-pressed={choice === value} onClick={() => {
            if (value === choice) return;
            setChoice(value);
            setError("");
            play(value === correct ? "correct" : "retry");
          }}>{answer}</button>)}
      </div>
      <p className={choice === correct ? "status positive" : "status"} role="status">
        {choice === null ? "Selecione uma resposta." : choice === correct ? "Resposta correta." : "Tente outra resposta."}
      </p>
      {error && <p role="alert">{error}</p>}
      <button className="button" disabled={choice !== correct || busy} onClick={finish}>
        {busy ? "Salvando…" : "Concluir lição"}
      </button>
    </section> : <div className="dual">
      {letter ? <Reference letter={letter} /> : gesture && <GestureReference key={gesture} gesture={gesture} />}
      <section className="panel">
        {step === "learn" ? <>
          <h2>Antes de praticar</h2>
          <p>{conversation?.scene ?? (letter ? signs[letter] : "")}</p>
          {conversation && conversation.gestures.length > 1 && <div className="actions" aria-label="Sinais da conversa">
            {conversation.gestures.map((item, index) => <button className="secondary" key={item}
              aria-pressed={gestureIndex === index} onClick={() => setGestureIndex(index)}>{gestureGuide[item].title}</button>)}
          </div>}
          <p>Observe a referência e experimente reproduzir o sinal antes de ativar a câmera.</p>
          <button className="button" onClick={() => { setGestureIndex(0); setStep("practice"); }}>Ir para a prática</button>
        </> : <>
          <h2><ScanLine size={22} /> Prática com câmera</h2>
          {conversation && gesture && <p><strong>{gestureGuide[gesture].title}</strong> · {gestureIndex + 1} de {conversation.gestures.length}</p>}
          <Camera onFrame={observe} trackBody={Boolean(conversation)} />
          {letter && modelState === "loading" && <p>Carregando o classificador do alfabeto…</p>}
          {letter && modelState === "missing" && <p>{["A", "B", "C", "L"].includes(letter)
            ? "Usando a avaliação geométrica dos dedos."
            : "Classificador indisponível. Recarregue a lição para tentar novamente."}</p>}
          <p>{hint}</p>
          {score !== null && <p>Confiança no alvo <strong>{Math.round(score * 100)}%</strong></p>}
          <p className={state === "feedback_positivo" ? "status positive" : "status"} role="status">{prompts[state]}</p>
          {state === "feedback_positivo" && <button className="button" onClick={continuePractice}>
            {conversation && gestureIndex + 1 < conversation.gestures.length ? "Próximo sinal" : "Continuar para Responda"}
          </button>}
        </>}
      </section>
    </div>}
  </div>;
}
