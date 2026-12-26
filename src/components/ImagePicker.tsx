"use client";

import React, { useRef, useState } from "react";
import { Camera, ImagePlus, Trash2, Loader2, Eye } from "lucide-react";
import { compressImageForUpload, formatBytes } from "@/lib/image-client";
import { useToast } from "./ToastProvider";

interface ImagePickerProps {
  idPrefix: string;
  label: string;
  file: File | null;
  previewUrl: string | null;
  existingUrl?: string | null;
  onChange: (file: File | null, previewUrl: string | null) => void;
  onPreviewZoom?: (url: string) => void;
  onRemoveExisting?: () => void;
}

export function ImagePicker({
  idPrefix,
  label,
  file,
  previewUrl,
  existingUrl,
  onChange,
  onPreviewZoom,
  onRemoveExisting,
}: ImagePickerProps) {
  const { showToast } = useToast();
  const [compressing, setCompressing] = useState(false);
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);

  async function handleSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setCompressing(true);
    try {
      const result = await compressImageForUpload(selected);
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
      onChange(result.file, result.previewUrl);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "फोटो अपलोड नहीं हो सकी।",
        "error"
      );
    } finally {
      setCompressing(false);
      e.target.value = "";
    }
  }

  function clearNew() {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    onChange(null, null);
    if (camRef.current) camRef.current.value = "";
    if (galRef.current) galRef.current.value = "";
  }

  const shownUrl = previewUrl || existingUrl || null;

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-slate-700">
        {label}
      </label>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label
          htmlFor={`${idPrefix}-cam`}
          className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <Camera className="h-4 w-4 text-slate-500" /> कैमरा से लें
        </label>
        <label
          htmlFor={`${idPrefix}-gal`}
          className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ImagePlus className="h-4 w-4 text-slate-500" /> गैलरी / फ़ाइल चुनें
        </label>
      </div>

      <input
        ref={camRef}
        id={`${idPrefix}-cam`}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleSelect}
      />
      <input
        ref={galRef}
        id={`${idPrefix}-gal`}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleSelect}
      />

      {compressing && (
        <div className="flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> फोटो ऑप्टिमाइज़ हो रही है...
        </div>
      )}

      {shownUrl && !compressing && (
        <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={shownUrl}
            alt="चुनी गई फोटो"
            onClick={() => onPreviewZoom?.(shownUrl)}
            className="h-14 w-14 shrink-0 cursor-pointer rounded border border-slate-200 bg-white object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-slate-800">
              {file
                ? `फोटो संलग्न (${formatBytes(file.size)})`
                : "मौजूदा अपलोड फोटो"}
            </p>
            <div className="mt-1 flex flex-wrap gap-2">
              {onPreviewZoom && (
                <button
                  type="button"
                  onClick={() => onPreviewZoom(shownUrl)}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Eye className="h-3 w-3" /> देखें
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (file) {
                    clearNew();
                  } else {
                    onRemoveExisting?.();
                  }
                }}
                className="inline-flex items-center gap-1 rounded border border-rose-200 bg-white px-2 py-0.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
              >
                <Trash2 className="h-3 w-3" /> हटाएं
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
