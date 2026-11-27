import Link from "next/link";
import { Award, BookOpen, Check, Hand, LockKeyhole, MessagesSquare, Sparkles } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { getProgress } from "@/lib/progress";
import { lessons, letters } from "@/shared/curriculum";
import { allLessons, lessonTrack, nextInTrack, tracks } from "@/shared/tracks";
import { ActivityWeek, Medal, ProgressStats } from "@/components/ProgressDisplay";

export default async function Home() {
  const user = await currentUser();
  const progress = getProgress(user?.id);
  const previous = progress.history[0];
  const preferredTrack = previous && lessonTrack(previous.lesson);
  const nextLesson = (preferredTrack && nextInTrack(preferredTrack, progress.completed))
    || tracks.map(track => nextInTrack(track, progress.completed)).find(Boolean);
  return <div className="dashboard">
    <div className="dashboard-main">
      <section className="hero learning-hero">
        <div className="hero-copy">
          <p className="hero-kicker"><BookOpen size={17} aria-hidden="true" /> Aprendizado de Libras</p>
          <h1>{user ? `Olá, ${user.name.trim().split(/\s+/)[0]}!` : "Aprenda Libras, sinal por sinal."}</h1>
          <p>{nextLesson ? `Sua próxima lição é ${nextLesson.title}. Observe, pratique e responda.` : "Você completou todas as lições. Revise um sinal ou uma letra quando quiser."}</p>
          <Link href={nextLesson ? `/licoes/${nextLesson.id}` : "#trilha"} className="button hero-button">
            {nextLesson ? user && progress.completed.length ? "Continuar aprendendo" : "Começar lição" : "Ver trilhas"}
          </Link>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-orbit" /><div className="hero-tile"><Hand size={90} strokeWidth={1.45} /></div>
          <span className="hero-star"><Sparkles size={26} strokeWidth={2.1} /></span>
          <span className="hero-chat"><MessagesSquare size={25} strokeWidth={2.2} /></span>
        </div>
      </section>

      <section id="trilha" className="track-list">
        <div className="section-title"><div><h2>Trilhas de Libras</h2><p>Estude conversação ou pratique o alfabeto manual.</p></div>
          <span>{progress.completed.length} de {allLessons.length} lições</span></div>
        {tracks.map(track => {
          const next = nextInTrack(track, progress.completed);
          const count = track.lessons.filter(lesson => progress.completed.includes(lesson.id)).length;
          const Icon = track.id === "conversas" ? MessagesSquare : Hand;
          return <details className="track track-card" id={track.id} key={track.id}
            open={track.id === (preferredTrack?.id ?? "conversas")}>
            <summary className="track-title">
              <span className={`stat-icon ${track.id === "conversas" ? "lilac" : "mint"}`}><Icon aria-hidden="true" /></span>
              <span><strong>{track.title}</strong><small>{track.description}</small></span>
              <span className="track-count">{count}/{track.lessons.length}</span>
            </summary>
            <div className="track-content">
              {track.modules.map(module => {
                const doneCount = module.lessons.filter(item => progress.completed.includes(item.id)).length;
                return <article className="module" key={module.id}>
                  <header><div><h3>{module.title}</h3><p>{module.description}</p></div><span>{doneCount}/{module.lessons.length}</span></header>
                  <progress value={doneCount} max={module.lessons.length} aria-label={`Progresso em ${module.title}`} />
                  {module.lessons.map(item => {
                    const done = progress.completed.includes(item.id);
                    const available = done || item.id === next?.id;
                    const label = <><span className="lesson-icon" aria-hidden="true">{done ? <Check size={18} /> : available ? <BookOpen size={17} /> : <LockKeyhole size={16} />}</span>
                      <strong>{item.title}</strong><span>{done ? "Concluída" : available ? "Praticar" : "Bloqueada"}</span></>;
                    const className = `lesson-row${available ? " available" : ""}${done ? " done" : ""}`;
                    return available ? <Link key={item.id} className={className} href={`/licoes/${item.id}`}>{label}</Link>
                      : <div className={className} key={item.id}>{label}</div>;
                  })}
                </article>;
              })}
            </div>
          </details>;
        })}
      </section>

      <details className="panel alphabet-index">
        <summary>Praticar qualquer letra</summary>
        <p>Abra uma letra para experimentar a câmera em prática livre.</p>
        <nav aria-label="Alfabeto para prática livre">{letters.map(letter => {
          const lesson = lessons.find(item => item.letter === letter);
          return lesson && <Link key={letter} href={`/licoes/${lesson.id}?pratica=livre`} aria-label={`Praticar letra ${letter}`}>{letter}</Link>;
        })}</nav>
      </details>
    </div>

    <aside className="dashboard-side" aria-label="Progresso e conquistas">
      <section className="panel overview-panel">
        <div className="overview-title"><h2>Seu progresso</h2><span>Nível {progress.level}</span></div>
        <ProgressStats xp={progress.xp} streak={progress.streak} count={progress.badges.length} />
      </section>
      <ActivityWeek days={progress.activity} />
      <section className="panel badge-preview">
        <h2><Award size={21} aria-hidden="true" /> Conquistas</h2>
        {progress.badges.length > 0 ? <div className="badge-preview-list">
          {progress.badges.map(badge => <div key={badge.id}><Medal badge={badge} /><strong>{badge.title}</strong></div>)}
        </div> : <p>{user ? "Conclua uma lição para ganhar sua primeira conquista." : "Crie uma conta para guardar seu progresso e ganhar conquistas."}</p>}
        <Link href={user ? "/perfil#conquistas" : "/conta"}>{user ? "Ver todas as conquistas" : "Entrar ou criar conta"}</Link>
      </section>
    </aside>
  </div>;
}
