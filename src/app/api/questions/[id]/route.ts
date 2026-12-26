import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { deleteBlobSafely, uploadImageToBlob } from "@/lib/blob";
import { isValidUuid } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) {
      return NextResponse.json({ error: "प्रश्न नहीं मिला।" }, { status: 404 });
    }
    const user = await getSessionUser();
    const sql = getDb();

    const rows = await sql`
      SELECT
        q.*,
        u.name AS student_name,
        u.roll_no AS student_roll_no,
        u.phone AS student_phone,
        t.name AS answered_by_name
      FROM questions q
      INNER JOIN users u ON u.id = q.student_id
      LEFT JOIN users t ON t.id = q.answered_by
      WHERE q.id = ${id}
      LIMIT 1
    `;

    if (rows.length === 0) {
      return NextResponse.json({ error: "प्रश्न नहीं मिला।" }, { status: 404 });
    }

    const r = rows[0] as Record<string, unknown>;
    const isTeacher = user?.role === "teacher";
    const isOwner = user?.id === String(r.student_id);

    if (r.visibility === "private" && !isTeacher && !isOwner) {
      return NextResponse.json(
        { error: "यह निजी प्रश्न है। कृपया सही खाते से लॉगिन करें।" },
        { status: 403 }
      );
    }

    return NextResponse.json({
      question: {
        id: String(r.id),
        student_id: String(r.student_id),
        batch_id: r.batch_id ? String(r.batch_id) : null,
        student_name: String(r.student_name || "छात्र"),
        student_class: r.class_name ? String(r.class_name) : null,
        ...(isTeacher
          ? {
              student_roll_no: r.student_roll_no
                ? String(r.student_roll_no)
                : null,
              student_phone: r.student_phone ? String(r.student_phone) : null,
            }
          : {}),
        subject_topic: String(r.subject_topic || "अन्य (Other)"),
        question_text: String(r.question_text || ""),
        question_image_url: r.question_image_url
          ? String(r.question_image_url)
          : null,
        answer_text: String(r.answer_text || ""),
        answer_image_url: r.answer_image_url
          ? String(r.answer_image_url)
          : null,
        status: r.status === "answered" ? "answered" : "pending",
        visibility: r.visibility === "private" ? "private" : "public",
        answered_by_name: r.answered_by_name
          ? String(r.answered_by_name)
          : null,
        answered_at: r.answered_at
          ? new Date(String(r.answered_at)).toISOString()
          : null,
        created_at: new Date(String(r.created_at)).toISOString(),
        updated_at: new Date(String(r.updated_at)).toISOString(),
      },
    });
  } catch (err) {
    console.error("GET /api/questions/[id] error:", err);
    return NextResponse.json({ error: "त्रुटि हुई।" }, { status: 500 });
  }
}

export async function PATCH(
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

    const sql = getDb();
    const existingRows = await sql`
      SELECT * FROM questions WHERE id = ${id} LIMIT 1
    `;
    if (existingRows.length === 0) {
      return NextResponse.json({ error: "प्रश्न नहीं मिला।" }, { status: 404 });
    }
    const existing = existingRows[0] as Record<string, unknown>;

    const contentType = req.headers.get("content-type") || "";

    if (user.role === "teacher") {
      let answerText = String(existing.answer_text || "");
      let newImageUrl: string | null = existing.answer_image_url
        ? String(existing.answer_image_url)
        : null;
      let removeAnswerImage = false;
      let visibility =
        existing.visibility === "private" ? "private" : "public";
      let uploadedNewImage = false;
      const oldAnswerImage = existing.answer_image_url
        ? String(existing.answer_image_url)
        : null;

      if (contentType.includes("multipart/form-data")) {
        const fd = await req.formData();
        if (fd.has("answer_text")) {
          answerText = String(fd.get("answer_text") || "").trim().slice(0, 6000);
        }
        if (fd.has("visibility")) {
          visibility =
            String(fd.get("visibility")) === "private" ? "private" : "public";
        }
        removeAnswerImage = String(fd.get("remove_answer_image")) === "true";
        const fileRaw = fd.get("answer_image");
        if (fileRaw instanceof File && fileRaw.size > 0) {
          try {
            newImageUrl = await uploadImageToBlob(fileRaw, "answers");
            uploadedNewImage = true;
          } catch (uploadErr) {
            return NextResponse.json(
              {
                error:
                  uploadErr instanceof Error
                    ? uploadErr.message
                    : "हल की फोटो अपलोड नहीं हो सकी।",
              },
              { status: 400 }
            );
          }
        } else if (removeAnswerImage) {
          newImageUrl = null;
        }
      } else {
        const body = await req.json();
        if (typeof body.answer_text === "string") {
          answerText = body.answer_text.trim().slice(0, 6000);
        }
        if (body.visibility === "private" || body.visibility === "public") {
          visibility = body.visibility;
        }
        if (body.remove_answer_image === true) {
          removeAnswerImage = true;
          newImageUrl = null;
        }
      }

      if (!answerText && !newImageUrl) {
        return NextResponse.json(
          { error: "कृपया उत्तर लिखें या हल की फोटो अपलोड करें।" },
          { status: 400 }
        );
      }

      if ((uploadedNewImage || removeAnswerImage) && oldAnswerImage) {
        await deleteBlobSafely(oldAnswerImage);
      }

      const updated = await sql`
        UPDATE questions
        SET
          answer_text = ${answerText},
          answer_image_url = ${newImageUrl},
          status = 'answered',
          visibility = ${visibility},
          answered_by = ${user.id},
          answered_at = NOW(),
          updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;

      const studentRows = await sql`
        SELECT name, roll_no, phone FROM users WHERE id = ${String(existing.student_id)} LIMIT 1
      `;
      const st = (studentRows[0] || {}) as Record<string, unknown>;
      const u = updated[0] as Record<string, unknown>;

      return NextResponse.json({
        question: {
          ...u,
          student_name: st.name ? String(st.name) : "छात्र",
          student_class: u.class_name ? String(u.class_name) : null,
          student_roll_no: st.roll_no ? String(st.roll_no) : null,
          student_phone: st.phone ? String(st.phone) : null,
          answered_by_name: user.name,
        },
      });
    }

    // Student can edit only their own unanswered question text/topic/visibility
    if (String(existing.student_id) !== user.id) {
      return NextResponse.json(
        { error: "आप केवल अपना प्रश्न संपादित कर सकते हैं।" },
        { status: 403 }
      );
    }
    if (existing.status === "answered") {
      return NextResponse.json(
        { error: "उत्तर आने के बाद प्रश्न बदला नहीं जा सकता।" },
        { status: 400 }
      );
    }

    const body = await req.json();
    const nextText =
      typeof body.question_text === "string"
        ? body.question_text.trim().slice(0, 4000)
        : String(existing.question_text || "");
    const nextTopic =
      typeof body.subject_topic === "string"
        ? body.subject_topic.trim().slice(0, 80)
        : String(existing.subject_topic || "अन्य (Other)");
    const nextVis =
      body.visibility === "private" || body.visibility === "public"
        ? body.visibility
        : String(existing.visibility || "public");

    if (!nextText && !existing.question_image_url) {
      return NextResponse.json(
        { error: "प्रश्न खाली नहीं हो सकता।" },
        { status: 400 }
      );
    }

    const updated = await sql`
      UPDATE questions
      SET
        question_text = ${nextText},
        subject_topic = ${nextTopic},
        visibility = ${nextVis},
        updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;

    return NextResponse.json({
      question: {
        ...(updated[0] as Record<string, unknown>),
        student_name: user.name,
        student_class: user.class_name,
      },
    });
  } catch (err) {
    console.error("PATCH /api/questions/[id] error:", err);
    return NextResponse.json(
      { error: "अपडेट करने में समस्या आई।" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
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

    const sql = getDb();
    const rows = await sql`
      SELECT id, student_id, status, question_image_url, answer_image_url
      FROM questions
      WHERE id = ${id}
      LIMIT 1
    `;
    if (rows.length === 0) {
      return NextResponse.json({ error: "प्रश्न नहीं मिला।" }, { status: 404 });
    }
    const q = rows[0] as Record<string, unknown>;

    if (user.role !== "teacher") {
      if (String(q.student_id) !== user.id) {
        return NextResponse.json(
          { error: "आप केवल अपना प्रश्न हटा सकते हैं।" },
          { status: 403 }
        );
      }
      if (q.status === "answered") {
        return NextResponse.json(
          { error: "उत्तर प्रकाशित होने के बाद प्रश्न हटाया नहीं जा सकता।" },
          { status: 400 }
        );
      }
    }

    await sql`DELETE FROM questions WHERE id = ${id}`;
    await Promise.all([
      deleteBlobSafely(q.question_image_url ? String(q.question_image_url) : null),
      deleteBlobSafely(q.answer_image_url ? String(q.answer_image_url) : null),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/questions/[id] error:", err);
    return NextResponse.json(
      { error: "प्रश्न हटाने में समस्या आई।" },
      { status: 500 }
    );
  }
}
