"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Send,
  RefreshCw,
  MessageCircle,
  BookOpen,
  UserCog,
  Clock,
  CheckCircle2,
  Lock,
  Globe,
  Loader2,
  KeyRound,
  Save,
  Sparkles,
} from "lucide-react";
import type { PortalSettings, QuestionItem, SessionUser } from "@/lib/types";
import { CLASS_OPTIONS, TOPIC_OPTIONS } from "@/lib/constants";
import { buildWhatsAppUrl } from "@/lib/validation";
import { ImagePicker } from "./ImagePicker";
import { ImageLightbox } from "./ImageLightbox";
import { QuestionCard } from "./QuestionCard";
import { ConfirmModal } from "./ConfirmModal";
import { useToast } from "./ToastProvider";

interface StudentDashboardClientProps {
  initialUser: SessionUser;
  settings: PortalSettings;
}

type TabKey = "ask" | "mine" | "profile";

export function StudentDashboardClient({
  initialUser,
  settings,
}: StudentDashboardClientProps) {
  const { showToast } = useToast();
  const [user, setUser] = useState<SessionUser>(initialUser);
  const [tab, setTab] = useState<TabKey>("ask");
  const [myQuestions, setMyQuestions] = useState<QuestionItem[]>([]);
  const [loadingQ, setLoadingQ] = useState(true);
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<QuestionItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Ask form state (up to 2 questions at once)
  const [topic, setTopic] = useState<string>(TOPIC_OPTIONS[0]);
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [q1Text, setQ1Text] = useState("");
  const [q1File, setQ1File] = useState<File | null>(null);
  const [q1Preview, setQ1Preview] = useState<string | null>(null);
  const [q2Text, setQ2Text] = useState("");
  const [q2File, setQ2File] = useState<File | null>(null);
  const [q2Preview, setQ2Preview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastSubmitted, setLastSubmitted] = useState<{
    waUrl: string;
    count: number;
  } | null>(null);

  // Profile form state
  const [pName, setPName] = useState(initialUser.name);
  const [pClass, setPClass] = useState(initialUser.class_name || "कक्षा 12");
  const [pRoll, setPRoll] = useState(initialUser.roll_no || "");
  const [pEmail, setPEmail] = useState(initialUser.email || "");
  const [savingProfile, setSavingProfile] = useState(false);

  // Password change state
  const [curPass, setCurPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [savingPass, setSavingPass] = useState(false);

  const loadMyQuestions = useCallback(async () => {
    setLoadingQ(true);
    try {
      const res = await fetch("/api/questions?scope=mine", {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "लोड नहीं हो सका");
      setMyQuestions(data.questions || []);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "प्रश्न लोड नहीं हो सके।",
        "error"
      );
    } finally {
      setLoadingQ(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadMyQuestions();
  }, [loadMyQuestions]);

  const pendingCount = myQuestions.filter((q) => q.status === "pending").length;
  const answeredCount = myQuestions.filter(
    (q) => q.status === "answered"
  ).length;
  const shortTeacher = settings.teacher_name.split(" (")[0];

  async function handleSubmitQuestions(e: React.FormEvent) {
    e.preventDefault();
    if (!q1Text.trim() && !q1File && !q2Text.trim() && !q2File) {
      showToast("कृपया कम से कम एक प्रश्न लिखें या फोटो चुनें।", "error");
      return;
    }

    setSubmitting(true);
    setLastSubmitted(null);
    try {
      const fd = new FormData();
      fd.append("subject_topic", topic);
      fd.append("visibility", visibility);
      fd.append("q1_text", q1Text.trim());
      if (q1File) fd.append("q1_image", q1File);
      fd.append("q2_text", q2Text.trim());
      if (q2File) fd.append("q2_image", q2File);

      const res = await fetch("/api/questions", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "प्रश्न सबमिट नहीं हो सके।", "error");
        return;
      }

      const submitted: QuestionItem[] = data.questions || [];
      const summaryLines = submitted.map(
        (q, idx) =>
          `प्रश्न ${idx + 1} (${q.subject_topic}): ${
            q.question_text ? q.question_text.slice(0, 120) : "[फोटो प्रश्न]"
          }`
      );
      const portalLink =
        submitted.length === 1 && typeof window !== "undefined"
          ? `${window.location.origin}/questions/${submitted[0].id}`
          : typeof window !== "undefined"
            ? `${window.location.origin}/teacher`
            : "";

      const waMsg = `नमस्ते ${shortTeacher}, मैं *${user.name}* (${
        user.class_name || "छात्र"
      }) हूँ। मैंने गणित प्रश्नोत्तर पोर्टल पर नया प्रश्न पूछा है:\n${summaryLines.join(
        "\n"
      )}\nदेखें: ${portalLink}`;

      setLastSubmitted({
        waUrl: buildWhatsAppUrl(settings.teacher_whatsapp, waMsg),
        count: submitted.length,
      });

      if (q1Preview?.startsWith("blob:")) URL.revokeObjectURL(q1Preview);
      if (q2Preview?.startsWith("blob:")) URL.revokeObjectURL(q2Preview);
      setQ1Text("");
      setQ1File(null);
      setQ1Preview(null);
      setQ2Text("");
      setQ2File(null);
      setQ2Preview(null);

      showToast(
        `✔ ${submitted.length} प्रश्न पोर्टल पर सफलतापूर्वक सेव हो गए!`,
        "success"
      );
      await loadMyQuestions();
    } catch {
      showToast("नेटवर्क समस्या। कृपया पुनः प्रयास करें।", "error");
    } finally {
      setSubmitting(false);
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
      showToast("प्रश्न हटा दिया गया।", "success");
      setDeleteTarget(null);
      await loadMyQuestions();
    } catch {
      showToast("हटाने में समस्या आई।", "error");
    } finally {
      setDeleting(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: pName,
          class_name: pClass,
          roll_no: pRoll,
          email: pEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "प्रोफ़ाइल अपडेट नहीं हुई।", "error");
        return;
      }
      setUser(data.user);
      showToast("✔ आपकी प्रोफ़ाइल अपडेट हो गई!", "success");
    } catch {
      showToast("नेटवर्क समस्या।", "error");
    } finally {
      setSavingProfile(false);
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
        showToast(data.error || "पासवर्ड नहीं बदला जा सका।", "error");
        return;
      }
      setCurPass("");
      setNewPass("");
      showToast("✔ पासवर्ड सफलतापूर्वक बदल गया!", "success");
    } catch {
      showToast("नेटवर्क समस्या।", "error");
    } finally {
      setSavingPass(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Greeting & summary */}
      <section className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800">
              <Sparkles className="h-3.5 w-3.5" /> {user.class_name || "छात्र"}
              {user.roll_no ? ` • रोल नं. ${user.roll_no}` : ""}
            </div>
            <h2 className="mt-2 text-xl font-extrabold text-slate-900 sm:text-2xl">
              नमस्ते, {user.name}! 👋
            </h2>
            <p className="text-xs text-slate-500 sm:text-sm">
              पंजीकृत मोबाइल: {user.phone} (यह नंबर केवल शिक्षक को दिखता है)
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-indigo-50 px-3.5 py-2.5 ring-1 ring-indigo-100">
              <div className="text-xl font-extrabold text-indigo-900">
                {myQuestions.length}
              </div>
              <div className="text-[11px] font-semibold text-indigo-700">
                कुल प्रश्न
              </div>
            </div>
            <div className="rounded-2xl bg-amber-50 px-3.5 py-2.5 ring-1 ring-amber-100">
              <div className="text-xl font-extrabold text-amber-900">
                {pendingCount}
              </div>
              <div className="text-[11px] font-semibold text-amber-700">
                प्रतीक्षारत
              </div>
            </div>
            <div className="rounded-2xl bg-emerald-50 px-3.5 py-2.5 ring-1 ring-emerald-100">
              <div className="text-xl font-extrabold text-emerald-900">
                {answeredCount}
              </div>
              <div className="text-[11px] font-semibold text-emerald-700">
                हल मिले
              </div>
            </div>
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1.5">
          <button
            type="button"
            onClick={() => setTab("ask")}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-bold transition sm:text-sm ${
              tab === "ask"
                ? "bg-white text-indigo-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Send className="h-4 w-4" /> नया प्रश्न पूछें
          </button>
          <button
            type="button"
            onClick={() => setTab("mine")}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-bold transition sm:text-sm ${
              tab === "mine"
                ? "bg-white text-emerald-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <BookOpen className="h-4 w-4" /> मेरे प्रश्न ({myQuestions.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("profile")}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-bold transition sm:text-sm ${
              tab === "profile"
                ? "bg-white text-pink-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <UserCog className="h-4 w-4" /> मेरी प्रोफ़ाइल
          </button>
        </div>
      </section>

      {/* ASK TAB */}
      {tab === "ask" && (
        <section className="glass-card rounded-3xl p-5 sm:p-7">
          <h3 className="border-b border-violet-100 pb-3 text-lg font-extrabold text-indigo-800 sm:text-xl">
            अपना गणित का प्रश्न पूछें (एक बार में अधिकतम 2 प्रश्न)
          </h3>

          <form onSubmit={handleSubmitQuestions} className="mt-5 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  अध्याय / विषय चुनें
                </label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                >
                  {TOPIC_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  कौन देख सकता है?
                </label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setVisibility("public")}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-bold transition ${
                      visibility === "public"
                        ? "border-sky-500 bg-sky-50 text-sky-800"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    <Globe className="h-3.5 w-3.5" /> सार्वजनिक बोर्ड
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibility("private")}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-bold transition ${
                      visibility === "private"
                        ? "border-slate-700 bg-slate-100 text-slate-900"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    <Lock className="h-3.5 w-3.5" /> केवल सर और मैं
                  </button>
                </div>
              </div>
            </div>

            {/* Question 1 */}
            <div className="space-y-3 rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50/80 to-pink-50/70 p-4 sm:p-5">
              <p className="text-sm font-extrabold text-violet-800">
                📌 प्रश्न 1 (मुख्य प्रश्न)
              </p>
              <textarea
                rows={3}
                value={q1Text}
                onChange={(e) => setQ1Text(e.target.value)}
                placeholder="अपना पहला गणित का प्रश्न यहाँ लिखें... (जैसे: सिद्ध कीजिए कि sin²θ + cos²θ = 1)"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              <ImagePicker
                idPrefix="student-q1"
                label="प्रश्न 1 की साफ़ फोटो (किताब या कॉपी से):"
                file={q1File}
                previewUrl={q1Preview}
                onChange={(f, p) => {
                  setQ1File(f);
                  setQ1Preview(p);
                }}
                onPreviewZoom={(src) =>
                  setLightbox({ src, alt: "प्रश्न 1 की फोटो" })
                }
              />
            </div>

            {/* Question 2 */}
            <div className="space-y-3 rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/70 to-sky-50/70 p-4 sm:p-5">
              <p className="text-sm font-extrabold text-indigo-800">
                📌 प्रश्न 2 (वैकल्पिक — यदि दूसरा प्रश्न भी हो)
              </p>
              <textarea
                rows={3}
                value={q2Text}
                onChange={(e) => setQ2Text(e.target.value)}
                placeholder="अपना दूसरा गणित का प्रश्न यहाँ लिखें..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              <ImagePicker
                idPrefix="student-q2"
                label="प्रश्न 2 की साफ़ फोटो:"
                file={q2File}
                previewUrl={q2Preview}
                onChange={(f, p) => {
                  setQ2File(f);
                  setQ2Preview(p);
                }}
                onPreviewZoom={(src) =>
                  setLightbox({ src, alt: "प्रश्न 2 की फोटो" })
                }
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 py-3.5 text-sm font-extrabold text-white shadow-md transition hover:from-emerald-700 hover:to-teal-700 disabled:opacity-60 sm:text-base"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" /> प्रश्न सुरक्षित हो रहे हैं...
                </>
              ) : (
                <>
                  <Send className="h-5 w-5" /> प्रश्न सबमिट करें (सीधे सर के पोर्टल पर भेजें)
                </>
              )}
            </button>
          </form>

          {lastSubmitted && (
            <div className="mt-5 rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-5 text-center">
              <p className="text-base font-extrabold text-emerald-900">
                ✔ आपके {lastSubmitted.count} प्रश्न सफलतापूर्वक पोर्टल पर जुड़ गए हैं!
              </p>
              <p className="mt-1 text-xs text-emerald-800 sm:text-sm">
                {shortTeacher} के व्हाट्सएप ({settings.teacher_whatsapp}) पर तुरंत
                सूचित करने के लिए नीचे बटन दबाएं:
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2.5">
                <a
                  href={lastSubmitted.waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm hover:brightness-95"
                >
                  <MessageCircle className="h-4 w-4" /> व्हाट्सएप पर सर को सूचित करें
                </a>
                <button
                  type="button"
                  onClick={() => setTab("mine")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-100"
                >
                  मेरे प्रश्न देखें
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* MY QUESTIONS TAB */}
      {tab === "mine" && (
        <section className="space-y-4">
          <div className="glass-card flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3">
            <h3 className="text-base font-extrabold text-indigo-800 sm:text-lg">
              मेरे द्वारा पूछे गए प्रश्न
            </h3>
            <button
              type="button"
              onClick={() => void loadMyQuestions()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-700"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingQ ? "animate-spin" : ""}`}
              />
              रिफ्रेश करें
            </button>
          </div>

          {loadingQ ? (
            <div className="glass-card flex items-center justify-center gap-2 rounded-2xl p-10 text-sm font-semibold text-indigo-700">
              <Loader2 className="h-5 w-5 animate-spin" /> लोड हो रहा है...
            </div>
          ) : myQuestions.length === 0 ? (
            <div className="glass-card rounded-2xl p-10 text-center">
              <p className="font-bold text-slate-700">
                आपने अभी तक कोई प्रश्न नहीं पूछा है।
              </p>
              <button
                type="button"
                onClick={() => setTab("ask")}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
              >
                <Send className="h-4 w-4" /> अपना पहला प्रश्न पूछें
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {myQuestions.map((item) => (
                <QuestionCard
                  key={item.id}
                  item={item}
                  onZoomImage={(src, alt) => setLightbox({ src, alt })}
                  showDeleteButton
                  onDelete={(q) => setDeleteTarget(q)}
                  teacherLabel={shortTeacher}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* PROFILE TAB */}
      {tab === "profile" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className="glass-card rounded-3xl p-5 sm:p-6">
            <h3 className="flex items-center gap-2 text-lg font-extrabold text-indigo-800">
              <UserCog className="h-5 w-5 text-pink-600" /> मेरी जानकारी अपडेट करें
            </h3>
            <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  नाम
                </label>
                <input
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-700">
                    कक्षा
                  </label>
                  <select
                    value={pClass}
                    onChange={(e) => setPClass(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                  >
                    {CLASS_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700">
                    रोल नंबर
                  </label>
                  <input
                    type="text"
                    value={pRoll}
                    onChange={(e) => setPRoll(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  ईमेल (वैकल्पिक)
                </label>
                <input
                  type="email"
                  value={pEmail}
                  onChange={(e) => setPEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {savingProfile ? "सेव हो रहा है..." : "प्रोफ़ाइल सेव करें"}
              </button>
            </form>
          </section>

          <section className="glass-card rounded-3xl p-5 sm:p-6">
            <h3 className="flex items-center gap-2 text-lg font-extrabold text-pink-800">
              <KeyRound className="h-5 w-5 text-pink-600" /> पासवर्ड बदलें
            </h3>
            <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  पुराना पासवर्ड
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

            <div className="mt-5 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
              <div className="flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                खाता सुरक्षित है
              </div>
              <p className="mt-1 text-emerald-800">
                <Clock className="mr-1 inline h-3.5 w-3.5" />
                आप अपने पुराने सभी प्रश्न और हल किसी भी मोबाइल से लॉगिन करके देख
                सकते हैं।
              </p>
            </div>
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
        title="प्रश्न हटाएं?"
        description="क्या आप अपना यह प्रश्न हमेशा के लिए हटाना चाहते हैं? (यह अभी अनुत्तरित है)"
        confirmLabel="हाँ, हटाएं"
        danger
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
