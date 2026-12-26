import React from "react";
import Link from "next/link";
import { PlusCircle, ShieldCheck, LogIn } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { getPortalSettings } from "@/lib/settings";
import { getDb } from "@/lib/db";
import type { PublicStats, QuestionItem } from "@/lib/types";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PublicBoardClient } from "@/components/PublicBoardClient";

export const dynamic = "force-dynamic";

async function loadInitialHomeData(userId: string | null): Promise<{
  stats: PublicStats;
  questions: QuestionItem[];
}> {
  try {
    const sql = getDb();
    const [qStats, sStats, qRows] = await Promise.all([
      sql`
        SELECT
          COUNT(*)::int AS total_questions,
          COUNT(*) FILTER (WHERE status = 'answered')::int AS answered_questions,
          COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_questions
        FROM questions
        WHERE visibility = 'public'
      `,
      sql`SELECT COUNT(*)::int AS total_students FROM users WHERE role = 'student'`,
      userId
        ? sql`
            SELECT
              q.id, q.student_id, q.batch_id, q.class_name, q.subject_topic,
              q.question_text, q.question_image_url, q.answer_text, q.answer_image_url,
              q.status, q.visibility, q.answered_at, q.created_at, q.updated_at,
              u.name AS student_name, t.name AS answered_by_name,
              EXISTS(
                SELECT 1 FROM student_hidden_questions h
                WHERE h.user_id = ${userId} AND h.question_id = q.id
              ) AS is_hidden
            FROM questions q
            INNER JOIN users u ON u.id = q.student_id
            LEFT JOIN users t ON t.id = q.answered_by
            WHERE q.visibility = 'public'
            ORDER BY q.created_at DESC
            LIMIT 100
          `
        : sql`
            SELECT
              q.id, q.student_id, q.batch_id, q.class_name, q.subject_topic,
              q.question_text, q.question_image_url, q.answer_text, q.answer_image_url,
              q.status, q.visibility, q.answered_at, q.created_at, q.updated_at,
              u.name AS student_name, t.name AS answered_by_name,
              FALSE AS is_hidden
            FROM questions q
            INNER JOIN users u ON u.id = q.student_id
            LEFT JOIN users t ON t.id = q.answered_by
            WHERE q.visibility = 'public'
            ORDER BY q.created_at DESC
            LIMIT 100
          `,
    ]);

    const q = (qStats[0] || {}) as Record<string, number>;
    const s = (sStats[0] || {}) as Record<string, number>;

    const questions: QuestionItem[] = (qRows as Record<string, unknown>[])
      .filter((r) => !Boolean(r.is_hidden))
      .map((r) => ({
        id: String(r.id),
        student_id: String(r.student_id),
        batch_id: r.batch_id ? String(r.batch_id) : null,
        student_name: String(r.student_name || "छात्र"),
        student_class: r.class_name ? String(r.class_name) : null,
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
        visibility: "public",
        answered_by_name: r.answered_by_name
          ? String(r.answered_by_name)
          : null,
        answered_at: r.answered_at
          ? new Date(String(r.answered_at)).toISOString()
          : null,
        created_at: new Date(String(r.created_at)).toISOString(),
        updated_at: new Date(String(r.updated_at)).toISOString(),
        is_hidden: Boolean(r.is_hidden),
      }));

    return {
      stats: {
        total_questions: q.total_questions || 0,
        answered_questions: q.answered_questions || 0,
        pending_questions: q.pending_questions || 0,
        total_students: s.total_students || 0,
      },
      questions,
    };
  } catch (err) {
    console.error("Home load error:", err);
    return {
      stats: {
        total_questions: 0,
        answered_questions: 0,
        pending_questions: 0,
        total_students: 0,
      },
      questions: [],
    };
  }
}

export default async function HomePage() {
  const [user, settings] = await Promise.all([
    getSessionUser(),
    getPortalSettings(),
  ]);
  const { stats, questions } = await loadInitialHomeData(user?.id || null);

  return (
    <>
      <SiteHeader settings={settings} user={user} activePath="home" />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-6 sm:px-6">
        {/* Compact Overview & Actions Bar */}
        <section className="glass-card rounded-xl p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-4">
              <div>
                <div className="text-xs font-medium text-slate-500">
                  कुल प्रश्न
                </div>
                <div className="text-2xl font-bold tabular-nums text-slate-900">
                  {stats.total_questions}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">
                  हल किए गए
                </div>
                <div className="text-2xl font-bold tabular-nums text-emerald-700">
                  {stats.answered_questions}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">
                  लंबित प्रश्न
                </div>
                <div className="text-2xl font-bold tabular-nums text-amber-700">
                  {stats.pending_questions}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">
                  पंजीकृत छात्र
                </div>
                <div className="text-2xl font-bold tabular-nums text-indigo-900">
                  {stats.total_students}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 md:border-l md:border-t-0 md:pl-5 md:pt-0">
              {user?.role === "teacher" ? (
                <Link
                  href="/teacher"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  <ShieldCheck className="h-4 w-4" /> शिक्षक पैनल
                </Link>
              ) : user?.role === "student" ? (
                <Link
                  href="/student"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-900 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800"
                >
                  <PlusCircle className="h-4 w-4" /> प्रश्न पूछें
                </Link>
              ) : (
                <>
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-900 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800"
                  >
                    <PlusCircle className="h-4 w-4" /> छात्र पंजीकरण
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <LogIn className="h-4 w-4" /> छात्र लॉगिन
                  </Link>
                  <Link
                    href="/login?role=teacher"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <ShieldCheck className="h-4 w-4" /> शिक्षक लॉगिन
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Q&A Board */}
        <PublicBoardClient
          initialQuestions={questions}
          user={user}
          teacherLabel={settings.teacher_name.split(" (")[0]}
        />
      </main>

      <SiteFooter settings={settings} />
    </>
  );
}
