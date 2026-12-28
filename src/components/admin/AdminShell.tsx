"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  CalendarOff,
  Headphones,
  Megaphone,
  ShieldAlert,
  Settings,
  Search,
  Bell,
  Menu,
  X,
  CheckCheck,
  LogOut,
  QrCode,
  KeyRound,
  Briefcase,
  Sun,
  Moon,
} from "lucide-react";
import { useHRStore, type RolePermissionKey } from "@/lib/hr-store";
import { getT } from "@/lib/i18n";
import { AdminLoginScreen } from "./AdminLoginScreen";

interface ToastContextValue {
  notify: (msg: string, variant?: "success" | "error") => void;
}

const ToastContext = createContext<ToastContextValue>({ notify: () => {} });

export function useAdminToast() {
  return useContext(ToastContext);
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    state,
    dispatch,
    dbStatus,
    auth,
    authReady,
    logout,
    currentRole,
    hasPermission,
    visibleNotifications,
  } = useHRStore();
  const t = getT(state.language);

  const [globalSearch, setGlobalSearch] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setShowNotifMenu(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setShowProfileMenu(false);
      }
      if (searchRef.current && !searchRef.current.contains(target)) {
        setGlobalSearch("");
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowNotifMenu(false);
        setShowProfileMenu(false);
        setGlobalSearch("");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);
  const [toast, setToast] = useState<{
    msg: string;
    variant: "success" | "error";
  } | null>(null);

  if (!authReady) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#F5F7FB] text-xs font-semibold text-slate-500">
        Loading HR Admin Controller...
      </div>
    );
  }

  if (!auth.loggedIn) {
    return <AdminLoginScreen />;
  }

  const notify = (msg: string, variant: "success" | "error" = "success") => {
    setToast({ msg, variant });
    setTimeout(() => setToast(null), 2500);
  };

  const unreadCount = visibleNotifications.filter((n) => n.unread).length;
  const openTicketsCount = state.tickets.filter(
    (tk) => tk.status === "Open"
  ).length;

  const allNavItems: {
    href: string;
    label: string;
    perm: RolePermissionKey;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { href: "/", label: t.nav.overview, perm: "overview", icon: LayoutDashboard },
    {
      href: "/work-progress",
      label: state.language === "KH" ? "ដំណើរការការងារ" : "Work Progress",
      perm: "work",
      icon: Briefcase,
      badge: (state.workTasks || []).filter((w) => w.status !== "Completed")
        .length,
    },
    {
      href: "/employees",
      label: t.nav.users,
      perm: "users",
      icon: Users,
      badge: state.users.length,
    },
    {
      href: "/attendance",
      label: t.nav.attendance,
      perm: "attendance",
      icon: CalendarDays,
      badge:
        state.lateRequests.filter((l) => l.status === "Pending").length ||
        undefined,
    },
    {
      href: "/qr-attendance",
      label: state.language === "KH" ? "ស្កេន QR វត្តមាន" : "QR Attendance",
      perm: "qrAttendance",
      icon: QrCode,
      badge: state.qrCodes.filter((q) => q.active).length,
    },
    {
      href: "/leave",
      label: t.nav.leave,
      perm: "leave",
      icon: CalendarOff,
      badge: state.leaveRequests.filter((r) => r.status === "Pending").length,
    },
    {
      href: "/help-desk",
      label: t.nav.helpdesk,
      perm: "helpdesk",
      icon: Headphones,
      badge: openTicketsCount,
    },
    {
      href: "/announcements",
      label: t.nav.notifications,
      perm: "notifications",
      icon: Megaphone,
      badge: unreadCount,
    },
    {
      href: "/roles",
      label: state.language === "KH" ? "តួនាទី និងសិទ្ធិ" : "Roles & Permissions",
      perm: "roles",
      icon: KeyRound,
      badge: state.roles.length,
    },
    {
      href: "/security",
      label: t.nav.security,
      perm: "security",
      icon: ShieldAlert,
      badge: state.sessions.length,
    },
    { href: "/settings", label: t.nav.settings, perm: "settings", icon: Settings },
  ];
  const navItems = allNavItems.filter((item) => hasPermission(item.perm));

  const isAdminOrHr =
    hasPermission("users") ||
    auth.roleId === "ROLE-ADMIN" ||
    auth.roleId === "ROLE-HR";

  const q = globalSearch.trim().toLowerCase();
  const matchedUsers =
    q && isAdminOrHr
      ? state.users.filter(
          (u) =>
            u.name.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            u.role.toLowerCase().includes(q)
        )
      : [];
  const matchedTickets =
    q && hasPermission("helpdesk")
      ? state.tickets.filter(
          (tk) =>
            tk.id.toLowerCase().includes(q) || tk.title.toLowerCase().includes(q)
        )
      : [];
  const matchedNotifs = q
    ? visibleNotifications.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.message.toLowerCase().includes(q)
      )
    : [];

  return (
    <ToastContext.Provider value={{ notify }}>
      <div className="min-h-screen w-full flex admin-canvas-bg text-slate-900">
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 text-xs font-semibold px-4 py-3 rounded-2xl shadow-2xl border backdrop-blur-md animate-toast-in ${
              toast.variant === "error"
                ? "bg-[#C53030] text-white border-red-400/30"
                : "bg-[#0C2D6B] text-white border-white/15"
            }`}
          >
            {toast.msg}
          </div>
        )}

        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-30 lg:hidden"
          />
        )}

        {/* LEFT FIXED SIDEBAR */}
        <aside
          className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[256px] bg-[#0F172A] text-slate-200 flex flex-col justify-between shrink-0 border-r border-slate-800 transition-transform duration-200 ${
            mobileMenuOpen
              ? "translate-x-0"
              : "-translate-x-full lg:translate-x-0"
          }`}
        >
          <div className="overflow-y-auto">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <Link href="/" className="flex items-center gap-3">
                {state.settings.companyLogo ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={state.settings.companyLogo}
                    alt={state.settings.companyName}
                    className="w-9 h-9 rounded-lg object-cover border border-slate-700 bg-white shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-lg bg-[#0C2D6B] border border-slate-700 flex items-center justify-center font-bold text-xs text-white">
                    HR
                  </div>
                )}
                <div className="min-w-0">
                  <h1 className="text-sm font-bold text-white tracking-tight truncate">
                    {t.brandTitle}
                  </h1>
                  <p className="text-[11px] text-slate-400 truncate">
                    {t.brandSub}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 pt-4 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {state.language === "KH" ? "ម៉ឺនុយគ្រប់គ្រង" : "Menu"}
            </div>

            <nav className="px-3 pb-3 space-y-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                      active
                        ? "bg-[#1E293B] text-white"
                        : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? "text-white" : "text-slate-400"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`min-w-[20px] h-5 px-1.5 rounded-md text-[10px] font-semibold flex items-center justify-center shrink-0 ${
                          active
                            ? "bg-[#0C2D6B] text-white"
                            : "bg-slate-800 text-slate-300"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="p-3.5 border-t border-slate-800 text-[11px] text-slate-400 space-y-2.5">
            <div className="px-1">
              <p className="font-semibold text-slate-200 truncate">
                {state.settings.companyName}
              </p>
              <p className="mt-0.5 text-[10.5px] text-slate-500">
                {state.settings.maintenanceMode
                  ? state.language === "KH"
                    ? "កំពុងថែទាំប្រព័ន្ធ (ON)"
                    : "Maintenance Mode ON"
                  : state.language === "KH"
                  ? `ភ្ជាប់កម្មវិធីទូរស័ព្ទ · v${state.settings.mobileAppVersion || "1.0"}`
                  : `Mobile Sync · v${state.settings.mobileAppVersion || "1.0"}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                notify(
                  state.language === "KH"
                    ? "បានចាកចេញពីគណនី HR Admin"
                    : "Logged out of HR Admin"
                );
              }}
              className="w-full py-2 px-3 rounded-lg bg-slate-800/80 hover:bg-[#C53030] text-slate-200 hover:text-white text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              {state.language === "KH" ? "ចាកចេញ (Logout)" : "Logout"}
            </button>
          </div>
        </aside>

        {/* RIGHT MAIN AREA */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 bg-white border-b border-[#E2E8F0] px-3 sm:px-4 lg:px-6 flex items-center justify-between sticky top-0 z-20 gap-2">
            <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-[#E2E8F0] text-slate-600 shrink-0"
              >
                <Menu className="w-4 h-4" />
              </button>

              {/* Mobile Search Toggle */}
              <button
                type="button"
                onClick={() => setMobileSearchOpen((v) => !v)}
                className="sm:hidden p-2 rounded-xl bg-[#F5F7FB] border border-[#E2E8F0] text-slate-600 shrink-0"
                title={t.searchPlaceholder}
              >
                <Search className="w-4 h-4" />
              </button>

              <div ref={searchRef} className="relative hidden sm:block w-full max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={t.searchPlaceholder}
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#1E50A2]"
                />

                {q && (
                  <div className="absolute left-0 right-0 top-11 bg-white border border-[#E2E8F0] rounded-xl shadow-xl p-2 z-30 max-h-72 overflow-y-auto space-y-1 text-xs animate-dropdown-in">
                    {matchedUsers.length === 0 &&
                    matchedTickets.length === 0 &&
                    matchedNotifs.length === 0 ? (
                      <p className="p-2 text-slate-400">No results found.</p>
                    ) : (
                      <>
                        {matchedUsers.map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => {
                              setGlobalSearch("");
                              router.push(
                                `/employees?q=${encodeURIComponent(u.name)}`
                              );
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F5F7FB] flex items-center justify-between cursor-pointer"
                          >
                            <span className="font-bold text-[#0C2D6B]">
                              👤 {u.name}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {u.role}
                            </span>
                          </button>
                        ))}
                        {matchedTickets.slice(0, 5).map((tk) => (
                          <button
                            key={tk.id}
                            type="button"
                            onClick={() => {
                              setGlobalSearch("");
                              router.push(
                                `/help-desk?q=${encodeURIComponent(tk.id)}`
                              );
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F5F7FB] flex items-center justify-between cursor-pointer"
                          >
                            <span className="font-semibold text-slate-800">
                              🎫 <b className="text-[#1E50A2]">{tk.id}</b> —{" "}
                              {tk.title}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {tk.status}
                            </span>
                          </button>
                        ))}
                        {matchedNotifs.slice(0, 4).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setGlobalSearch("");
                              router.push("/announcements");
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F5F7FB] flex items-center justify-between cursor-pointer"
                          >
                            <span className="font-medium text-slate-700 truncate">
                              🔔 {n.title}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {n.time}
                            </span>
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {/* Server Database Status */}
              <span
                className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                  dbStatus === "connected"
                    ? "bg-[#E8F5E9] text-[#22543D]"
                    : dbStatus === "saving" || dbStatus === "connecting"
                    ? "bg-[#FFF8E7] text-[#B7791F]"
                    : "bg-[#FEE8E6] text-[#C53030]"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    dbStatus === "connected"
                      ? "bg-[#22543D]"
                      : dbStatus === "saving" || dbStatus === "connecting"
                      ? "bg-[#B7791F] animate-pulse"
                      : "bg-[#C53030]"
                  }`}
                />
                {dbStatus === "connected"
                  ? state.language === "KH"
                    ? "បានភ្ជាប់ DB"
                    : "DB Connected"
                  : dbStatus === "saving"
                  ? state.language === "KH"
                    ? "កំពុងរក្សាទុក..."
                    : "Saving..."
                  : dbStatus === "connecting"
                  ? "Connecting..."
                  : "DB Error"}
              </span>

              {/* Quick Theme Toggle */}
              <button
                type="button"
                title="Toggle Light / Dark Mode"
                onClick={() => {
                  const next =
                    state.settings.themeMode === "dark" ? "light" : "dark";
                  dispatch({
                    type: "SAVE_SETTINGS",
                    settings: { ...state.settings, themeMode: next },
                  });
                  notify(
                    next === "dark"
                      ? "Switched to Dark Mode"
                      : "Switched to Light Mode"
                  );
                }}
                className="p-2 rounded-xl bg-[#F5F7FB] border border-[#E2E8F0] hover:bg-slate-100 text-slate-700 cursor-pointer transition"
              >
                {state.settings.themeMode === "dark" ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-[#0C2D6B]" />
                )}
              </button>

              {/* Language Switcher EN | ខ្មែរ */}
              <div className="flex items-center bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ type: "SET_LANGUAGE", language: "EN" });
                    notify("Language switched to English (EN)");
                  }}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                    state.language === "EN"
                      ? "bg-[#0C2D6B] text-white"
                      : "text-slate-600"
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ type: "SET_LANGUAGE", language: "KH" });
                    notify("បានប្តូរភាសាទៅជា ភាសាខ្មែរ (KH)");
                  }}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                    state.language === "KH"
                      ? "bg-[#0C2D6B] text-white"
                      : "text-slate-600"
                  }`}
                >
                  ខ្មែរ
                </button>
              </div>

              {/* Notifications Bell Dropdown */}
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowNotifMenu((v) => !v);
                    setShowProfileMenu(false);
                  }}
                  className="relative p-2 rounded-xl bg-[#F5F7FB] border border-[#E2E8F0] hover:bg-slate-100 text-slate-700 cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#C53030] text-white text-[9.5px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotifMenu && (
                  <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-80 bg-white border border-[#E2E8F0] rounded-2xl shadow-xl p-3 z-40 space-y-2 text-xs animate-dropdown-in">
                    <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
                      <span className="font-bold text-[#0C2D6B]">
                        {t.nav.notifications}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          dispatch({ type: "MARK_ALL_NOTIFICATIONS_READ" });
                          notify(t.notifications.markAllRead);
                        }}
                        className="text-[11px] text-[#1E50A2] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCheck className="w-3 h-3" />{" "}
                        {t.notifications.markAllRead}
                      </button>
                    </div>
                    <div className="max-h-60 overflow-y-auto space-y-1.5">
                      {visibleNotifications.length === 0 ? (
                        <p className="text-center text-slate-400 py-4">
                          No notifications
                        </p>
                      ) : (
                        visibleNotifications.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            dispatch({
                              type: "MARK_NOTIFICATION_READ",
                              id: n.id,
                            });
                            setShowNotifMenu(false);
                            router.push(n.linkTo || "/announcements");
                          }}
                          className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                            n.unread
                              ? "bg-[#EBF2FF]/60 border-blue-200"
                              : "bg-[#F5F7FB] border-slate-100"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-bold text-slate-900 truncate">
                              {n.title}
                            </p>
                            {n.unread && (
                              <span className="w-2 h-2 rounded-full bg-[#C53030] shrink-0" />
                            )}
                          </div>
                          <p className="text-[10.5px] text-slate-500 truncate mt-0.5">
                            {n.message}
                          </p>
                        </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Admin Profile & Logout Menu */}
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu((v) => !v);
                    setShowNotifMenu(false);
                  }}
                  className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl bg-[#F5F7FB] border border-[#E2E8F0] hover:bg-slate-100 cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-full bg-[#0C2D6B] text-white text-[10px] font-bold flex items-center justify-center">
                    HA
                  </div>
                  <span className="hidden sm:inline text-xs font-bold text-[#0C2D6B]">
                    {auth.adminName}
                  </span>
                </button>

                {showProfileMenu && (
                  <div className="fixed right-3 top-16 sm:absolute sm:right-0 sm:top-11 w-56 bg-white border border-[#E2E8F0] rounded-2xl shadow-xl p-2 z-40 text-xs space-y-1 animate-dropdown-in">
                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="font-bold text-[#0C2D6B]">
                        {auth.adminName}
                      </p>
                      <p className="text-[10.5px] text-slate-500">
                        {auth.adminEmail}
                      </p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EBF2FF] text-[#1E50A2]">
                        {currentRole.name}
                      </span>
                    </div>
                    <Link
                      href="/settings"
                      onClick={() => setShowProfileMenu(false)}
                      className="block px-3 py-2 rounded-lg text-slate-700 hover:bg-[#F5F7FB] font-medium transition-colors"
                    >
                      {t.nav.settings}
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setShowProfileMenu(false);
                        logout();
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#FEE8E6] text-[#C53030] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      {state.language === "KH" ? "ចាកចេញ (Logout)" : "Logout"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {mobileSearchOpen && (
            <div className="sm:hidden bg-white border-b border-[#E2E8F0] px-3 py-2.5 sticky top-14 z-20">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  placeholder={t.searchPlaceholder}
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-9 pr-8 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#1E50A2]"
                />
                {globalSearch && (
                  <button
                    type="button"
                    onClick={() => setGlobalSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          <main key={pathname} className="flex-1 p-3 sm:p-4 lg:p-6 overflow-y-auto animate-page-in">
            {children}
          </main>
        </div>
      </div>
    </ToastContext.Provider>
  );
}
