import { Award, CalendarDays, Check, Flame, Hand, LockKeyhole, Star, Target, Zap } from "lucide-react";
import type { Badge } from "@/shared/rewards";

const icons = { first: Hand, week: Flame, bases: Star, precision: Target };
const weekdays = new Intl.DateTimeFormat("pt-BR", { weekday: "short", timeZone: "UTC" });
const dateLabel = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "UTC" });

export function Medal({ badge, earned = true }: { badge: Badge; earned?: boolean }) {
  const Icon = earned ? icons[badge.id] : LockKeyhole;
  return <span className={`medal medal-${earned ? badge.id : "locked"}`} aria-hidden="true"><Icon size={23} strokeWidth={2.4} /></span>;
}

export function ProgressStats({ xp, streak, count }: { xp: number; streak: number; count: number }) {
  return <div className="progress-stats" aria-label="Resumo de progresso">
    <div><span className="stat-icon peach"><Flame size={20} /></span><span><strong>{streak} {streak === 1 ? "dia" : "dias"}</strong><small>Ofensiva</small></span></div>
    <div><span className="stat-icon lilac"><Zap size={20} /></span><span><strong>{xp} XP</strong><small>Experiência</small></span></div>
    <div><span className="stat-icon mint"><Award size={20} /></span><span><strong>{count}</strong><small>Conquistas</small></span></div>
  </div>;
}

export function ActivityWeek({ days }: { days: readonly { date: string; active: boolean }[] }) {
  return <section className="panel activity-panel">
    <h2><CalendarDays size={19} aria-hidden="true" /> Últimos 7 dias</h2>
    <ol className="activity-days">{days.map(({ date, active }) => {
      const time = new Date(date + "T00:00:00Z");
      return <li key={date} aria-label={`${dateLabel.format(time)}: ${active ? "com prática" : "sem prática"}`}>
        <span className={active ? "has-activity" : ""} aria-hidden="true">{active ? <Check size={14} strokeWidth={3} /> : "·"}</span>
        <small aria-hidden="true">{weekdays.format(time).slice(0, 3)}</small>
      </li>;
    })}</ol>
  </section>;
}
