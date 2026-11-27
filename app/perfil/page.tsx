import { redirect } from "next/navigation";
import Link from "next/link";
import { Award, BookOpen, Check, Clock } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { getProgress } from "@/lib/progress";
import { badges } from "@/shared/curriculum";
import { allLessons as lessons, lessonTrack } from "@/shared/tracks";
import { Logout } from "@/components/Account";
import { ActivityWeek, Medal, ProgressStats } from "@/components/ProgressDisplay";

const dates = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeZone: "America/Sao_Paulo" });

export default async function Profile() {
  const user = await currentUser();
  if (!user) redirect("/conta");
  const progress = getProgress(user.id);
  return <div className="stack profile-page">
    <section className="profile-banner">
      <div className="avatar" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</div>
      <div><p>Meu perfil</p><h1>{user.name}</h1><span>Nível {progress.level}</span></div>
      <Logout />
    </section>
    <div className="profile-overview">
      <section className="panel overview-panel"><h2>Seu progresso</h2><ProgressStats xp={progress.xp} streak={progress.streak} count={progress.badges.length} /></section>
      <ActivityWeek days={progress.activity} />
    </div>
    <section className="panel profile-achievements" id="conquistas">
      <h2><Award size={23} aria-hidden="true" /> Conquistas</h2>
      <p>{progress.badges.length} de {badges.length} desbloqueadas</p>
      <div className="badges">{badges.map(badge => {
        const earned = progress.badges.some(item => item.id === badge.id);
        return <article key={badge.id} className={`badge${earned ? " badge-earned" : ""}`}>
          <Medal badge={badge} earned={earned} /><h3>{badge.title}</h3><p>{badge.detail}</p>
          <strong>{earned ? <><Check size={15} aria-hidden="true" /> Desbloqueada</> : "Bloqueada"}</strong>
        </article>;
      })}</div>
    </section>
    <section className="panel history-panel">
      <h2><Clock size={22} aria-hidden="true" /> Histórico de lições</h2>
      {progress.history.length ? <ul className="history-list">{progress.history.map(item => {
        const title = lessons.find(lesson => lesson.id === item.lesson)?.title ?? item.lesson;
        return <li key={item.lesson}>
          <span className="stat-icon lilac"><BookOpen size={18} aria-hidden="true" /></span>
          <div><Link href={`/licoes/${item.lesson}`}>{title}</Link><small>{lessonTrack(item.lesson)?.title}</small></div>
          <div><time dateTime={item.completed_at}>{dates.format(new Date(item.completed_at))}</time>
            {item.confidence !== null && <small>{Math.round(item.confidence * 100)}% de confiança</small>}</div>
        </li>;
      })}</ul> : <p>Suas lições concluídas aparecerão aqui.</p>}
    </section>
  </div>;
}
