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

  return (
    <div className="space-y-6">
      {pendingLate.length > 0 && (
        <div className="bg-[#FFF8E7] border border-amber-300 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs">
            <p className="font-bold text-[#B7791F]">
              {state.language === "KH"
                ? `មានសំណើមកយឺតកំពុងរង់ចាំការអនុម័ត (${pendingLate.length})`
                : `${pendingLate.length} Pending Late Request(s)`}
            </p>
            <p className="text-amber-800 mt-0.5">
              {pendingLate
                .slice(0, 3)
                .map((l) => `${l.employeeName} (${l.date} @ ${l.expectedTime})`)
                .join(" · ")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("attendance?tab=late")}
            className="px-4 py-2 rounded-xl bg-[#0C2D6B] hover:bg-[#1E50A2] text-white text-xs font-bold cursor-pointer"
          >
            {state.language === "KH" ? "ពិនិត្យសំណើមកយឺត →" : "Review Late Requests →"}
          </button>
        </div>
      )}

      {/* Header & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-xs">
        <div>
          <h2 className="text-sm font-bold text-[#0C2D6B]">
            {t.overview.title}
          </h2>
          <p className="text-xs text-slate-500">{t.overview.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate("employees")}
            className="px-3.5 py-2 rounded-xl bg-[#0C2D6B] hover:bg-[#1E50A2] text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {t.overview.createUser}
          </button>
          <button
            type="button"
            onClick={() => onNavigate("announcements")}
            className="px-3.5 py-2 rounded-xl bg-[#1E50A2] hover:bg-[#0C2D6B] text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Megaphone className="w-3.5 h-3.5" /> {t.overview.sendBroadcast}
          </button>
          <button
            type="button"
            onClick={exportCSV}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#E2E8F0] hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> {t.overview.exportCsv}
          </button>
        </div>
      </div>

      {/* 5 Live KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-xs card-hover animate-card-in stagger-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {t.overview.totalUsers}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#EBF2FF] text-[#0C2D6B] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#0C2D6B] mt-2">
            {totalUsers}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {t.common.active}: {activeUsers} · {t.common.inactive}:{" "}
            {inactiveUsers}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-xs card-hover animate-card-in stagger-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {t.overview.activeVsInactive}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#E8F5E9] text-[#22543D] flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#22543D] mt-2">
            {activeUsers} / {inactiveUsers}
          </p>
          <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E8F5E9] text-[#22543D]">
            {t.common.active}
          </span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-xs card-hover animate-card-in stagger-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {t.overview.pendingLeave}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#FFF8E7] text-[#B7791F] flex items-center justify-center">
              <CalendarClock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#B7791F] mt-2">
            {pendingLeave}
          </p>
          <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FFF8E7] text-[#B7791F]">
            {t.common.pending}
          </span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-xs card-hover animate-card-in stagger-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {t.overview.openTickets}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#EBF2FF] text-[#1E50A2] flex items-center justify-center">
              <Headphones className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#1E50A2] mt-2">
            {openTickets}
          </p>
          <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EBF2FF] text-[#1E50A2]">
            {t.common.open}
          </span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-xs card-hover animate-card-in stagger-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {t.overview.unreadNotifs}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#FEE8E6] text-[#C53030] flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#C53030] mt-2">
            {unreadNotifs}
          </p>
          <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FEE8E6] text-[#C53030]">
            Mobile Push
          </span>
        </div>
      </div>

      {/* Charts + Admin Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#0C2D6B]">
              {t.overview.attendanceChart}
            </h3>
            <div className="flex items-center gap-3 text-[11px] font-medium">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#22543D]" />{" "}
                {t.common.present} ({presentCount})
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#B7791F]" />{" "}
                {t.common.late} ({lateCount})
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#C53030]" />{" "}
                {t.common.absent} ({absentCount})
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#1E50A2]" />{" "}
                {t.common.leave} ({leaveCount})
              </span>
            </div>
          </div>

          <div className="h-48 flex items-end justify-between gap-4 pt-4 border-b border-slate-100 pb-2">
            {monthlyBars.map((m) => (
              <div
                key={m.month}
                className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
              >
                <div className="w-full max-w-[40px] flex flex-col-reverse rounded-t-md overflow-hidden h-36 bg-slate-50 animate-bar-grow">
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
                    className="bg-[#C53030] w-full"
                    title={`${t.common.absent}: ${m.absent}%`}
                  />
                </div>
                <span className="text-[11px] font-semibold text-slate-600">
                  {m.month}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-[#0C2D6B] flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-[#1E50A2]" />
            {t.overview.activityLog}
          </h3>
          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {state.activities.map((act) => (
              <div
                key={act.id}
                className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#F5F7FB] border border-slate-200/60 text-xs"
              >
                <span className="w-2 h-2 rounded-full mt-1.5 shrink-0 bg-[#1E50A2]" />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-[#0C2D6B] truncate">
                    {act.actor}
                  </p>
                  <p className="text-[11px] text-slate-600">{act.action}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {act.time}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
