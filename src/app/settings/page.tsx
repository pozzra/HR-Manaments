"use client";

import React from "react";
import { SystemSettingsSection } from "@/components/admin/AdminSecondarySections";
import { useAdminToast } from "@/components/admin/AdminShell";

export default function SettingsPage() {
  const { notify } = useAdminToast();
  return <SystemSettingsSection onNotify={notify} />;
}
