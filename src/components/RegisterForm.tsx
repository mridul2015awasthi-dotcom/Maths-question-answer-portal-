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
      showToast("खाता बन गया है।", "success");
      router.push("/student");
      router.refresh();
    } catch {
      setError("नेटवर्क समस्या। कृपया पुनः प्रयास करें।");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="glass-card mx-auto w-full max-w-md rounded-xl p-6 sm:p-7">
      <h2 className="text-lg font-bold text-slate-900">छात्र पंजीकरण</h2>
      <p className="mt-1 text-xs text-slate-500">
        प्रश्न भेजने और उत्तर देखने के लिए अपनी जानकारी दर्ज करें।
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            पूरा नाम <span className="text-rose-600">*</span>
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="जैसे: राहुल कुमार"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-700 focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              कक्षा <span className="text-rose-600">*</span>
            </label>
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-700"
            >
              {CLASS_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              रोल नंबर (वैकल्पिक)
            </label>
            <input
              type="text"
              value={rollNo}
              onChange={(e) => setRollNo(e.target.value)}
              placeholder="रोल नंबर"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-700"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            मोबाइल नंबर (10 अंक) <span className="text-rose-600">*</span>
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="9876543210"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-700 focus:ring-2 focus:ring-indigo-100"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            मोबाइल नंबर केवल शिक्षक को दिखाई देगा।
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            ईमेल (वैकल्पिक)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-700"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            पासवर्ड (न्यूनतम 6 अक्षर) <span className="text-rose-600">*</span>
          </label>
          <div className="relative mt-1">
            <input
              type={showPass ? "text" : "password"}
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="पासवर्ड बनाएं"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-3 pr-10 text-sm outline-none focus:border-indigo-700 focus:ring-2 focus:ring-indigo-100"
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
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-900 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> प्रतीक्षा करें...
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" /> खाता बनाएं
            </>
          )}
        </button>
      </form>

      <p className="mt-4 border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
        पहले से खाता है?{" "}
        <Link
          href="/login"
          className="font-semibold text-indigo-800 underline underline-offset-2"
        >
          लॉगिन करें
        </Link>
      </p>
    </div>
  );
}
