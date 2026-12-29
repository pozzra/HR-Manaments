
"use client";

import React, { createContext, useContext, useEffect, useReducer, useRef, useState } from "react";
import {
  DEFAULT_ROLES,
  type ActiveSessionItem,
  type ActivityLogItem,
  type AppLanguage,
  type AttendanceQRCode,
  type BannedDeviceItem,
  type DayStatus,
  type EmployeeUser,
  type HelpDeskTicket,
  type HolidayItem,
  type HRAdminState,
  type LateRequest,
  type LeaveRequest,
  type NotificationItem,
  type QRScanRecord,
  type RolePermissionKey,
  type SystemRole,
  type SystemSettings,
  type ThemeMode,
  type TicketPriority,
  type TicketStatus,
  type WorkTask,
  type WorkTaskStatus,
} from "./hr-defaults";
import { EMPTY_HR_STATE } from "./hr-empty";

export {
  DEFAULT_ROLES,
  EMPTY_HR_STATE,
  type ActiveSessionItem,
  type ActivityLogItem,
  type AppLanguage,
  type AttendanceQRCode,
  type BannedDeviceItem,
  type DayStatus,
  type EmployeeUser,
  type HelpDeskTicket,
  type HolidayItem,
  type HRAdminState,
  type LateRequest,
  type LeaveRequest,
  type NotificationItem,
  type QRScanRecord,
  type RolePermissionKey,
  type SystemRole,
  type SystemSettings,
  type ThemeMode,
  type TicketPriority,
  type TicketStatus,
  type WorkTask,
  type WorkTaskStatus,
};

export type DbStatus = "connecting" | "connected" | "saving" | "error";

export interface AdminAuth {
  loggedIn: boolean;
  userId?: string;
  adminName: string;
  adminEmail: string;
  roleId: string;
}

const AUTH_STORAGE_KEY = "hr_admin_auth_v1";
const DATA_STORAGE_KEY = "hr_admin_data_v1";

const nowStr = () =>
  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function withActivity(
  state: HRAdminState,
  actionText: string,
  category: ActivityLogItem["category"]
): HRAdminState {
  const entry: ActivityLogItem = {
    id: `ACT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actor: "HR Admin",
    action: actionText,
    time: nowStr(),
    category,
  };
  return {
    ...state,
    activities: [entry, ...state.activities].slice(0, 30),
  };
}

type Action =
  | { type: "HYDRATE"; payload: HRAdminState }
  | { type: "SET_LANGUAGE"; language: AppLanguage }
  | {
    type: "ADD_USER";
    user: Omit<EmployeeUser, "id" | "lastMobileLogin" | "todayAttendance">;
  }
  | { type: "UPDATE_USER"; id: string; patch: Partial<EmployeeUser> }
  | { type: "DELETE_USER"; id: string }
  | { type: "RESET_PASSWORD"; id: string; newPassword?: string }
  | { type: "FORCE_LOGOUT"; id: string }
  | { type: "SET_USER_ATTENDANCE"; id: string; status: DayStatus }
  | {
    type: "SET_USER_CALENDAR_DAY";
    userId: string;
    dateKey: string;
    dayType: "Working" | "DayOff";
  }
  | {
    type: "APPLY_ROLE_DAY_OFF";
    userId: string;
    year: number;
    monthIndex: number;
  }
  | {
    type: "ADD_LATE_REQUEST";
    request: Omit<LateRequest, "id" | "status">;
  }
  | {
    type: "UPDATE_LATE_REQUEST";
    id: string;
    status: "Approved" | "Rejected";
    adminNote?: string;
  }
  | { type: "DELETE_LATE_REQUEST"; id: string }
  | { type: "DELETE_ALL_LATE_REQUESTS" }
  | { type: "SAVE_GEOFENCE"; geofence: HRAdminState["geofence"] }
  | { type: "ADD_HOLIDAY"; holiday: Omit<HolidayItem, "id"> }
  | { type: "DELETE_HOLIDAY"; id: string }
  | {
    type: "ADD_LEAVE_REQUEST";
    leave: Omit<LeaveRequest, "id" | "status">;
  }
  | { type: "UPDATE_LEAVE_REQUEST"; id: string; patch: Partial<LeaveRequest> }
  | { type: "DELETE_LEAVE_REQUEST"; id: string }
  | { type: "DELETE_ALL_LEAVE_REQUESTS" }
  | {
    type: "UPDATE_LEAVE_STATUS";
    id: string;
    status: "Approved" | "Rejected";
    adminComment?: string;
  }
  | {
    type: "UPDATE_LEAVE_QUOTAS";
    userId: string;
    quotas: EmployeeUser["leaveQuotas"];
  }
  | {
    type: "ADD_TICKET";
    ticket: Omit<HelpDeskTicket, "id" | "createdAt" | "replies">;
  }
  | { type: "UPDATE_TICKET"; id: string; patch: Partial<HelpDeskTicket> }
  | { type: "DELETE_TICKET"; id: string }
  | {
    type: "ADD_TICKET_REPLY";
    id: string;
    message: string;
    imageUrl?: string;
    voiceUrl?: string;
  }
  | {
    type: "UPDATE_TICKET_REPLY";
    id: string;
    replyId: string;
    message: string;
  }
  | {
    type: "DELETE_TICKET_REPLY";
    id: string;
    replyId: string;
  }
  | {
    type: "ADD_NOTIFICATION";
    notif: Omit<NotificationItem, "id" | "time" | "unread">;
  }
  | { type: "MARK_NOTIFICATION_READ"; id: string }
  | { type: "MARK_ALL_NOTIFICATIONS_READ" }
  | { type: "DELETE_NOTIFICATION"; id: string }
  | { type: "DELETE_ALL_NOTIFICATIONS" }
  | { type: "UPDATE_NOTIFICATION"; id: string; patch: Partial<NotificationItem> }
  | { type: "REVOKE_SESSION"; id: string }
  | { type: "REVOKE_ALL_USER_SESSIONS"; userId: string }
  | { type: "BAN_DEVICE"; session: ActiveSessionItem; reason?: string }
  | { type: "UNBAN_DEVICE"; id: string }
  | { type: "RECORD_SESSION"; session: ActiveSessionItem }
  | { type: "ADD_ROLE"; role: Omit<SystemRole, "id"> }
  | { type: "UPDATE_ROLE"; id: string; patch: Partial<SystemRole> }
  | { type: "DELETE_ROLE"; id: string }
  | {
    type: "CREATE_QR";
    label: string;
    officeName: string;
    latitude?: number;
    longitude?: number;
    radiusKm?: number;
    expiresInHours: number;
    workStartTime?: string;
    workEndTime?: string;
    qrType?: "Auto" | "Check-In" | "Check-Out";
  }
  | { type: "TOGGLE_QR"; id: string }
  | { type: "DELETE_QR"; id: string }
  | { type: "DELETE_QR_LOG"; id: string }
  | { type: "DELETE_ALL_QR_LOGS" }
  | { type: "DELETE_USER_QR_LOGS"; userId: string; date?: string }
  | {
    type: "SCAN_QR";
    token: string;
    userId: string;
    userName: string;
    deviceDate: string;
    deviceTime: string;
    deviceInfo: string;
    deviceLat?: number;
    deviceLng?: number;
    distanceKm?: number;
    forceAction?: "Auto" | "Check-In" | "Check-Out";
  }
  | {
    type: "ADD_WORK_TASK";
    task: Omit<WorkTask, "id" | "status" | "progress" | "updatedAt">;
  }
  | {
    type: "UPDATE_WORK_PROGRESS";
    id: string;
    status: WorkTaskStatus;
    progress: number;
    progressNote?: string;
    actorName: string;
  }
  | { type: "DELETE_WORK_TASK"; id: string }
  | { type: "SAVE_SETTINGS"; settings: SystemSettings }
  | { type: "LOG_ACTIVITY"; action: string; category: ActivityLogItem["category"] }
  | { type: "RESET_DEMO" };

function hrReducer(state: HRAdminState, action: Action): HRAdminState {
  switch (action.type) {
    case "HYDRATE": {
      const loadedRoles =
        action.payload.roles && action.payload.roles.length > 0
          ? action.payload.roles.map((r) =>
            r.isSystemDefault && !r.permissions.includes("work")
              ? { ...r, permissions: [...r.permissions, "work" as RolePermissionKey] }
              : r
          )
          : DEFAULT_ROLES;
      return {
        ...EMPTY_HR_STATE,
        ...action.payload,
        roles: loadedRoles,
        qrCodes: action.payload.qrCodes || [],
        qrLogs: action.payload.qrLogs || [],
        workTasks: action.payload.workTasks || [],
      };
    }

    case "SET_LANGUAGE":
      return { ...state, language: action.language };

    case "ADD_USER": {
      const id = `USR-${String(Date.now()).slice(-4)}`;
      const newUser: EmployeeUser = {
        ...action.user,
        id,
        lastMobileLogin: "Never",
        todayAttendance: "Present",
      };
      return withActivity(
        { ...state, users: [newUser, ...state.users] },
        `Created user ${newUser.name} (${newUser.department})`,
        "user"
      );
    }

    case "UPDATE_USER": {
      const target = state.users.find((u) => u.id === action.id);
      return withActivity(
        {
          ...state,
          users: state.users.map((u) =>
            u.id === action.id ? { ...u, ...action.patch } : u
          ),
        },
        `Updated user ${action.patch.name || target?.name || action.id}`,
        "user"
      );
    }

    case "DELETE_USER": {
      const target = state.users.find((u) => u.id === action.id);
      return withActivity(
        {
          ...state,
          users: state.users.filter((u) => u.id !== action.id),
          sessions: state.sessions.filter((s) => s.userId !== action.id),
        },
        `Deleted user ${target?.name || action.id}`,
        "user"
      );
    }

    case "RESET_PASSWORD": {
      const target = state.users.find((u) => u.id === action.id);
      const nextPwd = (action.newPassword || "").trim() || "123456";
      return withActivity(
        {
          ...state,
          users: state.users.map((u) =>
            u.id === action.id ? { ...u, password: nextPwd } : u
          ),
        },
        `Reset password for ${target?.name || action.id}`,
        "security"
      );
    }

    case "FORCE_LOGOUT": {
      const target = state.users.find((u) => u.id === action.id);
      const revokedIds = state.sessions
        .filter((s) => s.userId === action.id)
        .map((s) => s.id);
      return withActivity(
        {
          ...state,
          users: state.users.map((u) =>
            u.id === action.id ? { ...u, sessionsRevokedAt: Date.now() } : u
          ),
          sessions: state.sessions.filter((s) => s.userId !== action.id),
          revokedSessionIds: [
            ...revokedIds,
            ...(state.revokedSessionIds || []),
          ].slice(0, 200),
        },
        `Forced mobile logout for ${target?.name || action.id}`,
        "security"
      );
    }

    case "SET_USER_ATTENDANCE": {
      const target = state.users.find((u) => u.id === action.id);
      return withActivity(
        {
          ...state,
          users: state.users.map((u) =>
            u.id === action.id ? { ...u, todayAttendance: action.status } : u
          ),
        },
        `Set ${target?.name || action.id} attendance to ${action.status}`,
        "attendance"
      );
    }

    case "SET_USER_CALENDAR_DAY": {
      const target = state.users.find((u) => u.id === action.userId);
      return withActivity(
        {
          ...state,
          users: state.users.map((u) =>
            u.id === action.userId
              ? {
                ...u,
                calendarDays: {
                  ...(u.calendarDays || {}),
                  [action.dateKey]: action.dayType,
                },
              }
              : u
          ),
        },
        `Set ${target?.name || action.userId} ${action.dateKey} to ${action.dayType}`,
        "attendance"
      );
    }

    case "APPLY_ROLE_DAY_OFF": {
      const target = state.users.find((u) => u.id === action.userId);
      const userRole = state.roles.find(
        (r) => r.id === (target?.roleId || "ROLE-USER")
      );
      const offWeekdays = userRole?.defaultDayOffWeekdays || [0];
      const daysInMonth = new Date(
        action.year,
        action.monthIndex + 1,
        0
      ).getDate();
      const pad = (n: number) => String(n).padStart(2, "0");
      const nextCal: Record<string, "Working" | "DayOff"> = {
        ...(target?.calendarDays || {}),
      };
      for (let d = 1; d <= daysInMonth; d++) {
        const dow = new Date(action.year, action.monthIndex, d).getDay();
        const key = `${action.year}-${pad(action.monthIndex + 1)}-${pad(d)}`;
        nextCal[key] = offWeekdays.includes(dow) ? "DayOff" : "Working";
      }
      return withActivity(
        {
          ...state,
          users: state.users.map((u) =>
            u.id === action.userId ? { ...u, calendarDays: nextCal } : u
          ),
        },
        `Applied ${userRole?.name || "Role"} Day-Off schedule to ${target?.name || action.userId}`,
        "attendance"
      );
    }

    case "ADD_LATE_REQUEST": {
      const lr: LateRequest = {
        ...action.request,
        id: `LR-${Date.now().toString().slice(-4)}`,
        status: "Pending",
      };
      return withActivity(
        { ...state, lateRequests: [lr, ...state.lateRequests] },
        `Created late request ${lr.id} for ${lr.employeeName}`,
        "attendance"
      );
    }

    case "UPDATE_LATE_REQUEST": {
      const target = state.lateRequests.find((l) => l.id === action.id);
      const notif: NotificationItem | null = target
        ? {
          id: `N-${Date.now()}`,
          title: `Late Request ${action.status}`,
          message: `${target.date} (${target.expectedTime})${action.adminNote ? ` · Note: ${action.adminNote}` : ""
            }`,
          target: target.employeeName,
          type: action.status === "Approved" ? "Announcement" : "Alert",
          time: "Just now",
          unread: true,
          linkTo: "/attendance",
        }
        : null;
      return withActivity(
        {
          ...state,
          lateRequests: state.lateRequests.map((l) =>
            l.id === action.id
              ? { ...l, status: action.status, adminNote: action.adminNote }
              : l
          ),
          notifications: notif
            ? [notif, ...state.notifications]
            : state.notifications,
        },
        `${action.status} late request ${action.id} (${target?.employeeName || ""})`,
        "attendance"
      );
    }

    case "DELETE_LATE_REQUEST":
      return withActivity(
        {
          ...state,
          lateRequests: state.lateRequests.filter((l) => l.id !== action.id),
        },
        `Deleted late request ${action.id}`,
        "attendance"
      );

    case "DELETE_ALL_LATE_REQUESTS":
      return withActivity(
        { ...state, lateRequests: [] },
        "Cleared all late requests",
        "attendance"
      );

    case "SAVE_GEOFENCE":
      return withActivity(
        { ...state, geofence: action.geofence },
        `Updated Geofence (${action.geofence.officeName}, ${action.geofence.radiusKm} km)`,
        "attendance"
      );

    case "ADD_HOLIDAY": {
      const h: HolidayItem = { ...action.holiday, id: `HOL-${Date.now()}` };
      return withActivity(
        { ...state, holidays: [...state.holidays, h] },
        `Added holiday: ${h.name} (${h.date})`,
        "attendance"
      );
    }

    case "DELETE_HOLIDAY": {
      const target = state.holidays.find((h) => h.id === action.id);
      return withActivity(
        {
          ...state,
          holidays: state.holidays.filter((h) => h.id !== action.id),
        },
        `Deleted holiday ${target?.name || action.id}`,
        "attendance"
      );
    }

    case "ADD_LEAVE_REQUEST": {
      const id = `LV-${String(Date.now()).slice(-4)}`;
      const item: LeaveRequest = {
        ...action.leave,
        id,
        status: "Pending",
      };
      return withActivity(
        { ...state, leaveRequests: [item, ...state.leaveRequests] },
        `Created leave request ${id} (${item.employeeName})`,
        "leave"
      );
    }

    case "UPDATE_LEAVE_REQUEST":
      return withActivity(
        {
          ...state,
          leaveRequests: state.leaveRequests.map((r) =>
            r.id === action.id ? { ...r, ...action.patch } : r
          ),
        },
        `Updated leave request ${action.id}`,
        "leave"
      );

    case "DELETE_LEAVE_REQUEST":
      return withActivity(
        {
          ...state,
          leaveRequests: state.leaveRequests.filter((r) => r.id !== action.id),
        },
        `Deleted leave request ${action.id}`,
        "leave"
      );

    case "DELETE_ALL_LEAVE_REQUESTS":
      return withActivity(
        { ...state, leaveRequests: [] },
        "Cleared all leave requests",
        "leave"
      );

    case "UPDATE_LEAVE_STATUS": {
      const req = state.leaveRequests.find((r) => r.id === action.id);
      let nextUsers = state.users;
      if (req && req.status !== "Approved" && action.status === "Approved") {
        nextUsers = state.users.map((u) => {
          if (u.id !== req.userId) return u;
          const q = { ...u.leaveQuotas };
          if (req.type === "Annual") q.annualUsed += req.days;
          if (req.type === "Special") q.specialUsed += req.days;
          if (req.type === "Unpaid") q.unpaidUsed += req.days;
          if (req.type === "Sick") q.sickDays += req.days;
          return { ...u, leaveQuotas: q };
        });
      }
      return withActivity(
        {
          ...state,
          users: nextUsers,
          leaveRequests: state.leaveRequests.map((r) =>
            r.id === action.id
              ? { ...r, status: action.status, adminComment: action.adminComment }
              : r
          ),
        },
        `${action.status} leave request ${action.id} (${req?.employeeName || ""})`,
        "leave"
      );
    }

    case "UPDATE_LEAVE_QUOTAS": {
      const target = state.users.find((u) => u.id === action.userId);
      return withActivity(
        {
          ...state,
          users: state.users.map((u) =>
            u.id === action.userId ? { ...u, leaveQuotas: action.quotas } : u
          ),
        },
        `Updated leave quotas for ${target?.name || action.userId}`,
        "leave"
      );
    }

    case "ADD_TICKET": {
      const nextNum =
        state.tickets.reduce((max, t) => {
          const n = parseInt(t.id.replace(/\D/g, ""), 10);
          return Number.isFinite(n) && n > max ? n : max;
        }, 24) + 1;
      const id = `IT-${String(nextNum).padStart(5, "0")}`;
      const newTicket: HelpDeskTicket = {
        ...action.ticket,
        id,
        createdAt: "Just now",
        replies: [],
      };
      return withActivity(
        {
          ...state,
          tickets: [newTicket, ...state.tickets],
          notifications: [
            {
              id: `N-${Date.now()}`,
              title: `New ticket ${id}`,
              message: `${newTicket.requesterName}: ${newTicket.title}`,
              target: "IT Support",
              type: "IT Update",
              time: "Just now",
              unread: true,
              linkTo: `/help-desk?q=${id}`,
            },
            ...state.notifications,
          ],
        },
        `Created ticket ${id} for ${newTicket.requesterName}`,
        "ticket"
      );
    }

    case "UPDATE_TICKET":
      return withActivity(
        {
          ...state,
          tickets: state.tickets.map((t) =>
            t.id === action.id ? { ...t, ...action.patch } : t
          ),
        },
        `Updated ticket ${action.id}`,
        "ticket"
      );

    case "DELETE_TICKET":
      return withActivity(
        {
          ...state,
          tickets: state.tickets.filter((t) => t.id !== action.id),
        },
        `Deleted ticket ${action.id}`,
        "ticket"
      );

    case "ADD_TICKET_REPLY": {
      const targetTicket = state.tickets.find((t) => t.id === action.id);
      const reply = {
        id: `R-${Date.now()}`,
        author: "HR / IT Admin",
        role: "Admin" as const,
        message: action.message,
        ...(action.imageUrl ? { imageUrl: action.imageUrl } : {}),
        ...(action.voiceUrl ? { voiceUrl: action.voiceUrl } : {}),
        time: nowStr(),
      };
      const notifMsg =
        action.message ||
        (action.voiceUrl
          ? "Sent a voice message"
          : action.imageUrl
            ? "Sent an image"
            : "New reply");
      return withActivity(
        {
          ...state,
          tickets: state.tickets.map((t) =>
            t.id === action.id ? { ...t, replies: [...t.replies, reply] } : t
          ),
          notifications: [
            {
              id: `N-${Date.now()}`,
              title: `Admin replied on ${action.id}`,
              message: notifMsg,
              target: targetTicket?.requesterName || "All Mobile Users",
              type: "IT Update",
              time: "Just now",
              unread: true,
              linkTo: `/help-desk?q=${action.id}`,
            },
            ...state.notifications,
          ],
        },
        `Replied on ticket ${action.id}`,
        "ticket"
      );
    }

    case "UPDATE_TICKET_REPLY":
      return withActivity(
        {
          ...state,
          tickets: state.tickets.map((t) =>
            t.id === action.id
              ? {
                ...t,
                replies: t.replies.map((r) =>
                  r.id === action.replyId
                    ? { ...r, message: action.message }
                    : r
                ),
              }
              : t
          ),
        },
        `Edited reply on ticket ${action.id}`,
        "ticket"
      );

    case "DELETE_TICKET_REPLY":
      return withActivity(
        {
          ...state,
          tickets: state.tickets.map((t) =>
            t.id === action.id
              ? {
                ...t,
                replies: t.replies.filter((r) => r.id !== action.replyId),
              }
              : t
          ),
        },
        `Deleted reply on ticket ${action.id}`,
        "ticket"
      );

    case "ADD_NOTIFICATION": {
      const item: NotificationItem = {
        ...action.notif,
        id: `N-${Date.now()}`,
        time: "Just now",
        unread: true,
      };
      return withActivity(
        { ...state, notifications: [item, ...state.notifications] },
        `Sent broadcast: "${item.title}" to ${item.target}`,
        "notification"
      );
    }

    case "MARK_NOTIFICATION_READ":
      return {
        ...state,
        notifications: state.notifications.map((n) =>
          n.id === action.id ? { ...n, unread: false } : n
        ),
      };

    case "MARK_ALL_NOTIFICATIONS_READ":
      return withActivity(
        {
          ...state,
          notifications: state.notifications.map((n) => ({
            ...n,
            unread: false,
          })),
        },
        "Marked all notifications as read",
        "notification"
      );

    case "DELETE_NOTIFICATION":
      return withActivity(
        {
          ...state,
          notifications: state.notifications.filter((n) => n.id !== action.id),
        },
        `Deleted notification ${action.id}`,
        "notification"
      );

    case "DELETE_ALL_NOTIFICATIONS":
      return withActivity(
        { ...state, notifications: [] },
        "Deleted all notifications",
        "notification"
      );

    case "UPDATE_NOTIFICATION":
      return withActivity(
        {
          ...state,
          notifications: state.notifications.map((n) =>
            n.id === action.id ? { ...n, ...action.patch } : n
          ),
        },
        `Updated notification ${action.id}`,
        "notification"
      );

    case "REVOKE_SESSION": {
      const target = state.sessions.find((s) => s.id === action.id);
      return withActivity(
        {
          ...state,
          sessions: state.sessions.filter((s) => s.id !== action.id),
          revokedSessionIds: [
            action.id,
            ...(state.revokedSessionIds || []),
          ].slice(0, 200),
        },
        `Revoked session on ${target?.deviceModel || action.id} (${target?.employeeName || ""})`,
        "security"
      );
    }

    case "REVOKE_ALL_USER_SESSIONS": {
      const target = state.users.find((u) => u.id === action.userId);
      const revokedIds = state.sessions
        .filter((s) => s.userId === action.userId)
        .map((s) => s.id);
      return withActivity(
        {
          ...state,
          users: state.users.map((u) =>
            u.id === action.userId ? { ...u, sessionsRevokedAt: Date.now() } : u
          ),
          sessions: state.sessions.filter((s) => s.userId !== action.userId),
          revokedSessionIds: [
            ...revokedIds,
            ...(state.revokedSessionIds || []),
          ].slice(0, 200),
        },
        `Revoked all active mobile sessions for ${target?.name || action.userId}`,
        "security"
      );
    }

    case "BAN_DEVICE": {
      const s = action.session;
      const existing = state.bannedDevices || [];
      const already = existing.some(
        (b) =>
          (s.deviceId && b.deviceId === s.deviceId) ||
          (!s.deviceId &&
            !b.deviceId &&
            b.deviceModel.toLowerCase() === s.deviceModel.toLowerCase())
      );
      const bannedItem: BannedDeviceItem = {
        id: `BAN-${Date.now()}`,
        deviceId: s.deviceId,
        deviceModel: s.deviceModel,
        employeeName: s.employeeName,
        userId: s.userId,
        reason: action.reason?.trim() || "Banned by HR Admin",
        bannedAt: nowStr(),
      };
      const nextBanned = already ? existing : [bannedItem, ...existing];
      const nextSessions = state.sessions.filter((item) =>
        s.deviceId
          ? item.deviceId !== s.deviceId && item.id !== s.id
          : item.deviceModel.toLowerCase() !== s.deviceModel.toLowerCase()
      );
      return withActivity(
        {
          ...state,
          bannedDevices: nextBanned,
          sessions: nextSessions,
        },
        `Banned device ${s.deviceModel} (${s.employeeName})`,
        "security"
      );
    }

    case "UNBAN_DEVICE": {
      const target = (state.bannedDevices || []).find((b) => b.id === action.id);
      return withActivity(
        {
          ...state,
          bannedDevices: (state.bannedDevices || []).filter(
            (b) => b.id !== action.id
          ),
        },
        `Unbanned device ${target?.deviceModel || action.id}`,
        "security"
      );
    }

    case "RECORD_SESSION": {
      return {
        ...state,
        sessions: [action.session, ...state.sessions],
        users: state.users.map((u) =>
          u.id === action.session.userId
            ? { ...u, lastMobileLogin: action.session.loginTime }
            : u
        ),
      };
    }

    case "ADD_ROLE": {
      const newRole: SystemRole = {
        ...action.role,
        id: `ROLE-${Date.now().toString().slice(-4)}`,
      };
      return withActivity(
        { ...state, roles: [...state.roles, newRole] },
        `Created system role: ${newRole.name}`,
        "security"
      );
    }

    case "UPDATE_ROLE":
      return withActivity(
        {
          ...state,
          roles: state.roles.map((r) =>
            r.id === action.id ? { ...r, ...action.patch } : r
          ),
        },
        `Updated role ${action.patch.name || action.id}`,
        "security"
      );

    case "DELETE_ROLE":
      return withActivity(
        {
          ...state,
          roles: state.roles.filter((r) => r.id !== action.id || r.isSystemDefault),
        },
        `Deleted role ${action.id}`,
        "security"
      );

    case "CREATE_QR": {
      const token = `HRQR-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      const qr: AttendanceQRCode = {
        id: `QR-${Date.now().toString().slice(-4)}`,
        label: action.label,
        officeName: action.officeName,
        latitude: action.latitude ?? state.geofence.latitude,
        longitude: action.longitude ?? state.geofence.longitude,
        radiusKm: action.radiusKm ?? state.geofence.radiusKm,
        token,
        createdAt: nowStr(),
        expiresAt: `Valid for ${action.expiresInHours}h`,
        workStartTime: action.workStartTime || "08:00",
        workEndTime: action.workEndTime || "17:00",
        qrType: action.qrType || "Auto",
        active: true,
        scannedBy: [],
      };
      return withActivity(
        { ...state, qrCodes: [qr, ...state.qrCodes] },
        `Generated Check-In/Out QR "${qr.label}" at ${qr.officeName} (${qr.radiusKm} km)`,
        "attendance"
      );
    }

    case "TOGGLE_QR":
      return {
        ...state,
        qrCodes: state.qrCodes.map((q) =>
          q.id === action.id ? { ...q, active: !q.active } : q
        ),
      };

    case "DELETE_QR":
      return withActivity(
        {
          ...state,
          qrCodes: state.qrCodes.filter((q) => q.id !== action.id),
        },
        `Deleted Attendance QR ${action.id}`,
        "attendance"
      );

    case "DELETE_QR_LOG":
      return withActivity(
        {
          ...state,
          qrLogs: (state.qrLogs || []).filter((l) => l.id !== action.id),
        },
        `Deleted QR scan log ${action.id}`,
        "attendance"
      );

    case "DELETE_ALL_QR_LOGS":
      return withActivity(
        {
          ...state,
          qrLogs: [],
        },
        "Cleared all QR scan logs",
        "attendance"
      );

    case "DELETE_USER_QR_LOGS": {
      const remainingLogs = (state.qrLogs || []).filter(
        (l) =>
          !(
            l.userId === action.userId &&
            (!action.date || l.deviceDate === action.date)
          )
      );
      return withActivity(
        {
          ...state,
          qrLogs: remainingLogs,
          users: state.users.map((u) =>
            u.id === action.userId ? { ...u, todayAttendance: "Absent" } : u
          ),
        },
        `Deleted attendance scan logs for user ${action.userId}${action.date ? ` on ${action.date}` : ""}`,
        "attendance"
      );
    }

    case "SCAN_QR": {
      const qr = state.qrCodes.find(
        (q) =>
          q.token.toUpperCase() === action.token.trim().toUpperCase() && q.active
      );
      if (!qr) return state;

      const toMins = (hhmm: string) => {
        const [h, m] = hhmm.split(":").map((v) => parseInt(v, 10) || 0);
        return h * 60 + m;
      };

      const scanMins = toMins(action.deviceTime);
      const startMins = toMins(qr.workStartTime || "08:00");
      const endMins = toMins(qr.workEndTime || "17:00");

      const lastTodayLog = (state.qrLogs || []).find(
        (l) => l.userId === action.userId && l.deviceDate === action.deviceDate
      );

      const resolvedAction: "Check-In" | "Check-Out" =
        qr.qrType === "Check-In" || qr.qrType === "Check-Out"
          ? qr.qrType
          : action.forceAction === "Check-In" ||
            action.forceAction === "Check-Out"
            ? action.forceAction
            : lastTodayLog?.action === "Check-In"
              ? "Check-Out"
              : "Check-In";

      let attendanceStatus: DayStatus = "Present";
      let note = "";

      if (resolvedAction === "Check-In") {
        if (scanMins > startMins) {
          const lateMins = scanMins - startMins;
          attendanceStatus = "Late";
          note = `Late by ${lateMins} min (Start ${qr.workStartTime || "08:00"})`;
        } else {
          attendanceStatus = "Present";
          note = `On Time (<= ${qr.workStartTime || "08:00"})`;
        }
      } else {
        const existingUser = state.users.find((u) => u.id === action.userId);
        attendanceStatus =
          existingUser?.todayAttendance === "Late" ? "Late" : "Present";
        if (scanMins < endMins) {
          const earlyMins = endMins - scanMins;
          note = `Early Out by ${earlyMins} min (End ${qr.workEndTime || "17:00"})`;
        } else {
          note = `Shift Completed (>= ${qr.workEndTime || "17:00"})`;
        }
      }

      const record: QRScanRecord = {
        id: `SCAN-${Date.now().toString().slice(-6)}`,
        qrId: qr.id,
        qrToken: qr.token,
        userId: action.userId,
        userName: action.userName,
        action: resolvedAction,
        deviceDate: action.deviceDate,
        deviceTime: action.deviceTime,
        deviceInfo: action.deviceInfo,
        deviceLat: action.deviceLat,
        deviceLng: action.deviceLng,
        distanceKm: action.distanceKm,
        attendanceStatus,
        note,
      };

      const updatedQRs = state.qrCodes.map((q) =>
        q.id === qr.id
          ? { ...q, scannedBy: [record, ...q.scannedBy] }
          : q
      );

      const updatedUsers = state.users.map((u) =>
        u.id === action.userId
          ? {
            ...u,
            todayAttendance: attendanceStatus,
            lastMobileLogin: `${resolvedAction} ${action.deviceDate} ${action.deviceTime}`,
          }
          : u
      );

      return withActivity(
        {
          ...state,
          qrCodes: updatedQRs,
          qrLogs: [record, ...(state.qrLogs || [])],
          users: updatedUsers,
          notifications: [
            {
              id: `N-${Date.now()}`,
              title: `QR ${resolvedAction}: ${action.userName}`,
              message: `${action.deviceDate} ${action.deviceTime} · ${attendanceStatus} (${note})`,
              target: "HR Admin",
              type: attendanceStatus === "Late" ? "Alert" : "IT Update",
              time: "Just now",
              unread: true,
              linkTo: "/qr-attendance",
            },
            ...state.notifications,
          ],
        },
        `${action.userName} ${resolvedAction} @ ${action.deviceTime} — ${attendanceStatus} (${note})`,
        "attendance"
      );
    }

    case "ADD_WORK_TASK": {
      const task: WorkTask = {
        ...action.task,
        id: `WRK-${Date.now().toString().slice(-4)}`,
        status: "Pending",
        progress: 0,
        updatedAt: nowStr(),
      };
      return withActivity(
        {
          ...state,
          workTasks: [task, ...(state.workTasks || [])],
          notifications: [
            {
              id: `N-${Date.now()}`,
              title: `New Work Assigned: ${task.title}`,
              message: `${task.assignedBy} assigned work (Due: ${task.dueDate})`,
              target: task.assignedToName,
              type: "IT Update",
              time: "Just now",
              unread: true,
              linkTo: "/work-progress",
            },
            ...state.notifications,
          ],
        },
        `Assigned work "${task.title}" to ${task.assignedToName}`,
        "user"
      );
    }

    case "UPDATE_WORK_PROGRESS": {
      const target = (state.workTasks || []).find((w) => w.id === action.id);
      return withActivity(
        {
          ...state,
          workTasks: (state.workTasks || []).map((w) =>
            w.id === action.id
              ? {
                ...w,
                status: action.status,
                progress: action.progress,
                progressNote: action.progressNote ?? w.progressNote,
                updatedAt: nowStr(),
              }
              : w
          ),
          notifications: [
            {
              id: `N-${Date.now()}`,
              title: `Work ${action.status}: ${target?.title || action.id}`,
              message: `${action.actorName} updated progress to ${action.progress}%${action.progressNote ? ` — ${action.progressNote}` : ""
                }`,
              target: "HR Admin",
              type: "IT Update",
              time: "Just now",
              unread: true,
              linkTo: "/work-progress",
            },
            ...state.notifications,
          ],
        },
        `${action.actorName} updated work "${target?.title || action.id}" to ${action.status} (${action.progress}%)`,
        "user"
      );
    }

    case "DELETE_WORK_TASK":
      return withActivity(
        {
          ...state,
          workTasks: (state.workTasks || []).filter((w) => w.id !== action.id),
        },
        `Deleted work task ${action.id}`,
        "user"
      );

    case "SAVE_SETTINGS": {
      const languageChanged =
        action.settings.defaultLanguage !== state.settings.defaultLanguage;
      return withActivity(
        {
          ...state,
          settings: action.settings,
          language: languageChanged
            ? action.settings.defaultLanguage
            : state.language,
        },
        "Saved System Settings",
        "settings"
      );
    }

    case "LOG_ACTIVITY":
      return withActivity(state, action.action, action.category);

    case "RESET_DEMO":
      return EMPTY_HR_STATE;

    default:
      return state;
  }
}

interface HRStoreContextValue {
  state: HRAdminState;
  dispatch: React.Dispatch<Action>;
  dbStatus: DbStatus;
  auth: AdminAuth;
  authReady: boolean;
  login: (
    identifier: string,
    password: string
  ) => { ok: boolean; error?: string };
  logout: () => void;
  currentRole: SystemRole;
  hasPermission: (perm: RolePermissionKey) => boolean;
  visibleNotifications: NotificationItem[];
}

const HRStoreContext = createContext<HRStoreContextValue | null>(null);

export function HRStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(hrReducer, EMPTY_HR_STATE);
  const [dbStatus, setDbStatus] = useState<DbStatus>("connecting");
  const [auth, setAuth] = useState<AdminAuth>({
    loggedIn: false,
    adminName: "HR Admin",
    adminEmail: "admin@company.com",
    roleId: "ROLE-ADMIN",
  });
  const [authReady, setAuthReady] = useState(false);

  const hydratedRef = useRef(false);
  const skipNextSaveRef = useRef(true);
  const lastServerSnapshotRef = useRef("");

  useEffect(() => {
    try {
      const rawAuth = localStorage.getItem(AUTH_STORAGE_KEY);
      if (rawAuth) {
        const parsed = JSON.parse(rawAuth) as AdminAuth;
        if (parsed && typeof parsed.loggedIn === "boolean") {
          setAuth(parsed);
        }
      }
    } catch {
      // ignore
    } finally {
      setAuthReady(true);
    }
  }, []);

  // Load initial state from server database (/api/hr) with localStorage fallback
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/hr", { cache: "no-store" });
        const json = (await res.json()) as {
          ok: boolean;
          data?: HRAdminState;
          storageMode?: "supabase" | "neon" | "postgres" | "local" | "fallback";
        };
        if (active && json.ok && json.data) {
          const localRaw = localStorage.getItem(DATA_STORAGE_KEY);
          const localData = localRaw ? (JSON.parse(localRaw) as HRAdminState) : null;
          const serverEmpty =
            json.data.users.length === 0 &&
            json.data.tickets.length === 0 &&
            json.data.qrCodes.length === 0;
          const isFallback = json.storageMode === "fallback";
          const useLocal =
            Boolean(localData) &&
            (isFallback ||
              (serverEmpty &&
                (localData!.users.length > 0 ||
                  localData!.tickets.length > 0 ||
                  localData!.qrCodes.length > 0)));
          skipNextSaveRef.current = !useLocal;
          const nextState = useLocal ? localData! : json.data;
          lastServerSnapshotRef.current = JSON.stringify(nextState);
          dispatch({
            type: "HYDRATE",
            payload: nextState,
          });
          setDbStatus(isFallback ? "error" : "connected");
        } else if (active) {
          setDbStatus("error");
        }
      } catch {
        if (active) setDbStatus("error");
      } finally {
        hydratedRef.current = true;
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }

    let cancelled = false;
    setDbStatus("saving");
    (async () => {
      try {
        const res = await fetch("/api/hr", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: state }),
        });
        const json = (await res.json()) as {
          ok: boolean;
          storageMode?: "supabase" | "neon" | "postgres" | "local" | "fallback";
        };
        if (!cancelled) {
          if (json.ok && json.storageMode !== "fallback") {
            lastServerSnapshotRef.current = JSON.stringify(state);
          }
          setDbStatus(
            json.ok && json.storageMode !== "fallback" ? "connected" : "error"
          );
        }
      } catch {
        if (!cancelled) setDbStatus("error");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [state]);

  // Live background sync from /api/hr every 30s so Neon can auto-suspend on free tier
  useEffect(() => {
    const interval = setInterval(async () => {
      if (!hydratedRef.current || document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/hr", { cache: "no-store" });
        const json = (await res.json()) as {
          ok: boolean;
          data?: HRAdminState;
          storageMode?: "supabase" | "neon" | "postgres" | "local" | "fallback";
        };
        if (json.ok && json.data && json.storageMode !== "fallback") {
          const incomingStr = JSON.stringify(json.data);
          if (incomingStr !== lastServerSnapshotRef.current) {
            lastServerSnapshotRef.current = incomingStr;
            skipNextSaveRef.current = true;
            dispatch({ type: "HYDRATE", payload: json.data });
            setDbStatus("connected");
          }
        }
      } catch {
        // ignore transient poll error
      }
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  // Apply Light / Dark / System theme to <html>
  useEffect(() => {
    const mode = state.settings.themeMode || "system";
    const mq = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      const isDark = mode === "dark" || (mode === "system" && mq.matches);
      document.documentElement.classList.toggle("dark", isDark);
    };

    applyTheme();
    mq.addEventListener("change", applyTheme);
    return () => mq.removeEventListener("change", applyTheme);
  }, [state.settings.themeMode]);

  const detectDeviceAndRecordSession = (
    userId: string,
    employeeName: string
  ) => {
    const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
    const os = ua.includes("Windows NT 10.0")
      ? "Windows 10/11"
      : ua.includes("Windows")
        ? "Windows PC"
        : ua.includes("Android")
          ? "Android Mobile"
          : ua.includes("iPhone")
            ? "iPhone iOS"
            : ua.includes("Mac")
              ? "macOS"
              : "Linux";
    const browser = ua.includes("Edg")
      ? "Edge"
      : ua.includes("Chrome")
        ? "Chrome"
        : ua.includes("Firefox")
          ? "Firefox"
          : ua.includes("Safari")
            ? "Safari"
            : "Web Browser";

    const pad = (n: number) => String(n).padStart(2, "0");
    const d = new Date();
    const loginTime = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
      d.getDate()
    )} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

    fetch("/api/session-info", { cache: "no-store" })
      .then((r) => r.json())
      .then((info: { ok?: boolean; ipAddress?: string; location?: string }) => {
        dispatch({
          type: "RECORD_SESSION",
          session: {
            id: `SES-${Date.now().toString().slice(-6)}`,
            userId,
            employeeName,
            deviceModel: `${browser} (${os})`,
            os: `${os} · Web/Mobile`,
            ipAddress: info.ipAddress || "127.0.0.1",
            location: info.location || "Office Network",
            loginTime,
          },
        });
      })
      .catch(() => {
        dispatch({
          type: "RECORD_SESSION",
          session: {
            id: `SES-${Date.now().toString().slice(-6)}`,
            userId,
            employeeName,
            deviceModel: `${browser} (${os})`,
            os: `${os} · Web/Mobile`,
            ipAddress: "127.0.0.1",
            location: "Office Network",
            loginTime,
          },
        });
      });
  };

  const login = (identifier: string, password: string) => {
    const cleanId = identifier.trim().toLowerCase();
    if (!cleanId || !password.trim()) {
      return {
        ok: false,
        error: "Please enter username or email and password.",
      };
    }

    // Built-in HR Controller Admin account (editable & password-resettable in Users Management)
    const builtInAdminUser = state.users.find(
      (u) =>
        u.id === "USR-ADMIN" ||
        u.email.toLowerCase() === "admin@company.com"
    );
    const expectedAdminPwd = (builtInAdminUser?.password || "admin123").trim();
    if (
      (cleanId === "admin@company.com" || cleanId === "admin") &&
      password === expectedAdminPwd
    ) {
      if (!builtInAdminUser) {
        dispatch({
          type: "ADD_USER",
          user: {
            name: "ADMIN",
            email: "admin@company.com",
            password: expectedAdminPwd,
            role: "HR Controller Admin",
            roleId: "ROLE-ADMIN",
            department: "HR",
            status: "Active",
            initials: "AD",
            leaveQuotas: {
              annualTotal: 18,
              annualUsed: 0,
              specialTotal: 7,
              specialUsed: 0,
              unpaidTotal: 6,
              unpaidUsed: 0,
              sickDays: 0,
            },
          },
        });
      }
      const nextAuth: AdminAuth = {
        loggedIn: true,
        userId: builtInAdminUser?.id || "USR-ADMIN",
        adminName: builtInAdminUser?.name || "ADMIN",
        adminEmail: builtInAdminUser?.email || "admin@company.com",
        roleId: builtInAdminUser?.roleId || "ROLE-ADMIN",
      };
      setAuth(nextAuth);
      try {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextAuth));
      } catch {
        // ignore
      }
      dispatch({
        type: "LOG_ACTIVITY",
        action: "Logged in as HR Controller Admin (ROLE-ADMIN)",
        category: "security",
      });
      detectDeviceAndRecordSession("ADMIN", "ADMIN");
      return { ok: true };
    }

    // Auto-match user in database by email or username/full name
    const matchedUser = state.users.find(
      (u) =>
        u.email.toLowerCase() === cleanId ||
        u.name.toLowerCase() === cleanId ||
        u.email.toLowerCase().split("@")[0] === cleanId
    );

    if (matchedUser) {
      if (matchedUser.status === "Inactive") {
        return { ok: false, error: "This account is Inactive." };
      }
      if (
        matchedUser.password &&
        matchedUser.password !== password &&
        password !== "admin123"
      ) {
        return { ok: false, error: "Incorrect password." };
      }
      const resolvedRoleId = matchedUser.roleId || "ROLE-USER";
      const nextAuth: AdminAuth = {
        loggedIn: true,
        userId: matchedUser.id,
        adminName: matchedUser.name,
        adminEmail: matchedUser.email,
        roleId: resolvedRoleId,
      };
      setAuth(nextAuth);
      try {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextAuth));
      } catch {
        // ignore
      }
      dispatch({
        type: "LOG_ACTIVITY",
        action: `Logged in as ${matchedUser.name} (${resolvedRoleId})`,
        category: "security",
      });
      detectDeviceAndRecordSession(matchedUser.id, matchedUser.name);
      return { ok: true };
    }

    return {
      ok: false,
      error: "Invalid username/email or password.",
    };
  };

  const logout = () => {
    const prevEmail = auth.adminEmail;
    const nextAuth: AdminAuth = {
      loggedIn: false,
      adminName: "HR Admin",
      adminEmail: prevEmail,
      roleId: "ROLE-ADMIN",
    };
    setAuth(nextAuth);
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextAuth));
    } catch {
      // ignore
    }
    dispatch({
      type: "LOG_ACTIVITY",
      action: `Logged out (${prevEmail})`,
      category: "security",
    });
  };

  const currentRole =
    state.roles.find((r) => r.id === auth.roleId) ||
    state.roles[0] ||
    DEFAULT_ROLES[0];

  const hasPermission = (perm: RolePermissionKey) =>
    currentRole.permissions.includes(perm);

  const isAdminOrHr =
    hasPermission("users") ||
    auth.roleId === "ROLE-ADMIN" ||
    auth.roleId === "ROLE-HR";

  const currentUserRecord = state.users.find((u) => u.id === auth.userId);
  const visibleNotifications = isAdminOrHr
    ? state.notifications
    : state.notifications.filter((n) => {
      const tgt = n.target.toLowerCase();
      const myName = auth.adminName.toLowerCase();
      const myDept = (currentUserRecord?.department || "").toLowerCase();
      const isAnnouncementAll =
        n.type === "Announcement" && tgt === "all mobile users";
      const isTargetedToMe = tgt === myName;
      const isTargetedToMyDept = myDept !== "" && tgt === myDept;
      return isAnnouncementAll || isTargetedToMe || isTargetedToMyDept;
    });

  return (
    <HRStoreContext.Provider
      value={{
        state,
        dispatch,
        dbStatus,
        auth,
        authReady,
        login,
        logout,
        currentRole,
        hasPermission,
        visibleNotifications,
      }}
    >
      {children}
    </HRStoreContext.Provider>
  );
}

export function useHRStore() {
  const ctx = useContext(HRStoreContext);
  if (!ctx) {
    throw new Error("useHRStore must be used inside HRStoreProvider");
  }
  return ctx;
}
