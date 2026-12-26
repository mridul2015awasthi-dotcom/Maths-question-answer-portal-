import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "कृपया लॉगिन करें।" }, { status: 401 });
    }
    if (user.role !== "teacher") {
      return NextResponse.json(
        { error: "केवल शिक्षक छात्र सूची देख सकते हैं।" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const search = (searchParams.get("q") || "").trim().toLowerCase();
    const classFilter = searchParams.get("class_name") || "all";

    const sql = getDb();
    const rows = (await sql`
      SELECT
        u.id,
        u.name,
        u.class_name,
        u.roll_no,
        u.phone,
        u.email,
        u.created_at,
        u.last_seen_at,
        COUNT(q.id)::int AS total_questions,
        COUNT(q.id) FILTER (WHERE q.status = 'pending')::int AS pending_questions,
        COUNT(q.id) FILTER (WHERE q.status = 'answered')::int AS answered_questions
      FROM users u
      LEFT JOIN questions q ON q.student_id = u.id
      WHERE u.role = 'student'
      GROUP BY u.id
      ORDER BY u.last_seen_at DESC, u.created_at DESC
    `) as Record<string, unknown>[];

    const students = rows
      .filter((r) => {
        if (classFilter !== "all" && r.class_name !== classFilter) return false;
        if (search) {
          const hay = [r.name, r.class_name, r.roll_no, r.phone, r.email]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      })
      .map((r) => ({
        id: String(r.id),
        name: String(r.name),
        class_name: r.class_name ? String(r.class_name) : null,
        roll_no: r.roll_no ? String(r.roll_no) : null,
        phone: String(r.phone),
        email: r.email ? String(r.email) : null,
        created_at: new Date(String(r.created_at)).toISOString(),
        last_seen_at: new Date(String(r.last_seen_at)).toISOString(),
        total_questions: Number(r.total_questions || 0),
        pending_questions: Number(r.pending_questions || 0),
        answered_questions: Number(r.answered_questions || 0),
      }));

    return NextResponse.json({ students });
  } catch (err) {
    console.error("GET /api/teacher/students error:", err);
    return NextResponse.json(
      { error: "छात्र सूची लोड करने में समस्या आई।" },
      { status: 500 }
    );
  }
}
