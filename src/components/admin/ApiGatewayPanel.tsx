"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Copy, Check, Play, Search, Server, Shield, Globe } from "lucide-react";
import { useHRStore } from "@/lib/hr-store";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
type ApiCategory = "All" | "Auth" | "Mobile App" | "Attendance & QR" | "System & DB";

interface ApiEndpointDef {
  id: string;
  method: HttpMethod;
  path: string;
  category: Exclude<ApiCategory, "All">;
  auth: "Public" | "Bearer Token" | "System";
  summaryEn: string;
  summaryKh: string;
  sampleBody?: string;
}

const API_ENDPOINTS: ApiEndpointDef[] = [
  {
    id: "mob-login",
    method: "POST",
    path: "/api/mobile/auth/login",
    category: "Auth",
    auth: "Public",
    summaryEn: "Mobile sign-in with email/username & password; returns Bearer token and records device session.",
    summaryKh: "ចូលប្រើប្រាស់កម្មវិធីទូរស័ព្ទ ទទួលបាន Bearer Token និងកត់ត្រាឧបករណ៍",
    sampleBody: '{ "email": "piseth.soeurn@company.com", "password": "...", "deviceModel": "Pixel 8", "os": "Android 14" }',
  },
  {
    id: "mob-logout",
    method: "POST",
    path: "/api/mobile/auth/logout",
    category: "Auth",
    auth: "Bearer Token",
    summaryEn: "Sign out and revoke the current mobile session.",
    summaryKh: "ចាកចេញ និងលុបសម័យប្រើប្រាស់ទូរស័ព្ទបច្ចុប្បន្ន",
  },
  {
    id: "mob-home",
    method: "GET",
    path: "/api/mobile/home",
    category: "Mobile App",
    auth: "Bearer Token",
    summaryEn: "Home dashboard summary: user profile, company info, geofence, unread alerts, open tickets, tasks.",
    summaryKh: "ទិន្នន័យទំព័រដើមទូរស័ព្ទ៖ ព័ត៌មានបុគ្គលិក ក្រុមហ៊ុន ការជូនដំណឹង និងសង្ខេបការងារ",
  },
  {
    id: "mob-att-get",
    method: "GET",
    path: "/api/mobile/attendance",
    category: "Attendance & QR",
    auth: "Bearer Token",
    summaryEn: "Fetch user attendance status, calendar day-offs, holidays, QR logs, and late requests.",
    summaryKh: "ទាញយកវត្តមាន ប្រតិទិនថ្ងៃសម្រាក ថ្ងៃឈប់សម្រាក កំណត់ត្រា QR និងសំណើមកយឺត",
  },
  {
    id: "mob-qr-scan",
    method: "POST",
    path: "/api/mobile/attendance/qr-scan",
    category: "Attendance & QR",
    auth: "Bearer Token",
    summaryEn: "QR Check-In / Check-Out with fake GPS block, geofence radius check, and auto Present/Late status.",
    summaryKh: "ស្កេន QR ចូល/ចេញធ្វើការ ជាមួយការពិនិត្យទីតាំង GPS និងទប់ស្កាត់ Fake GPS",
    sampleBody: '{ "qrToken": "HRQR-XXXXXX", "latitude": 11.5564, "longitude": 104.9282, "isMockLocation": false }',
  },
  {
    id: "mob-late-req",
    method: "POST",
    path: "/api/mobile/attendance/late-request",
    category: "Attendance & QR",
    auth: "Bearer Token",
    summaryEn: "Submit a late arrival request with expected time and reason.",
    summaryKh: "ផ្ញើសំណើមកយឺត ជាមួយម៉ោងរំពឹងទុក និងមូលហេតុ",
    sampleBody: '{ "date": "2026-12-26", "expectedTime": "08:30", "reason": "Traffic jam" }',
  },
  {
    id: "mob-leave-get",
    method: "GET",
    path: "/api/mobile/leave",
    category: "Mobile App",
    auth: "Bearer Token",
    summaryEn: "Get user leave balances (Annual, Special, Unpaid, Sick) and leave request history.",
    summaryKh: "ទាញយកសមតុល្យថ្ងៃឈប់សម្រាក និងប្រវត្តិសំណើឈប់សម្រាក",
  },
  {
    id: "mob-leave-post",
    method: "POST",
    path: "/api/mobile/leave",
    category: "Mobile App",
    auth: "Bearer Token",
    summaryEn: "Submit a new leave request (Annual, Special, Sick, or Unpaid).",
    summaryKh: "ដាក់សំណើសុំច្បាប់ឈប់សម្រាកថ្មី",
    sampleBody: '{ "type": "Annual", "dateRange": "Dec 28 - Dec 29", "days": 2, "reason": "Family trip" }',
  },
  {
    id: "mob-tickets-get",
    method: "GET",
    path: "/api/mobile/tickets",
    category: "Mobile App",
    auth: "Bearer Token",
    summaryEn: "List help desk tickets (?scope=my|team|assigned&status=Open|In Progress|Resolved).",
    summaryKh: "បង្ហាញសំណើជំនួយ IT (?scope=my|team|assigned)",
  },
  {
    id: "mob-tickets-post",
    method: "POST",
    path: "/api/mobile/tickets",
    category: "Mobile App",
    auth: "Bearer Token",
    summaryEn: "Create a new IT Support ticket (IT-000XX).",
    summaryKh: "បង្កើតសំណើជំនួយបច្ចេកទេស IT ថ្មី",
    sampleBody: '{ "title": "Cannot connect VPN", "supportType": "IT Support", "issueType": "Network", "priority": "High" }',
  },
  {
    id: "mob-tickets-reply",
    method: "POST",
    path: "/api/mobile/tickets/[id]/reply",
    category: "Mobile App",
    auth: "Bearer Token",
    summaryEn: "Add an employee reply message to a specific help desk ticket.",
    summaryKh: "ឆ្លើយតបសារទៅកាន់សំណើជំនួយ IT តាមលេខសម្គាល់",
    sampleBody: '{ "message": "I restarted my laptop, still same issue." }',
  },
  {
    id: "mob-work-get",
    method: "GET",
    path: "/api/mobile/work",
    category: "Mobile App",
    auth: "Bearer Token",
    summaryEn: "Fetch work tasks assigned to the signed-in user.",
    summaryKh: "ទាញយកភារកិច្ចការងារដែលបានចាត់តាំងឲ្យបុគ្គលិក",
  },
  {
    id: "mob-work-patch",
    method: "PATCH",
    path: "/api/mobile/work",
    category: "Mobile App",
    auth: "Bearer Token",
    summaryEn: "Update work task status (Pending/Processing/Completed), progress %, and note.",
    summaryKh: "ធ្វើបច្ចុប្បន្នភាពស្ថានភាព និងភាគរយវឌ្ឍនភាពការងារ",
    sampleBody: '{ "taskId": "TASK-1", "status": "Processing", "progress": 60, "progressNote": "In testing" }',
  },
  {
    id: "mob-notif-get",
    method: "GET",
    path: "/api/mobile/notifications",
    category: "Mobile App",
    auth: "Bearer Token",
    summaryEn: "Fetch user-targeted notifications & announcements plus unread count.",
    summaryKh: "ទាញយកការជូនដំណឹង និងចំនួនមិនទាន់អាន",
  },
  {
    id: "mob-notif-patch",
    method: "PATCH",
    path: "/api/mobile/notifications",
    category: "Mobile App",
    auth: "Bearer Token",
    summaryEn: "Mark one notification or all notifications as read.",
    summaryKh: "សម្គាល់ការជូនដំណឹងថាបានអាន",
    sampleBody: '{ "markAllRead": true }',
  },
  {
    id: "mob-sess-get",
    method: "GET",
    path: "/api/mobile/sessions",
    category: "Mobile App",
    auth: "Bearer Token",
    summaryEn: "List active login sessions ('Where you signed in') for the user.",
    summaryKh: "បង្ហាញឧបករណ៍ដែលកំពុងចូលប្រើប្រាស់",
  },
  {
    id: "mob-sess-del",
    method: "DELETE",
    path: "/api/mobile/sessions",
    category: "Mobile App",
    auth: "Bearer Token",
    summaryEn: "Revoke a specific ?sessionId= or all sessions for the user.",
    summaryKh: "ដកហូតសម័យចូលប្រើប្រាស់តាម sessionId ឬទាំងអស់",
  },
  {
    id: "sys-hr-get",
    method: "GET",
    path: "/api/hr",
    category: "System & DB",
    auth: "System",
    summaryEn: "Read the full HR database JSON state.",
    summaryKh: "អានទិន្នន័យមូលដ្ឋានទិន្នន័យ HR ទាំងមូល",
  },
  {
    id: "sys-hr-put",
    method: "PUT",
    path: "/api/hr",
    category: "System & DB",
    auth: "System",
    summaryEn: "Persist updated HR database state.",
    summaryKh: "រក្សាទុកទិន្នន័យមូលដ្ឋាន HR",
  },
  {
    id: "sys-hr-del",
    method: "DELETE",
    path: "/api/hr",
    category: "System & DB",
    auth: "System",
    summaryEn: "Reset HR database to clean empty state.",
    summaryKh: "កំណត់មូលដ្ឋានទិន្នន័យ HR ឡើងវិញ",
  },
  {
    id: "sys-sess-info",
    method: "GET",
    path: "/api/session-info",
    category: "System & DB",
    auth: "Public",
    summaryEn: "Detect client IP address and network location headers.",
    summaryKh: "ចាប់យក IP Address និងទីតាំងបណ្តាញរបស់ឧបករណ៍",
  },
];

const METHOD_STYLES: Record<HttpMethod, string> = {
  GET: "bg-[#E8F5E9] text-[#22543D] border-emerald-200",
  POST: "bg-blue-50 text-[#1E50A2] border-blue-200",
  PUT: "bg-[#FFF8E7] text-[#B7791F] border-amber-200",
  PATCH: "bg-purple-50 text-purple-700 border-purple-200",
  DELETE: "bg-[#FEE8E6] text-[#C53030] border-rose-200",
};

export function ApiGatewayPanel({
  onNotify,
}: {
  onNotify: (msg: string, variant?: "success" | "error") => void;
}) {
  const { state } = useHRStore();
  const isKh = state.language === "KH";

  const [baseUrl, setBaseUrl] = useState("http://localhost:3000");
  const [category, setCategory] = useState<ApiCategory>("All");
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{
    path: string;
    status: number;
    body: string;
  } | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setBaseUrl(window.location.origin);
    }
  }, []);

  const filteredEndpoints = useMemo(() => {
    return API_ENDPOINTS.filter((ep) => {
      const matchCat = category === "All" || ep.category === category;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        ep.path.toLowerCase().includes(q) ||
        ep.summaryEn.toLowerCase().includes(q) ||
        ep.summaryKh.toLowerCase().includes(q) ||
        ep.method.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [category, search]);

  const copyText = async (text: string, id: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
      onNotify(`${isKh ? "បានចម្លង" : "Copied"}: ${label}`);
    } catch {
      onNotify("Clipboard copy failed", "error");
    }
  };

  const runLiveGetTest = async (ep: ApiEndpointDef) => {
    setTestingId(ep.id);
    try {
      const res = await fetch(ep.path);
      const data = await res.json();
      setTestResult({
        path: ep.path,
        status: res.status,
        body: JSON.stringify(data, null, 2).slice(0, 1500),
      });
      onNotify(`${ep.method} ${ep.path} → ${res.status}`);
    } catch (err) {
      setTestResult({
        path: ep.path,
        status: 500,
        body: err instanceof Error ? err.message : "Request failed",
      });
      onNotify("API test failed", "error");
    } finally {
      setTestingId(null);
    }
  };

  const categories: ApiCategory[] = [
    "All",
    "Auth",
    "Mobile App",
    "Attendance & QR",
    "System & DB",
  ];

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#0C2D6B] text-white flex items-center justify-center shrink-0">
            <Server className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              {isKh
                ? "API Gateway និង Endpoint ទាំងអស់"
                : "API Gateway & Endpoints"}
            </h3>
            <p className="text-xs text-slate-500">
              {isKh
                ? `${API_ENDPOINTS.length} endpoints សម្រាប់ភ្ជាប់ជាមួយកម្មវិធី Android/Kotlin និងប្រព័ន្ធ`
                : `${API_ENDPOINTS.length} REST endpoints ready for the Kotlin/Android mobile app and web admin`}
            </p>
          </div>
        </div>

        {/* Base URL pill */}
        <div className="flex items-center gap-2 bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-1.5 text-xs">
          <Globe className="w-3.5 h-3.5 text-[#1E50A2]" />
          <span className="font-semibold text-slate-500">Base URL:</span>
          <code className="font-mono font-bold text-[#0C2D6B]">{baseUrl}</code>
          <button
            type="button"
            onClick={() => copyText(baseUrl, "base-url", baseUrl)}
            className="p-1 rounded-lg hover:bg-white text-slate-500 hover:text-[#0C2D6B] cursor-pointer"
            title="Copy Base URL"
          >
            {copiedId === "base-url" ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Filters + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                category === cat
                  ? "bg-[#0C2D6B] text-white"
                  : "bg-[#F5F7FB] text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isKh ? "ស្វែងរក API endpoint..." : "Filter endpoints..."}
            className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-8 pr-3 py-1.5 text-xs"
          />
        </div>
      </div>

      {/* Endpoints list */}
      <div className="divide-y divide-slate-100 border border-[#E2E8F0] rounded-2xl overflow-hidden">
        {filteredEndpoints.map((ep) => {
          const fullUrl = `${baseUrl}${ep.path}`;
          return (
            <div
              key={ep.id}
              className="p-3.5 hover:bg-[#F5F7FB]/60 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold tracking-wide ${METHOD_STYLES[ep.method]}`}
                  >
                    {ep.method}
                  </span>
                  <code className="text-xs font-mono font-bold text-slate-800 break-all">
                    {ep.path}
                  </code>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                    <Shield className="w-2.5 h-2.5" />
                    {ep.auth}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {isKh ? ep.summaryKh : ep.summaryEn}
                </p>
                {ep.sampleBody && (
                  <p className="text-[11px] font-mono text-slate-400 bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1 overflow-x-auto">
                    Body: {ep.sampleBody}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {ep.method === "GET" && ep.auth !== "Bearer Token" && (
                  <button
                    type="button"
                    disabled={testingId === ep.id}
                    onClick={() => runLiveGetTest(ep)}
                    className="px-2.5 py-1.5 rounded-xl bg-[#E8F5E9] hover:bg-emerald-200/70 text-[#22543D] text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Play className="w-3 h-3" />
                    {testingId === ep.id ? "..." : isKh ? "សាកល្បង" : "Test"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => copyText(fullUrl, ep.id, ep.path)}
                  className="px-2.5 py-1.5 rounded-xl bg-[#F5F7FB] hover:bg-slate-200/70 border border-[#E2E8F0] text-slate-700 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  {copiedId === ep.id ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  {isKh ? "ចម្លង URL" : "Copy URL"}
                </button>
              </div>
            </div>
          );
        })}

        {filteredEndpoints.length === 0 && (
          <div className="p-6 text-center text-xs text-slate-400">
            {isKh ? "រកមិនឃើញ API endpoint ទេ" : "No matching API endpoints"}
          </div>
        )}
      </div>

      {/* Live Test Response Preview */}
      {testResult && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-slate-900 text-slate-100 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 font-mono">
              <span
                className={`px-2 py-0.5 rounded font-bold ${
                  testResult.status < 400
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-rose-500/20 text-rose-300"
                }`}
              >
                HTTP {testResult.status}
              </span>
              <span className="text-slate-300">{testResult.path}</span>
            </div>
            <button
              type="button"
              onClick={() => setTestResult(null)}
              className="text-slate-400 hover:text-white text-[11px] cursor-pointer"
            >
              {isKh ? "បិទ" : "Close"}
            </button>
          </div>
          <pre className="text-[11px] font-mono text-emerald-200 overflow-x-auto max-h-64">
            {testResult.body}
          </pre>
        </div>
      )}
    </div>
  );
}
