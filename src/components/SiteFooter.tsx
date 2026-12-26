import React from "react";
import type { PortalSettings } from "@/lib/types";

export function SiteFooter({ settings }: { settings: PortalSettings }) {
  return (
    <footer className="mt-auto bg-indigo-950 px-4 py-6 text-center text-sm text-indigo-100">
      <p>
        मार्गदर्शक एवं विकासक:{" "}
        <span className="font-bold text-yellow-300">
          {settings.teacher_name}
        </span>{" "}
        | {settings.school_name}
      </p>
      <p className="mt-1 text-xs text-indigo-300">
        सभी प्रश्न, हल एवं छात्र खाते सुरक्षित क्लाउड डेटाबेस में संग्रहीत हैं।
      </p>
    </footer>
  );
}
