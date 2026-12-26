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
    showToast("आप सफलतापूर्वक लॉगआउट हो गए।", "info");
    router.push("/");
    router.refresh();
  }

  return (
    <header className="w-full">
      <div className="portal-gradient text-white shadow-lg">
        <div className="mx-auto flex max-w-5xl flex-col items-center px-4 py-6 text-center sm:py-7">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-yellow-200 ring-1 ring-white/25">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            लाइव पोर्टल सक्रिय है • {settings.teacher_name}
          </div>
          <Link href="/" className="group">
            <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl md:text-3xl">
              {settings.school_name}
            </h1>
            <p className="mt-1 text-sm font-medium text-yellow-200 sm:text-base">
              {settings.portal_title}
            </p>
          </Link>
        </div>
      </div>

      {settings.announcement_text && activePath === "home" && (
        <div className="border-b border-amber-200 bg-amber-50 text-amber-950">
          <div className="mx-auto flex max-w-5xl items-center justify-center gap-2 px-4 py-2 text-center text-xs font-medium sm:text-sm">
            <Megaphone className="h-4 w-4 shrink-0 text-amber-600" />
            <span>{settings.announcement_text}</span>
          </div>
        </div>
      )}

      <nav className="sticky top-0 z-40 border-b border-violet-200/70 bg-white/95 shadow-sm backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/"
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition sm:text-sm ${
                activePath === "home"
                  ? "bg-violet-100 text-violet-800"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Home className="h-4 w-4" /> Q&amp;A बोर्ड
            </Link>

            {user?.role === "student" && (
              <Link
                href="/student"
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition sm:text-sm ${
                  activePath === "student"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-indigo-700 hover:bg-indigo-50"
                }`}
              >
                <GraduationCap className="h-4 w-4" /> मेरा डैशबोर्ड
              </Link>
            )}

            {user?.role === "teacher" && (
              <Link
                href="/teacher"
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition sm:text-sm ${
                  activePath === "teacher"
                    ? "bg-pink-600 text-white shadow-sm"
                    : "text-pink-700 hover:bg-pink-50"
                }`}
              >
                <ShieldCheck className="h-4 w-4" /> शिक्षक डैशबोर्ड
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <span className="hidden rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 sm:inline-flex">
                  {user.name}
                  {user.role === "student" && user.class_name
                    ? ` (${user.class_name})`
                    : ""}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 sm:text-sm"
                >
                  <LogOut className="h-4 w-4" /> लॉगआउट
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 sm:text-sm"
                >
                  <UserPlus className="h-4 w-4" /> नया खाता
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 sm:text-sm"
                >
                  <LogIn className="h-4 w-4" /> साइन इन
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}
