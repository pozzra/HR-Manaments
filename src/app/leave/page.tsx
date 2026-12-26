"use client";

import React from "react";
import { LeaveSection } from "@/components/admin/AdminSections";
import { useAdminToast } from "@/components/admin/AdminShell";

export default function LeavePage() {
  const { notify } = useAdminToast();
  return <LeaveSection onNotify={notify} />;
}
