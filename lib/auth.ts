import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { db } from "./db";

const derive = promisify(scrypt);
const COOKIE = "sinale_session";
const lifetime = 30 * 24 * 60 * 60;
export const token = () => randomBytes(32).toString("base64url");
export const digest = (value: string) => createHash("sha256").update(value).digest("hex");

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = await derive(password, salt, 64) as Buffer;
  return [salt, key.toString("hex")].join(".");
}

export async function verifyPassword(password: string, stored?: string) {
  const [salt, expected] = (stored ?? `${"0".repeat(32)}.${"0".repeat(128)}`).split(".");
  const key = await derive(password, salt, 64) as Buffer;
  return timingSafeEqual(key, Buffer.from(expected, "hex")) && Boolean(stored);
}

export type User = { id: number; name: string; email: string };
export async function currentUser() {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return null;
  return db().prepare(`SELECT u.id, u.name, u.email FROM users u JOIN sessions s
    ON s.user_id = u.id WHERE s.digest = ? AND s.expires > ?`)
    .get(digest(value), Date.now()) as User | undefined ?? null;
}

export async function endSession() {
  const jar = await cookies();
  const value = jar.get(COOKIE)?.value;
  if (value) db().prepare("DELETE FROM sessions WHERE digest = ?").run(digest(value));
  jar.delete(COOKIE);
}

export async function startSession(userId: number, request: Request) {
  await endSession();
  const value = token();
  const now = Date.now();
  db().prepare("DELETE FROM sessions WHERE expires <= ?").run(now);
  db().prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(digest(value), userId, now + lifetime * 1000);
  (await cookies()).set(COOKIE, value, {
    httpOnly: true, sameSite: "lax", secure: new URL(process.env.SINALE_ORIGIN || request.url).protocol === "https:",
    path: "/", maxAge: lifetime,
  });
}

export function authLimited(bucket: string) {
  const now = Date.now();
  const database = db();
  database.prepare("DELETE FROM auth_limits WHERE expires <= ?").run(now);
  const row = database.prepare(`INSERT INTO auth_limits VALUES (?, 1, ?)
    ON CONFLICT(bucket) DO UPDATE SET count = count + 1 RETURNING count`)
    .get(digest(bucket), now + 15 * 60_000);
  return Number(row?.count) > 12;
}
