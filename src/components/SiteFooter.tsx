import React from "react";
import type { PortalSettings } from "@/lib/types";

export function SiteFooter({ settings }: { settings: PortalSettings }) {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-500">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-1 sm:flex-row">
        <span>{settings.school_name} — गणित विभाग</span>
        <span>{settings.teacher_name}</span>
      </div>
    </footer>
  );
}
