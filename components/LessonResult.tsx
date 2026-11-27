"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Award, Check, Flame, Sparkles, Zap } from "lucide-react";
import type { CompletionReward } from "@/shared/rewards";
import { Medal } from "./ProgressDisplay";

export default function LessonResult({ id, title, next, reward, free }: {
  id: string; title: string; next?: string; reward: CompletionReward | null; free: boolean;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);

  return <section className="result">
    <header className="result-banner">
      <span className="result-icon" aria-hidden="true"><Check size={34} strokeWidth={3} /></span>
      <div><p>{title}</p><h1 ref={heading} tabIndex={-1}>Lição concluída!</h1></div>
      <Sparkles className="result-sparkle" size={78} aria-hidden="true" />
    </header>
    <div className="result-body">
      {reward ? <>
        <div className="result-metrics">
          <div><Zap aria-hidden="true" /><strong>{reward.xpGained ? `+${reward.xpGained} XP` : "Revisão registrada"}</strong><small>{reward.xpTotal} XP acumulados</small></div>
          <div><Flame aria-hidden="true" /><strong>{reward.streak} {reward.streak === 1 ? "dia" : "dias"}</strong><small>Ofensiva</small></div>
          <div><Sparkles aria-hidden="true" /><strong>Nível {reward.level}</strong><small>{reward.leveledUp ? "Você subiu de nível!" : "Nível atual"}</small></div>
        </div>
        {reward.newBadges.length > 0 && <section className="reward-unlocks" aria-label="Conquistas desbloqueadas nesta lição">
          <h2><Award size={22} aria-hidden="true" /> {reward.newBadges.length === 1 ? "Nova conquista!" : "Novas conquistas!"}</h2>
          {reward.newBadges.map(badge => <div className="reward-badge" key={badge.id}>
            <Medal badge={badge} /><div><h3>{badge.title}</h3><p>{badge.detail}</p></div>
          </div>)}
          <Link href="/perfil#conquistas">Ver todas as conquistas</Link>
        </section>}
      </> : <p>{free ? "Você concluiu a prática livre." : "Entre na sua conta para registrar conclusões e ganhar XP na trilha."}</p>}
      <div className="actions result-actions">
        {reward && next && <a href={`/licoes/${next}`} className="button">Próxima lição</a>}
        {!reward && !free && <Link href={`/conta?lesson=${id}`} className="button">Entrar ou criar conta</Link>}
        <a href="/" className={reward && !next || free ? "button" : "secondary"}>Voltar às trilhas</a>
      </div>
    </div>
  </section>;
}
