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
    <article className="glass-card rounded-xl p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-slate-900">
              {item.student_name}
            </span>
            {item.student_class && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                {item.student_class}
              </span>
            )}
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-800">
              {item.subject_topic}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span>{formatHindiDateTime(item.created_at)}</span>
            {item.visibility === "private" ? (
              <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                <Lock className="h-3 w-3" /> निजी
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-medium text-slate-500">
                <Globe className="h-3 w-3" /> सार्वजनिक
              </span>
            )}
          </div>
        </div>

        {isAnswered ? (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
            <CheckCircle2 className="h-3.5 w-3.5" /> हल उपलब्ध
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
            <Clock className="h-3.5 w-3.5" /> लंबित
          </span>
        )}
      </div>

      {item.question_text && (
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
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
            className="max-h-72 cursor-zoom-in rounded-lg border border-slate-200 bg-white object-contain"
          />
        </div>
      )}

      {isAnswered && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-emerald-900">
              उत्तर — {item.answered_by_name || teacherLabel}
            </p>
            {item.answered_at && (
              <span className="text-[11px] text-emerald-700">
                {formatHindiDateTime(item.answered_at)}
              </span>
            )}
          </div>
          {item.answer_text && (
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-900">
              {item.answer_text}
            </p>
          )}
          {item.answer_image_url && (
            <div className="mt-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.answer_image_url}
                alt="हल की फोटो"
                onClick={() =>
                  onZoomImage(item.answer_image_url!, `${teacherLabel} का हल`)
                }
                className="max-h-80 cursor-zoom-in rounded-lg border border-emerald-200 bg-white object-contain"
              />
            </div>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
        <Link
          href={`/questions/${item.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-800 hover:underline"
        >
          <ExternalLink className="h-3.5 w-3.5" /> पूरा पेज खोलें
        </Link>

        <div className="flex items-center gap-2">
          {showHideButton && onToggleHide && (
            <button
              type="button"
              onClick={() => onToggleHide(item.id, !item.is_hidden)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <EyeOff className="h-3.5 w-3.5" />
              {item.is_hidden ? "फिर दिखाएं" : "छिपाएं"}
            </button>
          )}
          {showDeleteButton && !isAnswered && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(item)}
              className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" /> हटाएं
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
