"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Lock,
  Globe,
  Share2,
  MessageCircle,
} from "lucide-react";
import type { PortalSettings, QuestionItem, SessionUser } from "@/lib/types";
import { buildWhatsAppUrl, formatHindiDateTime } from "@/lib/validation";
import { ImageLightbox } from "./ImageLightbox";
import { useToast } from "./ToastProvider";

export function QuestionDetailClient({
  item,
  settings,
  user,
}: {
  item: QuestionItem;
  settings: PortalSettings;
  user: SessionUser | null;
}) {
  const { showToast } = useToast();
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(
    null
  );

  const isAnswered = item.status === "answered";
  const shortTeacher = settings.teacher_name.split(" (")[0];

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("लिंक कॉपी हो गया!", "success");
    } catch {
      showToast("लिंक कॉपी नहीं हो सका।", "error");
    }
  }

  const shareText = `${settings.school_name} गणित पोर्टल:\nप्रश्न (${item.student_name}): ${
    item.question_text || "[फोटो प्रश्न]"
  }\n${isAnswered ? "हल उपलब्ध है!" : "शिक्षक के उत्तर की प्रतीक्षा है।"}\n${
    typeof window !== "undefined" ? window.location.href : ""
  }`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={
            user?.role === "teacher"
              ? "/teacher"
              : user?.role === "student"
                ? "/student"
                : "/"
          }
          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-sm font-bold text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" /> वापस जाएं
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-100 sm:text-sm"
          >
            <Share2 className="h-4 w-4" /> लिंक कॉपी करें
          </button>
          <a
            href={buildWhatsAppUrl("", shareText)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:brightness-95 sm:text-sm"
          >
            <MessageCircle className="h-4 w-4" /> व्हाट्सएप शेयर
          </a>
        </div>
      </div>

      <article className="glass-card rounded-3xl border-l-4 border-l-indigo-600 p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lg font-extrabold text-indigo-800">
                {item.student_name}
              </span>
              {item.student_class && (
                <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">
                  {item.student_class}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-3 py-0.5 text-xs font-bold text-violet-700 ring-1 ring-violet-200">
                <BookOpen className="h-3.5 w-3.5" /> {item.subject_topic}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />{" "}
                {formatHindiDateTime(item.created_at)}
              </span>
              {item.visibility === "private" ? (
                <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-bold text-slate-700">
                  <Lock className="h-3 w-3" /> निजी प्रश्न
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded bg-sky-50 px-2 py-0.5 font-bold text-sky-700">
                  <Globe className="h-3 w-3" /> सार्वजनिक
                </span>
              )}
              {user?.role === "teacher" && item.student_phone && (
                <span className="font-semibold text-pink-700">
                  📞 {item.student_phone}
                </span>
              )}
            </div>
          </div>

          {isAnswered ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" /> हल प्रकाशित है
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">
              <Clock className="h-4 w-4" /> प्रतीक्षारत
            </span>
          )}
        </div>

        <div className="mt-6 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">
            प्रश्न (Question)
          </h2>
          {item.question_text && (
            <p className="whitespace-pre-wrap text-base leading-relaxed text-slate-900 sm:text-lg">
              {item.question_text}
            </p>
          )}
          {item.question_image_url && (
            <div>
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
                className="max-h-[480px] cursor-zoom-in rounded-2xl border-2 border-violet-200 bg-white object-contain shadow-sm"
              />
              <p className="mt-1 text-xs text-slate-400">
                ज़ूम करके देखने के लिए फोटो पर क्लिक करें
              </p>
            </div>
          )}
        </div>

        {isAnswered ? (
          <div className="mt-8 rounded-2xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-50 to-teal-50 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-emerald-900 sm:text-lg">
                ✅ {item.answered_by_name || shortTeacher} का उत्तर / हल
              </h3>
              {item.answered_at && (
                <span className="text-xs font-semibold text-emerald-700">
                  {formatHindiDateTime(item.answered_at)}
                </span>
              )}
            </div>
            {item.answer_text && (
              <p className="mt-3 whitespace-pre-wrap text-base leading-relaxed text-emerald-950">
                {item.answer_text}
              </p>
            )}
            {item.answer_image_url && (
              <div className="mt-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.answer_image_url}
                  alt="हल की फोटो"
                  onClick={() =>
                    setLightbox({
                      src: item.answer_image_url!,
                      alt: `${shortTeacher} का हल`,
                    })
                  }
                  className="max-h-[540px] cursor-zoom-in rounded-2xl border-2 border-emerald-200 bg-white object-contain shadow-sm"
                />
              </div>
            )}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
            ⏳ यह प्रश्न अभी मृदुल सर के पास है। उत्तर प्रकाशित होते ही यहीं दिखाई देगा।
          </div>
        )}
      </article>

      <ImageLightbox
        src={lightbox?.src || null}
        alt={lightbox?.alt}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}
