"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

type Mode = "login" | "signup" | "reset";
export function Account({ destination }: { destination: string }) {
  const [mode, setMode] = useState<Mode>("login");
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const title = { login: "Entrar no Sinale", signup: "Criar uma conta", reset: "Recuperar acesso" }[mode];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const fields = Object.fromEntries(new FormData(event.currentTarget));
      const response = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: mode, ...fields }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (result.recovery) setCode(result.recovery);
      else window.location.assign(destination);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível acessar a conta.");
    } finally {
      setBusy(false);
    }
  }

  if (code) return <section className="panel form-panel"><h1>Guarde seu código</h1>
    <p>Você precisará deste código para recuperar a conta. Guarde-o em um local seguro.</p>
    <label>Código de recuperação<input readOnly value={code} onFocus={event => event.target.select()} /></label>
    <Link href={destination} className="button" prefetch={false}>Ir para a trilha</Link>
  </section>;

  return <section className="panel form-panel"><h1>{title}</h1>
    <form key={mode} onSubmit={submit}>
      {mode === "signup" && <label>Nome<input required name="name" autoComplete="name" minLength={2} maxLength={60} /></label>}
      <label>E-mail<input required type="email" name="email" autoComplete="email" maxLength={254} /></label>
      {mode === "reset" && <label>Código de recuperação<input required name="recovery" autoComplete="off" /></label>}
      <label>{mode === "reset" ? "Nova senha" : "Senha"}<input required type="password" name="password" minLength={10} maxLength={128}
        autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>
      {error && <p role="alert">{error}</p>}
      <button className="button" disabled={busy}>{busy ? "Aguarde…" : title}</button>
    </form>
    <div className="actions">{(["login", "signup", "reset"] as const).filter(item => item !== mode).map(item =>
      <button className="secondary" key={item} disabled={busy} onClick={() => { setError(""); setMode(item); }}>
        {{login:"Entrar", signup:"Criar conta", reset:"Esqueci a senha"}[item]}
      </button>)}</div>
  </section>;
}

export function Logout() {
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  return <div><button className="secondary" disabled={busy} onClick={async () => {
    setBusy(true);
    try {
      if (!(await fetch("/api/auth", { method: "POST", body: JSON.stringify({ action: "logout" }) })).ok) throw new Error();
      window.location.assign("/");
    } catch {
      setError(true);
      setBusy(false);
    }
  }}>Sair</button>{error && <p role="alert">Não foi possível sair. Tente novamente.</p>}</div>;
}
