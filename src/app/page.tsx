"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { useAdminToast } from "@/components/admin/AdminShell";

export default function OverviewPage() {
  const router = useRouter();
  const { notify } = useAdminToast();

  const handleNavigate = (tab: string) => {
    const map: Record<string, string> = {
      employees: "/employees",
      announcements: "/announcements",
      attendance: "/attendance",
      "attendance?tab=late": "/attendance?tab=late",
      leave: "/leave",
      helpdesk: "/help-desk",
    };
    router.push(map[tab] || "/");
  };

  return <AdminOverview onNavigate={handleNavigate} onNotify={notify} />;
}
