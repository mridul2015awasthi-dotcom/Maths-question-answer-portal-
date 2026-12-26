"use client";

import React from "react";
import Link from "next/link";
import {
  Clock,
  CheckCircle2,
  Lock,
  Globe,
  ExternalLink,
  EyeOff,
  Trash2,
  BookOpen,
} from "lucide-react";
import type { QuestionItem } from "@/lib/types";
import { formatHindiDateTime } from "@/lib/validation";

interface QuestionCardProps {
  item: QuestionItem;
  onZoomImage: (url: string, alt: string) => void;
  showHideButton?: boolean;
  onToggleHide?: (id: string, hide: boolean) => void;
  showDeleteButton?: boolean;
  onDelete?: (item: QuestionItem) => void;
  teacherLabel?: string;
}

export function QuestionCard({
  item,
  onZoomImage,
  showHideButton,
  onToggleHide,
  showDeleteButton,
  onDelete,
  teacherLabel = "मृदुल सर",
}: QuestionCardProps) {
  const isAnswered = item.status === "answered";

  return (
    <article
      className={`glass-card overflow-hidden rounded-2xl border-l-4 p-4 transition hover:shadow-md sm:p-5 ${
        isAnswered ? "border-l-emerald-500" : "border-l-violet-500"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-extrabold text-indigo-700 sm:text-base">
              {item.student_name}
            </span>
            {item.student_class && (
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
                {item.student_class}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700 ring-1 ring-violet-200">
              <BookOpen className="h-3 w-3" /> {item.subject_topic}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />{" "}
              {formatHindiDateTime(item.created_at)}
            </span>
            {item.visibility === "private" ? (
              <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700">
                <Lock className="h-3 w-3" /> निजी
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded bg-sky-50 px-1.5 py-0.5 font-medium text-sky-700">
                <Globe className="h-3 w-3" /> सार्वजनिक
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {isAnswered ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" /> हल उपलब्ध
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">
              <Clock className="h-3.5 w-3.5" /> प्रतीक्षारत
            </span>
          )}
        </div>
      </div>

      {item.question_text && (
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-800 sm:text-[15px]">
          {item.question_text}
        </p>
      )}

      {item.question_image_url && (
        <div className="mt-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.question_image_url}
            alt="प्रश्न की फोटो"
            onClick={() =>
              onZoomImage(
                item.question_image_url!,
                `${item.student_name} का प्रश्न`
              )
            }
            className="max-h-72 cursor-zoom-in rounded-xl border-2 border-violet-100 bg-white object-contain shadow-sm transition hover:border-violet-300"
          />
          <p className="mt-1 text-[11px] font-medium text-slate-400">
            ज़ूम करके पढ़ने के लिए फोटो पर क्लिक करें
          </p>
        </div>
      )}

      {isAnswered ? (
        <div className="mt-4 rounded-xl border border-emerald-300 bg-gradient-to-br from-emerald-50 to-teal-50/70 p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-extrabold text-emerald-800">
              ✅ {item.answered_by_name || teacherLabel} का उत्तर / हल:
            </p>
            {item.answered_at && (
              <span className="text-[11px] font-medium text-emerald-700">
                {formatHindiDateTime(item.answered_at)}
              </span>
            )}
          </div>
          {item.answer_text && (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-emerald-950 sm:text-[15px]">
              {item.answer_text}
            </p>
          )}
          {item.answer_image_url && (
            <div className="mt-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.answer_image_url}
                alt="हल की फोटो"
                onClick={() =>
                  onZoomImage(
                    item.answer_image_url!,
                    `${teacherLabel} का हल`
                  )
                }
                className="max-h-80 cursor-zoom-in rounded-xl border-2 border-emerald-200 bg-white object-contain shadow-sm transition hover:border-emerald-400"
              />
            </div>
          )}
        </div>
      ) : (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 sm:text-sm">
          ⏳ शिक्षक के उत्तर की प्रतीक्षा है...
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <Link
          href={`/questions/${item.id}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800"
        >
          <ExternalLink className="h-3.5 w-3.5" /> पूरा पेज खोलें / शेयर लिंक
        </Link>

        <div className="flex items-center gap-2">
          {showHideButton && onToggleHide && (
            <button
              type="button"
              onClick={() => onToggleHide(item.id, !item.is_hidden)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200"
            >
              <EyeOff className="h-3.5 w-3.5" />
              {item.is_hidden ? "फिर दिखाएं" : "छिपाएं"}
            </button>
          )}
          {showDeleteButton && !isAnswered && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(item)}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" /> हटाएं
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
