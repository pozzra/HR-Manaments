"use client";

import React, { useState } from "react";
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

  const [activeMonthIdx, setActiveMonthIdx] = useState<number>(5);

  const livePresentPct =
    totalUsers > 0 ? Math.round((presentCount / totalUsers) * 100) : 0;
  const liveLatePct =
    totalUsers > 0 ? Math.round((lateCount / totalUsers) * 100) : 0;
  const liveAbsentPct =
    totalUsers > 0 ? Math.round((absentCount / totalUsers) * 100) : 0;

  const monthlyBars = [
    { month: "Jul", present: 85, late: 8, absent: 7 },
    { month: "Aug", present: 82, late: 10, absent: 8 },
    { month: "Sep", present: 88, late: 6, absent: 6 },
    { month: "Oct", present: 80, late: 11, absent: 9 },
    { month: "Nov", present: 84, late: 9, absent: 7 },
    {
      month: "Dec",
      present: totalUsers > 0 ? livePresentPct : 68,
      late: totalUsers > 0 ? liveLatePct : 12,
      absent: totalUsers > 0 ? liveAbsentPct : 20,
    },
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
            className="px-3.5 py-2 rounded-lg bg-[#0C2D6B] hover:bg-[#1E50A2] text-white text-xs font-medium flex items-center gap-1.5 transition cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" /> {t.overview.createUser}
          </button>
          <button
            type="button"
            onClick={() => onNavigate("announcements")}
            className="px-3.5 py-2 rounded-lg bg-[#F5F7FB] dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 border border-[#E2E8F0] text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
          >
            <Megaphone className="w-3.5 h-3.5" /> {t.overview.sendBroadcast}
          </button>
          <button
            type="button"
            onClick={exportCSV}
            className="px-3.5 py-2 rounded-lg bg-[#F5F7FB] dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 border border-[#E2E8F0] text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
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
            {t.common.present}: {presentCount} · {t.common.late}: {lateCount}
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
            {state.language === "KH" ? `ឈប់សម្រាកថ្ងៃនេះ៖ ${leaveCount}` : `On leave today: ${leaveCount}`}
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
            {state.language === "KH" ? `សំណើសរុប៖ ${state.tickets.length}` : `Total tickets: ${state.tickets.length}`}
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
            {state.language === "KH" ? "ការជូនដំណឹងមិនទាន់អាន" : "Unread alerts & push"}
          </p>
        </div>
      </div>

      {/* Charts + Admin Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-xl p-5 border border-[#E2E8F0] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {t.overview.attendanceChart}
              </h3>
              <p className="text-[11px] text-slate-500">
                {state.language === "KH"
                  ? "ក្រាហ្វិកលំហូរវត្តមាន ៦ ខែ (ចុចឬដាក់ម៉ៅលើចំណុច)"
                  : "6-month attendance flow (hover or tap a point)"}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1E50A2]" />{" "}
                {t.common.present} ({presentCount})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />{" "}
                {t.common.late} ({lateCount})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />{" "}
                {t.common.absent} ({absentCount})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#64748B]" />{" "}
                {t.common.leave} ({leaveCount})
              </span>
            </div>
          </div>

          {/* Interactive SVG Flow Area Chart */}
          {(() => {
            const W = 600;
            const H = 190;
            const padL = 34;
            const padR = 18;
            const padT = 16;
            const padB = 28;
            const chartW = W - padL - padR;
            const chartH = H - padT - padB;

            const toX = (i: number) =>
              padL + (i / (monthlyBars.length - 1)) * chartW;
            const toY = (val: number) =>
              padT + chartH - (Math.max(0, Math.min(100, val)) / 100) * chartH;

            const buildSmoothPath = (pts: { x: number; y: number }[]) => {
              if (pts.length === 0) return "";
              let d = `M ${pts[0].x} ${pts[0].y}`;
              for (let i = 0; i < pts.length - 1; i++) {
                const p0 = pts[i];
                const p1 = pts[i + 1];
                const cx = (p0.x + p1.x) / 2;
                d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
              }
              return d;
            };

            const presentPts = monthlyBars.map((m, i) => ({
              x: toX(i),
              y: toY(m.present),
            }));
            const latePts = monthlyBars.map((m, i) => ({
              x: toX(i),
              y: toY(m.late),
            }));
            const absentPts = monthlyBars.map((m, i) => ({
              x: toX(i),
              y: toY(m.absent),
            }));

            const presentLine = buildSmoothPath(presentPts);
            const presentArea = `${presentLine} L ${presentPts[presentPts.length - 1].x} ${padT + chartH} L ${presentPts[0].x} ${padT + chartH} Z`;
            const lateLine = buildSmoothPath(latePts);
            const absentLine = buildSmoothPath(absentPts);

            const activeItem = monthlyBars[activeMonthIdx] ?? monthlyBars[5];
            const activeX = toX(activeMonthIdx);

            return (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F5F7FB] border border-[#E2E8F0] rounded-lg px-3 py-2 text-xs">
                  <span className="font-bold text-slate-900">
                    {activeItem.month} 2026
                  </span>
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="text-[#1E50A2] font-semibold">
                      {t.common.present}: {activeItem.present}%
                    </span>
                    <span className="text-[#D97706] font-semibold">
                      {t.common.late}: {activeItem.late}%
                    </span>
                    <span className="text-[#DC2626] font-semibold">
                      {t.common.absent}: {activeItem.absent}%
                    </span>
                  </div>
                </div>

                <div className="w-full overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${W} ${H}`}
                    className="w-full min-w-[360px] h-48 select-none"
                  >
                    {[0, 25, 50, 75, 100].map((tick) => {
                      const y = toY(tick);
                      return (
                        <g key={tick}>
                          <line
                            x1={padL}
                            y1={y}
                            x2={W - padR}
                            y2={y}
                            stroke="currentColor"
                            className="text-slate-200 dark:text-slate-700/70"
                            strokeDasharray="3 3"
                            strokeWidth="1"
                          />
                          <text
                            x={padL - 6}
                            y={y + 3}
                            textAnchor="end"
                            className="fill-slate-400 text-[10px]"
                          >
                            {tick}%
                          </text>
                        </g>
                      );
                    })}

                    {/* Active vertical guide */}
                    <line
                      x1={activeX}
                      y1={padT}
                      x2={activeX}
                      y2={padT + chartH}
                      stroke="#1E50A2"
                      strokeOpacity="0.25"
                      strokeWidth="1.5"
                    />

                    {/* Present subtle area + smooth line */}
                    <path d={presentArea} fill="#1E50A2" fillOpacity="0.1" />
                    <path
                      d={presentLine}
                      fill="none"
                      stroke="#1E50A2"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />

                    {/* Late & Absent lines */}
                    <path
                      d={lateLine}
                      fill="none"
                      stroke="#D97706"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                      strokeLinecap="round"
                    />
                    <path
                      d={absentLine}
                      fill="none"
                      stroke="#DC2626"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />

                    {/* Interactive month points & labels */}
                    {monthlyBars.map((m, i) => {
                      const cx = toX(i);
                      const isSel = i === activeMonthIdx;
                      return (
                        <g
                          key={m.month}
                          onMouseEnter={() => setActiveMonthIdx(i)}
                          onClick={() => setActiveMonthIdx(i)}
                          className="cursor-pointer"
                        >
                          <rect
                            x={cx - 26}
                            y={padT}
                            width="52"
                            height={chartH + padB}
                            fill="transparent"
                          />
                          <circle
                            cx={cx}
                            cy={toY(m.present)}
                            r={isSel ? 5.5 : 3.5}
                            fill={isSel ? "#1E50A2" : "#FFFFFF"}
                            stroke="#1E50A2"
                            strokeWidth="2"
                          />
                          <circle
                            cx={cx}
                            cy={toY(m.late)}
                            r={isSel ? 4.5 : 3}
                            fill={isSel ? "#D97706" : "#FFFFFF"}
                            stroke="#D97706"
                            strokeWidth="2"
                          />
                          <circle
                            cx={cx}
                            cy={toY(m.absent)}
                            r={isSel ? 4.5 : 3}
                            fill={isSel ? "#DC2626" : "#FFFFFF"}
                            stroke="#DC2626"
                            strokeWidth="2"
                          />
                          <text
                            x={cx}
                            y={H - 8}
                            textAnchor="middle"
                            className={`text-[11px] font-semibold ${
                              isSel ? "fill-[#1E50A2]" : "fill-slate-400"
                            }`}
                          >
                            {m.month}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Today's Live Breakdown Bar */}
                {totalUsers > 0 && (
                  <div className="pt-1 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>Today&apos;s Live Distribution ({totalUsers} staff)</span>
                      <span className="font-semibold text-slate-700">
                        {attendancePct}% Active Today
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full overflow-hidden bg-slate-100 flex">
                      {presentCount > 0 && (
                        <div
                          style={{ width: `${(presentCount / totalUsers) * 100}%` }}
                          className="bg-[#1E50A2] h-full"
                        />
                      )}
                      {lateCount > 0 && (
                        <div
                          style={{ width: `${(lateCount / totalUsers) * 100}%` }}
                          className="bg-[#D97706] h-full"
                        />
                      )}
                      {absentCount > 0 && (
                        <div
                          style={{ width: `${(absentCount / totalUsers) * 100}%` }}
                          className="bg-[#DC2626] h-full"
                        />
                      )}
                      {leaveCount > 0 && (
                        <div
                          style={{ width: `${(leaveCount / totalUsers) * 100}%` }}
                          className="bg-[#64748B] h-full"
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        <div className="bg-white rounded-xl p-5 border border-[#E2E8F0] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-slate-500" />
              {t.overview.activityLog}
            </h3>
            <span className="text-[11px] text-slate-400">
              {state.language === "KH" ? "ថ្មីៗ" : "Recent"}
            </span>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {state.activities.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">
                {state.language === "KH" ? "មិនទាន់មានសកម្មភាពថ្មីៗទេ។" : "No recent activity yet."}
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
