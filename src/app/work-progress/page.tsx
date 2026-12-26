"use client";

import React from "react";
import { WorkProgressSection } from "@/components/admin/AdminWorkTasks";
import { useAdminToast } from "@/components/admin/AdminShell";

export default function WorkProgressPage() {
  const { notify } = useAdminToast();
  return <WorkProgressSection onNotify={notify} />;
}
