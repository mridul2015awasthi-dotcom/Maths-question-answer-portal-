import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sql = getDb();
    const [qStats, sStats] = await Promise.all([
      sql`
        SELECT
          COUNT(*)::int AS total_questions,
          COUNT(*) FILTER (WHERE status = 'answered')::int AS answered_questions,
          COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_questions
        FROM questions
        WHERE visibility = 'public'
      `,
      sql`
        SELECT COUNT(*)::int AS total_students
        FROM users
        WHERE role = 'student'
      `,
    ]);

    const q = (qStats[0] || {}) as Record<string, number>;
    const s = (sStats[0] || {}) as Record<string, number>;

    return NextResponse.json({
      total_questions: q.total_questions || 0,
      answered_questions: q.answered_questions || 0,
      pending_questions: q.pending_questions || 0,
      total_students: s.total_students || 0,
    });
  } catch (err) {
    console.error("Stats error:", err);
    return NextResponse.json(
      {
        total_questions: 0,
        answered_questions: 0,
        pending_questions: 0,
        total_students: 0,
      },
      { status: 200 }
    );
  }
}
