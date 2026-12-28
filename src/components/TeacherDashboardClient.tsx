"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Clock,
  CheckCircle2,
  BookOpen,
  Settings,
  RefreshCw,
  Search,
  MessageCircle,
  Phone,
  Trash2,
  Save,
  Lock,
  Globe,
  ExternalLink,
  Loader2,
  KeyRound,
  X,
} from "lucide-react";
import type {
  PortalSettings,
  QuestionItem,
  SessionUser,
  StudentDirectoryItem,
} from "@/lib/types";
import { CLASS_OPTIONS, TOPIC_OPTIONS } from "@/lib/constants";
import { buildWhatsAppUrl, formatHindiDateTime } from "@/lib/validation";
import { ImagePicker } from "./ImagePicker";
import { ImageLightbox } from "./ImageLightbox";
import { ConfirmModal } from "./ConfirmModal";
import { useToast } from "./ToastProvider";

interface TeacherDashboardClientProps {
  teacher: SessionUser;
  initialSettings: PortalSettings;
}

type TeacherTab = "questions" | "students" | "settings";

interface AnswerDraft {
  text: string;
  file: File | null;
  preview: string | null;
  removeExisting: boolean;
  visibility: "public" | "private";
  saving: boolean;
}

export function TeacherDashboardClient({
  teacher,
  initialSettings,
}: TeacherDashboardClientProps) {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<PortalSettings>(initialSettings);
  const [tab, setTab] = useState<TeacherTab>("questions");

  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [students, setStudents] = useState<StudentDirectoryItem[]>([]);
  const [loadingQ, setLoadingQ] = useState(true);
  const [loadingS, setLoadingS] = useState(true);

  // Question filters
  const [qSearch, setQSearch] = useState("");
  const [qStatus, setQStatus] = useState("all");
  const [qClass, setQClass] = useState("all");
  const [qTopic, setQTopic] = useState("all");
  const [qVisibility, setQVisibility] = useState("all");
  const [studentFilter, setStudentFilter] = useState<{
    id: string;
    name: string;
  } | null>(null);

  // Student filters
  const [sSearch, setSSearch] = useState("");
  const [sClass, setSClass] = useState("all");

  // Answer drafts keyed by question ID
  const [drafts, setDrafts] = useState<Record<string, AnswerDraft>>({});

  // Lightbox & delete modal
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<QuestionItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteStudentTarget, setDeleteStudentTarget] =
    useState<StudentDirectoryItem | null>(null);
  const [deletingStudent, setDeletingStudent] = useState(false);

  // Settings form
  const [stSchool, setStSchool] = useState(initialSettings.school_name);
  const [stTitle, setStTitle] = useState(initialSettings.portal_title);
  const [stTeacher, setStTeacher] = useState(initialSettings.teacher_name);
  const [stWhatsapp, setStWhatsapp] = useState(initialSettings.teacher_whatsapp);
  const [stAnnouncement, setStAnnouncement] = useState(
    initialSettings.announcement_text
  );
  const [savingSettings, setSavingSettings] = useState(false);

  // Password form
  const [curPass, setCurPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [savingPass, setSavingPass] = useState(false);

  const loadQuestions = useCallback(async () => {
    setLoadingQ(true);
    try {
      const params = new URLSearchParams({ scope: "all" });
      if (qStatus !== "all") params.set("status", qStatus);
      if (qClass !== "all") params.set("class_name", qClass);
      if (qTopic !== "all") params.set("topic", qTopic);
      if (qVisibility !== "all") params.set("visibility", qVisibility);
      if (studentFilter?.id) params.set("student_id", studentFilter.id);
      if (qSearch.trim()) params.set("q", qSearch.trim());

      const res = await fetch(`/api/questions?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "लोड नहीं हो सका");
      const list: QuestionItem[] = data.questions || [];
      setQuestions(list);
      setDrafts((prev) => {
        const next = { ...prev };
        for (const item of list) {
          if (!next[item.id]) {
            next[item.id] = {
              text: item.answer_text || "",
              file: null,
              preview: null,
              removeExisting: false,
              visibility: item.visibility,
              saving: false,
            };
          }
        }
        return next;
      });
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "प्रश्न लोड नहीं हो सके।",
        "error"
      );
    } finally {
      setLoadingQ(false);
    }
  }, [qStatus, qClass, qTopic, qVisibility, studentFilter, qSearch, showToast]);

  const loadStudents = useCallback(async () => {
    setLoadingS(true);
    try {
      const params = new URLSearchParams();
      if (sClass !== "all") params.set("class_name", sClass);
      if (sSearch.trim()) params.set("q", sSearch.trim());

      const res = await fetch(`/api/teacher/students?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "लोड नहीं हो सका");
      setStudents(data.students || []);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "छात्र सूची लोड नहीं हो सकी।",
        "error"
      );
    } finally {
      setLoadingS(false);
    }
  }, [sClass, sSearch, showToast]);

  useEffect(() => {
    const t = setTimeout(() => void loadQuestions(), 200);
    return () => clearTimeout(t);
  }, [loadQuestions]);

  useEffect(() => {
    const t = setTimeout(() => void loadStudents(), 200);
    return () => clearTimeout(t);
  }, [loadStudents]);

  // Derived KPI counts (fetch unfiltered totals via separate lightweight state)
  const [kpi, setKpi] = useState({
    pending: 0,
    answered: 0,
    totalStudents: 0,
    totalQuestions: 0,
  });

  const refreshKpi = useCallback(async () => {
    try {
      const [qRes, sRes] = await Promise.all([
        fetch("/api/questions?scope=all", { cache: "no-store" }),
        fetch("/api/teacher/students", { cache: "no-store" }),
      ]);
      const qData = await qRes.json();
      const sData = await sRes.json();
      const allQ: QuestionItem[] = qData.questions || [];
      const allS: StudentDirectoryItem[] = sData.students || [];
      setKpi({
        totalQuestions: allQ.length,
        pending: allQ.filter((q) => q.status === "pending").length,
        answered: allQ.filter((q) => q.status === "answered").length,
        totalStudents: allS.length,
      });
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    void refreshKpi();
  }, [refreshKpi]);

  function updateDraft(id: string, patch: Partial<AnswerDraft>) {
    setDrafts((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] || {
          text: "",
          file: null,
          preview: null,
          removeExisting: false,
          visibility: "public",
          saving: false,
        }),
        ...patch,
      },
    }));
  }

  async function saveAnswer(item: QuestionItem) {
    const draft = drafts[item.id];
    const text = (draft?.text || "").trim();
    const hasExistingImage = Boolean(
      item.answer_image_url && !draft?.removeExisting
    );
    if (!text && !draft?.file && !hasExistingImage) {
      showToast("कृपया उत्तर लिखें या हल की फोटो चुनें।", "error");
      return;
    }

    updateDraft(item.id, { saving: true });
    try {
      const fd = new FormData();
      fd.append("answer_text", text);
      fd.append("visibility", draft?.visibility || item.visibility);
      fd.append(
        "remove_answer_image",
        draft?.removeExisting ? "true" : "false"
      );
      if (draft?.file) fd.append("answer_image", draft.file);

      const res = await fetch(`/api/questions/${item.id}`, {
        method: "PATCH",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "उत्तर सेव नहीं हो सका।", "error");
        return;
      }

      if (draft?.preview?.startsWith("blob:")) {
        URL.revokeObjectURL(draft.preview);
      }
      updateDraft(item.id, {
        file: null,
        preview: null,
        removeExisting: false,
        saving: false,
        text: data.question.answer_text || "",
        visibility: data.question.visibility,
      });

      showToast(
        "✔ उत्तर लाइव पोर्टल पर प्रकाशित हो गया! छात्र अब तुरंत देख सकता है।",
        "success"
      );
      await Promise.all([loadQuestions(), refreshKpi()]);
    } catch {
      showToast("नेटवर्क समस्या। कृपया पुनः प्रयास करें।", "error");
    } finally {
      updateDraft(item.id, { saving: false });
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/questions/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "प्रश्न हटाया नहीं जा सका।", "error");
        return;
      }
      showToast("प्रश्न और जुड़ी फ़ाइलें हटा दी गईं।", "success");
      setDeleteTarget(null);
      await Promise.all([loadQuestions(), loadStudents(), refreshKpi()]);
    } catch {
      showToast("हटाने में समस्या आई।", "error");
    } finally {
      setDeleting(false);
    }
  }

  async function handleConfirmDeleteStudent() {
    if (!deleteStudentTarget) return;
    setDeletingStudent(true);
    try {
      const targetId = deleteStudentTarget.id;
      const targetName = deleteStudentTarget.name;
      const res = await fetch(`/api/teacher/students/${targetId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "छात्र हटाया नहीं जा सका।", "error");
        return;
      }
      showToast(
        `${targetName} का खाता और उससे जुड़े प्रश्न हटा दिए गए।`,
        "success"
      );
      setDeleteStudentTarget(null);
      if (studentFilter?.id === targetId) {
        setStudentFilter(null);
        await Promise.all([loadStudents(), refreshKpi()]);
      } else {
        await Promise.all([loadQuestions(), loadStudents(), refreshKpi()]);
      }
    } catch {
      showToast("छात्र हटाने में समस्या आई।", "error");
    } finally {
      setDeletingStudent(false);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          school_name: stSchool,
          portal_title: stTitle,
          teacher_name: stTeacher,
          teacher_whatsapp: stWhatsapp,
          announcement_text: stAnnouncement,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "सेटिंग्स सेव नहीं हुईं।", "error");
        return;
      }
      setSettings(data.settings);
      showToast("✔ पोर्टल सेटिंग्स अपडेट हो गईं!", "success");
    } catch {
      showToast("नेटवर्क समस्या।", "error");
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setSavingPass(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current_password: curPass,
          new_password: newPass,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "पासवर्ड अपडेट नहीं हो सका।", "error");
        return;
      }
      setCurPass("");
      setNewPass("");
      showToast("✔ शिक्षक पासवर्ड सफलतापूर्वक बदल गया!", "success");
    } catch {
      showToast("नेटवर्क समस्या।", "error");
    } finally {
      setSavingPass(false);
    }
  }

  const shortTeacher = settings.teacher_name.split(" (")[0];

  return (
    <div className="space-y-5">
      {/* KPI Header */}
      <section className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
              शिक्षक पैनल — {teacher.name}
            </h2>
            <p className="text-xs text-slate-500">
              छात्र खाते, प्रश्न, उत्तर और पोर्टल सेटिंग्स
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              void loadQuestions();
              void loadStudents();
              void refreshKpi();
              showToast("डेटा रिफ्रेश हो गया।", "info");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" /> रिफ्रेश
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => {
              setTab("questions");
              setQStatus("pending");
            }}
            className="rounded-2xl bg-amber-50 p-4 text-left ring-1 ring-amber-200 transition hover:bg-amber-100/70"
          >
            <Clock className="h-5 w-5 text-amber-600" />
            <div className="mt-1.5 text-2xl font-extrabold text-amber-900">
              {kpi.pending}
            </div>
            <div className="text-xs font-bold text-amber-800">
              प्रतीक्षारत प्रश्न
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("questions");
              setQStatus("answered");
            }}
            className="rounded-2xl bg-emerald-50 p-4 text-left ring-1 ring-emerald-200 transition hover:bg-emerald-100/70"
          >
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <div className="mt-1.5 text-2xl font-extrabold text-emerald-900">
              {kpi.answered}
            </div>
            <div className="text-xs font-bold text-emerald-800">
              हल किए गए प्रश्न
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("questions");
              setQStatus("all");
              setStudentFilter(null);
            }}
            className="rounded-2xl bg-indigo-50 p-4 text-left ring-1 ring-indigo-200 transition hover:bg-indigo-100/70"
          >
            <BookOpen className="h-5 w-5 text-indigo-600" />
            <div className="mt-1.5 text-2xl font-extrabold text-indigo-900">
              {kpi.totalQuestions}
            </div>
            <div className="text-xs font-bold text-indigo-800">कुल प्रश्न</div>
          </button>

          <button
            type="button"
            onClick={() => setTab("students")}
            className="rounded-2xl bg-pink-50 p-4 text-left ring-1 ring-pink-200 transition hover:bg-pink-100/70"
          >
            <Users className="h-5 w-5 text-pink-600" />
            <div className="mt-1.5 text-2xl font-extrabold text-pink-900">
              {kpi.totalStudents}
            </div>
            <div className="text-xs font-bold text-pink-800">पंजीकृत छात्र</div>
          </button>
        </div>

        {/* Main tabs */}
        <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1.5">
          <button
            type="button"
            onClick={() => setTab("questions")}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-bold transition sm:text-sm ${
              tab === "questions"
                ? "bg-white text-pink-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <BookOpen className="h-4 w-4" /> प्रश्न ({kpi.pending} लंबित)
          </button>
          <button
            type="button"
            onClick={() => setTab("students")}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-bold transition sm:text-sm ${
              tab === "students"
                ? "bg-white text-indigo-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Users className="h-4 w-4" /> छात्र सूची ({kpi.totalStudents})
          </button>
          <button
            type="button"
            onClick={() => setTab("settings")}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-bold transition sm:text-sm ${
              tab === "settings"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Settings className="h-4 w-4" /> सेटिंग्स
          </button>
        </div>
      </section>

      {/* QUESTIONS TAB */}
      {tab === "questions" && (
        <section className="space-y-4">
          <div className="glass-card space-y-3 rounded-2xl p-4">
            {studentFilter && (
              <div className="flex items-center justify-between rounded-xl bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-800 ring-1 ring-indigo-200">
                <span>
                  छात्र फ़िल्टर सक्रिय: केवल <strong>{studentFilter.name}</strong> के
                  प्रश्न दिख रहे हैं
                </span>
                <button
                  type="button"
                  onClick={() => setStudentFilter(null)}
                  className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-indigo-700 hover:bg-indigo-100"
                >
                  <X className="h-3.5 w-3.5" /> हटाएं
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              <div className="relative lg:col-span-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={qSearch}
                  onChange={(e) => setQSearch(e.target.value)}
                  placeholder="छात्र का नाम, फोन नंबर या प्रश्न खोजें..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-pink-400"
                />
              </div>

              <select
                value={qStatus}
                onChange={(e) => setQStatus(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none"
              >
                <option value="all">सभी स्थिति</option>
                <option value="pending">लंबित</option>
                <option value="answered">हल हो चुके</option>
              </select>

              <select
                value={qClass}
                onChange={(e) => setQClass(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none"
              >
                <option value="all">सभी कक्षाएँ</option>
                {CLASS_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={qVisibility}
                onChange={(e) => setQVisibility(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none"
              >
                <option value="all">सार्वजनिक + निजी</option>
                <option value="public">सार्वजनिक</option>
                <option value="private">निजी</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={qTopic}
                onChange={(e) => setQTopic(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none sm:text-sm"
              >
                <option value="all">सभी विषय / अध्याय</option>
                {TOPIC_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loadingQ ? (
            <div className="glass-card flex items-center justify-center gap-2 rounded-2xl p-10 text-sm font-semibold text-pink-700">
              <Loader2 className="h-5 w-5 animate-spin" /> प्रश्न लोड हो रहे हैं...
            </div>
          ) : questions.length === 0 ? (
            <div className="glass-card rounded-2xl p-10 text-center text-sm font-semibold text-slate-600">
              इस फ़िल्टर में कोई प्रश्न नहीं मिला।
            </div>
          ) : (
            <div className="space-y-4">
              {questions.map((item) => {
                const draft = drafts[item.id] || {
                  text: item.answer_text || "",
                  file: null,
                  preview: null,
                  removeExisting: false,
                  visibility: item.visibility,
                  saving: false,
                };
                const qLink =
                  typeof window !== "undefined"
                    ? `${window.location.origin}/questions/${item.id}`
                    : `/questions/${item.id}`;
                const waReplyMsg = `नमस्ते *${item.student_name}*, ${settings.school_name} गणित पोर्टल पर आपके प्रश्न का हल प्रकाशित कर दिया गया है:\n*प्रश्न:* ${
                  item.question_text || "[फोटो प्रश्न]"
                }\n*उत्तर:* ${
                  draft.text || item.answer_text || "[हल की फोटो पोर्टल पर देखें]"
                }\nपूरा हल देखें: ${qLink}\n- *${shortTeacher}*`;

                return (
                  <article
                    key={item.id}
                    className={`glass-card rounded-2xl border-l-4 p-4 sm:p-6 ${
                      item.status === "answered"
                        ? "border-l-emerald-500"
                        : "border-l-pink-600"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-extrabold text-indigo-800">
                            {item.student_name}
                          </span>
                          {item.student_class && (
                            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">
                              {item.student_class}
                            </span>
                          )}
                          {item.student_roll_no && (
                            <span className="text-xs font-semibold text-slate-500">
                              रोल: {item.student_roll_no}
                            </span>
                          )}
                          <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-bold text-violet-700 ring-1 ring-violet-200">
                            {item.subject_topic}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          <span>🕒 {formatHindiDateTime(item.created_at)}</span>
                          {item.student_phone && (
                            <a
                              href={`tel:${item.student_phone}`}
                              className="inline-flex items-center gap-1 font-bold text-pink-700 hover:underline"
                            >
                              <Phone className="h-3.5 w-3.5" />{" "}
                              {item.student_phone}
                            </a>
                          )}
                          {item.visibility === "private" ? (
                            <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-bold text-slate-700">
                              <Lock className="h-3 w-3" /> निजी
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded bg-sky-50 px-1.5 py-0.5 font-bold text-sky-700">
                              <Globe className="h-3 w-3" /> सार्वजनिक
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          href={`/questions/${item.id}`}
                          className="rounded-lg bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
                          title="शेयर लिंक खोलें"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> हटाएं
                        </button>
                      </div>
                    </div>

                    {item.question_text && (
                      <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-900">
                        <strong className="text-indigo-700">प्रश्न:</strong>{" "}
                        <span className="whitespace-pre-wrap">
                          {item.question_text}
                        </span>
                      </div>
                    )}

                    {item.question_image_url && (
                      <div className="mt-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.question_image_url}
                          alt="प्रश्न की फोटो"
                          onClick={() =>
                            setLightbox({
                              src: item.question_image_url!,
                              alt: `${item.student_name} का प्रश्न`,
                            })
                          }
                          className="max-h-72 cursor-zoom-in rounded-xl border-2 border-violet-200 bg-white object-contain"
                        />
                      </div>
                    )}

                    {/* Answer composer */}
                    <div className="mt-4 space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-bold text-slate-800">
                          {item.status === "answered"
                            ? "प्रकाशित उत्तर (संपादित करें)"
                            : "उत्तर / हल लिखें"}
                        </label>
                        <select
                          value={draft.visibility}
                          onChange={(e) =>
                            updateDraft(item.id, {
                              visibility:
                                e.target.value === "private"
                                  ? "private"
                                  : "public",
                            })
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium"
                        >
                          <option value="public">सार्वजनिक बोर्ड</option>
                          <option value="private">केवल छात्र व शिक्षक</option>
                        </select>
                      </div>

                      <textarea
                        rows={3}
                        value={draft.text}
                        onChange={(e) =>
                          updateDraft(item.id, { text: e.target.value })
                        }
                        placeholder="यहाँ गणित का स्पष्ट हल लिखें..."
                        className="w-full rounded-xl border border-emerald-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                      />

                      <ImagePicker
                        idPrefix={`teacher-a-${item.id}`}
                        label="हल की साफ़ फोटो (कैमरा से खींचें या फ़ाइल चुनें):"
                        file={draft.file}
                        previewUrl={draft.preview}
                        existingUrl={
                          draft.removeExisting ? null : item.answer_image_url
                        }
                        onChange={(f, p) =>
                          updateDraft(item.id, {
                            file: f,
                            preview: p,
                            removeExisting: false,
                          })
                        }
                        onRemoveExisting={() =>
                          updateDraft(item.id, { removeExisting: true })
                        }
                        onPreviewZoom={(src) =>
                          setLightbox({ src, alt: "हल की फोटो" })
                        }
                      />

                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          disabled={draft.saving}
                          onClick={() => void saveAnswer(item)}
                          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-extrabold text-white shadow-sm hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60"
                        >
                          {draft.saving ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" /> सेव हो रहा है...
                            </>
                          ) : (
                            <>
                              <Save className="h-4 w-4" /> उत्तर सेव एवं प्रकाशित करें
                            </>
                          )}
                        </button>

                        {item.status === "answered" && (
                          <a
                            href={buildWhatsAppUrl(
                              item.student_phone || "",
                              waReplyMsg
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-extrabold text-white shadow-sm hover:brightness-95"
                          >
                            <MessageCircle className="h-4 w-4" /> छात्र को
                            व्हाट्सएप पर सूचित करें
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* STUDENTS DIRECTORY TAB */}
      {tab === "students" && (
        <section className="space-y-4">
          <div className="glass-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-extrabold text-indigo-800">
                पंजीकृत छात्र सूची (Students Directory)
              </h3>
              <p className="text-xs text-slate-500">
                पोर्टल पर साइन इन करने वाले सभी छात्र यहाँ तुरंत दिखाई देंगे
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={sSearch}
                  onChange={(e) => setSSearch(e.target.value)}
                  placeholder="नाम या मोबाइल खोजें..."
                  className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-400"
                />
              </div>
              <select
                value={sClass}
                onChange={(e) => setSClass(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
              >
                <option value="all">सभी कक्षाएँ</option>
                {CLASS_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loadingS ? (
            <div className="glass-card flex items-center justify-center gap-2 rounded-2xl p-10 text-sm font-semibold text-indigo-700">
              <Loader2 className="h-5 w-5 animate-spin" /> छात्र सूची लोड हो रही है...
            </div>
          ) : students.length === 0 ? (
            <div className="glass-card rounded-2xl p-10 text-center text-sm font-semibold text-slate-600">
              अभी कोई छात्र पंजीकृत नहीं है।
            </div>
          ) : (
            <div className="glass-card overflow-x-auto rounded-2xl">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-indigo-50/70 text-xs font-extrabold uppercase text-indigo-900">
                  <tr>
                    <th className="px-4 py-3">छात्र</th>
                    <th className="px-4 py-3">कक्षा / रोल</th>
                    <th className="px-4 py-3">मोबाइल</th>
                    <th className="px-4 py-3 text-center">प्रश्न (लंबित/हल)</th>
                    <th className="px-4 py-3">अंतिम सक्रिय</th>
                    <th className="px-4 py-3 text-right">कार्रवाई</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map((st) => (
                    <tr key={st.id} className="hover:bg-violet-50/40">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{st.name}</div>
                        {st.email && (
                          <div className="text-xs text-slate-500">
                            {st.email}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                          {st.class_name || "-"}
                        </span>
                        {st.roll_no && (
                          <span className="ml-1.5 text-xs text-slate-500">
                            #{st.roll_no}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-800">
                        <a
                          href={`tel:${st.phone}`}
                          className="hover:text-pink-700 hover:underline"
                        >
                          {st.phone}
                        </a>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="font-extrabold text-slate-900">
                          {st.total_questions}
                        </span>
                        <span className="ml-1.5 text-xs text-amber-700">
                          ({st.pending_questions} लंबित)
                        </span>
                        <span className="ml-1 text-xs text-emerald-700">
                          / {st.answered_questions} हल
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatHindiDateTime(st.last_seen_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={buildWhatsAppUrl(
                              st.phone,
                              `नमस्ते ${st.name}, ${settings.school_name} गणित पोर्टल से ${shortTeacher} बोल रहा हूँ।`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#25D366] px-2.5 py-1.5 text-xs font-bold text-white"
                          >
                            <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setStudentFilter({ id: st.id, name: st.name });
                              setQStatus("all");
                              setTab("questions");
                            }}
                            className="rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-100"
                          >
                            प्रश्न देखें
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteStudentTarget(st)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100"
                            title="छात्र खाता हटाएं"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> हटाएं
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* SETTINGS TAB */}
      {tab === "settings" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className="glass-card rounded-3xl p-5 sm:p-6">
            <h3 className="flex items-center gap-2 text-lg font-extrabold text-indigo-800">
              <Settings className="h-5 w-5 text-pink-600" /> पोर्टल की जानकारी
              अपडेट करें
            </h3>
            <form onSubmit={handleSaveSettings} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  विद्यालय का नाम
                </label>
                <input
                  type="text"
                  required
                  value={stSchool}
                  onChange={(e) => setStSchool(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  पोर्टल शीर्षक
                </label>
                <input
                  type="text"
                  required
                  value={stTitle}
                  onChange={(e) => setStTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-slate-700">
                    शिक्षक का नाम
                  </label>
                  <input
                    type="text"
                    required
                    value={stTeacher}
                    onChange={(e) => setStTeacher(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700">
                    व्हाट्सएप नंबर
                  </label>
                  <input
                    type="tel"
                    required
                    value={stWhatsapp}
                    onChange={(e) => setStWhatsapp(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  होमपेज सूचना पट्टी (Announcement)
                </label>
                <textarea
                  rows={2}
                  value={stAnnouncement}
                  onChange={(e) => setStAnnouncement(e.target.value)}
                  placeholder="छात्रों के लिए कोई विशेष सूचना लिखें..."
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {savingSettings ? "सेव हो रहा है..." : "सेटिंग्स सेव करें"}
              </button>
            </form>
          </section>

          <section className="glass-card rounded-3xl p-5 sm:p-6">
            <h3 className="flex items-center gap-2 text-lg font-extrabold text-pink-800">
              <KeyRound className="h-5 w-5 text-pink-600" /> शिक्षक पासवर्ड बदलें
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              आपका पासवर्ड अब सुरक्षित रूप से सर्वर डेटाबेस में एन्क्रिप्ट (bcrypt)
              होकर सेव रहता है।
            </p>
            <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  वर्तमान पासवर्ड
                </label>
                <input
                  type="password"
                  required
                  value={curPass}
                  onChange={(e) => setCurPass(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-pink-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  नया पासवर्ड (कम से कम 6 अक्षर)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-pink-500"
                />
              </div>
              <button
                type="submit"
                disabled={savingPass}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-pink-600 py-2.5 text-sm font-bold text-white hover:bg-pink-700 disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" />
                {savingPass ? "अपडेट हो रहा है..." : "पासवर्ड अपडेट करें"}
              </button>
            </form>
          </section>
        </div>
      )}

      <ImageLightbox
        src={lightbox?.src || null}
        alt={lightbox?.alt}
        onClose={() => setLightbox(null)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="प्रश्न हमेशा के लिए हटाएं?"
        description="यह प्रश्न, इसका उत्तर और अपलोड की गई फोटो डेटाबेस तथा क्लाउड स्टोरेज से स्थायी रूप से हट जाएँगे।"
        confirmLabel="हाँ, हटाएं"
        danger
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteStudentTarget)}
        title="छात्र खाता हमेशा के लिए हटाएं?"
        description={
          deleteStudentTarget
            ? `क्या आप "${deleteStudentTarget.name}" (${deleteStudentTarget.phone}) को हटाना चाहते हैं? इस छात्र का लॉगिन सत्र, ${deleteStudentTarget.total_questions} प्रश्न और उनसे जुड़ी सभी फोटो स्थायी रूप से हट जाएँगी।`
            : ""
        }
        confirmLabel="हाँ, छात्र हटाएं"
        danger
        loading={deletingStudent}
        onConfirm={handleConfirmDeleteStudent}
        onCancel={() => setDeleteStudentTarget(null)}
      />
    </div>
  );
}
