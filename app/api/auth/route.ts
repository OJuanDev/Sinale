import { authLimited, digest, endSession, hashPassword, startSession, token, verifyPassword } from "@/lib/auth";
import { db, transaction } from "@/lib/db";
import { fail, readObject, sameOrigin } from "@/lib/http";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("Origem inválida.", 403);
  const { action, email, password, name, recovery } = await readObject(request);
  if (action === "logout") {
    await endSession();
    return Response.json({});
  }
  if (action !== "login" && action !== "signup" && action !== "reset") return fail("Ação inválida.");
  const address = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || address.length > 254) return fail("Informe um e-mail válido.");
  if (typeof password !== "string" || password.length < 10 || password.length > 128) return fail("Use uma senha de 10 a 128 caracteres.");
  if (authLimited(`${action}:${address}`)) return fail("Muitas tentativas. Aguarde 15 minutos.", 429);

  const database = db();
  const existing = database.prepare("SELECT id, password FROM users WHERE email = ?").get(address) as
    { id: number; password: string } | undefined;
  if (action === "login") {
    if (!(await verifyPassword(password, existing?.password)) || !existing) return fail("E-mail ou senha inválidos.", 401);
    await startSession(existing.id, request);
    return Response.json({});
  }

  if (action === "signup" && (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 60)) {
    return fail("Informe um nome de 2 a 60 caracteres.");
  }
  if (action === "reset" && (typeof recovery !== "string" || !/^[\w-]{43}$/.test(recovery.trim()))) {
    return fail("Código de recuperação inválido.", 401);
  }
  const nextRecovery = token();
  const hashed = await hashPassword(password);
  const user = transaction(() => {
    if (action === "signup") {
      return database.prepare(`INSERT INTO users(name,email,password,recovery) VALUES (?,?,?,?)
        ON CONFLICT(email) DO NOTHING RETURNING id`).get(String(name).trim(), address, hashed, digest(nextRecovery));
    }
    const updated = database.prepare(`UPDATE users SET password=?, recovery=? WHERE email=? AND recovery=?
      RETURNING id`).get(hashed, digest(nextRecovery), address, digest(String(recovery).trim()));
    if (updated) database.prepare("DELETE FROM sessions WHERE user_id=?").run(Number(updated.id));
    return updated;
  });
  if (!user) return action === "signup" ? fail("E-mail já cadastrado.", 409) : fail("Código de recuperação inválido.", 401);
  await startSession(Number(user.id), request);
  return Response.json({ recovery: nextRecovery }, { headers: { "Cache-Control": "no-store" } });
}
