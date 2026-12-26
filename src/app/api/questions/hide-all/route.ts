import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";

export async function POST() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "कृपया लॉगिन करें।" }, { status: 401 });
    }
    const sql = getDb();
    await sql`
      INSERT INTO student_hidden_questions (user_id, question_id)
      SELECT ${user.id}, id FROM questions WHERE visibility = 'public'
      ON CONFLICT DO NOTHING
    `;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Hide all error:", err);
    return NextResponse.json({ error: "अपडेट नहीं हो सका।" }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "कृपया लॉगिन करें।" }, { status: 401 });
    }
    const sql = getDb();
    await sql`
      DELETE FROM student_hidden_questions WHERE user_id = ${user.id}
    `;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Unhide all error:", err);
    return NextResponse.json({ error: "अपडेट नहीं हो सका।" }, { status: 500 });
  }
}
