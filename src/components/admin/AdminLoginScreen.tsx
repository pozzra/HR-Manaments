"use client";

import React, { useRef, useState } from "react";
import { Lock, User, LogIn, Eye, EyeOff } from "lucide-react";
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
    <div className="min-h-screen w-full admin-canvas-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden animate-modal-in">
        {/* Clean Solid Header */}
        <div className="bg-[#0F172A] text-white px-6 py-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            {state.settings.companyLogo ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={state.settings.companyLogo}
                alt={state.settings.companyName}
                className="w-10 h-10 rounded-lg object-cover border border-slate-700 bg-white shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-[#0C2D6B] border border-slate-700 flex items-center justify-center font-bold text-sm">
                HR
              </div>
            )}
            <div>
              <h1 className="text-sm font-bold tracking-tight">
                {state.settings.companyName}
              </h1>
              <p className="text-[11px] text-slate-400">
                {isKh
                  ? "ផ្ទាំងគ្រប់គ្រង HR Admin v1.0"
                  : "HR Admin Controller v1.0"}
              </p>
            </div>
          </div>

          <div className="flex items-center bg-slate-800 rounded-lg p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => dispatch({ type: "SET_LANGUAGE", language: "EN" })}
              className={`px-2.5 py-1 rounded-md cursor-pointer transition ${
                !isKh ? "bg-white text-slate-900" : "text-slate-300"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: "SET_LANGUAGE", language: "KH" })}
              className={`px-2.5 py-1 rounded-md cursor-pointer transition ${
                isKh ? "bg-white text-slate-900" : "text-slate-300"
              }`}
            >
              ខ្មែរ
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-[#FEE8E6] border border-rose-200 text-[#C53030] text-xs font-medium px-3.5 py-2.5 rounded-lg">
              {error}
            </div>
          )}

          <label className="block space-y-1.5 text-xs">
            <span className="font-semibold text-slate-700">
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
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] focus:border-[#0C2D6B] focus:bg-white rounded-lg pl-10 pr-3.5 py-2.5 text-slate-900 outline-none transition"
              />
            </div>
          </label>

          <label className="block space-y-1.5 text-xs">
            <span className="font-semibold text-slate-700">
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
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] focus:border-[#0C2D6B] focus:bg-white rounded-lg pl-10 pr-10 py-2.5 text-slate-900 outline-none transition"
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
            className="w-full py-2.5 rounded-lg bg-[#0C2D6B] hover:bg-[#1E50A2] text-white text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {isKh ? "ចូលប្រើប្រាស់" : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
