import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { changePasswordSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "कृपया पहले लॉगिन करें।" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "अमान्य पासवर्ड।" },
        { status: 400 }
      );
    }

    const sql = getDb();
    const rows = await sql`
      SELECT password_hash FROM users WHERE id = ${user.id} LIMIT 1
    `;
    if (rows.length === 0) {
      return NextResponse.json({ error: "खाता नहीं मिला।" }, { status: 404 });
    }

    const matches = await bcrypt.compare(
      parsed.data.current_password,
      String((rows[0] as Record<string, unknown>).password_hash)
    );
    if (!matches) {
      return NextResponse.json(
        { error: "पुराना पासवर्ड गलत है।" },
        { status: 400 }
      );
    }

    const newHash = await bcrypt.hash(parsed.data.new_password, 10);
    await sql`
      UPDATE users SET password_hash = ${newHash}, last_seen_at = NOW() WHERE id = ${user.id}
    `;

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Password change error:", err);
    return NextResponse.json(
      { error: "पासवर्ड बदलने में समस्या आई।" },
      { status: 500 }
    );
  }
}
