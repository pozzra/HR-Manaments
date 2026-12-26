"use client";

import React from "react";
import { AnnouncementsSection } from "@/components/admin/AdminSecondarySections";
import { useAdminToast } from "@/components/admin/AdminShell";

export default function AnnouncementsPage() {
  const { notify } = useAdminToast();
  return <AnnouncementsSection onNotify={notify} />;
}
