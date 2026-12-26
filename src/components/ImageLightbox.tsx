"use client";

import React, { useEffect, useState } from "react";
import { X, ZoomIn, ZoomOut, Download } from "lucide-react";

interface ImageLightboxProps {
  src: string | null;
  alt?: string;
  onClose: () => void;
}

export function ImageLightbox({
  src,
  alt = "फोटो प्रीव्यू",
  onClose,
}: ImageLightboxProps) {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setZoomed(false);
    if (!src) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [src, onClose]);

  if (!src) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex flex-col bg-slate-950/92 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex items-center justify-between px-4 py-3 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="truncate text-sm font-semibold text-slate-200">
          {alt}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25"
          >
            {zoomed ? (
              <>
                <ZoomOut className="h-4 w-4" /> सामान्य
              </>
            ) : (
              <>
                <ZoomIn className="h-4 w-4" /> ज़ूम करें
              </>
            )}
          </button>
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            download
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25"
          >
            <Download className="h-4 w-4" /> खोलें
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white/15 p-1.5 hover:bg-white/25"
            aria-label="बंद करें"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center overflow-auto p-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          onClick={(e) => {
            e.stopPropagation();
            setZoomed((z) => !z);
          }}
          className={`rounded-lg bg-white shadow-2xl transition-transform duration-200 ${
            zoomed
              ? "max-w-none cursor-zoom-out scale-150 sm:scale-125"
              : "max-h-[82vh] max-w-full cursor-zoom-in object-contain"
          }`}
        />
      </div>
    </div>
  );
}
