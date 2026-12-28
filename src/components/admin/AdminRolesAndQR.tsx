"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  KeyRound,
  Plus,
  Trash2,
  QrCode,
  CheckCircle2,
  Download,
  ScanLine,
  Edit3,
  X,
  MapPin,
  ShieldAlert,
  Printer,
} from "lucide-react";
import {
  useHRStore,
  type RolePermissionKey,
  type SystemRole,
} from "@/lib/hr-store";
import { ConfirmModal } from "./ConfirmModal";

const ALL_PERMISSIONS: { key: RolePermissionKey; label: string; kh: string }[] = [
  { key: "overview", label: "Overview Dashboard", kh: "ទិដ្ឋភាពទូទៅ" },
  { key: "users", label: "Control All Users", kh: "គ្រប់គ្រងអ្នកប្រើប្រាស់" },
  { key: "attendance", label: "Attendance & Geofence", kh: "វត្តមាន និងទីតាំង" },
  { key: "qrAttendance", label: "QR Attendance Scan/Gen", kh: "ស្កេន QR វត្តមាន" },
  { key: "work", label: "Work Progress & Tasks", kh: "ដំណើរការការងារ" },
  { key: "leave", label: "Leave Requests & Quotas", kh: "ការឈប់សម្រាក" },
  { key: "helpdesk", label: "Help Desk Queue", kh: "ជំនួយបច្ចេកទេស" },
  { key: "notifications", label: "Send & View Notifications", kh: "ការជូនដំណឹង" },
  { key: "roles", label: "Manage System Roles", kh: "គ្រប់គ្រងតួនាទី" },
  { key: "security", label: "Security & Sessions", kh: "សុវត្ថិភាព" },
  { key: "settings", label: "System Settings", kh: "ការកំណត់ប្រព័ន្ធ" },
  { key: "apiGateway", label: "API Gateway (Show / Hide)", kh: "API Gateway (បង្ហាញ / លាក់)" },
  { key: "mobileControl", label: "Mobile App Maintenance & Version", kh: "ការថែទាំ និងអាប់ដេត Mobile App" },
];

/* -------------------------------------------------------------------------- */
/* ROLES & PERMISSIONS MANAGER                                                */
/* -------------------------------------------------------------------------- */
export function RolesSection({
  onNotify,
}: {
  onNotify: (msg: string, variant?: "success" | "error") => void;
}) {
  const { state, dispatch, hasPermission } = useHRStore();
  const isKh = state.language === "KH";

  const [showModal, setShowModal] = useState(false);
  const [editingRole, setEditingRole] = useState<SystemRole | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [permissions, setPermissions] = useState<RolePermissionKey[]>([
    "overview",
    "attendance",
    "notifications",
    "qrAttendance",
  ]);
  const [dayOffWeekdays, setDayOffWeekdays] = useState<number[]>([0]);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const toggleDayOffWeekday = (dow: number) => {
    setDayOffWeekdays((prev) =>
      prev.includes(dow) ? prev.filter((d) => d !== dow) : [...prev, dow]
    );
  };

  if (!hasPermission("roles")) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-[#E2E8F0] text-center text-xs text-[#C53030] font-semibold">
        {isKh
          ? "អ្នកមិនមានសិទ្ធិគ្រប់គ្រងតួនាទីទេ (ត្រូវការ HR Controller Admin)"
          : "Access Denied: HR Controller Admin permission required to manage roles."}
      </div>
    );
  }

  const togglePerm = (perm: RolePermissionKey) => {
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const openCreate = () => {
    setEditingRole(null);
    setName("");
    setDescription("");
    setPermissions(["overview", "attendance", "notifications", "qrAttendance"]);
    setDayOffWeekdays([0]);
    setShowModal(true);
  };

  const openEdit = (r: SystemRole) => {
    setEditingRole(r);
    setName(r.name);
    setDescription(r.description);
    setPermissions([...r.permissions]);
    setDayOffWeekdays([...(r.defaultDayOffWeekdays || [0])]);
    setShowModal(true);
  };

  const handleSave = () => {
    if (!name.trim()) {
      onNotify("Role name is required", "error");
      return;
    }
    if (editingRole) {
      dispatch({
        type: "UPDATE_ROLE",
        id: editingRole.id,
        patch: {
          name: name.trim(),
          description: description.trim(),
          permissions,
          defaultDayOffWeekdays: dayOffWeekdays,
        },
      });
      onNotify(`Updated role ${name.trim()}`);
    } else {
      dispatch({
        type: "ADD_ROLE",
        role: {
          name: name.trim(),
          description: description.trim() || "Custom system role",
          permissions,
          defaultDayOffWeekdays: dayOffWeekdays,
        },
      });
      onNotify(`Created role ${name.trim()}`);
    }
    setShowModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#EBF2FF] text-[#0C2D6B] flex items-center justify-center">
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#0C2D6B]">
              {isKh
                ? "គ្រប់គ្រងតួនាទី និងសិទ្ធិប្រើប្រាស់ (RBAC)"
                : "System Roles & Permissions (RBAC)"}
            </h2>
            <p className="text-xs text-slate-500">
              {isKh
                ? "បង្កើតតួនាទី Admin, HR, ឬអ្នកប្រើប្រាស់ធម្មតា"
                : "Create custom Admin, HR, or Normal User roles and assign permissions"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2 rounded-xl bg-[#0C2D6B] hover:bg-[#1E50A2] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />{" "}
          {isKh ? "បង្កើតតួនាទីថ្មី" : "Create Role"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {state.roles.map((r) => (
          <div
            key={r.id}
            className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-xs card-hover flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#0C2D6B]">{r.name}</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {r.description}
                  </p>
                </div>
                {r.isSystemDefault && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EBF2FF] text-[#1E50A2] shrink-0">
                    Default
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {r.permissions.map((p) => (
                  <span
                    key={p}
                    className="px-2 py-0.5 rounded-md bg-[#F5F7FB] border border-[#E2E8F0] text-[10px] font-semibold text-slate-700"
                  >
                    {p}
                  </span>
                ))}
              </div>
              <p className="text-[11px] font-semibold text-[#C53030]">
                Day Off:{" "}
                {(r.defaultDayOffWeekdays || [0])
                  .map((d) => weekdayLabels[d])
                  .join(", ") || "None"}
              </p>
            </div>

            <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => openEdit(r)}
                className="px-3 py-1.5 rounded-lg bg-[#EBF2FF] text-[#1E50A2] text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3 h-3" /> {isKh ? "កែប្រែ" : "Edit"}
              </button>
              {!r.isSystemDefault && (
                <button
                  type="button"
                  onClick={() => setDeleteId(r.id)}
                  className="p-1.5 rounded-lg hover:bg-[#FEE8E6] text-slate-400 hover:text-[#C53030] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit Role Modal */}
      {showModal && (
        <div
          onClick={() => setShowModal(false)}
          className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl border border-[#E2E8F0] animate-modal-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0C2D6B]">
                {editingRole ? `Edit ${editingRole.name}` : "Create System Role"}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-600">Role Name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Department Supervisor"
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-600">Description</span>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What can this role control?"
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                />
              </label>

              <div className="space-y-1.5">
                <span className="font-semibold text-slate-600 block">
                  Default Day Off Weekdays (Red on Calendar)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {weekdayLabels.map((lbl, idx) => {
                    const active = dayOffWeekdays.includes(idx);
                    return (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => toggleDayOffWeekday(idx)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                          active
                            ? "bg-[#FEE8E6] border-rose-300 text-[#C53030]"
                            : "bg-[#F5F7FB] border-[#E2E8F0] text-slate-600"
                        }`}
                      >
                        {lbl}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="font-semibold text-slate-600 block">
                  Permissions
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {ALL_PERMISSIONS.map((perm) => (
                    <label
                      key={perm.key}
                      className="flex items-center gap-2 p-2 rounded-xl bg-[#F5F7FB] border border-[#E2E8F0] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={permissions.includes(perm.key)}
                        onChange={() => togglePerm(perm.key)}
                      />
                      <span className="font-medium text-slate-700">
                        {isKh ? perm.kh : perm.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-slate-600 cursor-pointer"
              >
                {isKh ? "បោះបង់" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-4 py-2 rounded-xl bg-[#0C2D6B] text-white text-xs font-semibold cursor-pointer"
              >
                {isKh ? "រក្សាទុក" : "Save Role"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteId}
        title="Delete Role"
        message="Remove this custom role from the system?"
        onConfirm={() => {
          if (deleteId) {
            dispatch({ type: "DELETE_ROLE", id: deleteId });
            onNotify("Role deleted");
          }
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* QR CODE ATTENDANCE GENERATOR & SCANNER                                     */
/* -------------------------------------------------------------------------- */
function QRCanvasImage({
  value,
  companyName,
  companyLogo,
  label,
  qrType = "Auto",
  officeName,
  workStartTime = "08:00",
  workEndTime = "17:00",
  radiusKm = 0.2,
}: {
  value: string;
  companyName: string;
  companyLogo?: string;
  label: string;
  qrType?: "Auto" | "Check-In" | "Check-Out";
  officeName?: string;
  workStartTime?: string;
  workEndTime?: string;
  radiusKm?: number;
}) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    const accentColor =
      qrType === "Check-In"
        ? "#1E50A2"
        : qrType === "Check-Out"
        ? "#B45309"
        : "#0C2D6B";
    const badgeBg =
      qrType === "Check-In"
        ? "#DBEAFE"
        : qrType === "Check-Out"
        ? "#FEF3C7"
        : "#E2E8F0";

    QRCode.toDataURL(value, {
      width: 440,
      margin: 1,
      errorCorrectionLevel: "H",
      color: { dark: "#0F172A", light: "#FFFFFF" },
    })
      .then((qrUrl) => {
        const canvas = document.createElement("canvas");
        canvas.width = 560;
        canvas.height = 720;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setDataUrl(qrUrl);
          return;
        }

        const roundRect = (
          x: number,
          y: number,
          w: number,
          h: number,
          r: number
        ) => {
          ctx.beginPath();
          ctx.moveTo(x + r, y);
          ctx.lineTo(x + w - r, y);
          ctx.quadraticCurveTo(x + w, y, x + w, y + r);
          ctx.lineTo(x + w, y + h - r);
          ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
          ctx.lineTo(x + r, y + h);
          ctx.quadraticCurveTo(x, y + h, x, y + h - r);
          ctx.lineTo(x, y + r);
          ctx.quadraticCurveTo(x, y, x + r, y);
          ctx.closePath();
        };

        // Crisp white poster background
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Top Navy Header Band
        ctx.fillStyle = "#0F172A";
        ctx.fillRect(0, 0, canvas.width, 116);

        // Accent bottom strip on header
        ctx.fillStyle = accentColor;
        ctx.fillRect(0, 112, canvas.width, 6);

        // Company Name & Label
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 24px Inter, Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(companyName || "HR Management Corp", 280, 48);

        ctx.fillStyle = "#CBD5E1";
        ctx.font = "500 16px Inter, Arial, sans-serif";
        ctx.fillText(label || officeName || "Attendance QR", 280, 82);

        // Scan Type Pill
        const typeText =
          qrType === "Check-In"
            ? "CHECK-IN ONLY"
            : qrType === "Check-Out"
            ? "CHECK-OUT ONLY"
            : "CHECK-IN / CHECK-OUT";
        ctx.fillStyle = badgeBg;
        roundRect(170, 138, 220, 34, 17);
        ctx.fill();
        ctx.fillStyle = accentColor;
        ctx.font = "bold 14px Inter, Arial, sans-serif";
        ctx.fillText(typeText, 280, 160);

        const drawFooterAndFinish = () => {
          // Token Pill
          ctx.fillStyle = "#F1F5F9";
          roundRect(140, 586, 280, 40, 12);
          ctx.fill();
          ctx.fillStyle = "#0F172A";
          ctx.font = "bold 18px JetBrains Mono, monospace";
          ctx.textBaseline = "alphabetic";
          ctx.textAlign = "center";
          ctx.fillText(value, 280, 612);

          // Shift & GPS Info
          ctx.fillStyle = "#475569";
          ctx.font = "600 14px Inter, Arial, sans-serif";
          ctx.fillText(
            `Shift: ${workStartTime} - ${workEndTime}  |  GPS Radius: ${radiusKm} km`,
            280,
            658
          );

          ctx.fillStyle = "#15803D";
          ctx.font = "600 14px Inter, Arial, sans-serif";
          ctx.fillText(
            "Scan with HR Management App  ·  Thank you!",
            280,
            688
          );
          setDataUrl(canvas.toDataURL("image/png"));
        };

        const img = new Image();
        img.onload = () => {
          // Subtle frame around QR
          ctx.strokeStyle = "#E2E8F0";
          ctx.lineWidth = 2;
          roundRect(80, 190, 400, 376, 20);
          ctx.stroke();

          ctx.drawImage(img, 100, 198, 360, 360);

          // Center white badge ring
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath();
          ctx.arc(280, 378, 38, 0, Math.PI * 2);
          ctx.fill();

          if (companyLogo) {
            const logoImg = new Image();
            logoImg.onload = () => {
              ctx.save();
              ctx.beginPath();
              ctx.arc(280, 378, 32, 0, Math.PI * 2);
              ctx.clip();
              ctx.drawImage(logoImg, 248, 346, 64, 64);
              ctx.restore();
              drawFooterAndFinish();
            };
            logoImg.onerror = () => drawFooterAndFinish();
            logoImg.src = companyLogo;
          } else {
            ctx.fillStyle = accentColor;
            ctx.beginPath();
            ctx.arc(280, 378, 32, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#FFFFFF";
            ctx.font = "bold 20px Inter, Arial, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            const initials =
              (companyName || "HR")
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase() || "")
                .join("") || "HR";
            ctx.fillText(initials, 280, 379);
            drawFooterAndFinish();
          }
        };
        img.src = qrUrl;
      })
      .catch(() => {});
  }, [value, companyName, companyLogo, label, qrType, officeName, workStartTime, workEndTime, radiusKm]);

  if (!dataUrl) {
    return (
      <div className="w-[210px] h-[270px] bg-slate-100 rounded-xl animate-pulse" />
    );
  }

  return (
    <div className="flex flex-col items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        id={`qr-poster-${value}`}
        src={dataUrl}
        alt={`${companyName} - ${value}`}
        className="w-[215px] h-auto rounded-xl border border-[#E2E8F0] bg-white shadow-sm"
      />
      <a
        href={dataUrl}
        download={`${companyName.replace(/\s+/g, "-")}-${value}.png`}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F7FB] hover:bg-slate-200/70 border border-[#E2E8F0] text-[11px] font-semibold text-slate-700 transition"
      >
        <Download className="w-3.5 h-3.5 text-[#1E50A2]" /> Download Poster PNG
      </a>
    </div>
  );
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function QRAttendanceSection({
  onNotify,
}: {
  onNotify: (msg: string, variant?: "success" | "error") => void;
}) {
  const { state, dispatch, auth, hasPermission } = useHRStore();
  const isKh = state.language === "KH";
  const canGenerate = hasPermission("users") || auth.roleId === "ROLE-HR";

  const [label, setLabel] = useState("Daily Check-In / Check-Out");
  const [officeName, setOfficeName] = useState(state.geofence.officeName);
  const [qrLat, setQrLat] = useState(state.geofence.latitude);
  const [qrLng, setQrLng] = useState(state.geofence.longitude);
  const [qrRadiusKm, setQrRadiusKm] = useState(state.geofence.radiusKm);
  const [workStartTime, setWorkStartTime] = useState("08:00");
  const [workEndTime, setWorkEndTime] = useState("17:00");
  const [qrType, setQrType] = useState<"Auto" | "Check-In" | "Check-Out">("Auto");
  const [expiresHours] = useState(12);

  // Live Device Clock, Device Info & GPS State
  const [deviceNow, setDeviceNow] = useState<Date>(() => new Date());
  const [deviceInfo, setDeviceInfo] = useState<string>("Detecting device...");
  const [deviceGps, setDeviceGps] = useState<{
    lat: number;
    lng: number;
    accuracy: number;
    timestamp: number;
    mocked?: boolean;
  } | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [simulateFakeGps, setSimulateFakeGps] = useState(false);

  const [useCustomTime, setUseCustomTime] = useState(false);
  const [customTime, setCustomTime] = useState("08:15");
  const [scanMode, setScanMode] = useState<"Auto" | "Check-In" | "Check-Out">(
    "Auto"
  );

  // Scan / Join Attendance state
  const [scanToken, setScanToken] = useState("");
  const [scanUserId, setScanUserId] = useState(
    auth.userId || state.users[0]?.id || ""
  );
  const [thankYouBanner, setThankYouBanner] = useState<{
    userName: string;
    action: string;
    time: string;
    status: string;
  } | null>(null);
  const [blockedBanner, setBlockedBanner] = useState<string | null>(null);

  const refreshDeviceGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsError("GPS not supported on this device/browser.");
      return;
    }
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = pos.coords as GeolocationCoordinates & {
          mocked?: boolean;
        };
        setDeviceGps({
          lat: coords.latitude,
          lng: coords.longitude,
          accuracy: coords.accuracy,
          timestamp: pos.timestamp,
          mocked: coords.mocked,
        });
      },
      (err) => {
        setGpsError(err.message || "Location permission denied.");
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  const allowOfficeDeviceLocation = () => {
    setGpsError(null);
    setDeviceGps({
      lat: state.geofence.latitude,
      lng: state.geofence.longitude,
      accuracy: 12,
      timestamp: Date.now(),
      mocked: false,
    });
    onNotify(
      `Allowed device location (${state.geofence.latitude.toFixed(4)}, ${state.geofence.longitude.toFixed(4)})`
    );
  };

  useEffect(() => {
    const timer = setInterval(() => setDeviceNow(new Date()), 1000);
    refreshDeviceGps();
    if (typeof navigator !== "undefined") {
      const ua = navigator.userAgent;
      const platform = navigator.platform || "Device";
      const os = ua.includes("Android")
        ? "Android Mobile"
        : ua.includes("iPhone")
        ? "iPhone iOS"
        : ua.includes("Windows")
        ? "Windows PC"
        : ua.includes("Mac")
        ? "macOS"
        : platform;
      const browser = ua.includes("Chrome")
        ? "Chrome"
        : ua.includes("Safari")
        ? "Safari"
        : ua.includes("Firefox")
        ? "Firefox"
        : "Browser";
      setDeviceInfo(`${os} · ${browser}`);
    }
    return () => clearInterval(timer);
  }, []);

  const pad2 = (n: number) => String(n).padStart(2, "0");
  const liveDateStr = `${deviceNow.getFullYear()}-${pad2(
    deviceNow.getMonth() + 1
  )}-${pad2(deviceNow.getDate())}`;
  const liveTimeStr = `${pad2(deviceNow.getHours())}:${pad2(
    deviceNow.getMinutes()
  )}:${pad2(deviceNow.getSeconds())}`;

  const handleScan = (tokenToUse?: string) => {
    setBlockedBanner(null);
    setThankYouBanner(null);

    const tk = (tokenToUse ?? scanToken).trim();
    if (!tk) {
      onNotify("Enter or select a QR code token", "error");
      return;
    }
    const found = state.qrCodes.find(
      (q) => q.token.toUpperCase() === tk.toUpperCase() && q.active
    );
    if (!found) {
      onNotify("Invalid or expired QR code", "error");
      return;
    }

    const targetUser = state.users.find((u) => u.id === scanUserId);
    const uId = targetUser?.id || auth.userId || "ADMIN";
    const uName = targetUser?.name || auth.adminName;

    // 1. Fake GPS / Mock Location Detection
    if (
      simulateFakeGps ||
      deviceGps?.mocked === true ||
      (deviceGps && (deviceGps.accuracy === 0 || deviceGps.accuracy < 1))
    ) {
      const msg = isKh
        ? `បានបដិសេធ៖ រកឃើញ Fake GPS / Mock Location សម្រាប់ ${uName} — មិនអាចស្កេនបានទេ!`
        : `Blocked: Fake GPS / Mock Location detected for ${uName}. Scanning is not allowed!`;
      setBlockedBanner(msg);
      dispatch({
        type: "LOG_ACTIVITY",
        action: `BLOCKED QR scan (${uName}): Fake GPS detected`,
        category: "security",
      });
      onNotify(msg, "error");
      return;
    }

    // 2. Require real device GPS
    if (!deviceGps) {
      const msg = isKh
        ? "បានបដិសេធ៖ សូមបើកទីតាំង GPS លើឧបករណ៍ជាមុនសិន!"
        : `Blocked: Device GPS location is required to scan (${gpsError || "enable location"}).`;
      setBlockedBanner(msg);
      onNotify(msg, "error");
      return;
    }

    // 3. Impossible travel / jump check against user's previous scan
    const prevLog = (state.qrLogs || []).find(
      (l) => l.userId === uId && l.deviceLat !== undefined && l.deviceLng !== undefined
    );
    if (prevLog && prevLog.deviceLat !== undefined && prevLog.deviceLng !== undefined) {
      const jumpKm = haversineKm(
        prevLog.deviceLat,
        prevLog.deviceLng,
        deviceGps.lat,
        deviceGps.lng
      );
      if (jumpKm > 50) {
        const msg = isKh
          ? `បានបដិសេធ៖ ការផ្លាស់ទីខុសប្រក្រតី (${jumpKm.toFixed(1)} km) — សង្ស័យប្រើ Fake GPS!`
          : `Blocked: Impossible GPS jump (${jumpKm.toFixed(1)} km) — Fake GPS suspected!`;
        setBlockedBanner(msg);
        dispatch({
          type: "LOG_ACTIVITY",
          action: `BLOCKED QR scan (${uName}): Impossible GPS jump ${jumpKm.toFixed(1)} km`,
          category: "security",
        });
        onNotify(msg, "error");
        return;
      }
    }

    // 4. Location Match Verification (Device GPS vs QR Location)
    const targetLat = found.latitude ?? state.geofence.latitude;
    const targetLng = found.longitude ?? state.geofence.longitude;
    const allowedRadius = found.radiusKm ?? state.geofence.radiusKm;
    const distKm = haversineKm(
      deviceGps.lat,
      deviceGps.lng,
      targetLat,
      targetLng
    );

    if (distKm > allowedRadius) {
      const msg = isKh
        ? `បានបដិសេធ៖ ឧបករណ៍ស្ថិតនៅចម្ងាយ ${distKm.toFixed(2)} km ពីទីតាំង QR (${found.officeName}) — អនុញ្ញាតត្រឹម ${allowedRadius} km`
        : `Blocked: Device is ${distKm.toFixed(2)} km away from QR location (${found.officeName}). Allowed radius: ${allowedRadius} km.`;
      setBlockedBanner(msg);
      dispatch({
        type: "LOG_ACTIVITY",
        action: `BLOCKED QR scan (${uName}): Out of location (${distKm.toFixed(2)} km > ${allowedRadius} km)`,
        category: "security",
      });
      onNotify(msg, "error");
      return;
    }

    const effectiveTime = useCustomTime ? `${customTime}:00` : liveTimeStr;
    const lastTodayLog = (state.qrLogs || []).find(
      (l) => l.userId === uId && l.deviceDate === liveDateStr
    );
    const resolvedAction =
      scanMode === "Check-In" || scanMode === "Check-Out"
        ? scanMode
        : lastTodayLog?.action === "Check-In"
        ? "Check-Out"
        : "Check-In";

    dispatch({
      type: "SCAN_QR",
      token: found.token,
      userId: uId,
      userName: uName,
      deviceDate: liveDateStr,
      deviceTime: effectiveTime,
      deviceInfo,
      deviceLat: deviceGps.lat,
      deviceLng: deviceGps.lng,
      distanceKm: Number(distKm.toFixed(3)),
      forceAction: scanMode,
    });
    setScanToken("");
    setThankYouBanner({
      userName: uName,
      action: resolvedAction,
      time: effectiveTime,
      status: found.label,
    });
    onNotify(
      isKh
        ? `សូមអរគុណ ${uName}! បាន ${resolvedAction} នៅម៉ោង ${effectiveTime}`
        : `Thank you, ${uName}! ${resolvedAction} saved @ ${effectiveTime}`
    );
  };

  return (
    <div className="space-y-6">
      {/* Admin / HR QR Generator */}
      {canGenerate && (
        <div className="bg-white rounded-xl p-5 border border-[#E2E8F0] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#EBF2FF] text-[#0C2D6B] flex items-center justify-center shrink-0">
                <QrCode className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {isKh
                    ? "បង្កើត QR Code សម្រាប់ស្កេនវត្តមាន"
                    : "Create Attendance QR Code"}
                </h2>
                <p className="text-xs text-slate-500">
                  {isKh
                    ? "កំណត់ម៉ោងធ្វើការ និងទីតាំង GPS សម្រាប់បិតលើជញ្ជាំង"
                    : "Configure shift hours and office GPS radius for wall-mounted QR posters"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const off = officeName.trim() || "Head Office";
                dispatch({
                  type: "CREATE_QR",
                  label: `${off} — Check-In`,
                  officeName: off,
                  latitude: qrLat,
                  longitude: qrLng,
                  radiusKm: qrRadiusKm,
                  expiresInHours: expiresHours,
                  workStartTime,
                  workEndTime,
                  qrType: "Check-In",
                });
                dispatch({
                  type: "CREATE_QR",
                  label: `${off} — Check-Out`,
                  officeName: off,
                  latitude: qrLat,
                  longitude: qrLng,
                  radiusKm: qrRadiusKm,
                  expiresInHours: expiresHours,
                  workStartTime,
                  workEndTime,
                  qrType: "Check-Out",
                });
                onNotify(
                  isKh
                    ? "បានបង្កើត QR ទាំង 2 (Check-In និង Check-Out)"
                    : "Generated 2 QR Codes (Check-In & Check-Out)"
                );
              }}
              className="px-3.5 py-2 rounded-lg bg-[#E8F5E9] hover:opacity-90 text-[#22543D] border border-emerald-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
            >
              <QrCode className="w-3.5 h-3.5" />
              {isKh
                ? "+ បង្កើត QR 2 (Check-In & Check-Out)"
                : "+ Create 2 QR (Check-In & Check-Out)"}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 text-xs">
            <label className="space-y-1.5 lg:col-span-2">
              <span className="block font-semibold text-slate-600">
                {isKh ? "ឈ្មោះ QR Code" : "QR Label"}
              </span>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Head Office Main Gate"
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] focus:border-[#0C2D6B] rounded-lg px-3 py-2 outline-none transition"
              />
            </label>

            <label className="space-y-1.5">
              <span className="block font-semibold text-slate-600">
                {isKh ? "ទីតាំងការិយាល័យ" : "Office Name"}
              </span>
              <input
                type="text"
                value={officeName}
                onChange={(e) => setOfficeName(e.target.value)}
                placeholder="Head Office"
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] focus:border-[#0C2D6B] rounded-lg px-3 py-2 outline-none transition"
              />
            </label>

            <label className="space-y-1.5">
              <span className="block font-semibold text-slate-600">
                {isKh ? "ប្រភេទស្កេន" : "Scan Type"}
              </span>
              <select
                value={qrType}
                onChange={(e) =>
                  setQrType(e.target.value as "Auto" | "Check-In" | "Check-Out")
                }
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] focus:border-[#0C2D6B] rounded-lg px-3 py-2 font-medium outline-none transition"
              >
                <option value="Auto">
                  {isKh ? "ស្វ័យប្រវត្តិ (ចូល/ចេញ)" : "Auto (In / Out)"}
                </option>
                <option value="Check-In">
                  {isKh ? "ស្កេនចូល (Check-In)" : "Check-In Only"}
                </option>
                <option value="Check-Out">
                  {isKh ? "ស្កេនចេញ (Check-Out)" : "Check-Out Only"}
                </option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1.5">
                <span className="block font-semibold text-slate-600">In</span>
                <input
                  type="time"
                  value={workStartTime}
                  onChange={(e) => setWorkStartTime(e.target.value)}
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-lg px-2.5 py-2 font-mono font-semibold"
                />
              </label>
              <label className="space-y-1.5">
                <span className="block font-semibold text-slate-600">Out</span>
                <input
                  type="time"
                  value={workEndTime}
                  onChange={(e) => setWorkEndTime(e.target.value)}
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-lg px-2.5 py-2 font-mono font-semibold"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end text-xs pt-1">
            <label className="space-y-1.5">
              <span className="block font-semibold text-slate-600">
                Latitude
              </span>
              <input
                type="number"
                step="0.0001"
                value={qrLat}
                onChange={(e) => setQrLat(parseFloat(e.target.value) || 0)}
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-lg px-3 py-2 font-mono"
              />
            </label>
            <label className="space-y-1.5">
              <span className="block font-semibold text-slate-600">
                Longitude
              </span>
              <input
                type="number"
                step="0.0001"
                value={qrLng}
                onChange={(e) => setQrLng(parseFloat(e.target.value) || 0)}
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-lg px-3 py-2 font-mono"
              />
            </label>
            <label className="space-y-1.5">
              <span className="block font-semibold text-slate-600">
                Radius (km)
              </span>
              <input
                type="number"
                step="0.05"
                value={qrRadiusKm}
                onChange={(e) =>
                  setQrRadiusKm(parseFloat(e.target.value) || 0.2)
                }
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-lg px-3 py-2 font-mono font-semibold"
              />
            </label>

            <button
              type="button"
              onClick={() => {
                if (!deviceGps) {
                  refreshDeviceGps();
                  onNotify("Requesting current device GPS...", "error");
                  return;
                }
                setQrLat(Number(deviceGps.lat.toFixed(6)));
                setQrLng(Number(deviceGps.lng.toFixed(6)));
                onNotify("QR location set to your current GPS");
              }}
              className="py-2.5 px-3 rounded-lg bg-[#F5F7FB] hover:bg-slate-100 border border-[#E2E8F0] text-slate-700 font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
            >
              <MapPin className="w-3.5 h-3.5 text-[#1E50A2]" /> Use Current GPS
            </button>

            <button
              type="button"
              onClick={() => {
                if (!label.trim()) return;
                dispatch({
                  type: "CREATE_QR",
                  label: label.trim(),
                  officeName: officeName.trim() || "Head Office",
                  latitude: qrLat,
                  longitude: qrLng,
                  radiusKm: qrRadiusKm,
                  expiresInHours: expiresHours,
                  workStartTime,
                  workEndTime,
                  qrType,
                });
                onNotify(`Generated ${qrType} QR Code`);
              }}
              className="py-2.5 px-4 rounded-lg bg-[#0C2D6B] hover:bg-[#1E50A2] text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
            >
              <Plus className="w-3.5 h-3.5" />{" "}
              {isKh ? "បង្កើត QR Code" : "Generate QR"}
            </button>
          </div>
        </div>
      )}

      {/* User QR Scan / Check-In & Check-Out */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#E8F5E9] text-[#22543D] flex items-center justify-center">
              <ScanLine className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0C2D6B]">
                {isKh
                  ? "ស្កេន QR Code ចូល/ចេញធ្វើការ (Auto Device Date & Time)"
                  : "Scan QR Code — Check-In / Check-Out (Auto Device Data & Time)"}
              </h3>
              <p className="text-xs text-slate-500">
                Work In: <b>08:00</b> · Work Out: <b>17:00</b> (Scan after
                08:00 = <b>Late</b>)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] bg-[#F5F7FB] border border-[#E2E8F0] px-3 py-1.5 rounded-xl">
            <span className="font-mono font-bold text-[#0C2D6B]">
              📅 {liveDateStr} · 🕒 {liveTimeStr}
            </span>
            <span className="text-slate-500">· 📱 {deviceInfo}</span>
            <span className="text-slate-500">
              · 📍{" "}
              {deviceGps
                ? `${deviceGps.lat.toFixed(4)}, ${deviceGps.lng.toFixed(4)} (±${Math.round(deviceGps.accuracy)}m)`
                : gpsError || "Locating..."}
            </span>
            <button
              type="button"
              onClick={refreshDeviceGps}
              className="text-[#1E50A2] font-semibold hover:underline cursor-pointer"
            >
              Refresh GPS
            </button>
            {!deviceGps && (
              <button
                type="button"
                onClick={allowOfficeDeviceLocation}
                className="px-2 py-0.5 rounded-md bg-[#E8F5E9] text-[#22543D] font-semibold cursor-pointer"
              >
                Allow Device Location
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          {canGenerate && state.users.length > 0 ? (
            <select
              value={scanUserId}
              onChange={(e) => setScanUserId(e.target.value)}
              className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2.5 font-semibold"
            >
              {state.users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          ) : (
            <div className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 font-bold text-[#0C2D6B] flex items-center">
              👤 {auth.adminName}
            </div>
          )}
          <select
            value={scanMode}
            onChange={(e) =>
              setScanMode(
                e.target.value as "Auto" | "Check-In" | "Check-Out"
              )
            }
            className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2.5 font-semibold"
          >
            <option value="Auto">Auto (Check-In / Check-Out)</option>
            <option value="Check-In">Force Check-In</option>
            <option value="Check-Out">Force Check-Out</option>
          </select>
          <input
            type="text"
            placeholder={
              isKh
                ? "បញ្ចូលកូដ QR លើជញ្ជាំង (HRQR-XXXXXX)"
                : "Enter QR Token from wall poster (HRQR-XXXXXX)"
            }
            value={scanToken}
            onChange={(e) => setScanToken(e.target.value)}
            className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 font-mono uppercase"
          />
          <button
            type="button"
            onClick={() => handleScan()}
            className="px-4 py-2.5 rounded-xl bg-[#22543D] hover:bg-emerald-800 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />{" "}
            {isKh ? "ស្កេនរក្សាទុក" : "Scan & Save to DB"}
          </button>
        </div>

        {canGenerate && (
          <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
            <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={useCustomTime}
                onChange={(e) => setUseCustomTime(e.target.checked)}
              />
              <span>Test specific scan time (e.g. 08:15 = Late)</span>
            </label>
            {useCustomTime && (
              <input
                type="time"
                value={customTime}
                onChange={(e) => setCustomTime(e.target.value)}
                className="bg-[#FFF8E7] border border-amber-300 rounded-lg px-2.5 py-1 font-mono font-bold text-[#B7791F]"
              />
            )}
            <label className="flex items-center gap-2 text-[#C53030] font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={simulateFakeGps}
                onChange={(e) => setSimulateFakeGps(e.target.checked)}
              />
              <span>Simulate Fake GPS (Test Block)</span>
            </label>
          </div>
        )}

        {/* Blocked Banner (Fake GPS or Out of Location) */}
        {blockedBanner && (
          <div className="bg-[#FEE8E6] border border-rose-200 rounded-2xl p-4 flex items-center justify-between gap-3 animate-modal-in">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#C53030] text-white flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <p className="text-xs font-bold text-[#C53030]">{blockedBanner}</p>
            </div>
            <button
              type="button"
              onClick={() => setBlockedBanner(null)}
              className="p-1 text-[#C53030] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Thank You User Banner after QR button click */}
        {thankYouBanner && (
          <div className="bg-[#E8F5E9] border border-emerald-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 animate-modal-in">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#22543D] text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#22543D]">
                  {isKh
                    ? `សូមអរគុណ ${thankYouBanner.userName}!`
                    : `Thank you, ${thankYouBanner.userName}!`}
                </p>
                <p className="text-xs text-emerald-900">
                  {isKh
                    ? `ការស្កេន ${thankYouBanner.action} របស់អ្នកនៅម៉ោង ${thankYouBanner.time} ត្រូវបានរក្សាទុកក្នុងប្រព័ន្ធ (${state.settings.companyName})។`
                    : `Your ${thankYouBanner.action} at ${thankYouBanner.time} has been saved to ${state.settings.companyName}.`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setThankYouBanner(null)}
              className="p-1 text-emerald-700 hover:text-emerald-950 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Active QR Codes Grid — ONLY Admin / HR can view & print for wall */}
      {canGenerate && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {state.qrCodes.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl p-8 border border-[#E2E8F0] text-center text-xs text-slate-400">
              {isKh
                ? "មិនទាន់មាន QR Code ទេ។ សូមបង្កើត QR Code ខាងលើ។"
                : "No QR codes generated yet. Create one above to start scanning."}
            </div>
          ) : (
            state.qrCodes.map((qr) => (
              <div
                key={qr.id}
                className="bg-white rounded-xl p-5 border border-[#E2E8F0] card-hover flex flex-col items-center text-center space-y-3"
              >
                <div className="w-full flex items-center justify-between text-xs gap-1.5 pb-2 border-b border-slate-100">
                  <span className="font-mono font-bold text-slate-900">
                    {qr.token}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                        qr.qrType === "Check-In"
                          ? "bg-[#EBF2FF] text-[#1E50A2]"
                          : qr.qrType === "Check-Out"
                          ? "bg-[#FFF8E7] text-[#B7791F]"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {qr.qrType || "Auto"}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                        qr.active
                          ? "bg-[#E8F5E9] text-[#22543D]"
                          : "bg-[#FEE8E6] text-[#C53030]"
                      }`}
                    >
                      {qr.active ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>

                <QRCanvasImage
                  value={qr.token}
                  companyName={state.settings.companyName}
                  companyLogo={state.settings.companyLogo}
                  label={qr.label}
                  qrType={qr.qrType || "Auto"}
                  officeName={qr.officeName}
                  workStartTime={qr.workStartTime || "08:00"}
                  workEndTime={qr.workEndTime || "17:00"}
                  radiusKm={qr.radiusKm}
                />

                <div className="w-full bg-[#F5F7FB] rounded-lg px-3 py-2 text-xs space-y-0.5">
                  <p className="font-bold text-slate-900">{qr.label}</p>
                  <p className="text-[11px] text-slate-500">
                    {qr.officeName} · {qr.workStartTime || "08:00"}–
                    {qr.workEndTime || "17:00"} · {qr.radiusKm} km
                  </p>
                  <p className="text-[11px] font-semibold text-[#1E50A2]">
                    {qr.scannedBy.length} scans recorded
                  </p>
                </div>

                <div className="w-full flex items-center gap-2 pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      const img = document.getElementById(
                        `qr-poster-${qr.token}`
                      ) as HTMLImageElement | null;
                      if (!img?.src) {
                        onNotify(
                          isKh
                            ? "QR Code កំពុងរៀបចំ សូមរង់ចាំបន្តិច"
                            : "QR poster is still loading",
                          "error"
                        );
                        return;
                      }
                      const iframe = document.createElement("iframe");
                      iframe.style.position = "fixed";
                      iframe.style.right = "0";
                      iframe.style.bottom = "0";
                      iframe.style.width = "0";
                      iframe.style.height = "0";
                      iframe.style.border = "0";
                      document.body.appendChild(iframe);
                      const doc =
                        iframe.contentDocument ||
                        iframe.contentWindow?.document;
                      if (!doc) {
                        iframe.remove();
                        return;
                      }
                      doc.open();
                      doc.write(
                        `<!doctype html><html><head><title>${qr.token}</title><style>@page{margin:12mm;}body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#fff;}img{max-width:440px;width:100%;height:auto;display:block;border-radius:16px;}</style></head><body><img src="${img.src}" alt="${qr.token}" /></body></html>`
                      );
                      doc.close();
                      setTimeout(() => {
                        iframe.contentWindow?.focus();
                        iframe.contentWindow?.print();
                        setTimeout(() => iframe.remove(), 1500);
                      }, 150);
                    }}
                    className="flex-1 py-2 rounded-lg bg-[#0C2D6B] hover:bg-[#1E50A2] text-white font-medium flex items-center justify-center gap-1.5 cursor-pointer transition"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    {isKh ? "បោះពុម្ព" : "Print"}
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: "TOGGLE_QR", id: qr.id })}
                    className="px-3 py-2 rounded-lg bg-[#F5F7FB] hover:bg-slate-200/70 border border-[#E2E8F0] text-slate-700 font-medium cursor-pointer transition"
                  >
                    {qr.active ? "Disable" : "Enable"}
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: "DELETE_QR", id: qr.id })}
                    className="p-2 rounded-lg bg-[#FEE8E6] hover:opacity-80 text-[#C53030] cursor-pointer transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* QR Scan Database Log Table — Normal Users only see their OWN logs */}
      {(() => {
        const visibleLogs = canGenerate
          ? state.qrLogs || []
          : (state.qrLogs || []).filter(
              (log) =>
                log.userId === auth.userId ||
                log.userName.toLowerCase() === auth.adminName.toLowerCase()
            );
        return (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0C2D6B]">
                {isKh
                  ? `កំណត់ត្រាស្កេន QR ចូល/ចេញ (${visibleLogs.length})`
                  : `QR Check-In / Check-Out Database Log (${visibleLogs.length})`}
              </h3>
              {canGenerate && visibleLogs.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        isKh
                          ? `លុបកំណត់ត្រាស្កេន QR ទាំង ${visibleLogs.length} មែនទេ?`
                          : `Delete all ${visibleLogs.length} QR scan logs?`
                      )
                    ) {
                      dispatch({ type: "DELETE_ALL_QR_LOGS" });
                      onNotify(
                        isKh
                          ? "បានលុបកំណត់ត្រាស្កេន QR ទាំងអស់"
                          : "All QR scan logs deleted"
                      );
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#FEE8E6] text-[#C53030] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {isKh ? "លុបទាំងអស់" : "Delete All"}
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#F5F7FB] border-b border-[#E2E8F0] text-slate-500 font-semibold">
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Device Date &amp; Time</th>
                    <th className="py-3 px-4">Device Info</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Shift Note</th>
                    {canGenerate && (
                      <th className="py-3 px-4 text-right">
                        {isKh ? "សកម្មភាព" : "Actions"}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleLogs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={canGenerate ? 7 : 6}
                        className="py-6 text-center text-slate-400 text-xs"
                      >
                        No QR scans recorded yet.
                      </td>
                    </tr>
                  ) : (
                    visibleLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-bold text-[#0C2D6B]">
                          {log.userName}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-block whitespace-nowrap px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold ${
                              log.action === "Check-In"
                                ? "bg-[#EBF2FF] text-[#1E50A2]"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {log.action}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono">
                          {log.deviceDate} {log.deviceTime}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {log.deviceInfo}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold ${
                              log.attendanceStatus === "Late"
                                ? "bg-[#FFF8E7] text-[#B7791F]"
                                : "bg-[#E8F5E9] text-[#22543D]"
                            }`}
                          >
                            {log.attendanceStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-500">{log.note}</td>
                        {canGenerate && (
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                dispatch({ type: "DELETE_QR_LOG", id: log.id });
                                onNotify(
                                  isKh
                                    ? "បានលុបកំណត់ត្រាស្កេន"
                                    : "QR scan log deleted"
                                );
                              }}
                              title={isKh ? "លុប" : "Delete"}
                              className="p-1.5 rounded-lg hover:bg-[#FEE8E6] text-[#C53030] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
