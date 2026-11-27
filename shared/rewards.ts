import type { badges } from "./curriculum";

export type Badge = (typeof badges)[number];
type RewardProgress = { xp: number; level: number; streak: number; badges: readonly Badge[] };

export function completionRewards(before: RewardProgress, after: RewardProgress) {
  const known = new Set(before.badges.map(badge => badge.id));
  return {
    xpGained: after.xp - before.xp,
    xpTotal: after.xp,
    level: after.level,
    leveledUp: after.level > before.level,
    streak: after.streak,
    newBadges: after.badges.filter(badge => !known.has(badge.id)),
  };
}

export type CompletionReward = ReturnType<typeof completionRewards>;
