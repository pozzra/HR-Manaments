"use client";

import React from "react";
import { SecuritySessionsSection } from "@/components/admin/AdminSecondarySections";
import { useAdminToast } from "@/components/admin/AdminShell";

export default function SecurityPage() {
  const { notify } = useAdminToast();
  return <SecuritySessionsSection onNotify={notify} />;
}
