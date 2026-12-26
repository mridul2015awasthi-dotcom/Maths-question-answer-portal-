import React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  HelpCircle,
  Users,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Camera,
  MessageCircle,
} from "lucide-react";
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

  const primaryCtaHref =
    user?.role === "teacher"
      ? "/teacher"
      : user?.role === "student"
        ? "/student"
        : "/register";

  return (
    <>
      <SiteHeader settings={settings} user={user} activePath="home" />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-3 py-6 sm:px-4 sm:py-8">
        {/* Hero Card */}
        <section className="glass-card overflow-hidden rounded-3xl p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-800">
                <Sparkles className="h-3.5 w-3.5" /> साफ़ फोटो अपलोड • सुरक्षित खाता • लाइव हल
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                कोई भी गणित का प्रश्न अटका है? सीधे मृदुल सर से हल पाएं!
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                अपने मोबाइल नंबर से तुरंत खाता बनाएं, कॉपी या किताब की साफ़ फोटो
                खींचकर एक बार में 2 प्रश्न भेजें, और जब सर हल अपलोड करें तो सीधे
                व्हाट्सएप सूचना व पोर्टल पर पूरा हल देखें।
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <Link
                  href={primaryCtaHref}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3 text-sm font-extrabold text-white shadow-md transition hover:from-emerald-700 hover:to-teal-700"
                >
                  <GraduationCap className="h-4 w-4" />
                  {user?.role === "teacher"
                    ? "शिक्षक डैशबोर्ड खोलें"
                    : user?.role === "student"
                      ? "अपना प्रश्न पूछें"
                      : "छात्र पंजीकरण करें (मुफ़्त)"}
                </Link>

                {!user && (
                  <Link
                    href="/login?role=teacher"
                    className="inline-flex items-center gap-2 rounded-xl border border-pink-300 bg-pink-50 px-4 py-3 text-sm font-bold text-pink-700 transition hover:bg-pink-100"
                  >
                    <ShieldCheck className="h-4 w-4" /> शिक्षक लॉगिन
                  </Link>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:w-[340px] lg:grid-cols-2">
              <div className="rounded-2xl bg-indigo-50 p-3.5 text-center ring-1 ring-indigo-100">
                <HelpCircle className="mx-auto h-5 w-5 text-indigo-600" />
                <div className="mt-1 text-2xl font-extrabold text-indigo-900">
                  {stats.total_questions}
                </div>
                <div className="text-[11px] font-semibold text-indigo-700">
                  कुल प्रश्न
                </div>
              </div>
              <div className="rounded-2xl bg-emerald-50 p-3.5 text-center ring-1 ring-emerald-100">
                <CheckCircle2 className="mx-auto h-5 w-5 text-emerald-600" />
                <div className="mt-1 text-2xl font-extrabold text-emerald-900">
                  {stats.answered_questions}
                </div>
                <div className="text-[11px] font-semibold text-emerald-700">
                  हल किए गए
                </div>
              </div>
              <div className="rounded-2xl bg-amber-50 p-3.5 text-center ring-1 ring-amber-100">
                <Clock className="mx-auto h-5 w-5 text-amber-600" />
                <div className="mt-1 text-2xl font-extrabold text-amber-900">
                  {stats.pending_questions}
                </div>
                <div className="text-[11px] font-semibold text-amber-700">
                  प्रतीक्षारत
                </div>
              </div>
              <div className="rounded-2xl bg-pink-50 p-3.5 text-center ring-1 ring-pink-100">
                <Users className="mx-auto h-5 w-5 text-pink-600" />
                <div className="mt-1 text-2xl font-extrabold text-pink-900">
                  {stats.total_students}
                </div>
                <div className="text-[11px] font-semibold text-pink-700">
                  पंजीकृत छात्र
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-4 text-xs text-slate-600 sm:grid-cols-3 sm:text-sm">
            <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
              <GraduationCap className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>1. मोबाइल नंबर से छात्र खाता बनाएं</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
              <Camera className="h-4 w-4 shrink-0 text-pink-600" />
              <span>2. प्रश्न लिखें या साफ़ फोटो अपलोड करें</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
              <MessageCircle className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>3. सर का हल व व्हाट्सएप सूचना पाएं</span>
            </div>
          </div>
        </section>

        {/* Live Q&A Board */}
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
