"use client";

import React, { useEffect, useState } from "react";
import {
  Bell,
  Trash2,
  CheckCheck,
  ShieldAlert,
  Smartphone,
  RotateCcw,
  Save,
  Send,
  Sun,
  Moon,
  Monitor,
  Camera,
  Wrench,
  DownloadCloud,
  RefreshCw,
  GitBranch,
  Edit3,
} from "lucide-react";
import {
  useHRStore,
  type AppLanguage,
  type NotificationItem,
  type ThemeMode,
} from "@/lib/hr-store";
import { getT } from "@/lib/i18n";
import { ConfirmModal } from "./ConfirmModal";
import { ApiGatewayPanel } from "./ApiGatewayPanel";

/* -------------------------------------------------------------------------- */
/* 6. NOTIFICATIONS & BROADCAST CENTER                                        */
/* -------------------------------------------------------------------------- */
export function AnnouncementsSection({
  onNotify,
}: {
  onNotify: (msg: string, variant?: "success" | "error") => void;
}) {
  const { state, dispatch, auth, hasPermission, visibleNotifications } =
    useHRStore();
  const t = getT(state.language);
  const isKh = state.language === "KH";
  const canBroadcast = hasPermission("users") || auth.roleId === "ROLE-HR";

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [target, setTarget] = useState("All Mobile Users");
  const [type, setType] = useState<NotificationItem["type"]>("Announcement");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [editingNotif, setEditingNotif] = useState<NotificationItem | null>(null);

  const departments = Array.from(new Set(state.users.map((u) => u.department)));

  return (
    <div className="space-y-6">
      {/* Send Broadcast Form (Admin / HR Only) */}
      {canBroadcast && (
        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#0C2D6B]" />
              <h2 className="text-sm font-bold text-[#0C2D6B]">
                {t.notifications.title}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  dispatch({ type: "MARK_ALL_NOTIFICATIONS_READ" });
                  onNotify(t.notifications.markAllRead);
                }}
                className="text-xs font-semibold text-[#1E50A2] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" /> {t.notifications.markAllRead}
              </button>
              {state.notifications.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAll(true)}
                  className="px-2.5 py-1 rounded-lg bg-[#FEE8E6] text-[#C53030] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {isKh ? "លុបទាំងអស់" : "Delete All"}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <input
              type="text"
              placeholder={isKh ? "ចំណងជើង (EN / ខ្មែរ)..." : "Title (EN / ខ្មែរ)..."}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3.5 py-2.5"
            />
            <input
              type="text"
              placeholder={isKh ? "សារផ្សព្វផ្សាយ..." : "Broadcast message..."}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3.5 py-2.5"
            />
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2.5"
            >
              <option value="All Mobile Users">
                {isKh ? "អ្នកប្រើប្រាស់ទូរស័ព្ទទាំងអស់" : "All Mobile Users"}
              </option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {isKh ? `ផ្នែក៖ ${d}` : `Dept: ${d}`}
                </option>
              ))}
              {state.users.map((u) => (
                <option key={u.id} value={u.name}>
                  {isKh ? `បុគ្គលិក៖ ${u.name}` : `User: ${u.name}`}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <select
                value={type}
                onChange={(e) =>
                  setType(e.target.value as NotificationItem["type"])
                }
                className="flex-1 bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2.5"
              >
                <option value="Announcement">{isKh ? "សេចក្តីជូនដំណឹង" : "Announcement"}</option>
                <option value="Alert">{isKh ? "ការព្រមាន" : "Alert"}</option>
                <option value="IT Update">{isKh ? "បច្ចុប្បន្នភាព IT" : "IT Update"}</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  if (!title.trim()) {
                    onNotify("Notification title is required", "error");
                    return;
                  }
                  dispatch({
                    type: "ADD_NOTIFICATION",
                    notif: {
                      title: title.trim(),
                      message:
                        message.trim() || "Sent from HR Admin Controller",
                      target,
                      type,
                    },
                  });
                  setTitle("");
                  setMessage("");
                  onNotify("Broadcast notification sent");
                }}
                className="px-4 py-2 rounded-xl bg-[#0C2D6B] hover:bg-[#1E50A2] text-white font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> {t.notifications.sendNow}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* History Log (Filtered for Normal Users) */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-xs space-y-2.5">
        {!canBroadcast && (
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-[#0C2D6B]">
              {t.notifications.title} ({visibleNotifications.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                dispatch({ type: "MARK_ALL_NOTIFICATIONS_READ" });
                onNotify(t.notifications.markAllRead);
              }}
              className="text-xs font-semibold text-[#1E50A2] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />{" "}
              {t.notifications.markAllRead}
            </button>
          </div>
        )}

        {visibleNotifications.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">
            {isKh
              ? "មិនទាន់មានសេចក្តីជូនដំណឹងសម្រាប់អ្នកនៅឡើយទេ។"
              : "No announcements or notifications for you yet."}
          </p>
        ) : (
          visibleNotifications.map((n) => (
            <div
              key={n.id}
              className="flex flex-wrap items-center justify-between gap-3 bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-4 py-3 text-xs"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      n.unread ? "bg-[#C53030]" : "bg-slate-300"
                    }`}
                  />
                  <span className="font-bold text-[#0C2D6B] truncate">
                    {n.title}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EBF2FF] text-[#1E50A2]">
                    {n.type}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 pl-4 mt-0.5">
                  {n.message} ·{" "}
                  <span className="text-slate-400">
                    {n.target} · {n.time}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.unread && (
                  <button
                    type="button"
                    onClick={() => {
                      dispatch({ type: "MARK_NOTIFICATION_READ", id: n.id });
                      onNotify("Marked notification as read");
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#FFF8E7] text-[#B7791F] font-semibold cursor-pointer"
                  >
                    {t.notifications.markRead}
                  </button>
                )}
                {canBroadcast && (
                  <>
                    <button
                      type="button"
                      onClick={() => setEditingNotif(n)}
                      title={t.common.edit}
                      className="p-1.5 rounded-lg hover:bg-[#EBF2FF] text-slate-400 hover:text-[#1E50A2] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(n.id)}
                      title={t.common.delete}
                      className="p-1.5 rounded-lg hover:bg-[#FEE8E6] text-slate-400 hover:text-[#C53030] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmModal
        open={!!deleteId}
        title={isKh ? "លុបការជូនដំណឹង" : "Delete Notification"}
        message={
          isKh
            ? "តើអ្នកពិតជាចង់លុបការជូនដំណឹងនេះចេញពីប្រវត្តិមែនទេ?"
            : "Remove this notification from the history log?"
        }
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          if (deleteId) {
            dispatch({ type: "DELETE_NOTIFICATION", id: deleteId });
            onNotify("Notification deleted");
          }
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />

      <ConfirmModal
        open={confirmDeleteAll}
        title={isKh ? "លុបការជូនដំណឹងទាំងអស់" : "Delete All Notifications"}
        message={
          isKh
            ? `តើអ្នកពិតជាចង់លុបការជូនដំណឹងទាំង ${state.notifications.length} ចេញពីប្រព័ន្ធមែនទេ?`
            : `Permanently delete all ${state.notifications.length} notifications?`
        }
        confirmLabel={isKh ? "លុបទាំងអស់" : "Delete All"}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          dispatch({ type: "DELETE_ALL_NOTIFICATIONS" });
          setConfirmDeleteAll(false);
          onNotify(
            isKh ? "បានលុបការជូនដំណឹងទាំងអស់" : "All notifications deleted"
          );
        }}
        onCancel={() => setConfirmDeleteAll(false)}
      />

      {editingNotif && (
        <div
          onClick={() => setEditingNotif(null)}
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl border border-[#E2E8F0] animate-modal-in"
          >
            <h3 className="text-sm font-bold text-[#0C2D6B]">
              {isKh ? "កែសម្រួលការជូនដំណឹង" : "Edit Notification"}
            </h3>
            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-600">
                  {isKh ? "ចំណងជើង" : "Title"}
                </span>
                <input
                  type="text"
                  value={editingNotif.title}
                  onChange={(e) =>
                    setEditingNotif({ ...editingNotif, title: e.target.value })
                  }
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-600">
                  {isKh ? "ខ្លឹមសារ" : "Message"}
                </span>
                <textarea
                  rows={3}
                  value={editingNotif.message}
                  onChange={(e) =>
                    setEditingNotif({ ...editingNotif, message: e.target.value })
                  }
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 resize-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-600">
                  {isKh ? "ប្រភេទ" : "Type"}
                </span>
                <select
                  value={editingNotif.type}
                  onChange={(e) =>
                    setEditingNotif({
                      ...editingNotif,
                      type: e.target.value as NotificationItem["type"],
                    })
                  }
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                >
                  <option value="Announcement">Announcement</option>
                  <option value="Alert">Alert</option>
                  <option value="IT Update">IT Update</option>
                </select>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2 text-xs">
              <button
                type="button"
                onClick={() => setEditingNotif(null)}
                className="px-4 py-2 rounded-xl border border-[#E2E8F0] font-semibold cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  dispatch({
                    type: "UPDATE_NOTIFICATION",
                    id: editingNotif.id,
                    patch: {
                      title: editingNotif.title,
                      message: editingNotif.message,
                      type: editingNotif.type,
                    },
                  });
                  setEditingNotif(null);
                  onNotify(isKh ? "បានកែសម្រួលការជូនដំណឹង" : "Notification updated");
                }}
                className="px-4 py-2 rounded-xl bg-[#0C2D6B] text-white font-semibold cursor-pointer"
              >
                {t.common.save}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. SECURITY & ACTIVE SESSIONS                                              */
/* -------------------------------------------------------------------------- */
export function SecuritySessionsSection({
  onNotify,
}: {
  onNotify: (msg: string, variant?: "success" | "error") => void;
}) {
  const { state, dispatch, hasPermission } = useHRStore();
  const t = getT(state.language);
  const isKh = state.language === "KH";
  const canViewApiGateway = hasPermission("apiGateway");

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    action: () => void;
  }>({ open: false, title: "", message: "", action: () => {} });

  return (
    <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#0C2D6B]" />
          <div>
            <h2 className="text-sm font-bold text-[#0C2D6B]">
              {t.security.title}
            </h2>
            <p className="text-xs text-slate-500">
              {isKh
                ? `${state.sessions.length} ឧបករណ៍កំពុងចូលប្រើសកម្ម`
                : `${state.sessions.length} active device sessions`}
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-[#F5F7FB] border-b border-[#E2E8F0] text-slate-500 font-semibold">
              <th className="py-3 px-4">{t.users.fullName}</th>
              <th className="py-3 px-4">{isKh ? "ម៉ូដែលឧបករណ៍" : "Device Model"}</th>
              <th className="py-3 px-4">{isKh ? "ប្រព័ន្ធប្រតិបត្តិការ" : "OS / App"}</th>
              <th className="py-3 px-4">{isKh ? "អាសយដ្ឋាន IP" : "IP Address"}</th>
              <th className="py-3 px-4">{isKh ? "ទីតាំង" : "Location"}</th>
              <th className="py-3 px-4">{isKh ? "ម៉ោងចូលប្រើ" : "Login Time"}</th>
              <th className="py-3 px-4 text-right">{t.common.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.sessions.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="py-6 text-center text-slate-400 text-xs"
                >
                  {isKh
                    ? "មិនទាន់មានឧបករណ៍កំពុងចូលប្រើទេ។"
                    : "No active sessions yet. Sign in to record device session."}
                </td>
              </tr>
            ) : (
              state.sessions.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 px-4 font-bold text-[#0C2D6B]">
                    {s.employeeName}
                  </td>
                  <td className="py-3 px-4 font-medium flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-[#1E50A2]" />
                    {s.deviceModel}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    <span>{s.os}</span>
                    {s.appVersion && (
                      <span className="ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF2FF] text-[#1E50A2]">
                        v{s.appVersion}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-500">
                    {s.ipAddress}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    📍 {s.location || "Office Network"}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-500">
                    {s.loginTime}
                  </td>
                <td className="py-3 px-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          open: true,
                          title: t.security.revoke,
                          message: `Revoke mobile session on ${s.deviceModel} for ${s.employeeName}?`,
                          action: () => {
                            dispatch({ type: "REVOKE_SESSION", id: s.id });
                            onNotify(`Revoked session on ${s.deviceModel}`);
                            setConfirmState((p) => ({ ...p, open: false }));
                          },
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#FEE8E6] text-[#C53030] font-semibold cursor-pointer"
                    >
                      {t.security.revoke}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          open: true,
                          title: t.security.revokeAll,
                          message: `Revoke ALL active mobile sessions for ${s.employeeName}?`,
                          action: () => {
                            dispatch({
                              type: "REVOKE_ALL_USER_SESSIONS",
                              userId: s.userId,
                            });
                            onNotify(
                              `Revoked all sessions for ${s.employeeName}`
                            );
                            setConfirmState((p) => ({ ...p, open: false }));
                          },
                        })
                      }
                      className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] text-slate-600 hover:bg-slate-50 font-semibold cursor-pointer"
                    >
                      {t.security.revokeAll}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          open: true,
                          title: isKh ? "ផ្អាកឧបករណ៍ (Ban Device)" : "Ban Device",
                          message: isKh
                            ? `តើអ្នកពិតជាចង់ផ្អាកឧបករណ៍ ${s.deviceModel} (${s.employeeName}) មែនទេ? ឧបករណ៍នេះនឹងមិនអាចប្រើប្រាស់កម្មវិធីបានទេ។`
                            : `Ban ${s.deviceModel} (${s.employeeName})? This device will be blocked from opening or signing into the mobile app.`,
                          action: () => {
                            dispatch({
                              type: "BAN_DEVICE",
                              session: s,
                              reason: isKh
                                ? "ឧបករណ៍នេះត្រូវបានផ្អាកដោយអ្នកគ្រប់គ្រង HR"
                                : "This device has been banned by HR Admin.",
                            });
                            onNotify(
                              isKh
                                ? `បានផ្អាកឧបករណ៍ ${s.deviceModel}`
                                : `Banned device ${s.deviceModel}`
                            );
                            setConfirmState((p) => ({ ...p, open: false }));
                          },
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-slate-900 text-white hover:bg-[#C53030] font-semibold cursor-pointer transition-colors"
                    >
                      {isKh ? "ផ្អាកឧបករណ៍" : "Ban Device"}
                    </button>
                  </div>
                </td>
              </tr>
            ))
            )}
          </tbody>
        </table>
      </div>

      {/* Banned Devices List */}
      <div className="pt-4 border-t border-slate-100 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-[#C53030]">
              {isKh
                ? `ឧបករណ៍ដែលត្រូវបានផ្អាក (${(state.bannedDevices || []).length})`
                : `Banned Devices (${(state.bannedDevices || []).length})`}
            </h3>
            <p className="text-[11px] text-slate-500">
              {isKh
                ? "ឧបករណ៍ខាងក្រោមនឹងឃើញផ្ទាំងជូនដំណឹងផ្អាកពេលបើកកម្មវិធី"
                : "Banned devices see a blocked popup when opening the mobile app"}
            </p>
          </div>
        </div>

        {(state.bannedDevices || []).length === 0 ? (
          <p className="text-xs text-slate-400 py-3">
            {isKh ? "មិនមានឧបករណ៍ត្រូវបានផ្អាកទេ។" : "No banned devices."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FEE8E6]/50 border-b border-[#E2E8F0] text-slate-600 font-semibold">
                  <th className="py-2.5 px-4">{t.users.fullName}</th>
                  <th className="py-2.5 px-4">{isKh ? "ម៉ូដែលឧបករណ៍" : "Device Model"}</th>
                  <th className="py-2.5 px-4">{isKh ? "មូលហេតុ" : "Reason"}</th>
                  <th className="py-2.5 px-4">{isKh ? "ម៉ោងផ្អាក" : "Banned At"}</th>
                  <th className="py-2.5 px-4 text-right">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(state.bannedDevices || []).map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 px-4 font-bold text-[#0C2D6B]">
                      {b.employeeName || "-"}
                    </td>
                    <td className="py-2.5 px-4 font-medium">
                      {b.deviceModel}
                      {b.deviceId && (
                        <span className="ml-1.5 text-[10px] font-mono text-slate-400">
                          ({b.deviceId.slice(0, 8)})
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">{b.reason}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-500">
                      {b.bannedAt}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            open: true,
                            title: isKh ? "បើកឧបករណ៍ឡើងវិញ" : "Unban Device",
                            message: isKh
                              ? `តើអ្នកពិតជាចង់អនុញ្ញាតឲ្យឧបករណ៍ ${b.deviceModel} ប្រើប្រាស់ឡើងវិញមែនទេ?`
                              : `Unban ${b.deviceModel} and allow it to access the mobile app again?`,
                            action: () => {
                              dispatch({ type: "UNBAN_DEVICE", id: b.id });
                              onNotify(
                                isKh
                                  ? `បានបើកឧបករណ៍ ${b.deviceModel} ឡើងវិញ`
                                  : `Unbanned device ${b.deviceModel}`
                              );
                              setConfirmState((p) => ({ ...p, open: false }));
                            },
                          })
                        }
                        className="px-3 py-1 rounded-lg bg-[#E8F5E9] text-[#22543D] font-semibold cursor-pointer"
                      >
                        {isKh ? "ដោះការផ្អាក" : "Unban"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        onConfirm={confirmState.action}
        onCancel={() => setConfirmState((p) => ({ ...p, open: false }))}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. SYSTEM SETTINGS                                                         */
/* -------------------------------------------------------------------------- */
export function SystemSettingsSection({
  onNotify,
}: {
  onNotify: (msg: string, variant?: "success" | "error") => void;
}) {
  const { state, dispatch, hasPermission } = useHRStore();
  const t = getT(state.language);
  const isKh = state.language === "KH";
  const canViewApiGateway = hasPermission("apiGateway");
  const canManageMobileApp = hasPermission("mobileControl");

  const [draft, setDraft] = useState(state.settings);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setDraft(state.settings);
  }, [state.settings]);
  const [syncingGitHub, setSyncingGitHub] = useState(false);
  const [githubStatus, setGithubStatus] = useState<{
    version: string;
    source: string;
    commitSha?: string;
  } | null>(null);

  const syncFromGitHub = async (forceSync = false, silent = false) => {
    setSyncingGitHub(true);
    try {
      const qs = forceSync ? "forceSync=1" : "autoApply=1";
      const res = await fetch(`/api/mobile/version-sync?${qs}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("GitHub sync failed");
      const data = (await res.json()) as {
        ok?: boolean;
        updated?: boolean;
        detected?: {
          version: string;
          updateUrl: string;
          releaseNotes: string;
          source: string;
          commitSha?: string;
        };
      };
      if (data.ok && data.detected) {
        setGithubStatus({
          version: data.detected.version,
          source: data.detected.source,
          commitSha: data.detected.commitSha,
        });
        if (data.updated || forceSync) {
          const next = {
            ...draft,
            mobileAppVersion: data.detected.version,
            mobileUpdateUrl: data.detected.updateUrl || draft.mobileUpdateUrl,
            mobileReleaseNotes:
              data.detected.releaseNotes || draft.mobileReleaseNotes,
          };
          setDraft(next);
          dispatch({ type: "SAVE_SETTINGS", settings: next });
          if (!silent) {
            onNotify(
              isKh
                ? `បានរកឃើញកំណែថ្មី v${data.detected.version} ពី GitHub`
                : `Detected v${data.detected.version} from GitHub`
            );
          }
        } else if (!silent) {
          onNotify(
            isKh
              ? `កំណែលើ GitHub គឺ v${data.detected.version} (ទាន់សម័យហើយ)`
              : `GitHub is at v${data.detected.version} (up to date)`
          );
        }
      }
    } catch {
      if (!silent) {
        onNotify(
          isKh ? "មិនអាចភ្ជាប់ទៅ GitHub បានទេ" : "Could not check GitHub release",
          "error"
        );
      }
    } finally {
      setSyncingGitHub(false);
    }
  };

  useEffect(() => {
    if (!canManageMobileApp || state.settings.mobileAutoSyncGitHub === false) {
      return;
    }
    void syncFromGitHub(false, true);
    const timer = setInterval(() => {
      void syncFromGitHub(false, true);
    }, 20_000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canManageMobileApp, state.settings.mobileAutoSyncGitHub]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setDraft((prev) => ({ ...prev, companyLogo: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const themeOptions: {
    id: ThemeMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "light", label: isKh ? "ភ្លឺ (Light)" : "Light", icon: Sun },
    { id: "dark", label: isKh ? "ងងឹត (Dark)" : "Dark", icon: Moon },
    { id: "system", label: isKh ? "តាមប្រព័ន្ធ (System)" : "System", icon: Monitor },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className={`${canManageMobileApp ? "xl:col-span-7" : "xl:col-span-12 max-w-3xl"} bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-xs space-y-5`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-[#0C2D6B]">{t.settings.title}</h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {isKh
              ? "គ្រប់គ្រងព័ត៌មានក្រុមហ៊ុន រូបរាង ភាសា និងការកំណត់ទូទៅ"
              : "Manage branding, appearance, language, and general policies"}
          </p>
        </div>
      </div>

      {/* Company Logo Upload */}
      <div className="flex items-center gap-4 p-3.5 rounded-xl bg-[#F5F7FB] border border-[#E2E8F0]">
        {draft.companyLogo ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={draft.companyLogo}
            alt={draft.companyName}
            className="w-14 h-14 rounded-2xl object-cover border border-[#E2E8F0] bg-white"
          />
        ) : (
          <div className="w-14 h-14 rounded-2xl bg-[#0C2D6B] text-white font-extrabold text-base flex items-center justify-center">
            {(draft.companyName || "HR")
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w[0]?.toUpperCase() || "")
              .join("") || "HR"}
          </div>
        )}
        <div className="space-y-1 text-xs">
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0C2D6B] text-white font-semibold cursor-pointer">
            <Camera className="w-3.5 h-3.5" />
            <span>{isKh ? "បញ្ចូលឡូហ្គោក្រុមហ៊ុន" : "Upload Company Logo"}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="hidden"
            />
          </label>
          {draft.companyLogo && (
            <button
              type="button"
              onClick={() => setDraft({ ...draft, companyLogo: undefined })}
              className="ml-2 text-[#C53030] font-semibold hover:underline cursor-pointer"
            >
              {isKh ? "លុប" : "Remove"}
            </button>
          )}
          <p className="text-[10.5px] text-slate-500">
            {isKh
              ? "ឡូហ្គោនឹងបង្ហាញលើ Sidebar, Login និង QR Code"
              : "Displayed on Sidebar, Login screen, and QR Attendance posters"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <label className="space-y-1">
          <span className="font-semibold text-slate-600">
            {isKh ? "ឈ្មោះក្រុមហ៊ុន" : "Company Name"}
          </span>
          <input
            type="text"
            value={draft.companyName}
            onChange={(e) =>
              setDraft({ ...draft, companyName: e.target.value })
            }
            className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
          />
        </label>
        <label className="space-y-1">
          <span className="font-semibold text-slate-600">
            {isKh ? "អ៊ីមែលជំនួយបច្ចេកទេស" : "Support Email"}
          </span>
          <input
            type="email"
            value={draft.supportEmail}
            onChange={(e) =>
              setDraft({ ...draft, supportEmail: e.target.value })
            }
            className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
          />
        </label>
      </div>

      <div className="divide-y divide-slate-100 text-xs">
        <div className="py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-bold text-slate-800">
              {isKh ? "រូបរាងពណ៌ (Theme Mode)" : "Appearance / Theme Mode"}
            </p>
            <p className="text-slate-500">
              {isKh
                ? "ជ្រើសរើស Light, Dark ឬតាមប្រព័ន្ធ (System)"
                : "Choose Light, Dark, or follow your OS System preference"}
            </p>
          </div>
          <div className="flex items-center bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl p-1 gap-1">
            {themeOptions.map((opt) => {
              const Icon = opt.icon;
              const active = (draft.themeMode || "system") === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    const nextSettings = { ...draft, themeMode: opt.id };
                    setDraft(nextSettings);
                    dispatch({ type: "SAVE_SETTINGS", settings: nextSettings });
                    onNotify(
                      isKh
                        ? `បានប្តូររូបរាងទៅជា ${opt.label}`
                        : `Theme switched to ${opt.label}`
                    );
                  }}
                  className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                    active
                      ? "bg-[#0C2D6B] text-white"
                      : "text-slate-600 hover:bg-white"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="py-3 flex items-center justify-between">
          <div>
            <p className="font-bold text-slate-800">
              {isKh ? "ភាសាកម្មវិធីលំនាំដើម" : "Default App Language"}
            </p>
            <p className="text-slate-500">
              {isKh ? "ភាសាអង់គ្លេស (EN) ឬ ភាសាខ្មែរ (KH)" : "EN or ខ្មែរ"}
            </p>
          </div>
          <select
            value={draft.defaultLanguage}
            onChange={(e) =>
              setDraft({
                ...draft,
                defaultLanguage: e.target.value as AppLanguage,
              })
            }
            className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-1.5 font-semibold"
          >
            <option value="EN">English (EN)</option>
            <option value="KH">ភាសាខ្មែរ (KH)</option>
          </select>
        </div>

        <div className="py-3 flex items-center justify-between">
          <div>
            <p className="font-bold text-slate-800">
              {isKh ? "បើកការជូនដំណឹងទូទាំងប្រព័ន្ធ" : "Enable Push Notifications Globally"}
            </p>
            <p className="text-slate-500">
              {isKh ? "ផ្ញើសារជូនដំណឹងទៅកម្មវិធី Android" : "Broadcast alerts to Android app"}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setDraft({
                ...draft,
                pushNotificationsEnabled: !draft.pushNotificationsEnabled,
              })
            }
            className={`px-4 py-1.5 rounded-xl font-semibold cursor-pointer ${
              draft.pushNotificationsEnabled
                ? "bg-[#E8F5E9] text-[#22543D]"
                : "bg-slate-200 text-slate-600"
            }`}
          >
            {draft.pushNotificationsEnabled ? (isKh ? "បើក" : "ON") : (isKh ? "បិទ" : "OFF")}
          </button>
        </div>

        <div className="py-3 flex items-center justify-between">
          <div>
            <p className="font-bold text-slate-800">
              {isKh ? "តម្រូវឲ្យស្កេនក្នុងទីតាំងការិយាល័យ (Geofence)" : "Require Geofence for Mobile Clock-In"}
            </p>
            <p className="text-slate-500">
              {isKh
                ? `អនុវត្តចម្ងាយការិយាល័យ (${state.geofence.radiusKm} គ.ម)`
                : `Enforce Head Office radius (${state.geofence.radiusKm} km)`}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setDraft({
                ...draft,
                requireGeofenceClockIn: !draft.requireGeofenceClockIn,
              })
            }
            className={`px-4 py-1.5 rounded-xl font-semibold cursor-pointer ${
              draft.requireGeofenceClockIn
                ? "bg-[#E8F5E9] text-[#22543D]"
                : "bg-slate-200 text-slate-600"
            }`}
          >
            {draft.requireGeofenceClockIn ? (isKh ? "បើក" : "ON") : (isKh ? "បិទ" : "OFF")}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="px-4 py-2 rounded-xl bg-[#FEE8E6] text-[#C53030] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> {t.settings.resetDemo}
        </button>

        <button
          type="button"
          onClick={() => {
            dispatch({ type: "SAVE_SETTINGS", settings: draft });
            onNotify(isKh ? "បានរក្សាទុកការកំណត់ប្រព័ន្ធ" : "System settings saved");
          }}
          className="px-5 py-2 rounded-xl bg-[#0C2D6B] hover:bg-[#1E50A2] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Save className="w-3.5 h-3.5" /> {t.settings.saveSettings}
        </button>
      </div>
      </div>

      {/* RIGHT COLUMN: MOBILE APP MAINTENANCE & VERSION UPDATE CONTROL */}
      {canManageMobileApp && (
      <div className="xl:col-span-5 space-y-6">
        {/* Mobile App Maintenance Card */}
        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FFF8E7] text-[#B7791F] flex items-center justify-center shrink-0">
                <Wrench className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0C2D6B]">
                  {isKh ? "ការថែទាំកម្មវិធីទូរស័ព្ទ (Maintenance)" : "Mobile App Maintenance"}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {isKh
                    ? "បិទដំណើរការកម្មវិធីទូរស័ព្ទបណ្តោះអាសន្នពេលកែសម្រួលប្រព័ន្ធ"
                    : "Pause mobile app access & display a maintenance notice"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = { ...draft, maintenanceMode: !draft.maintenanceMode };
                setDraft(next);
                dispatch({ type: "SAVE_SETTINGS", settings: next });
                onNotify(
                  next.maintenanceMode
                    ? isKh
                      ? "បានបើកការថែទាំកម្មវិធីទូរស័ព្ទ"
                      : "Mobile maintenance mode enabled"
                    : isKh
                    ? "បានបិទការថែទាំកម្មវិធីទូរស័ព្ទ"
                    : "Mobile maintenance mode disabled"
                );
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                draft.maintenanceMode
                  ? "bg-[#FEE8E6] text-[#C53030]"
                  : "bg-[#E8F5E9] text-[#22543D]"
              }`}
            >
              {draft.maintenanceMode
                ? isKh
                  ? "កំពុងថែទាំ (ON)"
                  : "MAINTENANCE ON"
                : isKh
                ? "ដំណើរការធម្មតា (OFF)"
                : "LIVE (OFF)"}
            </button>
          </div>

          <label className="block space-y-1.5 text-xs">
            <span className="font-semibold text-slate-600">
              {isKh ? "សារជូនដំណឹងពេលថែទាំ (Maintenance Message)" : "Maintenance Notice Message"}
            </span>
            <textarea
              rows={2}
              value={draft.maintenanceMessage || ""}
              onChange={(e) =>
                setDraft({ ...draft, maintenanceMessage: e.target.value })
              }
              placeholder="System is currently under scheduled maintenance. Please try again shortly."
              className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs resize-none"
            />
          </label>
        </div>

        {/* Mobile App New Version Update Card */}
        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#EBF2FF] text-[#1E50A2] flex items-center justify-center shrink-0">
                <DownloadCloud className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0C2D6B]">
                  {isKh ? "អាប់ដេតកំណែថ្មី Mobile App" : "Mobile App Version & Update"}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {isKh
                    ? "កំណត់កំណែថ្មី (Version) និងតំណទាញយក APK សម្រាប់ Android"
                    : "Publish new Android app versions, release notes & force-update"}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-[#EBF2FF] text-[#1E50A2] shrink-0">
              v{draft.mobileAppVersion || "1.0.0"}
            </span>
          </div>

          {/* GitHub Auto-Detect Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F5F7FB] border border-[#E2E8F0] text-[11px]">
            <div className="flex items-center gap-2 min-w-0">
              <GitBranch className="w-3.5 h-3.5 text-[#1E50A2] shrink-0" />
              <span className="font-semibold text-slate-700 truncate">
                {githubStatus
                  ? `GitHub: v${githubStatus.version}${
                      githubStatus.commitSha ? ` (${githubStatus.commitSha})` : ""
                    }`
                  : isKh
                  ? "រកឃើញស្វ័យប្រវត្តិពី GitHub (pozzra/HR-Manaments)"
                  : "Auto-detect from GitHub (pozzra/HR-Manaments)"}
              </span>
            </div>
            <button
              type="button"
              disabled={syncingGitHub}
              onClick={() => void syncFromGitHub(true, false)}
              className="px-2.5 py-1 rounded-lg bg-[#0C2D6B] hover:bg-[#1E50A2] text-white font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-60 transition-colors shrink-0"
            >
              <RefreshCw
                className={`w-3 h-3 ${syncingGitHub ? "animate-spin" : ""}`}
              />
              <span>{isKh ? "ទាញពី GitHub" : "Sync GitHub"}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-slate-600">
                {isKh ? "កំណែថ្មីបំផុត (Latest Version)" : "Latest Version"}
              </span>
              <input
                type="text"
                value={draft.mobileAppVersion || ""}
                onChange={(e) =>
                  setDraft({ ...draft, mobileAppVersion: e.target.value })
                }
                placeholder="1.0.1"
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-600">
                {isKh ? "កំណែអប្បបរមា (Min Version)" : "Min Required Version"}
              </span>
              <input
                type="text"
                value={draft.mobileMinVersion || ""}
                onChange={(e) =>
                  setDraft({ ...draft, mobileMinVersion: e.target.value })
                }
                placeholder="1.0.0"
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-slate-600">
              {isKh ? "តំណទាញយក APK / Play Store URL" : "APK / Store Update URL"}
            </span>
            <input
              type="url"
              value={draft.mobileUpdateUrl || ""}
              onChange={(e) =>
                setDraft({ ...draft, mobileUpdateUrl: e.target.value })
              }
              placeholder="https://hr-manaments.vercel.app/downloads/hr-app-v1.0.1.apk"
              className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-slate-600">
              {isKh ? "ព័ត៌មានកំណែថ្មី (Release Notes)" : "Release Notes / What's New"}
            </span>
            <textarea
              rows={2}
              value={draft.mobileReleaseNotes || ""}
              onChange={(e) =>
                setDraft({ ...draft, mobileReleaseNotes: e.target.value })
              }
              placeholder="Bug fixes, faster QR check-in, and UI improvements."
              className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs resize-none"
            />
          </label>

          <div className="flex items-center justify-between pt-1 text-xs">
            <div>
              <p className="font-bold text-slate-800">
                {isKh
                  ? "រកឃើញអាប់ដេតស្វ័យប្រវត្តិពី GitHub"
                  : "Auto-Detect on GitHub Push"}
              </p>
              <p className="text-[11px] text-slate-500">
                {isKh
                  ? "ពេល Push កូដ Mobile App ថ្មីទៅ GitHub ប្រព័ន្ធនឹងអាប់ដេត Version ស្វ័យប្រវត្តិ"
                  : "Automatically pull new versionName & APK URL when pushed to GitHub"}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  mobileAutoSyncGitHub:
                    draft.mobileAutoSyncGitHub === false ? true : false,
                })
              }
              className={`px-3.5 py-1.5 rounded-xl font-semibold cursor-pointer ${
                draft.mobileAutoSyncGitHub !== false
                  ? "bg-[#E8F5E9] text-[#22543D]"
                  : "bg-slate-200 text-slate-600"
              }`}
            >
              {draft.mobileAutoSyncGitHub !== false ? "ON" : "OFF"}
            </button>
          </div>

          <div className="flex items-center justify-between pt-1 text-xs">
            <div>
              <p className="font-bold text-slate-800">
                {isKh ? "បង្ខំឲ្យអាប់ដេត (Force Update)" : "Force Update Required"}
              </p>
              <p className="text-[11px] text-slate-500">
                {isKh
                  ? "តម្រូវឲ្យអ្នកប្រើប្រាស់អាប់ដេតមុនពេលប្រើបន្ត"
                  : "Block older versions until updated"}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  mobileForceUpdate: !draft.mobileForceUpdate,
                })
              }
              className={`px-3.5 py-1.5 rounded-xl font-semibold cursor-pointer ${
                draft.mobileForceUpdate
                  ? "bg-[#FEE8E6] text-[#C53030]"
                  : "bg-slate-200 text-slate-600"
              }`}
            >
              {draft.mobileForceUpdate ? "ON" : "OFF"}
            </button>
          </div>

          <div className="pt-2 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={() => {
                dispatch({ type: "SAVE_SETTINGS", settings: draft });
                onNotify(
                  isKh
                    ? "បានរក្សាទុកការកំណត់ Mobile App"
                    : "Mobile app version & maintenance saved"
                );
              }}
              className="w-full sm:w-auto px-5 py-2 rounded-xl bg-[#0C2D6B] hover:bg-[#1E50A2] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              {isKh ? "រក្សាទុកការកំណត់ Mobile" : "Save Mobile App Config"}
            </button>
          </div>
        </div>
      </div>
      )}
      </div>

      <ConfirmModal
        open={confirmReset}
        title={t.settings.resetDemo}
        message={
          isKh
            ? "តើអ្នកពិតជាចង់កំណត់ទិន្នន័យអ្នកប្រើប្រាស់ សំណើ ការជូនដំណឹង និងការកំណត់ឡើងវិញមែនទេ?"
            : "Restore all users, tickets, notifications, and settings to initial demo data?"
        }
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          dispatch({ type: "RESET_DEMO" });
          setDraft(state.settings);
          setConfirmReset(false);
          onNotify("Demo data restored");
        }}
        onCancel={() => setConfirmReset(false)}
      />

      {canViewApiGateway && <ApiGatewayPanel onNotify={onNotify} />}
    </div>
  );
}
