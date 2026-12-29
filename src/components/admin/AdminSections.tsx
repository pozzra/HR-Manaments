"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Plus,
  Search,
  Edit3,
  KeyRound,
  LogOut,
  Trash2,
  X,
  MapPin,
  Send,
  MessageSquare,
  Save,
  Eye,
  Phone,
  Calendar,
  Camera,
  ImagePlus,
  Mic,
  Square,
  FileAudio,
  Download,
} from "lucide-react";
import {
  useHRStore,
  type DayStatus,
  type EmployeeUser,
  type HelpDeskTicket,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/hr-store";
import { getT } from "@/lib/i18n";
import { ConfirmModal } from "./ConfirmModal";

/* -------------------------------------------------------------------------- */
/* 2. USERS MANAGEMENT (Full Working CRUD)                                    */
/* -------------------------------------------------------------------------- */
export function EmployeesSection({
  onNotify,
  initialSearch = "",
}: {
  onNotify: (msg: string, variant?: "success" | "error") => void;
  initialSearch?: string;
}) {
  const { state, dispatch } = useHRStore();
  const t = getT(state.language);

  const [search, setSearch] = useState(initialSearch);
  const [deptFilter, setDeptFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<"All" | "Active" | "Inactive">("All");

  // Create / Edit Modal
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<EmployeeUser | null>(null);
  const [viewingUser, setViewingUser] = useState<EmployeeUser | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState<"Male" | "Female" | "Other">("Male");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [joinDate, setJoinDate] = useState("2026-12-26");
  const [address, setAddress] = useState("");
  const [role, setRole] = useState("IT Support Officer");
  const [roleId, setRoleId] = useState("ROLE-USER");
  const [department, setDepartment] = useState("IT Support");
  const [status, setStatus] = useState<"Active" | "Inactive">("Active");
  const [tempPassword, setTempPassword] = useState("Temp@2026");
  const [annualTotal, setAnnualTotal] = useState(18);
  const [specialTotal, setSpecialTotal] = useState(7);
  const [unpaidTotal, setUnpaidTotal] = useState(6);

  // Confirm Dialog
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    action: () => void;
  }>({ open: false, title: "", message: "", action: () => {} });
  const [resetPwdUser, setResetPwdUser] = useState<EmployeeUser | null>(null);
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");

  const departments = Array.from(new Set(state.users.map((u) => u.department)));

  const filtered = state.users.filter((u) => {
    const q = search.trim().toLowerCase();
    const okQ =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q) ||
      u.department.toLowerCase().includes(q);
    const okDept = deptFilter === "All" || u.department === deptFilter;
    const okStatus = statusFilter === "All" || u.status === statusFilter;
    return okQ && okDept && okStatus;
  });

  const openCreate = () => {
    setEditingUser(null);
    setName("");
    setEmail("");
    setAvatarUrl("");
    setPhone("");
    setGender("Male");
    setDateOfBirth("");
    setJoinDate("2026-12-26");
    setAddress("");
    setRole("Staff");
    setRoleId("ROLE-USER");
    setDepartment("IT Support");
    setStatus("Active");
    setTempPassword("Temp@2026");
    setAnnualTotal(18);
    setSpecialTotal(7);
    setUnpaidTotal(6);
    setShowModal(true);
  };

  const openEdit = (u: EmployeeUser) => {
    setEditingUser(u);
    setName(u.name);
    setEmail(u.email);
    setAvatarUrl(u.avatarUrl || "");
    setPhone(u.phone || "");
    setGender(u.gender || "Male");
    setDateOfBirth(u.dateOfBirth || "");
    setJoinDate(u.joinDate || "");
    setAddress(u.address || "");
    setRole(u.role);
    setRoleId(u.roleId || "ROLE-USER");
    setTempPassword("");
    setDepartment(u.department);
    setStatus(u.status);
    setAnnualTotal(u.leaveQuotas.annualTotal);
    setSpecialTotal(u.leaveQuotas.specialTotal);
    setUnpaidTotal(u.leaveQuotas.unpaidTotal);
    setShowModal(true);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!name.trim() || !email.trim()) {
      onNotify("Name and Email are required", "error");
      return;
    }
    const initials =
      name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() || "")
        .join("") || "US";

    if (editingUser) {
      dispatch({
        type: "UPDATE_USER",
        id: editingUser.id,
        patch: {
          name: name.trim(),
          email: email.trim(),
          ...(tempPassword.trim() ? { password: tempPassword.trim() } : {}),
          avatarUrl: avatarUrl || undefined,
          phone: phone.trim() || undefined,
          gender,
          dateOfBirth: dateOfBirth || undefined,
          joinDate: joinDate || undefined,
          address: address.trim() || undefined,
          role: role.trim(),
          roleId,
          department,
          status,
          initials,
          leaveQuotas: {
            ...editingUser.leaveQuotas,
            annualTotal,
            specialTotal,
            unpaidTotal,
          },
        },
      });
      onNotify(`Updated user profile ${name.trim()}`);
    } else {
      dispatch({
        type: "ADD_USER",
        user: {
          name: name.trim(),
          email: email.trim(),
          password: tempPassword.trim() || "Temp@2026",
          avatarUrl: avatarUrl || undefined,
          phone: phone.trim() || undefined,
          gender,
          dateOfBirth: dateOfBirth || undefined,
          joinDate: joinDate || undefined,
          address: address.trim() || undefined,
          role: role.trim(),
          roleId,
          department,
          status,
          initials,
          leaveQuotas: {
            annualTotal,
            annualUsed: 0,
            specialTotal,
            specialUsed: 0,
            unpaidTotal,
            unpaidUsed: 0,
            sickDays: 0,
          },
        },
      });
      onNotify(`Created user profile ${name.trim()}`);
    }
    setShowModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-[#0C2D6B]">{t.users.title}</h2>
          <p className="text-xs text-slate-500">
            {filtered.length} / {state.users.length} users
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={t.common.search}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-8 pr-3 py-2"
            />
          </div>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
          >
            <option value="All">
              {t.common.all} {t.common.department}
            </option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "All" | "Active" | "Inactive")
            }
            className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
          >
            <option value="All">
              {t.common.all} {t.common.status}
            </option>
            <option value="Active">{t.common.active}</option>
            <option value="Inactive">{t.common.inactive}</option>
          </select>
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 rounded-xl bg-[#0C2D6B] hover:bg-[#1E50A2] text-white font-semibold cursor-pointer"
          >
            {t.users.addUser}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-[#F5F7FB] border-b border-[#E2E8F0] text-slate-500 font-semibold">
              <th className="py-3 px-4">{t.users.fullName}</th>
              <th className="py-3 px-4">{t.users.email}</th>
              <th className="py-3 px-4">{t.users.role}</th>
              <th className="py-3 px-4">{t.common.department}</th>
              <th className="py-3 px-4">{t.common.status}</th>
              <th className="py-3 px-4">{t.users.lastLogin}</th>
              <th className="py-3 px-4 text-right">{t.common.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/70">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2.5">
                    {u.avatarUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={u.avatarUrl}
                        alt={u.name}
                        className="w-8 h-8 rounded-full object-cover border border-[#E2E8F0] shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[#0C2D6B] text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                        {u.initials}
                      </div>
                    )}
                    <div>
                      <p className="font-bold text-[#0C2D6B]">{u.name}</p>
                      <p className="text-[10px] text-slate-400">
                        {u.id}
                        {u.phone ? ` · ${u.phone}` : ""}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 text-slate-600">{u.email}</td>
                <td className="py-3 px-4 font-medium">{u.role}</td>
                <td className="py-3 px-4 text-slate-600">{u.department}</td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      u.status === "Active"
                        ? "bg-[#E8F5E9] text-[#22543D]"
                        : "bg-[#FEE8E6] text-[#C53030]"
                    }`}
                  >
                    {u.status === "Active" ? t.common.active : t.common.inactive}
                  </span>
                </td>
                <td className="py-3 px-4 text-slate-500">
                  <div>{u.lastMobileLogin}</div>
                  {u.appVersion && (
                    <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF2FF] text-[#1E50A2]">
                      App v{u.appVersion}
                    </span>
                  )}
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => setViewingUser(u)}
                      title="View Full Profile"
                      className="p-1.5 rounded-lg hover:bg-[#E8F5E9] text-[#22543D] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(u)}
                      title={t.common.edit}
                      className="p-1.5 rounded-lg hover:bg-[#EBF2FF] text-[#1E50A2] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setResetPwdUser(u);
                        setNewPwd("");
                        setConfirmPwd("");
                      }}
                      title={t.users.resetPwd}
                      className="p-1.5 rounded-lg hover:bg-[#FFF8E7] text-[#B7791F] cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          open: true,
                          title: t.users.forceLogout,
                          message: `Revoke all active mobile sessions for ${u.name}?`,
                          action: () => {
                            dispatch({ type: "FORCE_LOGOUT", id: u.id });
                            onNotify(`Forced mobile logout for ${u.name}`);
                            setConfirmState((p) => ({ ...p, open: false }));
                          },
                        })
                      }
                      title={t.users.forceLogout}
                      className="p-1.5 rounded-lg hover:bg-[#FEE8E6] text-[#C53030] cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          open: true,
                          title: `${t.common.delete} ${u.name}`,
                          message: `Permanently delete ${u.name} and revoke all sessions?`,
                          action: () => {
                            dispatch({ type: "DELETE_USER", id: u.id });
                            onNotify(`Deleted user ${u.name}`);
                            setConfirmState((p) => ({ ...p, open: false }));
                          },
                        })
                      }
                      title={t.common.delete}
                      className="p-1.5 rounded-lg hover:bg-[#FEE8E6] text-slate-400 hover:text-[#C53030] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create / Edit User Profile Modal */}
      {showModal && (
        <div
          onClick={() => setShowModal(false)}
          className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-xl p-6 space-y-4 shadow-2xl border border-[#E2E8F0] animate-modal-in my-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0C2D6B]">
                {editingUser ? `${t.common.edit} ${editingUser.name}` : t.users.addUser}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Avatar Photo Upload */}
            <div className="flex items-center gap-4 p-3 rounded-xl bg-[#F5F7FB] border border-[#E2E8F0]">
              {avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={avatarUrl}
                  alt="Avatar preview"
                  className="w-14 h-14 rounded-full object-cover border-2 border-[#0C2D6B]"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-[#0C2D6B] text-white font-bold text-base flex items-center justify-center">
                  {(name || "US").slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="space-y-1 text-xs">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0C2D6B] text-white font-semibold cursor-pointer">
                  <Camera className="w-3.5 h-3.5" />
                  <span>Upload Profile Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </label>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl("")}
                    className="ml-2 text-[#C53030] font-semibold hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                )}
                <p className="text-[10.5px] text-slate-500">
                  PNG/JPG saved directly to user profile database
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-slate-600">{t.users.fullName}</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600">{t.users.email}</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600">Phone Number</span>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+855 12 345 678"
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600">Gender</span>
                <select
                  value={gender}
                  onChange={(e) =>
                    setGender(e.target.value as "Male" | "Female" | "Other")
                  }
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600">Date of Birth</span>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600">Join Date</span>
                <input
                  type="date"
                  value={joinDate}
                  onChange={(e) => setJoinDate(e.target.value)}
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold text-slate-600">Address</span>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Phnom Penh, Cambodia"
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600">{t.users.role}</span>
                <input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600">System Access Role</span>
                <select
                  value={roleId}
                  onChange={(e) => setRoleId(e.target.value)}
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                >
                  {state.roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600">{t.common.department}</span>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                >
                  <option>IT Support</option>
                  <option>HR</option>
                  <option>Finance</option>
                  <option>Operations</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600">{t.common.status}</span>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as "Active" | "Inactive")
                  }
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                >
                  <option value="Active">{t.common.active}</option>
                  <option value="Inactive">{t.common.inactive}</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600">
                  {editingUser
                    ? state.language === "KH"
                      ? "ពាក្យសម្ងាត់ថ្មី (ទុកទទេបើមិនប្តូរ)"
                      : "New Password (optional)"
                    : state.language === "KH"
                    ? "ពាក្យសម្ងាត់បណ្តោះអាសន្ន"
                    : "Temporary Password"}
                </span>
                <input
                  type="text"
                  value={tempPassword}
                  placeholder={editingUser ? "••••••••" : "Temp@2026"}
                  onChange={(e) => setTempPassword(e.target.value)}
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 font-mono"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-100">
              <label className="space-y-1">
                <span className="font-semibold text-slate-600">{t.leave.annual}</span>
                <input
                  type="number"
                  value={annualTotal}
                  onChange={(e) => setAnnualTotal(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600">{t.leave.special}</span>
                <input
                  type="number"
                  value={specialTotal}
                  onChange={(e) => setSpecialTotal(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600">{t.leave.unpaid}</span>
                <input
                  type="number"
                  value={unpaidTotal}
                  onChange={(e) => setUnpaidTotal(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-slate-600 cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-4 py-2 rounded-xl bg-[#0C2D6B] text-white text-xs font-semibold cursor-pointer"
              >
                {t.common.save}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View User Profile Modal */}
      {viewingUser && (
        <div
          onClick={() => setViewingUser(null)}
          className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl border border-[#E2E8F0] animate-modal-in"
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3.5">
                {viewingUser.avatarUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={viewingUser.avatarUrl}
                    alt={viewingUser.name}
                    className="w-14 h-14 rounded-full object-cover border-2 border-[#0C2D6B]"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-[#0C2D6B] text-white font-bold text-lg flex items-center justify-center">
                    {viewingUser.initials}
                  </div>
                )}
                <div>
                  <h3 className="text-base font-bold text-[#0C2D6B]">
                    {viewingUser.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {viewingUser.role} · {viewingUser.department}
                  </p>
                  <span
                    className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      viewingUser.status === "Active"
                        ? "bg-[#E8F5E9] text-[#22543D]"
                        : "bg-[#FEE8E6] text-[#C53030]"
                    }`}
                  >
                    {viewingUser.status}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingUser(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#F5F7FB] p-3 rounded-xl space-y-0.5">
                <p className="text-slate-400">Email</p>
                <p className="font-semibold text-slate-800 truncate">
                  {viewingUser.email}
                </p>
              </div>
              <div className="bg-[#F5F7FB] p-3 rounded-xl space-y-0.5">
                <p className="text-slate-400 flex items-center gap-1">
                  <Phone className="w-3 h-3" /> Phone
                </p>
                <p className="font-semibold text-slate-800">
                  {viewingUser.phone || "Not set"}
                </p>
              </div>
              <div className="bg-[#F5F7FB] p-3 rounded-xl space-y-0.5">
                <p className="text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Join Date / DOB
                </p>
                <p className="font-semibold text-slate-800">
                  {viewingUser.joinDate || "-"} /{" "}
                  {viewingUser.dateOfBirth || "-"}
                </p>
              </div>
              <div className="bg-[#F5F7FB] p-3 rounded-xl space-y-0.5">
                <p className="text-slate-400">Today Attendance</p>
                <p className="font-bold text-[#0C2D6B]">
                  {viewingUser.todayAttendance}
                </p>
              </div>
            </div>

            {viewingUser.address && (
              <div className="bg-[#F5F7FB] p-3 rounded-xl text-xs">
                <p className="text-slate-400">Address</p>
                <p className="font-medium text-slate-800">
                  {viewingUser.address}
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const u = viewingUser;
                  setViewingUser(null);
                  openEdit(u);
                }}
                className="px-4 py-2 rounded-xl bg-[#0C2D6B] text-white text-xs font-semibold cursor-pointer"
              >
                Edit Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {resetPwdUser && (
        <div
          onClick={() => setResetPwdUser(null)}
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl border border-[#E2E8F0] animate-modal-in"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#0C2D6B]">
                  {t.users.resetPwd}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {resetPwdUser.name} ({resetPwdUser.email})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResetPwdUser(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-600">
                  {state.language === "KH" ? "ពាក្យសម្ងាត់ថ្មី" : "New Password"}
                </span>
                <input
                  type="password"
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-600">
                  {state.language === "KH"
                    ? "បញ្ជាក់ពាក្យសម្ងាត់ថ្មី"
                    : "Confirm New Password"}
                </span>
                <input
                  type="password"
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 font-mono"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 text-xs">
              <button
                type="button"
                onClick={() => setResetPwdUser(null)}
                className="px-4 py-2 rounded-xl border border-[#E2E8F0] font-semibold cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!newPwd.trim()) {
                    onNotify(
                      state.language === "KH"
                        ? "សូមបញ្ចូលពាក្យសម្ងាត់ថ្មី"
                        : "Please enter a new password",
                      "error"
                    );
                    return;
                  }
                  if (confirmPwd && newPwd.trim() !== confirmPwd.trim()) {
                    onNotify(
                      state.language === "KH"
                        ? "ពាក្យសម្ងាត់មិនដូចគ្នាទេ"
                        : "Passwords do not match",
                      "error"
                    );
                    return;
                  }
                  dispatch({
                    type: "RESET_PASSWORD",
                    id: resetPwdUser.id,
                    newPassword: newPwd.trim(),
                  });
                  onNotify(
                    state.language === "KH"
                      ? `បានប្តូរពាក្យសម្ងាត់ថ្មីសម្រាប់ ${resetPwdUser.name}`
                      : `Password updated for ${resetPwdUser.name}`
                  );
                  setResetPwdUser(null);
                }}
                className="px-4 py-2 rounded-xl bg-[#0C2D6B] hover:bg-[#1E50A2] text-white font-semibold cursor-pointer"
              >
                {state.language === "KH" ? "រក្សាទុកពាក្យសម្ងាត់" : "Save New Password"}
              </button>
            </div>
          </div>
        </div>
      )}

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
/* 3. ATTENDANCE & GEOFENCE CONTROL                                           */
/* -------------------------------------------------------------------------- */
export function AttendanceSection({
  onNotify,
}: {
  onNotify: (msg: string, variant?: "success" | "error") => void;
}) {
  const { state, dispatch, auth, hasPermission } = useHRStore();
  const t = getT(state.language);
  const isKh = state.language === "KH";
  const canEditCalendar = hasPermission("users") || auth.roleId === "ROLE-HR";

  const [subTab, setSubTab] = useState<
    "matrix" | "calendar" | "late" | "geofence" | "holidays"
  >(canEditCalendar ? "matrix" : "calendar");
  const [noteById, setNoteById] = useState<Record<string, string>>({});

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("tab") === "late") {
        setSubTab("late");
      }
    }
  }, []);

  // Matrix Date & History Filter
  const [matrixDate, setMatrixDate] = useState<string>("");
  const [showAllHistory, setShowAllHistory] = useState<boolean>(false);

  // Calendar State (Dec 2026 default)
  const [calUserId, setCalUserId] = useState(
    auth.userId || state.users[0]?.id || ""
  );
  const [calYear, setCalYear] = useState(2026);
  const [calMonth, setCalMonth] = useState(11); // 0-indexed: 11 = December

  const effectiveCalUserId = !canEditCalendar
    ? auth.userId ||
      state.users.find(
        (u) => u.name.toLowerCase() === auth.adminName.toLowerCase()
      )?.id ||
      ""
    : state.users.some((u) => u.id === calUserId)
    ? calUserId
    : state.users[0]?.id || "";
  const calUser = state.users.find((u) => u.id === effectiveCalUserId);

  const visibleAttendanceUsers = canEditCalendar
    ? state.users
    : state.users.filter(
        (u) =>
          u.id === auth.userId ||
          u.name.toLowerCase() === auth.adminName.toLowerCase()
      );

  const visibleLateRequests = canEditCalendar
    ? state.lateRequests
    : state.lateRequests.filter(
        (lr) =>
          lr.userId === auth.userId ||
          lr.employeeName.toLowerCase() === auth.adminName.toLowerCase()
      );

  // Geofence Form State
  const [officeName, setOfficeName] = useState(state.geofence.officeName);
  const [latitude, setLatitude] = useState(state.geofence.latitude);
  const [longitude, setLongitude] = useState(state.geofence.longitude);
  const [radiusKm, setRadiusKm] = useState(state.geofence.radiusKm);

  // Holiday Form State
  const [holDate, setHolDate] = useState("Jan 01, 2027");
  const [holName, setHolName] = useState("");
  const [holType, setHolType] = useState<"Public Holiday" | "Company Holiday">(
    "Public Holiday"
  );

  // Late Request Form State
  const [lateUserId, setLateUserId] = useState("");
  const [lateDate, setLateDate] = useState("2026-12-26");
  const [lateTime, setLateTime] = useState("08:15");
  const [lateReason, setLateReason] = useState("");
  const [deviceGpsNote, setDeviceGpsNote] = useState<string | null>(null);

  const effectiveLateUserId = state.users.some((u) => u.id === lateUserId)
    ? lateUserId
    : state.users[0]?.id || "";

  const allowDeviceLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setDeviceGpsNote("GPS API not available in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setLatitude(lat);
        setLongitude(lng);
        setDeviceGpsNote(`Device GPS Allowed: ${lat}, ${lng}`);
        onNotify(`Device location allowed (${lat}, ${lng})`);
      },
      (err) => {
        setDeviceGpsNote(
          err.message ||
            "Browser blocked GPS on HTTP. Use HTTPS/localhost or enter coordinates manually."
        );
        onNotify("Could not read GPS — enter coordinates or use localhost/HTTPS", "error");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const [deleteHolidayId, setDeleteHolidayId] = useState<string | null>(null);

  return (
    <div className="space-y-5">
      {canEditCalendar &&
        subTab !== "late" &&
        visibleLateRequests.some((l) => l.status === "Pending") && (
          <div className="bg-[#FFF8E7] border border-amber-300 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <p className="font-bold text-[#B7791F]">
                {isKh
                  ? `មានសំណើមកយឺតកំពុងរង់ចាំការអនុម័ត (${
                      visibleLateRequests.filter((l) => l.status === "Pending")
                        .length
                    })`
                  : `${
                      visibleLateRequests.filter((l) => l.status === "Pending")
                        .length
                    } Pending Late Request(s) from Employees`}
              </p>
              <p className="text-amber-800 mt-0.5">
                {visibleLateRequests
                  .filter((l) => l.status === "Pending")
                  .slice(0, 3)
                  .map((l) => `${l.employeeName} (${l.date} @ ${l.expectedTime})`)
                  .join(" · ")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSubTab("late")}
              className="px-4 py-2 rounded-xl bg-[#0C2D6B] hover:bg-[#1E50A2] text-white text-xs font-bold cursor-pointer"
            >
              {isKh ? "ពិនិត្យ និងអនុម័ត →" : "Review Late Requests →"}
            </button>
          </div>
        )}

      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs">
        <h2 className="text-sm font-bold text-[#0C2D6B]">
          {t.attendance.title}
        </h2>
        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            { id: "matrix", label: t.attendance.matrixTab },
            {
              id: "calendar",
              label: isKh ? "ប្រតិទិនថ្ងៃធ្វើការ / ថ្ងៃឈប់" : "Work & Day Off Calendar",
            },
            {
              id: "late",
              label: `${t.attendance.lateTab} (${visibleLateRequests.filter((l) => l.status === "Pending").length})`,
            },
            ...(canEditCalendar
              ? [
                  { id: "geofence", label: t.attendance.geofenceTab },
                  { id: "holidays", label: t.attendance.holidaysTab },
                ]
              : []),
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setSubTab(
                  tab.id as "matrix" | "calendar" | "late" | "geofence" | "holidays"
                )
              }
              className={`px-3.5 py-2 rounded-xl font-semibold cursor-pointer ${
                subTab === tab.id
                  ? "bg-[#0C2D6B] text-white"
                  : "bg-[#F5F7FB] text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Attendance Matrix */}
      {subTab === "matrix" && (
        <div className="space-y-4">
          {/* Date Selector & History Toggle Bar */}
          <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-[#0C2D6B]">
                {state.language === "KH" ? "ជ្រើសរើសថ្ងៃ (Date)៖" : "Select Date:"}
              </span>
              <input
                type="date"
                value={matrixDate}
                onChange={(e) => {
                  setMatrixDate(e.target.value);
                  if (e.target.value) setShowAllHistory(false);
                }}
                className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-1.5 font-semibold"
              />
              <button
                type="button"
                onClick={() => {
                  const todayStr = new Intl.DateTimeFormat("en-CA", {
                    timeZone: "Asia/Phnom_Penh",
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                  }).format(new Date());
                  setMatrixDate(todayStr);
                  setShowAllHistory(false);
                }}
                className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer transition ${
                  matrixDate && !showAllHistory
                    ? "bg-[#EBF2FF] text-[#1E50A2]"
                    : "bg-[#F5F7FB] text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                {state.language === "KH" ? "ថ្ងៃនេះ" : "Today"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMatrixDate("");
                  setShowAllHistory(false);
                }}
                className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer transition ${
                  !matrixDate && !showAllHistory
                    ? "bg-[#0C2D6B] text-white"
                    : "bg-[#F5F7FB] text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                {state.language === "KH" ? "ចុងក្រោយ (Latest)" : "Latest"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAllHistory(true);
                  setMatrixDate("");
                }}
                className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer transition ${
                  showAllHistory
                    ? "bg-[#0C2D6B] text-white"
                    : "bg-[#F5F7FB] text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                {state.language === "KH" ? "ប្រវត្តិស្កេនទាំងអស់ (History)" : "All Scan History"}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500">
                {showAllHistory
                  ? state.language === "KH"
                    ? `កំណត់ត្រាស្កេនសរុប ${(state.qrLogs || []).length}`
                    : `${(state.qrLogs || []).length} total scan record(s)`
                  : matrixDate
                  ? state.language === "KH"
                    ? `បង្ហាញវត្តមានថ្ងៃ ${matrixDate}`
                    : `Showing attendance for ${matrixDate}`
                  : state.language === "KH"
                  ? "បង្ហាញទិន្នន័យចុងក្រោយ"
                  : "Showing latest status"}
              </span>
              {showAllHistory && canEditCalendar && (state.qrLogs || []).length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ type: "DELETE_ALL_QR_LOGS" });
                    onNotify(
                      state.language === "KH"
                        ? "បានលុបប្រវត្តិស្កេនទាំងអស់"
                        : "Cleared all scan history"
                    );
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#FEE8E6] text-[#C53030] hover:bg-[#fbd5d1] font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {state.language === "KH" ? "លុបទាំងអស់" : "Delete All"}
                </button>
              )}
            </div>
          </div>

          {showAllHistory ? (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#F5F7FB] border-b border-[#E2E8F0] text-slate-500 font-semibold">
                    <th className="py-3 px-4">{t.users.fullName}</th>
                    <th className="py-3 px-4">{state.language === "KH" ? "ថ្ងៃទី (Date)" : "Date"}</th>
                    <th className="py-3 px-4">{state.language === "KH" ? "សកម្មភាព (Action)" : "Action"}</th>
                    <th className="py-3 px-4">{state.language === "KH" ? "ម៉ោង (Time)" : "Time"}</th>
                    <th className="py-3 px-4">{state.language === "KH" ? "ទីតាំង & ឧបករណ៍" : "Location & Device"}</th>
                    <th className="py-3 px-4">{t.common.status}</th>
                    <th className="py-3 px-4">{state.language === "KH" ? "កំណត់សម្គាល់" : "Note"}</th>
                    {canEditCalendar && (
                      <th className="py-3 px-4 text-right">{state.language === "KH" ? "លុប" : "Delete"}</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(state.qrLogs || []).filter((l) =>
                    visibleAttendanceUsers.some((u) => u.id === l.userId)
                  ).length === 0 ? (
                    <tr>
                      <td colSpan={canEditCalendar ? 8 : 7} className="py-8 text-center text-slate-400 text-xs">
                        {state.language === "KH" ? "មិនទាន់មានប្រវត្តិស្កេនទេ។" : "No scan history yet."}
                      </td>
                    </tr>
                  ) : (
                    (state.qrLogs || [])
                      .filter((l) =>
                        visibleAttendanceUsers.some((u) => u.id === l.userId)
                      )
                      .map((log) => {
                        const logUser = state.users.find((u) => u.id === log.userId);
                        return (
                          <tr key={log.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-bold text-[#0C2D6B]">
                              {logUser?.name || log.userName}
                            </td>
                            <td className="py-3 px-4 font-mono text-slate-600">
                              {log.deviceDate}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                                  log.action === "Check-In"
                                    ? "bg-[#EBF2FF] text-[#1E50A2]"
                                    : "bg-[#FFF8E7] text-[#B7791F]"
                                }`}
                              >
                                {log.action}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono font-semibold text-slate-700">
                              {log.deviceTime}
                            </td>
                            <td className="py-3 px-4 text-[11px] text-slate-600">
                              {log.deviceLat !== undefined && log.deviceLng !== undefined ? (
                                <div>
                                  <p className="font-mono font-semibold text-[#0C2D6B]">
                                    📍 {log.deviceLat.toFixed(4)}, {log.deviceLng.toFixed(4)}
                                  </p>
                                  <p className="text-[10px] text-slate-400">
                                    {log.distanceKm !== undefined ? `${log.distanceKm} km · ` : ""}
                                    {log.deviceInfo}
                                  </p>
                                </div>
                              ) : (
                                log.deviceInfo
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                  log.attendanceStatus === "Present"
                                    ? "bg-[#E8F5E9] text-[#22543D]"
                                    : log.attendanceStatus === "Late"
                                    ? "bg-[#FFF8E7] text-[#B7791F]"
                                    : "bg-[#FEE8E6] text-[#C53030]"
                                }`}
                              >
                                {log.attendanceStatus}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-500">{log.note}</td>
                            {canEditCalendar && (
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  title={state.language === "KH" ? "លុបទិន្នន័យ" : "Delete log"}
                                  onClick={() => {
                                    dispatch({ type: "DELETE_QR_LOG", id: log.id });
                                    onNotify(
                                      state.language === "KH"
                                        ? "បានលុបទិន្នន័យស្កេន"
                                        : "Deleted scan record"
                                    );
                                  }}
                                  className="p-1.5 rounded-lg bg-[#FEE8E6] text-[#C53030] hover:bg-[#fbd5d1] inline-flex items-center justify-center cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })
                  )}
                </tbody>
              </table>
            </div>
          ) : (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#F5F7FB] border-b border-[#E2E8F0] text-slate-500 font-semibold">
                <th className="py-3 px-4">{t.users.fullName}</th>
                <th className="py-3 px-4">{t.common.department}</th>
                <th className="py-3 px-4">
                  {state.language === "KH" ? "ម៉ោងចូល (Time In)" : "Time In"}
                </th>
                <th className="py-3 px-4">
                  {state.language === "KH" ? "ម៉ោងចេញ (Time Out)" : "Time Out"}
                </th>
                <th className="py-3 px-4">
                  {state.language === "KH" ? "ទីតាំង (Location)" : "Location"}
                </th>
                <th className="py-3 px-4">{t.common.status}</th>
                {canEditCalendar && (
                  <th className="py-3 px-4 text-right">Override Status</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleAttendanceUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={canEditCalendar ? 7 : 6}
                    className="py-8 text-center text-slate-400 text-xs"
                  >
                    No employees yet.
                  </td>
                </tr>
              ) : (
                visibleAttendanceUsers.map((u) => {
                  const userLogs = (state.qrLogs || []).filter(
                    (l) =>
                      l.userId === u.id &&
                      (!matrixDate || l.deviceDate === matrixDate)
                  );
                  const lastIn = userLogs.find((l) => l.action === "Check-In");
                  const lastOut = userLogs.find(
                    (l) => l.action === "Check-Out"
                  );
                  const latestLog = userLogs[0];
                  const effectiveStatus: DayStatus = matrixDate
                    ? latestLog?.attendanceStatus || "Absent"
                    : u.todayAttendance;

                  const statusLabel =
                    effectiveStatus === "Present"
                      ? t.common.present
                      : effectiveStatus === "Late"
                      ? t.common.late
                      : effectiveStatus === "Absent"
                      ? t.common.absent
                      : effectiveStatus === "Leave"
                      ? t.common.leave
                      : t.common.holiday;

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          {u.avatarUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={u.avatarUrl}
                              alt={u.name}
                              className="w-8 h-8 rounded-full object-cover border border-[#E2E8F0] shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-[#0C2D6B] text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                              {u.initials}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-[#0C2D6B]">{u.name}</p>
                            <p className="text-[10px] text-slate-400">
                              {u.role}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {u.department}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-[#22543D]">
                        {lastIn
                          ? `${lastIn.deviceDate} ${lastIn.deviceTime}`
                          : "-"}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-700">
                        {lastOut
                          ? `${lastOut.deviceDate} ${lastOut.deviceTime}`
                          : "-"}
                      </td>
                      <td className="py-3 px-4 text-[11px] text-slate-600">
                        {latestLog?.deviceLat !== undefined &&
                        latestLog?.deviceLng !== undefined ? (
                          <div>
                            <p className="font-mono font-semibold text-[#0C2D6B]">
                              📍 {latestLog.deviceLat.toFixed(4)},{" "}
                              {latestLog.deviceLng.toFixed(4)}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {latestLog.distanceKm !== undefined
                                ? `${latestLog.distanceKm} km · `
                                : ""}
                              {latestLog.deviceInfo}
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-400">
                            {state.geofence.officeName}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            effectiveStatus === "Present" ||
                            effectiveStatus === "Holiday"
                              ? "bg-[#E8F5E9] text-[#22543D]"
                              : effectiveStatus === "Late" ||
                                effectiveStatus === "Leave"
                              ? "bg-[#FFF8E7] text-[#B7791F]"
                              : "bg-[#FEE8E6] text-[#C53030]"
                          }`}
                        >
                          {statusLabel}
                        </span>
                      </td>
                      {canEditCalendar && (
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <select
                              value={u.todayAttendance}
                              onChange={(e) => {
                                dispatch({
                                  type: "SET_USER_ATTENDANCE",
                                  id: u.id,
                                  status: e.target.value as DayStatus,
                                });
                                onNotify(
                                  `${u.name} attendance set to ${e.target.value}`
                                );
                              }}
                              className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 font-semibold"
                            >
                              <option value="Present">{t.common.present}</option>
                              <option value="Late">{t.common.late}</option>
                              <option value="Absent">{t.common.absent}</option>
                              <option value="Leave">{t.common.leave}</option>
                              <option value="Holiday">{t.common.holiday}</option>
                            </select>
                            {userLogs.length > 0 && (
                              <button
                                type="button"
                                title={state.language === "KH" ? "លុបទិន្នន័យវត្តមាន" : "Delete attendance logs"}
                                onClick={() => {
                                  dispatch({
                                    type: "DELETE_USER_QR_LOGS",
                                    userId: u.id,
                                    date: matrixDate || undefined,
                                  });
                                  onNotify(
                                    state.language === "KH"
                                      ? `បានលុបវត្តមានរបស់ ${u.name}`
                                      : `Cleared attendance for ${u.name}`
                                  );
                                }}
                                className="p-1.5 rounded-lg bg-[#FEE8E6] text-[#C53030] hover:bg-[#fbd5d1] inline-flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
          )}
        </div>
      )}

      {/* Work & Day Off Calendar */}
      {subTab === "calendar" && (
        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-xs space-y-5">
          {!calUser ? (
            <p className="text-xs text-slate-400 text-center py-6">
              No employee selected or created yet.
            </p>
          ) : (
            (() => {
              const pad = (n: number) => String(n).padStart(2, "0");
              const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
              const firstDow = new Date(calYear, calMonth, 1).getDay();
              const userRole = state.roles.find(
                (r) => r.id === (calUser.roleId || "ROLE-USER")
              );
              const roleOffWeekdays = userRole?.defaultDayOffWeekdays || [0];
              const monthNames = [
                "January", "February", "March", "April", "May", "June",
                "July", "August", "September", "October", "November", "December",
              ];
              const weekHeaders = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

              const holidayDateKeys = new Set(
                state.holidays
                  .map((h) => {
                    const raw = (h.date || "").trim();
                    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
                    const parsed = new Date(raw);
                    if (Number.isNaN(parsed.getTime())) return null;
                    return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`;
                  })
                  .filter((v): v is string => Boolean(v))
              );

              let workingCount = 0;
              let dayOffCount = 0;

              const dayCells = Array.from({ length: daysInMonth }, (_, i) => {
                const day = i + 1;
                const dateKey = `${calYear}-${pad(calMonth + 1)}-${pad(day)}`;
                const dow = new Date(calYear, calMonth, day).getDay();
                const explicit = calUser.calendarDays?.[dateKey];
                const isHoliday = holidayDateKeys.has(dateKey);
                const dayType: "Working" | "DayOff" =
                  explicit ||
                  (isHoliday || roleOffWeekdays.includes(dow)
                    ? "DayOff"
                    : "Working");
                if (dayType === "DayOff") dayOffCount++;
                else workingCount++;
                return { day, dateKey, dayType };
              });

              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-[#0C2D6B]">
                        {calUser.name} — {monthNames[calMonth]} {calYear}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {isKh
                          ? `តួនាទី៖ ${userRole?.name || calUser.role} · ចុចលើថ្ងៃដើម្បីប្តូរ ថ្ងៃធ្វើការ / ថ្ងៃឈប់`
                          : `Role: ${userRole?.name || calUser.role} · ${canEditCalendar ? "Click any day to toggle Working / Day Off" : "Your assigned Working & Day Off schedule"}`}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {canEditCalendar && (
                        <select
                          value={effectiveCalUserId}
                          onChange={(e) => setCalUserId(e.target.value)}
                          className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 font-bold text-[#0C2D6B]"
                        >
                          {state.users.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name}
                            </option>
                          ))}
                        </select>
                      )}
                      <select
                        value={calMonth}
                        onChange={(e) => setCalMonth(parseInt(e.target.value, 10))}
                        className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 font-semibold"
                      >
                        {monthNames.map((m, idx) => (
                          <option key={m} value={idx}>
                            {m}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        value={calYear}
                        onChange={(e) => setCalYear(parseInt(e.target.value, 10) || 2026)}
                        className="w-20 bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-2.5 py-2 font-mono font-bold"
                      />
                      {canEditCalendar && (
                        <button
                          type="button"
                          onClick={() => {
                            dispatch({
                              type: "APPLY_ROLE_DAY_OFF",
                              userId: calUser.id,
                              year: calYear,
                              monthIndex: calMonth,
                            });
                            onNotify(
                              `Applied ${userRole?.name || "Role"} Day-Off schedule to ${calUser.name}`
                            );
                          }}
                          className="px-3.5 py-2 rounded-xl bg-[#0C2D6B] text-white font-semibold cursor-pointer"
                        >
                          Apply Role Day-Off
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Summary Pills */}
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="px-3 py-1 rounded-full bg-[#E8F5E9] text-[#22543D] font-bold">
                      {isKh ? `ថ្ងៃធ្វើការ៖ ${workingCount}` : `Working Days: ${workingCount}`}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[#FEE8E6] text-[#C53030] font-bold">
                      {isKh ? `ថ្ងៃឈប់សម្រាក៖ ${dayOffCount}` : `Day Off (Red): ${dayOffCount}`}
                    </span>
                  </div>

                  {/* Calendar Grid */}
                  <div className="grid grid-cols-7 gap-2 text-center">
                    {weekHeaders.map((w) => (
                      <div
                        key={w}
                        className="text-[11px] font-bold text-slate-400 pb-1"
                      >
                        {w}
                      </div>
                    ))}
                    {Array.from({ length: firstDow }).map((_, idx) => (
                      <div key={`blank-${idx}`} className="h-14" />
                    ))}
                    {dayCells.map((c) => {
                      const isOff = c.dayType === "DayOff";
                      return (
                        <button
                          key={c.dateKey}
                          type="button"
                          disabled={!canEditCalendar}
                          onClick={() => {
                            if (!canEditCalendar) return;
                            const nextType = isOff ? "Working" : "DayOff";
                            dispatch({
                              type: "SET_USER_CALENDAR_DAY",
                              userId: calUser.id,
                              dateKey: c.dateKey,
                              dayType: nextType,
                            });
                            onNotify(
                              `${calUser.name} · Dec ${c.day} set to ${nextType}`
                            );
                          }}
                          className={`h-14 rounded-xl border p-1.5 flex flex-col items-center justify-center gap-0.5 transition ${
                            canEditCalendar ? "cursor-pointer hover:scale-[1.02]" : "cursor-default"
                          } ${
                            isOff
                              ? "bg-[#FEE8E6] border-rose-300 text-[#C53030]"
                              : "bg-[#E8F5E9] border-emerald-200 text-[#22543D]"
                          }`}
                        >
                          <span className="text-xs font-extrabold">{c.day}</span>
                          <span className="text-[10px] font-semibold">
                            {isOff
                              ? isKh
                                ? "ថ្ងៃឈប់"
                                : "Day Off"
                              : isKh
                              ? "ធ្វើការ"
                              : "Working"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              );
            })()
          )}
        </div>
      )}

      {/* Late Requests Queue */}
      {subTab === "late" && (
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-xs space-y-4">
          {/* Create Late Request Form */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 text-xs pb-3 border-b border-slate-100">
            <select
              value={effectiveLateUserId}
              onChange={(e) => setLateUserId(e.target.value)}
              className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 font-semibold"
            >
              {state.users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={lateDate}
              onChange={(e) => setLateDate(e.target.value)}
              className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
            />
            <input
              type="time"
              value={lateTime}
              onChange={(e) => setLateTime(e.target.value)}
              className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
            />
            <input
              type="text"
              placeholder="Reason..."
              value={lateReason}
              onChange={(e) => setLateReason(e.target.value)}
              className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
            />
            <button
              type="button"
              onClick={() => {
                if (!effectiveLateUserId) {
                  onNotify("Create an employee first", "error");
                  return;
                }
                const emp = state.users.find((u) => u.id === effectiveLateUserId);
                dispatch({
                  type: "ADD_LATE_REQUEST",
                  request: {
                    userId: effectiveLateUserId,
                    employeeName: emp?.name || "Employee",
                    date: lateDate,
                    expectedTime: lateTime,
                    reason: lateReason.trim() || "Late arrival",
                  },
                });
                setLateReason("");
                onNotify("Late request created");
              }}
              className="px-4 py-2 rounded-xl bg-[#0C2D6B] text-white font-semibold cursor-pointer"
            >
              + {t.common.add}
            </button>
          </div>

          {visibleLateRequests.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-4">
              No late requests yet.
            </p>
          ) : (
            <>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ type: "DELETE_ALL_LATE_REQUESTS" });
                    onNotify(
                      state.language === "KH"
                        ? "បានលុបសំណើមកយឺតទាំងអស់"
                        : "Cleared all late requests"
                    );
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#FEE8E6] text-[#C53030] hover:bg-[#fbd5d1] font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {state.language === "KH" ? "លុបទាំងអស់" : "Delete All"}
                </button>
              </div>
              {visibleLateRequests.map((lr) => (
            <div
              key={lr.id}
              className="flex flex-wrap items-center justify-between gap-3 bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-4 py-3 text-xs"
            >
              <div>
                <p className="font-bold text-[#0C2D6B]">
                  {lr.id} · {lr.employeeName} ({lr.date} @ {lr.expectedTime})
                </p>
                <p className="text-slate-600 mt-0.5">{lr.reason}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="Admin note..."
                  value={noteById[lr.id] ?? lr.adminNote ?? ""}
                  onChange={(e) =>
                    setNoteById((p) => ({ ...p, [lr.id]: e.target.value }))
                  }
                  className="bg-white border border-[#E2E8F0] rounded-lg px-2.5 py-1 text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    dispatch({
                      type: "UPDATE_LATE_REQUEST",
                      id: lr.id,
                      status: "Approved",
                      adminNote: noteById[lr.id],
                    });
                    onNotify(`Approved late request ${lr.id}`);
                  }}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                    lr.status === "Approved"
                      ? "bg-[#22543D] text-white"
                      : "bg-[#E8F5E9] text-[#22543D]"
                  }`}
                >
                  {t.common.approve}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    dispatch({
                      type: "UPDATE_LATE_REQUEST",
                      id: lr.id,
                      status: "Rejected",
                      adminNote: noteById[lr.id],
                    });
                    onNotify(`Rejected late request ${lr.id}`);
                  }}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                    lr.status === "Rejected"
                      ? "bg-[#C53030] text-white"
                      : "bg-[#FEE8E6] text-[#C53030]"
                  }`}
                >
                  {t.common.reject}
                </button>
                <button
                  type="button"
                  title={state.language === "KH" ? "លុប" : "Delete"}
                  onClick={() => {
                    dispatch({
                      type: "DELETE_LATE_REQUEST",
                      id: lr.id,
                    });
                    onNotify(
                      state.language === "KH"
                        ? `បានលុបសំណើ ${lr.id}`
                        : `Deleted late request ${lr.id}`
                    );
                  }}
                  className="p-1.5 rounded-lg bg-[#FEE8E6] text-[#C53030] hover:bg-[#fbd5d1] inline-flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
            </>
          )}
        </div>
      )}

      {/* Geofence Settings */}
      {subTab === "geofence" && (
        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-xs space-y-4 max-w-2xl">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#0C2D6B]" />
            <h3 className="text-sm font-bold text-[#0C2D6B]">
              {t.attendance.geofenceTab}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-slate-600">Head Office Name</span>
              <input
                type="text"
                value={officeName}
                onChange={(e) => setOfficeName(e.target.value)}
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-600">
                Allowed Clock-In Radius (km)
              </span>
              <input
                type="number"
                step="0.05"
                value={radiusKm}
                onChange={(e) => setRadiusKm(parseFloat(e.target.value) || 0.2)}
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-600">Latitude</span>
              <input
                type="number"
                step="0.0001"
                value={latitude}
                onChange={(e) => setLatitude(parseFloat(e.target.value) || 0)}
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-600">Longitude</span>
              <input
                type="number"
                step="0.0001"
                value={longitude}
                onChange={(e) => setLongitude(parseFloat(e.target.value) || 0)}
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 font-mono"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                dispatch({
                  type: "SAVE_GEOFENCE",
                  geofence: { officeName, latitude, longitude, radiusKm },
                });
                onNotify("Geofence settings saved");
              }}
              className="px-4 py-2 rounded-xl bg-[#0C2D6B] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> {t.attendance.saveGeofence}
            </button>
            <button
              type="button"
              onClick={allowDeviceLocation}
              className="px-4 py-2 rounded-xl bg-[#EBF2FF] text-[#1E50A2] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" /> Allow Device Location (GPS)
            </button>
          </div>
          {deviceGpsNote && (
            <p className="text-xs font-medium text-[#1E50A2]">{deviceGpsNote}</p>
          )}
        </div>
      )}

      {/* Holiday Calendar */}
      {subTab === "holidays" && (
        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-xs space-y-4">
          <div className="flex flex-wrap gap-2 text-xs">
            <input
              type="text"
              value={holDate}
              onChange={(e) => setHolDate(e.target.value)}
              className="w-36 bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
            />
            <input
              type="text"
              placeholder="Holiday name..."
              value={holName}
              onChange={(e) => setHolName(e.target.value)}
              className="flex-1 min-w-[180px] bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
            />
            <select
              value={holType}
              onChange={(e) =>
                setHolType(
                  e.target.value as "Public Holiday" | "Company Holiday"
                )
              }
              className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
            >
              <option>Public Holiday</option>
              <option>Company Holiday</option>
            </select>
            <button
              type="button"
              onClick={() => {
                if (!holName.trim()) return;
                dispatch({
                  type: "ADD_HOLIDAY",
                  holiday: { date: holDate, name: holName.trim(), type: holType },
                });
                setHolName("");
                onNotify("Holiday added");
              }}
              className="px-4 py-2 rounded-xl bg-[#0C2D6B] text-white font-semibold cursor-pointer"
            >
              {t.attendance.addHoliday}
            </button>
          </div>

          <div className="space-y-2">
            {state.holidays.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-4 py-3 text-xs"
              >
                <div>
                  <span className="font-bold text-[#0C2D6B]">{h.date}</span> —{" "}
                  <span className="font-semibold">{h.name}</span>{" "}
                  <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] bg-[#E8F5E9] text-[#22543D] font-semibold">
                    {h.type}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteHolidayId(h.id)}
                  className="p-1.5 text-slate-400 hover:text-[#C53030] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteHolidayId}
        title="Delete Holiday"
        message="Remove this holiday from the company calendar?"
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          if (deleteHolidayId) {
            dispatch({ type: "DELETE_HOLIDAY", id: deleteHolidayId });
            onNotify("Holiday deleted");
          }
          setDeleteHolidayId(null);
        }}
        onCancel={() => setDeleteHolidayId(null)}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. LEAVE REQUESTS & QUOTAS                                                 */
/* -------------------------------------------------------------------------- */
export function LeaveSection({
  onNotify,
}: {
  onNotify: (msg: string, variant?: "success" | "error") => void;
}) {
  const { state, dispatch } = useHRStore();
  const t = getT(state.language);
  const isKh = state.language === "KH";

  const [subTab, setSubTab] = useState<"queue" | "quotas">("queue");
  const [statusFilter, setStatusFilter] = useState<
    "All" | "Pending" | "Approved" | "Rejected"
  >("All");
  const [commentById, setCommentById] = useState<Record<string, string>>({});
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [quotaDraft, setQuotaDraft] = useState<EmployeeUser["leaveQuotas"] | null>(
    null
  );
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [editingLeaveId, setEditingLeaveId] = useState<string | null>(null);
  const [leaveForm, setLeaveForm] = useState<{
    userId: string;
    type: "Annual" | "Special" | "Sick" | "Unpaid";
    dateRange: string;
    days: number;
    reason: string;
  }>({
    userId: state.users[0]?.id || "",
    type: "Annual",
    dateRange: "Dec 28 - Dec 29",
    days: 1,
    reason: "",
  });
  const [deleteLeaveId, setDeleteLeaveId] = useState<string | null>(null);
  const [confirmDeleteAllLeaves, setConfirmDeleteAllLeaves] = useState(false);

  const filteredRequests = state.leaveRequests.filter(
    (r) => statusFilter === "All" || r.status === statusFilter
  );

  const openCreateLeave = () => {
    setEditingLeaveId(null);
    setLeaveForm({
      userId: state.users[0]?.id || "",
      type: "Annual",
      dateRange: "Dec 28 - Dec 29",
      days: 1,
      reason: "",
    });
    setShowLeaveModal(true);
  };

  const openEditLeave = (r: (typeof state.leaveRequests)[number]) => {
    setEditingLeaveId(r.id);
    setLeaveForm({
      userId: r.userId,
      type: r.type,
      dateRange: r.dateRange,
      days: r.days,
      reason: r.reason,
    });
    setShowLeaveModal(true);
  };

  const saveLeaveForm = () => {
    const emp = state.users.find((u) => u.id === leaveForm.userId);
    if (!emp || !leaveForm.reason.trim()) {
      onNotify(
        isKh ? "សូមជ្រើសរើសបុគ្គលិក និងបញ្ចូលមូលហេតុ" : "Select an employee and enter a reason",
        "error"
      );
      return;
    }
    if (editingLeaveId) {
      dispatch({
        type: "UPDATE_LEAVE_REQUEST",
        id: editingLeaveId,
        patch: {
          userId: emp.id,
          employeeName: emp.name,
          type: leaveForm.type,
          dateRange: leaveForm.dateRange.trim() || "1 day",
          days: Math.max(1, leaveForm.days),
          reason: leaveForm.reason.trim(),
        },
      });
      onNotify(isKh ? "បានកែសម្រួលសំណើឈប់សម្រាក" : "Leave request updated");
    } else {
      dispatch({
        type: "ADD_LEAVE_REQUEST",
        leave: {
          userId: emp.id,
          employeeName: emp.name,
          type: leaveForm.type,
          dateRange: leaveForm.dateRange.trim() || "1 day",
          days: Math.max(1, leaveForm.days),
          reason: leaveForm.reason.trim(),
        },
      });
      onNotify(isKh ? "បានបង្កើតសំណើឈប់សម្រាក" : "Leave request created");
    }
    setShowLeaveModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs">
        <h2 className="text-sm font-bold text-[#0C2D6B]">{t.leave.title}</h2>
        <div className="flex gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setSubTab("queue")}
            className={`px-3.5 py-2 rounded-xl font-semibold cursor-pointer ${
              subTab === "queue"
                ? "bg-[#0C2D6B] text-white"
                : "bg-[#F5F7FB] text-slate-600"
            }`}
          >
            {t.leave.queueTab} ({state.leaveRequests.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("quotas")}
            className={`px-3.5 py-2 rounded-xl font-semibold cursor-pointer ${
              subTab === "quotas"
                ? "bg-[#0C2D6B] text-white"
                : "bg-[#F5F7FB] text-slate-600"
            }`}
          >
            {t.leave.quotasTab}
          </button>
        </div>
      </div>

      {subTab === "queue" ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {(["All", "Pending", "Approved", "Rejected"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer ${
                    statusFilter === f
                      ? "bg-[#0C2D6B] text-white"
                      : "bg-[#F5F7FB] text-slate-600"
                  }`}
                >
                  {f === "All"
                    ? t.common.all
                    : f === "Pending"
                    ? t.common.pending
                    : f === "Approved"
                    ? t.common.approved
                    : t.common.rejected}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openCreateLeave}
                className="px-3 py-1.5 rounded-xl bg-[#0C2D6B] hover:bg-[#1E50A2] text-white font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {isKh ? "បង្កើតសំណើ" : "Create Leave"}
              </button>
              {state.leaveRequests.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAllLeaves(true)}
                  className="px-3 py-1.5 rounded-xl bg-[#FEE8E6] text-[#C53030] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {isKh ? "លុបទាំងអស់" : "Delete All"}
                </button>
              )}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#F5F7FB] border-b border-[#E2E8F0] text-slate-500 font-semibold">
                  <th className="py-3 px-4">{t.users.fullName}</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Dates</th>
                  <th className="py-3 px-4">Days</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">{t.common.status}</th>
                  <th className="py-3 px-4 text-right">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRequests.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-4 font-bold text-[#0C2D6B]">
                      {r.employeeName}
                    </td>
                    <td className="py-3 px-4 font-medium">{r.type}</td>
                    <td className="py-3 px-4 text-slate-600">{r.dateRange}</td>
                    <td className="py-3 px-4 font-bold">{r.days}d</td>
                    <td className="py-3 px-4 text-slate-600">{r.reason}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          r.status === "Approved"
                            ? "bg-[#E8F5E9] text-[#22543D]"
                            : r.status === "Rejected"
                            ? "bg-[#FEE8E6] text-[#C53030]"
                            : "bg-[#FFF8E7] text-[#B7791F]"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <input
                          type="text"
                          placeholder="Comment..."
                          value={commentById[r.id] ?? r.adminComment ?? ""}
                          onChange={(e) =>
                            setCommentById((p) => ({
                              ...p,
                              [r.id]: e.target.value,
                            }))
                          }
                          className="w-24 bg-[#F5F7FB] border border-[#E2E8F0] rounded-lg px-2 py-1 text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            dispatch({
                              type: "UPDATE_LEAVE_STATUS",
                              id: r.id,
                              status: "Approved",
                              adminComment: commentById[r.id],
                            });
                            onNotify(`Approved ${r.id} & updated balance`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#E8F5E9] text-[#22543D] font-semibold cursor-pointer"
                        >
                          {t.common.approve}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            dispatch({
                              type: "UPDATE_LEAVE_STATUS",
                              id: r.id,
                              status: "Rejected",
                              adminComment: commentById[r.id],
                            });
                            onNotify(`Rejected ${r.id}`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#FEE8E6] text-[#C53030] font-semibold cursor-pointer"
                        >
                          {t.common.reject}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditLeave(r)}
                          title={t.common.edit}
                          className="p-1.5 rounded-lg hover:bg-[#EBF2FF] text-[#1E50A2] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteLeaveId(r.id)}
                          title={t.common.delete}
                          className="p-1.5 rounded-lg hover:bg-[#FEE8E6] text-[#C53030] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#F5F7FB] border-b border-[#E2E8F0] text-slate-500 font-semibold">
                <th className="py-3 px-4">{t.users.fullName}</th>
                <th className="py-3 px-4">{t.leave.annual} (Left / Total)</th>
                <th className="py-3 px-4">{t.leave.special} (Used / Total)</th>
                <th className="py-3 px-4">{t.leave.unpaid} (Used / Total)</th>
                <th className="py-3 px-4">{t.leave.sick}</th>
                <th className="py-3 px-4 text-right">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.users.map((u) => {
                const isEditing = editingUserId === u.id && quotaDraft;
                return (
                  <tr key={u.id}>
                    <td className="py-3 px-4 font-bold text-[#0C2D6B]">
                      {u.name}
                    </td>
                    <td className="py-3 px-4">
                      {isEditing ? (
                        <input
                          type="number"
                          value={quotaDraft.annualTotal}
                          onChange={(e) =>
                            setQuotaDraft({
                              ...quotaDraft,
                              annualTotal: parseInt(e.target.value, 10) || 0,
                            })
                          }
                          className="w-16 bg-[#F5F7FB] border border-[#E2E8F0] rounded px-2 py-1"
                        />
                      ) : (
                        <span>
                          <b>
                            {Math.max(
                              0,
                              u.leaveQuotas.annualTotal - u.leaveQuotas.annualUsed
                            )}
                          </b>{" "}
                          / {u.leaveQuotas.annualTotal} days
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {isEditing ? (
                        <input
                          type="number"
                          value={quotaDraft.specialTotal}
                          onChange={(e) =>
                            setQuotaDraft({
                              ...quotaDraft,
                              specialTotal: parseInt(e.target.value, 10) || 0,
                            })
                          }
                          className="w-16 bg-[#F5F7FB] border border-[#E2E8F0] rounded px-2 py-1"
                        />
                      ) : (
                        <span>
                          {u.leaveQuotas.specialUsed} / {u.leaveQuotas.specialTotal}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {isEditing ? (
                        <input
                          type="number"
                          value={quotaDraft.unpaidTotal}
                          onChange={(e) =>
                            setQuotaDraft({
                              ...quotaDraft,
                              unpaidTotal: parseInt(e.target.value, 10) || 0,
                            })
                          }
                          className="w-16 bg-[#F5F7FB] border border-[#E2E8F0] rounded px-2 py-1"
                        />
                      ) : (
                        <span>
                          {u.leaveQuotas.unpaidUsed} / {u.leaveQuotas.unpaidTotal}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {isEditing ? (
                        <input
                          type="number"
                          value={quotaDraft.sickDays}
                          onChange={(e) =>
                            setQuotaDraft({
                              ...quotaDraft,
                              sickDays: parseInt(e.target.value, 10) || 0,
                            })
                          }
                          className="w-16 bg-[#F5F7FB] border border-[#E2E8F0] rounded px-2 py-1"
                        />
                      ) : (
                        <span>{u.leaveQuotas.sickDays} days</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {isEditing ? (
                        <button
                          type="button"
                          onClick={() => {
                            dispatch({
                              type: "UPDATE_LEAVE_QUOTAS",
                              userId: u.id,
                              quotas: quotaDraft,
                            });
                            setEditingUserId(null);
                            setQuotaDraft(null);
                            onNotify(`Saved leave quotas for ${u.name}`);
                          }}
                          className="px-3 py-1 rounded-lg bg-[#0C2D6B] text-white font-semibold cursor-pointer"
                        >
                          {t.common.save}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingUserId(u.id);
                            setQuotaDraft({ ...u.leaveQuotas });
                          }}
                          className="px-3 py-1 rounded-lg bg-[#EBF2FF] text-[#1E50A2] font-semibold cursor-pointer"
                        >
                          {t.common.edit}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showLeaveModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl border border-[#E2E8F0] animate-modal-in">
            <h3 className="text-sm font-bold text-[#0C2D6B]">
              {editingLeaveId
                ? isKh
                  ? "កែសម្រួលសំណើឈប់សម្រាក"
                  : "Edit Leave Request"
                : isKh
                ? "បង្កើតសំណើឈប់សម្រាក"
                : "Create Leave Request"}
            </h3>
            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-600">
                  {t.users.fullName}
                </span>
                <select
                  value={leaveForm.userId}
                  onChange={(e) =>
                    setLeaveForm({ ...leaveForm, userId: e.target.value })
                  }
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                >
                  {state.users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-600">
                    {isKh ? "ប្រភេទ" : "Type"}
                  </span>
                  <select
                    value={leaveForm.type}
                    onChange={(e) =>
                      setLeaveForm({
                        ...leaveForm,
                        type: e.target.value as
                          | "Annual"
                          | "Special"
                          | "Sick"
                          | "Unpaid",
                      })
                    }
                    className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                  >
                    <option value="Annual">Annual</option>
                    <option value="Special">Special</option>
                    <option value="Sick">Sick</option>
                    <option value="Unpaid">Unpaid</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-600">
                    {isKh ? "ចំនួនថ្ងៃ" : "Days"}
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={leaveForm.days}
                    onChange={(e) =>
                      setLeaveForm({
                        ...leaveForm,
                        days: parseInt(e.target.value, 10) || 1,
                      })
                    }
                    className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-600">
                  {isKh ? "កាលបរិច្ឆេទ" : "Date Range"}
                </span>
                <input
                  type="text"
                  value={leaveForm.dateRange}
                  onChange={(e) =>
                    setLeaveForm({ ...leaveForm, dateRange: e.target.value })
                  }
                  placeholder="Dec 28 - Dec 29"
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-600">
                  {isKh ? "មូលហេតុ" : "Reason"}
                </span>
                <textarea
                  rows={2}
                  value={leaveForm.reason}
                  onChange={(e) =>
                    setLeaveForm({ ...leaveForm, reason: e.target.value })
                  }
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 resize-none"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2 text-xs">
              <button
                type="button"
                onClick={() => setShowLeaveModal(false)}
                className="px-4 py-2 rounded-xl border border-[#E2E8F0] font-semibold cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={saveLeaveForm}
                className="px-4 py-2 rounded-xl bg-[#0C2D6B] text-white font-semibold cursor-pointer"
              >
                {t.common.save}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteLeaveId}
        title={isKh ? "លុបសំណើឈប់សម្រាក" : "Delete Leave Request"}
        message={
          isKh
            ? `តើអ្នកពិតជាចង់លុបសំណើ ${deleteLeaveId} មែនទេ?`
            : `Delete leave request ${deleteLeaveId}?`
        }
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          if (deleteLeaveId) {
            dispatch({ type: "DELETE_LEAVE_REQUEST", id: deleteLeaveId });
            onNotify(isKh ? "បានលុបសំណើឈប់សម្រាក" : "Leave request deleted");
          }
          setDeleteLeaveId(null);
        }}
        onCancel={() => setDeleteLeaveId(null)}
      />

      <ConfirmModal
        open={confirmDeleteAllLeaves}
        title={isKh ? "លុបសំណើឈប់សម្រាកទាំងអស់" : "Delete All Leave Requests"}
        message={
          isKh
            ? `តើអ្នកពិតជាចង់លុបសំណើឈប់សម្រាកទាំង ${state.leaveRequests.length} មែនទេ?`
            : `Permanently delete all ${state.leaveRequests.length} leave requests?`
        }
        confirmLabel={isKh ? "លុបទាំងអស់" : "Delete All"}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          dispatch({ type: "DELETE_ALL_LEAVE_REQUESTS" });
          setConfirmDeleteAllLeaves(false);
          onNotify(
            isKh ? "បានលុបសំណើឈប់សម្រាកទាំងអស់" : "All leave requests deleted"
          );
        }}
        onCancel={() => setConfirmDeleteAllLeaves(false)}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. HELP DESK QUEUE (IT Support Controller)                                 */
/* -------------------------------------------------------------------------- */
export function HelpDeskSection({
  onNotify,
  initialSearch = "",
}: {
  onNotify: (msg: string, variant?: "success" | "error") => void;
  initialSearch?: string;
}) {
  const { state, dispatch } = useHRStore();
  const t = getT(state.language);

  const [filter, setFilter] = useState<"All" | TicketStatus>("All");
  const [search, setSearch] = useState(initialSearch);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replyImageUrl, setReplyImageUrl] = useState<string | undefined>(undefined);
  const [replyVoiceUrl, setReplyVoiceUrl] = useState<string | undefined>(undefined);
  const [editingReplyId, setEditingReplyId] = useState<string | null>(null);
  const [editingReplyText, setEditingReplyText] = useState("");
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [deleteTicketId, setDeleteTicketId] = useState<string | null>(null);

  const handleReplyImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setReplyImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleReplyAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setReplyVoiceUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleVoiceRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      onNotify(
        "Live mic requires localhost or HTTPS. Use the Audio File button next to Mic!",
        "error"
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            setReplyVoiceUrl(reader.result);
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      onNotify(
        "Microphone blocked. Use the Audio File button or open http://localhost:3000",
        "error"
      );
    }
  };

  // Create Ticket Form
  const [newTitle, setNewTitle] = useState("");
  const [requesterId, setRequesterId] = useState("");
  const [issueType, setIssueType] = useState("Computer / hardware");
  const [priority, setPriority] = useState<TicketPriority>("Medium");

  const effectiveRequesterId = state.users.some((u) => u.id === requesterId)
    ? requesterId
    : state.users[0]?.id || "";

  const selectedTicket: HelpDeskTicket | undefined = state.tickets.find(
    (tk) => tk.id === selectedTicketId
  );

  const filtered = state.tickets.filter((tk) => {
    const okF = filter === "All" || tk.status === filter;
    const q = search.trim().toLowerCase();
    const okQ =
      !q ||
      tk.id.toLowerCase().includes(q) ||
      tk.title.toLowerCase().includes(q) ||
      tk.requesterName.toLowerCase().includes(q);
    return okF && okQ;
  });

  return (
    <div className="space-y-5">
      {/* Create Ticket on behalf of user */}
      <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-xs space-y-3">
        <h2 className="text-sm font-bold text-[#0C2D6B]">{t.helpdesk.title}</h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 text-xs">
          <input
            type="text"
            placeholder="Ticket title..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="md:col-span-2 bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3.5 py-2"
          />
          <select
            value={effectiveRequesterId}
            onChange={(e) => setRequesterId(e.target.value)}
            className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
          >
            {state.users.length === 0 ? (
              <option value="">No users yet</option>
            ) : (
              state.users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))
            )}
          </select>
          <select
            value={issueType}
            onChange={(e) => setIssueType(e.target.value)}
            className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
          >
            <option>Computer / hardware</option>
            <option>Network / VPN</option>
            <option>Software / License</option>
            <option>Account / Access</option>
          </select>
          <div className="flex gap-2">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TicketPriority)}
              className="flex-1 bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
              <option>Urgent</option>
            </select>
            <button
              type="button"
              onClick={() => {
                if (!newTitle.trim()) {
                  onNotify("Please enter a ticket title", "error");
                  return;
                }
                const reqUser = state.users.find(
                  (u) => u.id === effectiveRequesterId
                );
                dispatch({
                  type: "ADD_TICKET",
                  ticket: {
                    title: newTitle.trim(),
                    supportType: "IT Support",
                    issueType,
                    priority,
                    status: "Open",
                    requesterId: effectiveRequesterId || "ADMIN",
                    requesterName: reqUser?.name || "HR Admin",
                    assignedTo: state.users[0]?.name || "HR Admin",
                  },
                });
                setNewTitle("");
                onNotify("Ticket created & saved to database");
              }}
              className="px-4 py-2 rounded-xl bg-[#0C2D6B] text-white font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 inline mr-1" />
              {t.common.add}
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1.5 text-xs">
            {(["All", "Open", "In Progress", "Resolved"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer ${
                  filter === f
                    ? "bg-[#0C2D6B] text-white"
                    : "bg-[#F5F7FB] text-slate-600"
                }`}
              >
                {f === "All"
                  ? t.common.all
                  : f === "Open"
                  ? t.common.open
                  : f === "In Progress"
                  ? t.common.inProgress
                  : t.common.resolved}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={t.common.search}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#F5F7FB] border-b border-[#E2E8F0] text-slate-500 font-semibold">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Issue Type</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Requester</th>
                <th className="py-3 px-4">{t.common.status}</th>
                <th className="py-3 px-4 text-right">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-slate-400 text-xs"
                  >
                    No tickets found. Enter a ticket title above and click Add.
                  </td>
                </tr>
              ) : (
                filtered.map((tk) => (
                <tr
                  key={tk.id}
                  onClick={() => setSelectedTicketId(tk.id)}
                  className="hover:bg-[#F5F7FB]/80 cursor-pointer"
                >
                  <td className="py-3 px-4 font-mono font-bold text-[#0C2D6B]">
                    {tk.id}
                  </td>
                  <td className="py-3 px-4 font-semibold">{tk.title}</td>
                  <td className="py-3 px-4 text-slate-600">{tk.issueType}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                        tk.priority === "Urgent" || tk.priority === "High"
                          ? "bg-[#FEE8E6] text-[#C53030]"
                          : tk.priority === "Medium"
                          ? "bg-[#FFF8E7] text-[#B7791F]"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {tk.priority}
                    </span>
                  </td>
                  <td className="py-3 px-4">{tk.requesterName}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold ${
                        tk.status === "Open"
                          ? "bg-[#E8F5E9] text-[#22543D]"
                          : tk.status === "In Progress"
                          ? "bg-[#FFF8E7] text-[#B7791F]"
                          : "bg-[#EBF2FF] text-[#1E50A2]"
                      }`}
                    >
                      {tk.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTicketId(tk.id);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#EBF2FF] text-[#1E50A2] font-semibold cursor-pointer"
                      >
                        {t.common.edit}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTicketId(tk.id);
                        }}
                        className="p-1.5 rounded-lg hover:bg-[#FEE8E6] text-slate-400 hover:text-[#C53030] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ticket Detail Drawer */}
      {selectedTicket && (
        <div
          onClick={() => setSelectedTicketId(null)}
          className="fixed inset-0 bg-black/45 z-50 flex justify-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-[#E2E8F0] animate-drawer-in"
          >
            <div className="p-5 bg-[#0C2D6B] text-white flex items-center justify-between">
              <div>
                <span className="text-xs font-mono text-blue-200">
                  {selectedTicket.id} · {selectedTicket.requesterName}
                </span>
                <h4 className="text-sm font-bold">{selectedTicket.title}</h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicketId(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-[#E2E8F0] grid grid-cols-3 gap-2 text-xs bg-[#F5F7FB]">
              <label className="space-y-1">
                <span className="text-[10px] font-semibold text-slate-500">
                  {t.common.status}
                </span>
                <select
                  value={selectedTicket.status}
                  onChange={(e) => {
                    dispatch({
                      type: "UPDATE_TICKET",
                      id: selectedTicket.id,
                      patch: { status: e.target.value as TicketStatus },
                    });
                    onNotify(`${selectedTicket.id} status updated`);
                  }}
                  className="w-full bg-white border border-[#E2E8F0] rounded-lg px-2 py-1.5 font-semibold"
                >
                  <option>Open</option>
                  <option>In Progress</option>
                  <option>Resolved</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[10px] font-semibold text-slate-500">
                  Priority
                </span>
                <select
                  value={selectedTicket.priority}
                  onChange={(e) => {
                    dispatch({
                      type: "UPDATE_TICKET",
                      id: selectedTicket.id,
                      patch: { priority: e.target.value as TicketPriority },
                    });
                    onNotify(`${selectedTicket.id} priority updated`);
                  }}
                  className="w-full bg-white border border-[#E2E8F0] rounded-lg px-2 py-1.5 font-semibold"
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                  <option>Urgent</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[10px] font-semibold text-slate-500">
                  Technician
                </span>
                <select
                  value={selectedTicket.assignedTo}
                  onChange={(e) => {
                    dispatch({
                      type: "UPDATE_TICKET",
                      id: selectedTicket.id,
                      patch: { assignedTo: e.target.value },
                    });
                    onNotify(`Assigned ${selectedTicket.id}`);
                  }}
                  className="w-full bg-white border border-[#E2E8F0] rounded-lg px-2 py-1.5 font-semibold"
                >
                  <option>Unassigned</option>
                  {state.users.map((u) => (
                    <option key={u.id} value={u.name}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 uppercase">
                <MessageSquare className="w-3.5 h-3.5" /> Conversation Thread
              </div>
              {selectedTicket.replies.length === 0 ? (
                <p className="text-slate-400">No replies yet.</p>
              ) : (
                selectedTicket.replies.map((r) => (
                  <div
                    key={r.id}
                    className={`p-3 rounded-xl border ${
                      r.role === "Admin"
                        ? "bg-[#EBF2FF] border-blue-200 ml-6"
                        : "bg-[#F5F7FB] border-[#E2E8F0] mr-6"
                    }`}
                  >
                    <div className="flex justify-between items-center text-[10px] font-bold text-[#0C2D6B] mb-1">
                      <span>{r.author}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-500">{r.time}</span>
                        <button
                          type="button"
                          title="Edit message"
                          onClick={() => {
                            setEditingReplyId(r.id);
                            setEditingReplyText(r.message);
                          }}
                          className="p-0.5 text-slate-500 hover:text-[#1E50A2] cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          title="Delete message"
                          onClick={() => {
                            dispatch({
                              type: "DELETE_TICKET_REPLY",
                              id: selectedTicket.id,
                              replyId: r.id,
                            });
                            onNotify("Message deleted");
                          }}
                          className="p-0.5 text-slate-500 hover:text-[#C53030] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    {editingReplyId === r.id ? (
                      <div className="flex items-center gap-1.5 mt-1">
                        <input
                          type="text"
                          value={editingReplyText}
                          onChange={(e) => setEditingReplyText(e.target.value)}
                          className="flex-1 bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs !text-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!editingReplyText.trim()) return;
                            dispatch({
                              type: "UPDATE_TICKET_REPLY",
                              id: selectedTicket.id,
                              replyId: r.id,
                              message: editingReplyText.trim(),
                            });
                            setEditingReplyId(null);
                            onNotify("Message updated");
                          }}
                          className="px-2 py-1 rounded-lg bg-[#0C2D6B] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingReplyId(null)}
                          className="px-2 py-1 rounded-lg bg-slate-200 !text-slate-700 text-[11px] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      r.message && (
                        <p
                          className={
                            r.role === "Admin"
                              ? "!text-slate-900 font-medium"
                              : "text-slate-800"
                          }
                        >
                          {r.message}
                        </p>
                      )
                    )}
                    {r.imageUrl && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={r.imageUrl}
                        alt="Attachment"
                        onClick={() => setPreviewImageUrl(r.imageUrl!)}
                        title="Click to view full screen"
                        className="mt-2 max-h-52 rounded-lg border border-slate-200 object-cover cursor-pointer hover:opacity-90 transition"
                      />
                    )}
                    {r.voiceUrl && (
                      <audio
                        controls
                        src={r.voiceUrl}
                        className="mt-2 w-full h-9"
                      />
                    )}
                  </div>
                ))
              )}
            </div>

            {(replyImageUrl || replyVoiceUrl) && (
              <div className="px-4 pt-2 flex flex-wrap items-center gap-2 border-t border-slate-100">
                {replyImageUrl && (
                  <div className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={replyImageUrl}
                      alt="Preview"
                      className="w-14 h-14 rounded-lg object-cover border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => setReplyImageUrl(undefined)}
                      className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white rounded-full p-0.5 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
                {replyVoiceUrl && (
                  <div className="flex items-center gap-2 bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-2.5 py-1">
                    <audio controls src={replyVoiceUrl} className="h-8 w-44" />
                    <button
                      type="button"
                      onClick={() => setReplyVoiceUrl(undefined)}
                      className="text-rose-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="p-4 border-t border-[#E2E8F0] flex items-center gap-2">
              <label
                title="Attach Image"
                className="p-2 rounded-xl bg-[#F5F7FB] hover:bg-slate-200/70 border border-[#E2E8F0] text-slate-600 cursor-pointer shrink-0"
              >
                <ImagePlus className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleReplyImageUpload}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                title={isRecording ? "Stop Recording" : "Record Voice"}
                onClick={toggleVoiceRecording}
                className={`p-2 rounded-xl border cursor-pointer shrink-0 ${
                  isRecording
                    ? "bg-[#FEE8E6] border-rose-300 text-[#C53030] animate-pulse"
                    : "bg-[#F5F7FB] hover:bg-slate-200/70 border-[#E2E8F0] text-slate-600"
                }`}
              >
                {isRecording ? (
                  <Square className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>
              <label
                title="Upload Audio / Voice File"
                className="p-2 rounded-xl bg-[#F5F7FB] hover:bg-slate-200/70 border border-[#E2E8F0] text-slate-600 cursor-pointer shrink-0"
              >
                <FileAudio className="w-4 h-4" />
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleReplyAudioUpload}
                  className="hidden"
                />
              </label>
              <input
                type="text"
                placeholder={
                  isRecording
                    ? "Recording voice..."
                    : t.helpdesk.replyPlaceholder
                }
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="flex-1 min-w-0 bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!replyText.trim() && !replyImageUrl && !replyVoiceUrl)
                    return;
                  dispatch({
                    type: "ADD_TICKET_REPLY",
                    id: selectedTicket.id,
                    message: replyText.trim(),
                    imageUrl: replyImageUrl,
                    voiceUrl: replyVoiceUrl,
                  });
                  setReplyText("");
                  setReplyImageUrl(undefined);
                  setReplyVoiceUrl(undefined);
                  onNotify("Reply sent & notification pushed");
                }}
                className="px-4 py-2 rounded-xl bg-[#0C2D6B] hover:bg-[#1E50A2] text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer transition-colors"
              >
                <Send className="w-3.5 h-3.5" /> {t.helpdesk.sendReply}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTicketId}
        title="Delete Ticket"
        message={`Permanently delete ticket ${deleteTicketId}?`}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          if (deleteTicketId) {
            dispatch({ type: "DELETE_TICKET", id: deleteTicketId });
            if (selectedTicketId === deleteTicketId) setSelectedTicketId(null);
            onNotify(`Deleted ticket ${deleteTicketId}`);
          }
          setDeleteTicketId(null);
        }}
        onCancel={() => setDeleteTicketId(null)}
      />

      {previewImageUrl && (
        <div
          onClick={() => setPreviewImageUrl(null)}
          className="fixed inset-0 z-50 bg-black/85 flex flex-col items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-3 mb-3"
          >
            <a
              href={previewImageUrl}
              download={`hr-attachment-${Date.now()}.jpg`}
              className="px-4 py-2 rounded-xl bg-[#0C2D6B] text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" /> Save Image
            </a>
            <button
              type="button"
              onClick={() => setPreviewImageUrl(null)}
              className="px-4 py-2 rounded-xl bg-white/15 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <X className="w-4 h-4" /> Close
            </button>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewImageUrl}
            alt="Full screen preview"
            className="max-h-[82vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
