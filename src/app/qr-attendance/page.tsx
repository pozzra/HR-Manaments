"use client";

import React from "react";
import { QRAttendanceSection } from "@/components/admin/AdminRolesAndQR";
import { useAdminToast } from "@/components/admin/AdminShell";

export default function QRAttendancePage() {
  const { notify } = useAdminToast();
  return <QRAttendanceSection onNotify={notify} />;
}
