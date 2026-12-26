"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
  Loader2,
  LogIn,
} from "lucide-react";
import { useToast } from "./ToastProvider";

export function LoginForm({
  initialRole,
}: {
  initialRole: "student" | "teacher";
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [role, setRole] = useState<"student" | "teacher">(initialRole);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "लॉगिन नहीं हो सका।");
        return;
      }
      showToast(`लॉगिन सफल — ${data.user.name}`, "success");
      router.push(data.user.role === "teacher" ? "/teacher" : "/student");
      router.refresh();
    } catch {
      setError("नेटवर्क समस्या। कृपया पुनः प्रयास करें।");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="glass-card mx-auto w-full max-w-md rounded-xl p-6 sm:p-7">
      <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => {
            setRole("student");
            setError("");
          }}
          className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-sm font-semibold transition ${
            role === "student"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <GraduationCap className="h-4 w-4" /> छात्र
        </button>
        <button
          type="button"
          onClick={() => {
            setRole("teacher");
            setError("");
          }}
          className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-sm font-semibold transition ${
            role === "teacher"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <ShieldCheck className="h-4 w-4" /> शिक्षक
        </button>
      </div>

      <h2 className="text-lg font-bold text-slate-900">
        {role === "teacher" ? "शिक्षक लॉगिन" : "छात्र लॉगिन"}
      </h2>
      <p className="mt-1 text-xs text-slate-500">
        {role === "teacher"
          ? "पंजीकृत मोबाइल नंबर और पासवर्ड दर्ज करें।"
          : "मोबाइल नंबर (या ईमेल) और पासवर्ड दर्ज करें।"}
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            मोबाइल नंबर {role === "student" ? "/ ईमेल" : ""}
          </label>
          <input
            type="text"
            required
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder={
              role === "teacher" ? "6395504818" : "10 अंकों का मोबाइल नंबर"
            }
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-700 focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            पासवर्ड
          </label>
          <div className="relative mt-1">
            <input
              type={showPass ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="पासवर्ड दर्ज करें"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-3 pr-10 text-sm outline-none focus:border-indigo-700 focus:ring-2 focus:ring-indigo-100"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
              aria-label="पासवर्ड देखें/छिपाएं"
            >
              {showPass ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> प्रतीक्षा करें...
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4" /> लॉगिन करें
            </>
          )}
        </button>
      </form>

      {role === "student" && (
        <p className="mt-4 border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
          नए छात्र हैं?{" "}
          <Link
            href="/register"
            className="font-semibold text-indigo-800 underline underline-offset-2"
          >
            पंजीकरण करें
          </Link>
        </p>
      )}
    </div>
  );
}
