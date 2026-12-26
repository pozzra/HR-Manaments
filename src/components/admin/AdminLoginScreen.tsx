"use client";

import React, { useRef, useState } from "react";
import { Lock, User, LogIn } from "lucide-react";
import { useHRStore } from "@/lib/hr-store";

export function AdminLoginScreen() {
  const { state, dispatch, login } = useHRStore();
  const isKh = state.language === "KH";

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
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
    <div className="min-h-screen w-full bg-[#F5F7FB] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E2E8F0] shadow-xl overflow-hidden animate-modal-in">
        {/* Top Navy Banner */}
        <div className="bg-[#0C2D6B] text-white px-6 py-7 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {state.settings.companyLogo ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={state.settings.companyLogo}
                alt={state.settings.companyName}
                className="w-11 h-11 rounded-2xl object-cover border border-white/25 bg-white shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-2xl bg-[#1E50A2] border border-white/20 flex items-center justify-center font-extrabold text-base">
                HR
              </div>
            )}
            <div>
              <h1 className="text-base font-bold">
                {isKh
                  ? "ចូលប្រើផ្ទាំងគ្រប់គ្រង HR Admin"
                  : "HR Admin Controller v1.0"}
              </h1>
              <p className="text-xs text-blue-200">
                {isKh
                  ? "បញ្ចូលឈ្មោះ ឬអ៊ីមែល និងពាក្យសម្ងាត់"
                  : "Sign in with your username or email"}
              </p>
            </div>
          </div>

          <div className="flex items-center bg-white/10 rounded-xl p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => dispatch({ type: "SET_LANGUAGE", language: "EN" })}
              className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                !isKh ? "bg-white text-[#0C2D6B]" : "text-blue-100"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: "SET_LANGUAGE", language: "KH" })}
              className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                isKh ? "bg-white text-[#0C2D6B]" : "text-blue-100"
              }`}
            >
              ខ្មែរ
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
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
                placeholder={isKh ? "ឈ្មោះ ឬ email@company.com" : "username or email@company.com"}
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-10 pr-3.5 py-2.5 text-slate-900"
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
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-10 pr-3.5 py-2.5 text-slate-900"
              />
            </div>
          </label>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#0C2D6B] hover:bg-[#1E50A2] text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {isKh ? "ចូលប្រើប្រាស់" : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
