"use client";

import React from "react";
import {
  Users,
  UserCheck,
  CalendarClock,
  Headphones,
  Bell,
  Plus,
  Megaphone,
  Download,
  Activity,
  ArrowUpRight,
  Clock,
} from "lucide-react";
import { useHRStore } from "@/lib/hr-store";
import { getT } from "@/lib/i18n";

interface AdminOverviewProps {
  onNavigate: (tab: string) => void;
  onNotify: (msg: string) => void;
}

export function AdminOverview({ onNavigate, onNotify }: AdminOverviewProps) {
  const { state, auth } = useHRStore();
  const t = getT(state.language);

  const totalUsers = state.users.length;
  const activeUsers = state.users.filter((u) => u.status === "Active").length;
  const inactiveUsers = totalUsers - activeUsers;
  const pendingLeave = state.leaveRequests.filter(
    (r) => r.status === "Pending"
  ).length;
  const pendingLate = state.lateRequests.filter(
    (r) => r.status === "Pending"
  );
  const openTickets = state.tickets.filter((tk) => tk.status === "Open").length;
  const unreadNotifs = state.notifications.filter((n) => n.unread).length;

  const presentCount = state.users.filter(
    (u) => u.todayAttendance === "Present"
  ).length;
  const lateCount = state.users.filter(
    (u) => u.todayAttendance === "Late"
  ).length;
  const absentCount = state.users.filter(
    (u) => u.todayAttendance === "Absent"
  ).length;
  const leaveCount = state.users.filter(
    (u) => u.todayAttendance === "Leave"
  ).length;

  const exportCSV = () => {
    const header =
      "User ID,Full Name,Email,Role,Department,Status,Today Attendance,Annual Left,Last Mobile Login\n";
    const rows = state.users
      .map(
        (u) =>
          `${u.id},"${u.name}","${u.email}","${u.role}","${u.department}",${u.status},${u.todayAttendance},${Math.max(
            0,
            u.leaveQuotas.annualTotal - u.leaveQuotas.annualUsed
          )},"${u.lastMobileLogin}"`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hr-admin-report-dec-2026.csv";
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Exported hr-admin-report-dec-2026.csv");
  };

  const monthlyBars = [
    { month: "Jul", present: 85, late: 8, absent: 7 },
    { month: "Aug", present: 82, late: 10, absent: 8 },
    { month: "Sep", present: 88, late: 6, absent: 6 },
    { month: "Oct", present: 80, late: 11, absent: 9 },
    { month: "Nov", present: 84, late: 9, absent: 7 },
    { month: "Dec", present: 68, late: 12, absent: 20 },
  ];

  const attendancePct =
    totalUsers > 0 ? Math.round(((presentCount + lateCount) / totalUsers) * 100) : 0;

  return (
    <div className="space-y-6">
      {pendingLate.length > 0 && (
        <div className="bg-gradient-to-r from-[#FFF8E7] to-amber-50 border border-amber-300/80 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3 text-xs">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-[#B7791F] flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-[#B7791F]">
                {state.language === "KH"
                  ? `មានសំណើមកយឺតកំពុងរង់ចាំការអនុម័ត (${pendingLate.length})`
                  : `${pendingLate.length} Pending Late Request(s)`}
              </p>
              <p className="text-amber-800/90 mt-0.5">
                {pendingLate
                  .slice(0, 3)
                  .map((l) => `${l.employeeName} (${l.date} @ ${l.expectedTime})`)
                  .join(" · ")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("attendance?tab=late")}
            className="px-4 py-2 rounded-xl bg-[#0C2D6B] hover:bg-[#1E50A2] text-white text-xs font-bold cursor-pointer transition shadow-xs"
          >
            {state.language === "KH" ? "ពិនិត្យសំណើមកយឺត →" : "Review Late Requests →"}
          </button>
        </div>
      )}

      {/* Hero Welcome Banner & Quick Actions */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#081C44] via-[#0C2D6B] to-[#1E50A2] text-white p-6 shadow-lg">
        <div className="absolute -right-10 -top-12 w-52 h-52 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute right-24 -bottom-16 w-40 h-40 rounded-full bg-sky-400/15 blur-2xl pointer-events-none" />

        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/12 border border-white/15 text-[10.5px] font-semibold text-blue-100">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              {state.settings.companyName} · Live Control Center
            </span>
            <h2 className="text-lg lg:text-xl font-extrabold tracking-tight pt-1">
              {state.language === "KH"
                ? `សួស្តី, ${auth.adminName}`
                : `Welcome back, ${auth.adminName}`}
            </h2>
            <p className="text-xs text-blue-100/85">{t.overview.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate("employees")}
              className="px-4 py-2.5 rounded-xl bg-white text-[#0C2D6B] hover:bg-blue-50 text-xs font-bold flex items-center gap-1.5 transition shadow-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> {t.overview.createUser}
            </button>
            <button
              type="button"
              onClick={() => onNavigate("announcements")}
              className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer backdrop-blur-xs"
            >
              <Megaphone className="w-3.5 h-3.5" /> {t.overview.sendBroadcast}
            </button>
            <button
              type="button"
              onClick={exportCSV}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> {t.overview.exportCsv}
            </button>
          </div>
        </div>
      </div>

      {/* 5 Live KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div
          onClick={() => onNavigate("employees")}
          className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-xs card-hover animate-card-in stagger-1 cursor-pointer relative overflow-hidden"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#0C2D6B] to-[#2563EB]" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {t.overview.totalUsers}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#EBF2FF] text-[#0C2D6B] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <p className="text-3xl font-extrabold text-[#0C2D6B] tracking-tight">
              {totalUsers}
            </p>
            <ArrowUpRight className="w-4 h-4 text-slate-300" />
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {t.common.active}: {activeUsers} · {t.common.inactive}:{" "}
            {inactiveUsers}
          </p>
        </div>

        <div
          onClick={() => onNavigate("attendance")}
          className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-xs card-hover animate-card-in stagger-2 cursor-pointer relative overflow-hidden"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {t.overview.activeVsInactive}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#E8F5E9] text-[#22543D] flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <p className="text-3xl font-extrabold text-[#22543D] tracking-tight">
              {activeUsers}
              <span className="text-base font-bold text-slate-400">
                /{totalUsers}
              </span>
            </p>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E8F5E9] text-[#22543D]">
              {attendancePct}% On-site
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Present: {presentCount} · Late: {lateCount}
          </p>
        </div>

        <div
          onClick={() => onNavigate("leave")}
          className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-xs card-hover animate-card-in stagger-3 cursor-pointer relative overflow-hidden"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-400 to-orange-500" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {t.overview.pendingLeave}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#FFF8E7] text-[#B7791F] flex items-center justify-center">
              <CalendarClock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <p className="text-3xl font-extrabold text-[#B7791F] tracking-tight">
              {pendingLeave}
            </p>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFF8E7] text-[#B7791F]">
              {t.common.pending}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            On leave today: {leaveCount}
          </p>
        </div>

        <div
          onClick={() => onNavigate("helpdesk")}
          className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-xs card-hover animate-card-in stagger-4 cursor-pointer relative overflow-hidden"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-600 to-sky-400" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {t.overview.openTickets}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#EBF2FF] text-[#1E50A2] flex items-center justify-center">
              <Headphones className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <p className="text-3xl font-extrabold text-[#1E50A2] tracking-tight">
              {openTickets}
            </p>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF2FF] text-[#1E50A2]">
              {t.common.open}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Total tickets: {state.tickets.length}
          </p>
        </div>

        <div
          onClick={() => onNavigate("announcements")}
          className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-xs card-hover animate-card-in stagger-5 cursor-pointer relative overflow-hidden"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-rose-500 to-pink-500" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {t.overview.unreadNotifs}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#FEE8E6] text-[#C53030] flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <p className="text-3xl font-extrabold text-[#C53030] tracking-tight">
              {unreadNotifs}
            </p>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FEE8E6] text-[#C53030]">
              Mobile Push
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Broadcasts & alerts
          </p>
        </div>
      </div>

      {/* Charts + Admin Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#0C2D6B]">
                {t.overview.attendanceChart}
              </h3>
              <p className="text-[11px] text-slate-400">
                6-month workforce attendance distribution
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#22543D]" />{" "}
                {t.common.present} ({presentCount})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />{" "}
                {t.common.late} ({lateCount})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#C53030]" />{" "}
                {t.common.absent} ({absentCount})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1E50A2]" />{" "}
                {t.common.leave} ({leaveCount})
              </span>
            </div>
          </div>

          <div className="h-52 flex items-end justify-between gap-4 pt-4 border-b border-slate-100 pb-3">
            {monthlyBars.map((m) => (
              <div
                key={m.month}
                className="group flex-1 flex flex-col items-center gap-2 h-full justify-end"
              >
                <div className="w-full max-w-[44px] flex flex-col-reverse rounded-xl overflow-hidden h-40 bg-slate-100/80 animate-bar-grow group-hover:scale-105 transition-transform shadow-inner">
                  <div
                    style={{ height: `${m.present}%` }}
                    className="bg-gradient-to-t from-[#0C2D6B] to-[#1E50A2] w-full"
                    title={`${t.common.present}: ${m.present}%`}
                  />
                  <div
                    style={{ height: `${m.late}%` }}
                    className="bg-[#F59E0B] w-full"
                    title={`${t.common.late}: ${m.late}%`}
                  />
                  <div
                    style={{ height: `${m.absent}%` }}
                    className="bg-[#EF4444] w-full"
                    title={`${t.common.absent}: ${m.absent}%`}
                  />
                </div>
                <span className="text-[11px] font-bold text-slate-600">
                  {m.month}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0C2D6B] flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-[#1E50A2]" />
              {t.overview.activityLog}
            </h3>
            <span className="text-[10.5px] font-semibold text-slate-400">
              Live Feed
            </span>
          </div>
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {state.activities.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">
                No recent activity yet.
              </p>
            ) : (
              state.activities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F5F7FB] border border-slate-200/60 text-xs hover:border-blue-200 transition"
                >
                  <span className="w-2 h-2 rounded-full mt-1.5 shrink-0 bg-[#1E50A2]" />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-[#0C2D6B] truncate">
                      {act.actor}
                    </p>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {act.action}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {act.time}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
