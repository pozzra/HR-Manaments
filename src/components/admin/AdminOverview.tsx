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
  Clock,
} from "lucide-react";
import { useHRStore } from "@/lib/hr-store";
import { getT } from "@/lib/i18n";

interface AdminOverviewProps {
  onNavigate: (tab: string) => void;
  onNotify: (msg: string) => void;
}

export function AdminOverview({ onNavigate, onNotify }: AdminOverviewProps) {
  const { state } = useHRStore();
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
    <div className="space-y-5">
      {pendingLate.length > 0 && (
        <div className="bg-[#FFFBEB] border border-amber-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs">
            <Clock className="w-4 h-4 text-[#B45309] shrink-0" />
            <div>
              <span className="font-semibold text-[#92400E]">
                {state.language === "KH"
                  ? `មានសំណើមកយឺតកំពុងរង់ចាំការអនុម័ត (${pendingLate.length})`
                  : `${pendingLate.length} Pending Late Request(s)`}
              </span>
              <span className="text-amber-700 ml-2">
                {pendingLate
                  .slice(0, 3)
                  .map((l) => `${l.employeeName} (${l.date} @ ${l.expectedTime})`)
                  .join(" · ")}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("attendance?tab=late")}
            className="px-3 py-1.5 rounded-lg bg-[#0C2D6B] hover:bg-[#1E50A2] text-white text-xs font-medium cursor-pointer transition"
          >
            {state.language === "KH" ? "ពិនិត្យសំណើមកយឺត" : "Review"}
          </button>
        </div>
      )}

      {/* Clean Page Header */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {t.overview.title}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">{t.overview.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate("employees")}
            className="px-3.5 py-2 rounded-lg bg-[#0C2D6B] hover:bg-[#1E50A2] text-white text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {t.overview.createUser}
          </button>
          <button
            type="button"
            onClick={() => onNavigate("announcements")}
            className="px-3.5 py-2 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] text-slate-700 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
          >
            <Megaphone className="w-3.5 h-3.5" /> {t.overview.sendBroadcast}
          </button>
          <button
            type="button"
            onClick={exportCSV}
            className="px-3.5 py-2 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] text-slate-700 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> {t.overview.exportCsv}
          </button>
        </div>
      </div>

      {/* 5 Clean KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div
          onClick={() => onNavigate("employees")}
          className="bg-white rounded-xl p-4 border border-[#E2E8F0] card-hover animate-card-in stagger-1 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {t.overview.totalUsers}
            </span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2.5 tabular-nums">
            {totalUsers}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {t.common.active}: {activeUsers} · {t.common.inactive}: {inactiveUsers}
          </p>
        </div>

        <div
          onClick={() => onNavigate("attendance")}
          className="bg-white rounded-xl p-4 border border-[#E2E8F0] card-hover animate-card-in stagger-2 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {t.overview.activeVsInactive}
            </span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2.5 tabular-nums">
            {attendancePct}%
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Present: {presentCount} · Late: {lateCount}
          </p>
        </div>

        <div
          onClick={() => onNavigate("leave")}
          className="bg-white rounded-xl p-4 border border-[#E2E8F0] card-hover animate-card-in stagger-3 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {t.overview.pendingLeave}
            </span>
            <CalendarClock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2.5 tabular-nums">
            {pendingLeave}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            On leave today: {leaveCount}
          </p>
        </div>

        <div
          onClick={() => onNavigate("helpdesk")}
          className="bg-white rounded-xl p-4 border border-[#E2E8F0] card-hover animate-card-in stagger-4 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {t.overview.openTickets}
            </span>
            <Headphones className="w-4 h-4 text-[#1E50A2]" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2.5 tabular-nums">
            {openTickets}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Total tickets: {state.tickets.length}
          </p>
        </div>

        <div
          onClick={() => onNavigate("announcements")}
          className="bg-white rounded-xl p-4 border border-[#E2E8F0] card-hover animate-card-in stagger-5 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {t.overview.unreadNotifs}
            </span>
            <Bell className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2.5 tabular-nums">
            {unreadNotifs}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Unread alerts & push
          </p>
        </div>
      </div>

      {/* Charts + Admin Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-xl p-5 border border-[#E2E8F0] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {t.overview.attendanceChart}
              </h3>
              <p className="text-[11px] text-slate-500">
                6-month attendance overview
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0C2D6B]" />{" "}
                {t.common.present} ({presentCount})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706]" />{" "}
                {t.common.late} ({lateCount})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#DC2626]" />{" "}
                {t.common.absent} ({absentCount})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#64748B]" />{" "}
                {t.common.leave} ({leaveCount})
              </span>
            </div>
          </div>

          <div className="h-48 flex items-end justify-between gap-4 pt-4 border-b border-slate-100 pb-2.5">
            {monthlyBars.map((m) => (
              <div
                key={m.month}
                className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
              >
                <div className="w-full max-w-[38px] flex flex-col-reverse rounded-md overflow-hidden h-36 bg-slate-100 animate-bar-grow">
                  <div
                    style={{ height: `${m.present}%` }}
                    className="bg-[#0C2D6B] w-full"
                    title={`${t.common.present}: ${m.present}%`}
                  />
                  <div
                    style={{ height: `${m.late}%` }}
                    className="bg-[#D97706] w-full"
                    title={`${t.common.late}: ${m.late}%`}
                  />
                  <div
                    style={{ height: `${m.absent}%` }}
                    className="bg-[#DC2626] w-full"
                    title={`${t.common.absent}: ${m.absent}%`}
                  />
                </div>
                <span className="text-[11px] font-medium text-slate-500">
                  {m.month}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-[#E2E8F0] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-slate-500" />
              {t.overview.activityLog}
            </h3>
            <span className="text-[11px] text-slate-400">Recent</span>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {state.activities.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">
                No recent activity yet.
              </p>
            ) : (
              state.activities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#F5F7FB] border border-slate-200/70 text-xs"
                >
                  <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 bg-[#0C2D6B]" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 truncate">
                      {act.actor}
                    </p>
                    <p className="text-[11px] text-slate-600">{act.action}</p>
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
