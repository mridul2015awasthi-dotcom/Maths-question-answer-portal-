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

export function LoginForm({ initialRole }: { initialRole: "student" | "teacher" }) {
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
      showToast(`स्वागत है, ${data.user.name}!`, "success");
      const target = data.user.role === "teacher" ? "/teacher" : "/student";
      router.push(target);
      router.refresh();
    } catch {
      setError("नेटवर्क समस्या। कृपया पुनः प्रयास करें।");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="glass-card mx-auto w-full max-w-md rounded-3xl p-6 sm:p-8">
      <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => {
            setRole("student");
            setError("");
          }}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-bold transition ${
            role === "student"
              ? "bg-white text-indigo-700 shadow-sm"
              : "text-slate-600 hover:text-slate-800"
          }`}
        >
          <GraduationCap className="h-4 w-4" /> छात्र लॉगिन
        </button>
        <button
          type="button"
          onClick={() => {
            setRole("teacher");
            setError("");
          }}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-bold transition ${
            role === "teacher"
              ? "bg-white text-pink-700 shadow-sm"
              : "text-slate-600 hover:text-slate-800"
          }`}
        >
          <ShieldCheck className="h-4 w-4" /> शिक्षक लॉगिन
        </button>
      </div>

      <h2 className="text-center text-xl font-extrabold text-slate-900">
        {role === "teacher"
          ? "शिक्षक डैशबोर्ड लॉगिन"
          : "छात्र साइन इन (Student Sign In)"}
      </h2>
      <p className="mt-1 text-center text-xs text-slate-500 sm:text-sm">
        {role === "teacher"
          ? "सभी छात्रों के खाते, प्रश्न और उत्तर प्रबंधित करें"
          : "अपने पंजीकृत 10 अंकों के मोबाइल नंबर और पासवर्ड से लॉगिन करें"}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700">
            मोबाइल नंबर {role === "student" ? "या ईमेल" : ""}
          </label>
          <input
            type="text"
            required
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder={
              role === "teacher"
                ? "जैसे: 6395504818"
                : "जैसे: 9876543210"
            }
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700">
            पासवर्ड
          </label>
          <div className="relative mt-1">
            <input
              type={showPass ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="अपना पासवर्ड दर्ज करें"
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-11 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-indigo-700"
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
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700">
            ❌ {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-extrabold text-white shadow-md transition disabled:opacity-60 ${
            role === "teacher"
              ? "bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700"
              : "bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700"
          }`}
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> लॉगिन हो रहा है...
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4" /> लॉगिन करें
            </>
          )}
        </button>
      </form>

      {role === "student" && (
        <p className="mt-5 text-center text-sm text-slate-600">
          नए छात्र हैं?{" "}
          <Link
            href="/register"
            className="font-bold text-emerald-700 underline underline-offset-2 hover:text-emerald-800"
          >
            यहाँ नया खाता बनाएं
          </Link>
        </p>
      )}
    </div>
  );
}
