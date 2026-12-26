import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { uploadImageToBlob } from "@/lib/blob";
import { isValidUuid } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function serializeQuestion(
  row: Record<string, unknown>,
  includeTeacherFields: boolean
) {
  return {
    id: String(row.id),
    student_id: String(row.student_id),
    batch_id: row.batch_id ? String(row.batch_id) : null,
    student_name: String(row.student_name || "छात्र"),
    student_class: row.class_name ? String(row.class_name) : null,
    ...(includeTeacherFields
      ? {
          student_roll_no: row.student_roll_no
            ? String(row.student_roll_no)
            : null,
          student_phone: row.student_phone ? String(row.student_phone) : null,
        }
      : {}),
    subject_topic: String(row.subject_topic || "अन्य (Other)"),
    question_text: String(row.question_text || ""),
    question_image_url: row.question_image_url
      ? String(row.question_image_url)
      : null,
    answer_text: String(row.answer_text || ""),
    answer_image_url: row.answer_image_url
      ? String(row.answer_image_url)
      : null,
    status: row.status === "answered" ? "answered" : "pending",
    visibility: row.visibility === "private" ? "private" : "public",
    answered_by_name: row.answered_by_name
      ? String(row.answered_by_name)
      : null,
    answered_at: row.answered_at
      ? new Date(String(row.answered_at)).toISOString()
      : null,
    created_at: new Date(String(row.created_at)).toISOString(),
    updated_at: new Date(String(row.updated_at)).toISOString(),
    is_hidden: Boolean(row.is_hidden),
  };
}

export async function GET(req: Request) {
  try {
    const user = await getSessionUser();
    const { searchParams } = new URL(req.url);
    const scope = searchParams.get("scope") || "public";
    const statusFilter = searchParams.get("status") || "all";
    const topicFilter = searchParams.get("topic") || "all";
    const classFilter = searchParams.get("class_name") || "all";
    const visibilityFilter = searchParams.get("visibility") || "all";
    const studentIdFilter = searchParams.get("student_id") || "";
    const search = (searchParams.get("q") || "").trim().toLowerCase();
    const includeHidden = searchParams.get("include_hidden") === "true";

    const sql = getDb();

    let rows: Record<string, unknown>[] = [];
    const isTeacher = user?.role === "teacher";

    if (scope === "all") {
      if (!user) {
        return NextResponse.json({ error: "कृपया लॉगिन करें।" }, { status: 401 });
      }
      if (!isTeacher) {
        return NextResponse.json(
          { error: "केवल शिक्षक सभी प्रश्न देख सकते हैं।" },
          { status: 403 }
        );
      }

      rows = (await sql`
        SELECT
          q.id,
          q.student_id,
          q.batch_id,
          q.class_name,
          q.subject_topic,
          q.question_text,
          q.question_image_url,
          q.answer_text,
          q.answer_image_url,
          q.status,
          q.visibility,
          q.answered_at,
          q.created_at,
          q.updated_at,
          u.name AS student_name,
          u.roll_no AS student_roll_no,
          u.phone AS student_phone,
          t.name AS answered_by_name,
          FALSE AS is_hidden
        FROM questions q
        INNER JOIN users u ON u.id = q.student_id
        LEFT JOIN users t ON t.id = q.answered_by
        ORDER BY
          CASE WHEN q.status = 'pending' THEN 0 ELSE 1 END,
          q.created_at DESC
        LIMIT 300
      `) as Record<string, unknown>[];
    } else if (scope === "mine") {
      if (!user) {
        return NextResponse.json({ error: "कृपया लॉगिन करें।" }, { status: 401 });
      }
      rows = (await sql`
        SELECT
          q.id,
          q.student_id,
          q.batch_id,
          q.class_name,
          q.subject_topic,
          q.question_text,
          q.question_image_url,
          q.answer_text,
          q.answer_image_url,
          q.status,
          q.visibility,
          q.answered_at,
          q.created_at,
          q.updated_at,
          u.name AS student_name,
          t.name AS answered_by_name,
          FALSE AS is_hidden
        FROM questions q
        INNER JOIN users u ON u.id = q.student_id
        LEFT JOIN users t ON t.id = q.answered_by
        WHERE q.student_id = ${user.id}
        ORDER BY q.created_at DESC
        LIMIT 200
      `) as Record<string, unknown>[];
    } else {
      // Public board: only public questions (no phone numbers exposed!)
      if (user) {
        rows = (await sql`
          SELECT
            q.id,
            q.student_id,
            q.batch_id,
            q.class_name,
            q.subject_topic,
            q.question_text,
            q.question_image_url,
            q.answer_text,
            q.answer_image_url,
            q.status,
            q.visibility,
            q.answered_at,
            q.created_at,
            q.updated_at,
            u.name AS student_name,
            t.name AS answered_by_name,
            EXISTS(
              SELECT 1 FROM student_hidden_questions h
              WHERE h.user_id = ${user.id} AND h.question_id = q.id
            ) AS is_hidden
          FROM questions q
          INNER JOIN users u ON u.id = q.student_id
          LEFT JOIN users t ON t.id = q.answered_by
          WHERE q.visibility = 'public'
          ORDER BY q.created_at DESC
          LIMIT 200
        `) as Record<string, unknown>[];
      } else {
        rows = (await sql`
          SELECT
            q.id,
            q.student_id,
            q.batch_id,
            q.class_name,
            q.subject_topic,
            q.question_text,
            q.question_image_url,
            q.answer_text,
            q.answer_image_url,
            q.status,
            q.visibility,
            q.answered_at,
            q.created_at,
            q.updated_at,
            u.name AS student_name,
            t.name AS answered_by_name,
            FALSE AS is_hidden
          FROM questions q
          INNER JOIN users u ON u.id = q.student_id
          LEFT JOIN users t ON t.id = q.answered_by
          WHERE q.visibility = 'public'
          ORDER BY q.created_at DESC
          LIMIT 200
        `) as Record<string, unknown>[];
      }
    }

    const filtered = rows
      .filter((r) => {
        if (scope === "public" && !includeHidden && Boolean(r.is_hidden)) {
          return false;
        }
        if (statusFilter !== "all" && r.status !== statusFilter) {
          return false;
        }
        if (topicFilter !== "all" && r.subject_topic !== topicFilter) {
          return false;
        }
        if (classFilter !== "all" && r.class_name !== classFilter) {
          return false;
        }
        if (
          scope === "all" &&
          visibilityFilter !== "all" &&
          r.visibility !== visibilityFilter
        ) {
          return false;
        }
        if (
          scope === "all" &&
          studentIdFilter &&
          isValidUuid(studentIdFilter) &&
          r.student_id !== studentIdFilter
        ) {
          return false;
        }
        if (search) {
          const hay = [
            r.student_name,
            r.class_name,
            r.subject_topic,
            r.question_text,
            r.answer_text,
            isTeacher && scope === "all" ? r.student_phone : "",
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      })
      .map((r) => serializeQuestion(r, isTeacher && scope === "all"));

    return NextResponse.json({ questions: filtered });
  } catch (err) {
    console.error("GET /api/questions error:", err);
    return NextResponse.json(
      { error: "प्रश्न लोड करने में समस्या आई।" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "प्रश्न पूछने के लिए कृपया पहले साइन इन करें।" },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const subjectTopic =
      String(formData.get("subject_topic") || "अन्य (Other)").trim().slice(0, 80) ||
      "अन्य (Other)";
    const rawVis = String(formData.get("visibility") || "public");
    const visibility = rawVis === "private" ? "private" : "public";

    const q1Text = String(formData.get("q1_text") || "").trim().slice(0, 4000);
    const q1FileRaw = formData.get("q1_image");
    const q1File =
      q1FileRaw instanceof File && q1FileRaw.size > 0 ? q1FileRaw : null;

    const q2Text = String(formData.get("q2_text") || "").trim().slice(0, 4000);
    const q2FileRaw = formData.get("q2_image");
    const q2File =
      q2FileRaw instanceof File && q2FileRaw.size > 0 ? q2FileRaw : null;

    if (!q1Text && !q1File && !q2Text && !q2File) {
      return NextResponse.json(
        { error: "कृपया कम से कम एक प्रश्न लिखें या फोटो चुनें।" },
        { status: 400 }
      );
    }

    const batchId = crypto.randomUUID();
    const sql = getDb();
    const createdIds: string[] = [];
    const createdItems: Record<string, unknown>[] = [];

    const pairs = [
      { text: q1Text, file: q1File },
      { text: q2Text, file: q2File },
    ].filter((p) => p.text || p.file);

    for (const pair of pairs) {
      let imageUrl: string | null = null;
      if (pair.file) {
        try {
          imageUrl = await uploadImageToBlob(pair.file, "questions");
        } catch (uploadErr) {
          return NextResponse.json(
            {
              error:
                uploadErr instanceof Error
                  ? uploadErr.message
                  : "फोटो अपलोड नहीं हो सकी।",
            },
            { status: 400 }
          );
        }
      }

      const inserted = await sql`
        INSERT INTO questions (
          student_id,
          batch_id,
          class_name,
          subject_topic,
          question_text,
          question_image_url,
          status,
          visibility
        )
        VALUES (
          ${user.id},
          ${batchId},
          ${user.class_name || "छात्र"},
          ${subjectTopic},
          ${pair.text},
          ${imageUrl},
          'pending',
          ${visibility}
        )
        RETURNING *
      `;
      const row = inserted[0] as Record<string, unknown>;
      createdIds.push(String(row.id));
      createdItems.push(
        serializeQuestion(
          {
            ...row,
            student_name: user.name,
            answered_by_name: null,
            is_hidden: false,
          },
          false
        )
      );
    }

    await sql`UPDATE users SET last_seen_at = NOW() WHERE id = ${user.id}`;

    return NextResponse.json(
      { questions: createdItems, ids: createdIds, batch_id: batchId },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/questions error:", err);
    return NextResponse.json(
      { error: "प्रश्न सेव करने में समस्या आई। कृपया पुनः प्रयास करें।" },
      { status: 500 }
    );
  }
}
