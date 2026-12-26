import crypto from "crypto";
import { cookies } from "next/headers";
import { getDb } from "./db";
import { SESSION_COOKIE_NAME, SESSION_TTL_DAYS } from "./constants";
import type { SessionUser } from "./types";

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string): Promise<{
  token: string;
  expiresAt: Date;
}> {
  const sql = getDb();
  const token = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(
    Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
  );

  await sql`
    INSERT INTO sessions (token_hash, user_id, expires_at)
    VALUES (${tokenHash}, ${userId}, ${expiresAt.toISOString()})
  `;

  await sql`
    UPDATE users SET last_seen_at = NOW() WHERE id = ${userId}
  `;

  return { token, expiresAt };
}

export async function setSessionCookie(token: string, expiresAt: Date) {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function deleteCurrentSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    const sql = getDb();
    await sql`DELETE FROM sessions WHERE token_hash = ${hashToken(token)}`;
  }
  await clearSessionCookie();
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const sql = getDb();
  const tokenHash = hashToken(token);
  const rows = await sql`
    SELECT
      u.id,
      u.role,
      u.name,
      u.class_name,
      u.roll_no,
      u.phone,
      u.email,
      u.created_at,
      u.last_seen_at
    FROM sessions s
    INNER JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ${tokenHash}
      AND s.expires_at > NOW()
    LIMIT 1
  `;

  if (rows.length === 0) {
    return null;
  }

  const row = rows[0] as Record<string, unknown>;
  return {
    id: String(row.id),
    role: row.role === "teacher" ? "teacher" : "student",
    name: String(row.name),
    class_name: row.class_name ? String(row.class_name) : null,
    roll_no: row.roll_no ? String(row.roll_no) : null,
    phone: String(row.phone),
    email: row.email ? String(row.email) : null,
    created_at: new Date(String(row.created_at)).toISOString(),
    last_seen_at: new Date(String(row.last_seen_at)).toISOString(),
  };
}
