"use client";

import React from "react";
import { AttendanceSection } from "@/components/admin/AdminSections";
import { useAdminToast } from "@/components/admin/AdminShell";

export default function AttendancePage() {
  const { notify } = useAdminToast();
  return <AttendanceSection onNotify={notify} />;
}
