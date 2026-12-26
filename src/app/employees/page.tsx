"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { EmployeesSection } from "@/components/admin/AdminSections";
import { useAdminToast } from "@/components/admin/AdminShell";

function EmployeesContent() {
  const searchParams = useSearchParams();
  const { notify } = useAdminToast();
  const q = searchParams.get("q") || "";
  return <EmployeesSection initialSearch={q} onNotify={notify} />;
}

export default function EmployeesPage() {
  return (
    <Suspense fallback={<div className="text-xs text-slate-500">Loading users...</div>}>
      <EmployeesContent />
    </Suspense>
  );
}
