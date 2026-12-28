"use client";

import React, { useRef, useState } from "react";
import { Lock, User, LogIn, Eye, EyeOff, ShieldCheck, Smartphone, QrCode } from "lucide-react";
import { useHRStore } from "@/lib/hr-store";

export function AdminLoginScreen() {
  const { state, dispatch, login } = useHRStore();
  const isKh = state.language === "KH";

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = login(identifier, password);
    if (!res.ok) {
      setError(
        res.error ||
          (isKh
            ? "ឈ្មោះអ្នកប្រើ ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ"
            : "Invalid username/email or password")
      );
    }
  };

  return (
    <div className="min-h-screen w-full admin-canvas-bg flex items-center justify-center p-4 lg:p-8">
      <div className="w-full max-w-4xl bg-white rounded-3xl border border-[#E2E8F0] shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 animate-modal-in">
        {/* Left Brand Showcase Panel */}
        <div className="md:col-span-5 bg-gradient-to-br from-[#081C44] via-[#0C2D6B] to-[#1E50A2] text-white p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="absolute -left-10 -bottom-14 w-44 h-44 rounded-full bg-sky-400/15 blur-2xl pointer-events-none" />

          <div className="relative space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {state.settings.companyLogo ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={state.settings.companyLogo}
                    alt={state.settings.companyName}
                    className="w-11 h-11 rounded-2xl object-cover border border-white/25 bg-white shrink-0 shadow-md"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center font-extrabold text-base">
                    HR
                  </div>
                )}
                <div>
                  <p className="text-sm font-extrabold tracking-tight">
                    {state.settings.companyName}
                  </p>
                  <p className="text-[11px] text-blue-200">
                    HR Admin Controller v1.0
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <h1 className="text-xl font-extrabold leading-snug">
                {isKh
                  ? "ផ្ទាំងគ្រប់គ្រងប្រព័ន្ធធនធានមនុស្ស"
                  : "Modern Workforce & Mobile Control"}
              </h1>
              <p className="text-xs text-blue-100/85 leading-relaxed">
                {isKh
                  ? "គ្រប់គ្រងបុគ្គលិក វត្តមាន QR ការឈប់សម្រាក និងជំនួយបច្ចេកទេសក្នុងពេលតែមួយ។"
                  : "Manage employees, QR geofence attendance, leave approvals, and mobile app sync in real time."}
              </p>
            </div>

            <div className="space-y-2.5 pt-2 text-xs">
              <div className="flex items-center gap-2.5 text-blue-100">
                <span className="w-7 h-7 rounded-xl bg-white/12 flex items-center justify-center shrink-0">
                  <QrCode className="w-3.5 h-3.5 text-sky-300" />
                </span>
                <span>GPS & Anti-Fake-Location QR Attendance</span>
              </div>
              <div className="flex items-center gap-2.5 text-blue-100">
                <span className="w-7 h-7 rounded-xl bg-white/12 flex items-center justify-center shrink-0">
                  <Smartphone className="w-3.5 h-3.5 text-emerald-300" />
                </span>
                <span>Live Kotlin/Android Mobile App Sync</span>
              </div>
              <div className="flex items-center gap-2.5 text-blue-100">
                <span className="w-7 h-7 rounded-xl bg-white/12 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                </span>
                <span>Role-Based Access & Session Security</span>
              </div>
            </div>
          </div>

          <p className="relative text-[10.5px] text-blue-200/75 pt-6">
            © 2026 {state.settings.companyName}
          </p>
        </div>

        {/* Right Sign-In Form */}
        <div className="md:col-span-7 p-7 lg:p-9 flex flex-col justify-center">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-extrabold text-[#0C2D6B]">
                {isKh ? "ចូលប្រើផ្ទាំងគ្រប់គ្រង" : "Sign In to Portal"}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isKh
                  ? "បញ្ចូលឈ្មោះ ឬអ៊ីមែល និងពាក្យសម្ងាត់"
                  : "Enter your username or email and password"}
              </p>
            </div>

            <div className="flex items-center bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => dispatch({ type: "SET_LANGUAGE", language: "EN" })}
                className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                  !isKh ? "bg-[#0C2D6B] text-white" : "text-slate-600"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: "SET_LANGUAGE", language: "KH" })}
                className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                  isKh ? "bg-[#0C2D6B] text-white" : "text-slate-600"
                }`}
              >
                ខ្មែរ
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-[#FEE8E6] border border-rose-200 text-[#C53030] text-xs font-semibold px-3.5 py-2.5 rounded-xl">
                {error}
              </div>
            )}

            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-slate-600">
                {isKh ? "ឈ្មោះអ្នកប្រើ ឬ អ៊ីមែល" : "Username or Email"}
              </span>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      passwordInputRef.current?.focus();
                    }
                  }}
                  placeholder={
                    isKh ? "ឈ្មោះ ឬ email@company.com" : "username or email@company.com"
                  }
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] focus:border-[#1E50A2] focus:bg-white rounded-xl pl-10 pr-3.5 py-3 text-slate-900 outline-none transition"
                />
              </div>
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-slate-600">
                {isKh ? "ពាក្យសម្ងាត់" : "Password"}
              </span>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  ref={passwordInputRef}
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] focus:border-[#1E50A2] focus:bg-white rounded-xl pl-10 pr-10 py-3 text-slate-900 outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </label>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#0C2D6B] to-[#1E50A2] hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-2 transition shadow-md cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              {isKh ? "ចូលប្រើប្រាស់" : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
