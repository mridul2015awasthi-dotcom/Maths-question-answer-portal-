import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { deleteBlobSafely } from "@/lib/blob";
import { isValidUuid } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) {
      return NextResponse.json({ error: "छात्र नहीं मिला।" }, { status: 404 });
    }

    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "कृपया लॉगिन करें।" }, { status: 401 });
    }
    if (user.role !== "teacher") {
      return NextResponse.json(
        { error: "केवल शिक्षक छात्र हटा सकते हैं।" },
        { status: 403 }
      );
    }

    const sql = getDb();
    const targetRows = await sql`
      SELECT id, role, name
      FROM users
      WHERE id = ${id} AND role = 'student'
      LIMIT 1
    `;
    if (targetRows.length === 0) {
      return NextResponse.json({ error: "छात्र नहीं मिला।" }, { status: 404 });
    }

    const questionRows = (await sql`
      SELECT question_image_url, answer_image_url
      FROM questions
      WHERE student_id = ${id}
    `) as Record<string, unknown>[];

    const blobUrls = questionRows.flatMap((row) => [
      row.question_image_url ? String(row.question_image_url) : null,
      row.answer_image_url ? String(row.answer_image_url) : null,
    ]);

    const deleted = await sql`
      DELETE FROM users
      WHERE id = ${id} AND role = 'student'
      RETURNING id
    `;
    if (deleted.length === 0) {
      return NextResponse.json({ error: "छात्र नहीं मिला।" }, { status: 404 });
    }

    await Promise.all(blobUrls.map((url) => deleteBlobSafely(url)));

    return NextResponse.json({
      ok: true,
      deletedQuestions: questionRows.length,
    });
  } catch (err) {
    console.error("DELETE /api/teacher/students/[id] error:", err);
    return NextResponse.json(
      { error: "छात्र हटाने में समस्या आई।" },
      { status: 500 }
    );
  }
}
