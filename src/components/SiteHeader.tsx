"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LogOut,
  GraduationCap,
  ShieldCheck,
  Home,
  Megaphone,
  UserPlus,
  LogIn,
  Sigma,
} from "lucide-react";
import type { PortalSettings, SessionUser } from "@/lib/types";
import { useToast } from "./ToastProvider";

interface SiteHeaderProps {
  settings: PortalSettings;
  user: SessionUser | null;
  activePath?: "home" | "student" | "teacher" | "auth";
}

export function SiteHeader({ settings, user, activePath }: SiteHeaderProps) {
  const router = useRouter();
  const { showToast } = useToast();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    showToast("लॉगआउट हो गया।", "info");
    router.push("/");
    router.refresh();
  }

  return (
    <header className="w-full border-b border-slate-200 bg-white">
      <div className="portal-gradient text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/20">
              <Sigma className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold leading-tight tracking-tight sm:text-base">
                {settings.school_name}
              </h1>
              <p className="text-[11px] font-medium text-slate-300 sm:text-xs">
                {settings.portal_title}
              </p>
            </div>
          </Link>

          <div className="hidden text-right text-xs text-slate-300 sm:block">
            <div className="font-semibold text-white">
              {settings.teacher_name}
            </div>
            <div className="text-[11px] text-slate-300">गणित विभाग</div>
          </div>
        </div>
      </div>

      {settings.announcement_text && activePath === "home" && (
        <div className="border-b border-amber-200/80 bg-amber-50/90 text-amber-950">
          <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-1.5 text-xs font-medium sm:px-6">
            <Megaphone className="h-3.5 w-3.5 shrink-0 text-amber-700" />
            <span>{settings.announcement_text}</span>
          </div>
        </div>
      )}

      <nav className="sticky top-0 z-40 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-1">
            <Link
              href="/"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                activePath === "home"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Home className="h-3.5 w-3.5" /> प्रश्नोत्तर बोर्ड
            </Link>

            {user?.role === "student" && (
              <Link
                href="/student"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  activePath === "student"
                    ? "bg-slate-900 text-white"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5" /> छात्र डैशबोर्ड
              </Link>
            )}

            {user?.role === "teacher" && (
              <Link
                href="/teacher"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  activePath === "teacher"
                    ? "bg-slate-900 text-white"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" /> शिक्षक पैनल
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <span className="hidden rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 sm:inline-flex">
                  {user.name}
                  {user.role === "student" && user.class_name
                    ? ` · ${user.class_name}`
                    : ""}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <LogOut className="h-3.5 w-3.5" /> लॉगआउट
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <LogIn className="h-3.5 w-3.5" /> लॉगिन
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-800"
                >
                  <UserPlus className="h-3.5 w-3.5" /> पंजीकरण
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}
