"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { HelpDeskSection } from "@/components/admin/AdminSections";
import { useAdminToast } from "@/components/admin/AdminShell";

function HelpDeskContent() {
  const searchParams = useSearchParams();
  const { notify } = useAdminToast();
  const q = searchParams.get("q") || "";
  return <HelpDeskSection initialSearch={q} onNotify={notify} />;
}

export default function HelpDeskPage() {
  return (
    <Suspense fallback={<div className="text-xs text-slate-500">Loading tickets...</div>}>
      <HelpDeskContent />
    </Suspense>
  );
}
