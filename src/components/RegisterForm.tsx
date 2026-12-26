"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { CLASS_OPTIONS } from "@/lib/constants";
import { useToast } from "./ToastProvider";

export function RegisterForm() {
  const router = useRouter();
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [className, setClassName] = useState("कक्षा 12");
  const [rollNo, setRollNo] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          class_name: className,
          roll_no: rollNo,
          phone,
          email,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "खाता नहीं बन सका।");
        return;
      }
      showToast(
        "✔ आपका छात्र खाता बन गया है! अब आप प्रश्न पूछ सकते हैं।",
        "success"
      );
      router.push("/student");
      router.refresh();
    } catch {
      setError("नेटवर्क समस्या। कृपया पुनः प्रयास करें।");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="glass-card mx-auto w-full max-w-lg rounded-3xl p-6 sm:p-8">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
          <UserPlus className="h-3.5 w-3.5" /> छात्र पंजीकरण (मुफ़्त)
        </span>
        <h2 className="mt-3 text-xl font-extrabold text-slate-900 sm:text-2xl">
          नया छात्र खाता बनाएं
        </h2>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
          एक बार पंजीकरण करें और अपने सभी प्रश्नों व हल का इतिहास सुरक्षित रखें
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700">
            पूरा नाम <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="जैसे: राहुल कुमार"
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-slate-700">
              कक्षा (Class) <span className="text-rose-500">*</span>
            </label>
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            >
              {CLASS_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700">
              रोल नंबर (वैकल्पिक)
            </label>
            <input
              type="text"
              value={rollNo}
              onChange={(e) => setRollNo(e.target.value)}
              placeholder="जैसे: 24"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700">
            मोबाइल / व्हाट्सएप नंबर (10 अंक){" "}
            <span className="text-rose-500">*</span>
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="जैसे: 9876543210"
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            आपका नंबर केवल मृदुल सर को ही दिखेगा, सार्वजनिक बोर्ड पर नहीं।
          </p>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700">
            ईमेल (वैकल्पिक)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="यदि हो तो लिखें"
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700">
            पासवर्ड बनाएं (कम से कम 6 अक्षर){" "}
            <span className="text-rose-500">*</span>
          </label>
          <div className="relative mt-1">
            <input
              type={showPass ? "text" : "password"}
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="ऐसा पासवर्ड चुनें जो याद रहे"
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-11 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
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
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 py-3 text-sm font-extrabold text-white shadow-md transition hover:from-emerald-700 hover:to-teal-700 disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> खाता बन रहा है...
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" /> खाता बनाएं और शुरू करें
            </>
          )}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-600">
        पहले से खाता है?{" "}
        <Link
          href="/login"
          className="font-bold text-indigo-700 underline underline-offset-2 hover:text-indigo-900"
        >
          यहाँ साइन इन करें
        </Link>
      </p>
    </div>
  );
}
