import assert from "node:assert/strict";
import { test } from "node:test";
import { badges } from "../shared/curriculum";
import { completionRewards, type Badge } from "../shared/rewards";

function snapshot(xp: number, earned: Badge[] = [], streak = 1) {
  return { xp, badges: earned, level: 1 + Math.floor(xp / 60), streak };
}

test("first completion can unlock multiple badges together", () => {
  const reward = completionRewards(snapshot(0), snapshot(20, [badges[0], badges[3]]));
  assert.equal(reward.xpGained, 20);
  assert.equal(reward.xpTotal, 20);
  assert.deepEqual(reward.newBadges.map(badge => badge.id), ["first", "precision"]);
  assert.equal(reward.leveledUp, false);
});

test("a review can award a badge without adding XP", () => {
  const reward = completionRewards(snapshot(40, [badges[0], badges[2]]), snapshot(40, [badges[0], badges[2], badges[3]]));
  assert.equal(reward.xpGained, 0);
  assert.deepEqual(reward.newBadges.map(badge => badge.id), ["precision"]);
});

test("previous awards are not replayed and a level change is reported", () => {
  const reward = completionRewards(snapshot(40, [badges[0]]), snapshot(60, [badges[0]], 2));
  assert.deepEqual(reward.newBadges, []);
  assert.equal(reward.level, 2);
  assert.equal(reward.streak, 2);
  assert.equal(reward.leveledUp, true);
});
