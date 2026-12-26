"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  EyeOff,
  RotateCcw,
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
        hide ? "प्रश्न छिपा दिया गया।" : "प्रश्न वापस दिखाया गया।",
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
      showToast("पुराने प्रश्न छिपा दिए गए।", "success");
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
      showToast("सभी छिपे प्रश्न वापस दिखाए गए।", "success");
      await loadQuestions(true);
    } catch {
      showToast("अपडेट नहीं हो सका।", "error");
    }
  }

  return (
    <section className="space-y-4">
      <div className="glass-card rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900 sm:text-lg">
            प्रश्नोत्तर बोर्ड
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadQuestions(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <EyeOff className="h-3.5 w-3.5" /> पुराने छिपाएं
                </button>
                <button
                  type="button"
                  onClick={() => void unhideAll()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> सभी दिखाएं
                </button>
              </>
            )}
          </div>
        </div>

        <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="खोजें (प्रश्न, विषय, नाम)..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-700 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-700"
          >
            <option value="all">सभी स्थिति</option>
            <option value="answered">हल उपलब्ध</option>
            <option value="pending">लंबित</option>
          </select>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-700"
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
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-700"
          >
            <option value="all">सभी विषय</option>
            {TOPIC_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {user && (
          <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
            <input
              type="checkbox"
              checked={includeHidden}
              onChange={(e) => setIncludeHidden(e.target.checked)}
              className="rounded border-slate-300 text-indigo-800"
            />
            छिपाए गए प्रश्न भी दिखाएं
          </label>
        )}
      </div>

      {loading ? (
        <div className="glass-card flex items-center justify-center gap-2 rounded-xl p-10 text-sm font-medium text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin" /> लोड हो रहा है...
        </div>
      ) : questions.length === 0 ? (
        <div className="glass-card rounded-xl p-10 text-center">
          <p className="text-sm font-semibold text-slate-700">
            कोई प्रश्न उपलब्ध नहीं है।
          </p>
        </div>
      ) : (
        <div className="space-y-3">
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
        description="ये प्रश्न केवल आपकी स्क्रीन से छिपेंगे। शिक्षक पैनल और डेटाबेस में सभी प्रश्न सुरक्षित रहेंगे।"
        confirmLabel="छिपाएं"
        onConfirm={hideAll}
        onCancel={() => setConfirmHideAll(false)}
      />
    </section>
  );
}
