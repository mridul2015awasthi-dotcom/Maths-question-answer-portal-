import React from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { getPortalSettings } from "@/lib/settings";
import { getDb } from "@/lib/db";
import { isValidUuid } from "@/lib/validation";
import type { QuestionItem } from "@/lib/types";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { QuestionDetailClient } from "@/components/QuestionDetailClient";

export const dynamic = "force-dynamic";

export default async function QuestionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isValidUuid(id)) notFound();

  const [user, settings] = await Promise.all([
    getSessionUser(),
    getPortalSettings(),
  ]);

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

  if (rows.length === 0) notFound();
  const r = rows[0] as Record<string, unknown>;
  const isTeacher = user?.role === "teacher";
  const isOwner = user?.id === String(r.student_id);

  if (r.visibility === "private" && !isTeacher && !isOwner) {
    return (
      <>
        <SiteHeader settings={settings} user={user} />
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-16">
          <div className="glass-card rounded-3xl p-8 text-center">
            <h2 className="text-xl font-extrabold text-slate-900">
              🔒 यह निजी प्रश्न है
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              इस प्रश्न को केवल इसे पूछने वाले छात्र और मृदुल सर ही देख सकते हैं।
            </p>
            <Link
              href="/login"
              className="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
            >
              साइन इन करें
            </Link>
          </div>
        </main>
        <SiteFooter settings={settings} />
      </>
    );
  }

  const item: QuestionItem = {
    id: String(r.id),
    student_id: String(r.student_id),
    batch_id: r.batch_id ? String(r.batch_id) : null,
    student_name: String(r.student_name || "छात्र"),
    student_class: r.class_name ? String(r.class_name) : null,
    ...(isTeacher
      ? {
          student_roll_no: r.student_roll_no ? String(r.student_roll_no) : null,
          student_phone: r.student_phone ? String(r.student_phone) : null,
        }
      : {}),
    subject_topic: String(r.subject_topic || "अन्य (Other)"),
    question_text: String(r.question_text || ""),
    question_image_url: r.question_image_url
      ? String(r.question_image_url)
      : null,
    answer_text: String(r.answer_text || ""),
    answer_image_url: r.answer_image_url ? String(r.answer_image_url) : null,
    status: r.status === "answered" ? "answered" : "pending",
    visibility: r.visibility === "private" ? "private" : "public",
    answered_by_name: r.answered_by_name ? String(r.answered_by_name) : null,
    answered_at: r.answered_at
      ? new Date(String(r.answered_at)).toISOString()
      : null,
    created_at: new Date(String(r.created_at)).toISOString(),
    updated_at: new Date(String(r.updated_at)).toISOString(),
  };

  return (
    <>
      <SiteHeader settings={settings} user={user} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-3 py-6 sm:px-4 sm:py-8">
        <QuestionDetailClient item={item} settings={settings} user={user} />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
