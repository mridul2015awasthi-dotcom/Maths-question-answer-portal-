"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  EyeOff,
  RotateCcw,
  BookOpen,
  Filter,
  Loader2,
} from "lucide-react";
import type { QuestionItem, SessionUser } from "@/lib/types";
import { CLASS_OPTIONS, TOPIC_OPTIONS } from "@/lib/constants";
import { QuestionCard } from "./QuestionCard";
import { ImageLightbox } from "./ImageLightbox";
import { ConfirmModal } from "./ConfirmModal";
import { useToast } from "./ToastProvider";

interface PublicBoardClientProps {
  initialQuestions: QuestionItem[];
  user: SessionUser | null;
  teacherLabel: string;
}

export function PublicBoardClient({
  initialQuestions,
  user,
  teacherLabel,
}: PublicBoardClientProps) {
  const { showToast } = useToast();
  const [questions, setQuestions] = useState<QuestionItem[]>(initialQuestions);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [classFilter, setClassFilter] = useState("all");
  const [topicFilter, setTopicFilter] = useState("all");
  const [includeHidden, setIncludeHidden] = useState(false);
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(
    null
  );
  const [confirmHideAll, setConfirmHideAll] = useState(false);

  const loadQuestions = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const params = new URLSearchParams({ scope: "public" });
        if (statusFilter !== "all") params.set("status", statusFilter);
        if (classFilter !== "all") params.set("class_name", classFilter);
        if (topicFilter !== "all") params.set("topic", topicFilter);
        if (search.trim()) params.set("q", search.trim());
        if (includeHidden) params.set("include_hidden", "true");

        const res = await fetch(`/api/questions?${params.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "लोड नहीं हो सका");
        setQuestions(data.questions || []);
      } catch (err) {
        if (!silent) {
          showToast(
            err instanceof Error ? err.message : "प्रश्न लोड नहीं हो सके।",
            "error"
          );
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [statusFilter, classFilter, topicFilter, search, includeHidden, showToast]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      void loadQuestions(true);
    }, 250);
    return () => clearTimeout(t);
  }, [loadQuestions]);

  async function toggleHide(id: string, hide: boolean) {
    try {
      const res = await fetch(`/api/questions/${id}/hide`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hidden: hide }),
      });
      if (!res.ok) throw new Error();
      showToast(
        hide
          ? "प्रश्न आपकी स्क्रीन से छिपा दिया गया।"
          : "प्रश्न फिर से दिखाई दे रहा है।",
        "info"
      );
      await loadQuestions(true);
    } catch {
      showToast("अपडेट नहीं हो सका।", "error");
    }
  }

  async function hideAll() {
    try {
      const res = await fetch("/api/questions/hide-all", { method: "POST" });
      if (!res.ok) throw new Error();
      setConfirmHideAll(false);
      showToast("पुराने प्रश्न आपकी स्क्रीन से छिपा दिए गए।", "success");
      await loadQuestions(true);
    } catch {
      showToast("अपडेट नहीं हो सका।", "error");
    }
  }

  async function unhideAll() {
    try {
      const res = await fetch("/api/questions/hide-all", { method: "DELETE" });
      if (!res.ok) throw new Error();
      setIncludeHidden(false);
      showToast("सभी छिपे हुए प्रश्न वापस दिखा दिए गए।", "success");
      await loadQuestions(true);
    } catch {
      showToast("अपडेट नहीं हो सका।", "error");
    }
  }

  return (
    <section className="space-y-4">
      <div className="glass-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-indigo-800 sm:text-xl">
              <BookOpen className="h-5 w-5 text-pink-600" />
              प्रश्न और शिक्षक के उत्तर (Q&amp;A Board)
            </h2>
            <p className="text-xs text-slate-500 sm:text-sm">
              अन्य छात्रों द्वारा पूछे गए सार्वजनिक प्रश्न और मृदुल सर के हल देखें
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadQuestions(false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-sky-700"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              रिफ्रेश
            </button>
            {user && (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmHideAll(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-700"
                >
                  <EyeOff className="h-3.5 w-3.5" /> पुराने छिपाएं
                </button>
                <button
                  type="button"
                  onClick={() => void unhideAll()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> सभी दिखाएं
                </button>
              </>
            )}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="प्रश्न, विषय या नाम खोजें..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="relative">
            <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-400"
            >
              <option value="all">सभी स्थिति (All)</option>
              <option value="answered">✅ हल उपलब्ध</option>
              <option value="pending">⏳ प्रतीक्षारत</option>
            </select>
          </div>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-400"
          >
            <option value="all">सभी कक्षाएँ</option>
            {CLASS_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-400"
          >
            <option value="all">सभी विषय / अध्याय</option>
            {TOPIC_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {user && (
          <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600">
            <input
              type="checkbox"
              checked={includeHidden}
              onChange={(e) => setIncludeHidden(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            छिपाए गए पुराने प्रश्न भी दिखाएं
          </label>
        )}
      </div>

      {loading ? (
        <div className="glass-card flex items-center justify-center gap-2 rounded-2xl p-10 text-sm font-semibold text-indigo-700">
          <Loader2 className="h-5 w-5 animate-spin" /> प्रश्न लोड हो रहे हैं...
        </div>
      ) : questions.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center">
          <p className="text-base font-bold text-slate-700">
            अभी कोई मेल खाने वाला प्रश्न नहीं मिला।
          </p>
          <p className="mt-1 text-sm text-slate-500">
            अपना नया गणित प्रश्न पूछने के लिए ऊपर साइन इन करके छात्र डैशबोर्ड पर जाएं।
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((item) => (
            <QuestionCard
              key={item.id}
              item={item}
              onZoomImage={(src, alt) => setLightbox({ src, alt })}
              showHideButton={Boolean(user)}
              onToggleHide={toggleHide}
              teacherLabel={teacherLabel}
            />
          ))}
        </div>
      )}

      <ImageLightbox
        src={lightbox?.src || null}
        alt={lightbox?.alt}
        onClose={() => setLightbox(null)}
      />

      <ConfirmModal
        open={confirmHideAll}
        title="पुराने प्रश्न छिपाएं?"
        description="ये प्रश्न केवल आपकी स्क्रीन से छिपेंगे। शिक्षक के डैशबोर्ड और डेटाबेस में सभी प्रश्न सुरक्षित रहेंगे और आप कभी भी 'सभी दिखाएं' से वापस ला सकते हैं।"
        confirmLabel="हाँ, छिपाएं"
        onConfirm={hideAll}
        onCancel={() => setConfirmHideAll(false)}
      />
    </section>
  );
}
