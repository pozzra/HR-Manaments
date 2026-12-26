"use client";

import React from "react";
import { RolesSection } from "@/components/admin/AdminRolesAndQR";
import { useAdminToast } from "@/components/admin/AdminShell";

export default function RolesPage() {
  const { notify } = useAdminToast();
  return <RolesSection onNotify={notify} />;
}
