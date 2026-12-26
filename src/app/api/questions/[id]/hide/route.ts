import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { isValidUuid } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) {
      return NextResponse.json({ error: "प्रश्न नहीं मिला।" }, { status: 404 });
    }
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "कृपया लॉगिन करें।" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const hidden = body.hidden !== false;
    const sql = getDb();

    if (hidden) {
      await sql`
        INSERT INTO student_hidden_questions (user_id, question_id)
        VALUES (${user.id}, ${id})
        ON CONFLICT DO NOTHING
      `;
    } else {
      await sql`
        DELETE FROM student_hidden_questions
        WHERE user_id = ${user.id} AND question_id = ${id}
      `;
    }

    return NextResponse.json({ ok: true, hidden });
  } catch (err) {
    console.error("Hide toggle error:", err);
    return NextResponse.json({ error: "अपडेट नहीं हो सका।" }, { status: 500 });
  }
}
