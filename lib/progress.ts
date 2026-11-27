import { badges, lessons, modules, XP_PER_LESSON } from "@/shared/curriculum";
import { completionRewards } from "@/shared/rewards";
import { lessonTrack, nextInTrack } from "@/shared/tracks";
import { db, transaction } from "./db";

const dayFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" });
const day = (date: Date) => dayFormat.format(date);
function previous(value: string) {
  return new Date(Date.parse(value) - 86_400_000).toISOString().slice(0, 10);
}

export function getProgress(userId?: number) {
  const history = userId ? db().prepare(`SELECT lesson, completed_at, confidence FROM completions
    WHERE user_id=? ORDER BY completed_at DESC`).all(userId) as {
      lesson: string; completed_at: string; confidence: number | null;
    }[] : [];
  const completed = history.map(row => row.lesson);
  const days = new Set(userId ? db().prepare("SELECT day FROM activity WHERE user_id=?")
    .all(userId).map(row => String(row.day)) : []);
  const today = day(new Date());
  let cursor = today;
  if (!days.has(cursor)) cursor = previous(cursor);
  let streak = 0;
  while (days.has(cursor)) {
    streak++;
    cursor = previous(cursor);
  }
  const hasWeek = [...days].some(date => {
    for (let n = 0; n < 7; n++, date = previous(date)) if (!days.has(date)) return false;
    return true;
  });
  const earned = [
    completed.length > 0, hasWeek, modules[0].lessons.every(lesson => completed.includes(lesson.id)),
    history.some(row => row.confidence !== null && row.confidence >= 0.9),
  ];
  let recent = today;
  const activity = Array.from({ length: 7 }, () => {
    const date = recent;
    recent = previous(date);
    return { date, active: days.has(date) };
  }).reverse();
  const xp = completed.length * XP_PER_LESSON;
  return { history, completed, xp, streak, activity, level: 1 + Math.floor(xp / 60),
    badges: badges.filter((_, index) => earned[index]), next: lessons.find(l => !completed.includes(l.id)) };
}

export function recordLesson(userId: number, id: string, confidence: number | null) {
  return transaction(() => {
    const progress = getProgress(userId);
    const track = lessonTrack(id);
    if (!track || (nextInTrack(track, progress.completed)?.id !== id && !progress.completed.includes(id))) return null;
    const database = db();
    const now = new Date();
    database.prepare(`INSERT INTO completions VALUES (?, ?, ?, ?)
      ON CONFLICT(user_id, lesson) DO UPDATE SET confidence =
      CASE WHEN excluded.confidence > confidence OR confidence IS NULL THEN excluded.confidence ELSE confidence END`)
      .run(userId, id, now.toISOString(), confidence);
    database.prepare("INSERT OR IGNORE INTO activity VALUES (?, ?)").run(userId, day(now));
    const updated = getProgress(userId);
    return { ...updated, reward: completionRewards(progress, updated) };
  });
}
