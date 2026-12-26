"use client";

import React, { useState } from "react";
import {
  Briefcase,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  Loader2,
  Save,
} from "lucide-react";
import {
  useHRStore,
  type TicketPriority,
  type WorkTask,
  type WorkTaskStatus,
} from "@/lib/hr-store";
import { ConfirmModal } from "./ConfirmModal";

export function WorkProgressSection({
  onNotify,
}: {
  onNotify: (msg: string, variant?: "success" | "error") => void;
}) {
  const { state, dispatch, auth, hasPermission } = useHRStore();
  const isKh = state.language === "KH";
  const canAssign = hasPermission("users") || auth.roleId === "ROLE-HR";

  // Admin / HR Assign Work Form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignedToId, setAssignedToId] = useState(state.users[0]?.id || "");
  const [priority, setPriority] = useState<TicketPriority>("Medium");
  const [dueDate, setDueDate] = useState("2026-12-30");

  // Local draft edits for Normal User / Admin progress updates
  const [draftProgress, setDraftProgress] = useState<Record<string, number>>({});
  const [draftStatus, setDraftStatus] = useState<
    Record<string, WorkTaskStatus>
  >({});
  const [draftNote, setDraftNote] = useState<Record<string, string>>({});
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const effectiveAssignId = state.users.some((u) => u.id === assignedToId)
    ? assignedToId
    : state.users[0]?.id || "";

  const allTasks = state.workTasks || [];
  const visibleTasks = canAssign
    ? allTasks
    : allTasks.filter(
        (t) =>
          t.assignedToId === auth.userId ||
          t.assignedToName.toLowerCase() === auth.adminName.toLowerCase()
      );

  const handleAssign = () => {
    if (!title.trim()) {
      onNotify(
        isKh ? "សូមបញ្ចូលចំណងជើងការងារ" : "Please enter a work title",
        "error"
      );
      return;
    }
    if (!effectiveAssignId) {
      onNotify(
        isKh ? "សូមបង្កើតអ្នកប្រើប្រាស់ជាមុនសិន" : "Create a user first",
        "error"
      );
      return;
    }
    const targetUser = state.users.find((u) => u.id === effectiveAssignId);
    dispatch({
      type: "ADD_WORK_TASK",
      task: {
        title: title.trim(),
        description: description.trim() || "Assigned by HR / Admin",
        assignedToId: effectiveAssignId,
        assignedToName: targetUser?.name || "Employee",
        assignedBy: auth.adminName,
        priority,
        dueDate,
      },
    });
    setTitle("");
    setDescription("");
    onNotify(
      isKh
        ? `បានប្រគល់ការងារទៅ ${targetUser?.name || ""}`
        : `Assigned work to ${targetUser?.name || "employee"}`
    );
  };

  const handleSaveProgress = (task: WorkTask) => {
    const nextStatus = draftStatus[task.id] ?? task.status;
    const rawProgress = draftProgress[task.id] ?? task.progress;
    const nextProgress =
      nextStatus === "Completed"
        ? 100
        : nextStatus === "Pending" && rawProgress === 100
        ? 0
        : rawProgress;
    const nextNote = draftNote[task.id] ?? task.progressNote ?? "";

    dispatch({
      type: "UPDATE_WORK_PROGRESS",
      id: task.id,
      status: nextStatus,
      progress: nextProgress,
      progressNote: nextNote,
      actorName: auth.adminName,
    });
    onNotify(
      isKh
        ? `បានធ្វើបច្ចុប្បន្នភាពដំណើរការការងារ (${nextProgress}%)`
        : `Updated work progress to ${nextStatus} (${nextProgress}%)`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EBF2FF] text-[#0C2D6B] flex items-center justify-center">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#0C2D6B]">
              {canAssign
                ? isKh
                  ? "ប្រគល់ និងតាមដានដំណើរការការងារ (Work Progress)"
                  : "Work Assignments & Processing Progress"
                : isKh
                ? "ដំណើរការការងាររបស់ខ្ញុំ (My Processing Work)"
                : "My Work & Processing Progress"}
            </h2>
            <p className="text-xs text-slate-500">
              {canAssign
                ? isKh
                  ? "HR ឬ Admin អាចប្រគល់ការងារឱ្យបុគ្គលិក និងតាមដានវឌ្ឍនភាព"
                  : "Drop/assign work tasks to employees and monitor live processing updates"
                : isKh
                ? "មើលការងារដែល HR/Admin បានប្រគល់ និងធ្វើបច្ចុប្បន្នភាពដំណើរការ"
                : "View work dropped by HR/Admin and update your processing progress"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1 rounded-full bg-[#FFF8E7] text-[#B7791F] font-semibold">
            {isKh ? "កំពុងដំណើរការ" : "Processing"}:{" "}
            {visibleTasks.filter((t) => t.status === "Processing").length}
          </span>
          <span className="px-3 py-1 rounded-full bg-[#E8F5E9] text-[#22543D] font-semibold">
            {isKh ? "បានបញ្ចប់" : "Completed"}:{" "}
            {visibleTasks.filter((t) => t.status === "Completed").length}
          </span>
        </div>
      </div>

      {/* Admin / HR Assign Work Form */}
      {canAssign && (
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-xs space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#0C2D6B]">
            {isKh ? "ប្រគល់ការងារថ្មីទៅបុគ្គលិក" : "Drop / Assign New Work"}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 text-xs">
            <input
              type="text"
              placeholder={isKh ? "ឈ្មោះការងារ..." : "Work task title..."}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="md:col-span-2 bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3.5 py-2.5"
            />
            <select
              value={effectiveAssignId}
              onChange={(e) => setAssignedToId(e.target.value)}
              className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2.5 font-semibold"
            >
              {state.users.length === 0 ? (
                <option value="">No users yet</option>
              ) : (
                state.users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.department})
                  </option>
                ))
              )}
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TicketPriority)}
              className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2.5"
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
              <option>Urgent</option>
            </select>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2.5"
            />
          </div>
          <div className="flex flex-wrap gap-2.5 text-xs">
            <input
              type="text"
              placeholder={
                isKh ? "ព័ត៌មានលម្អិតអំពីការងារ..." : "Work instructions / details..."
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="flex-1 min-w-[220px] bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3.5 py-2.5"
            />
            <button
              type="button"
              onClick={handleAssign}
              className="px-4 py-2.5 rounded-xl bg-[#0C2D6B] hover:bg-[#1E50A2] text-white font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {isKh ? "ប្រគល់ការងារ" : "Assign Work"}
            </button>
          </div>
        </div>
      )}

      {/* Work Tasks List with Processing Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {visibleTasks.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl p-8 border border-[#E2E8F0] text-center text-xs text-slate-400">
            {isKh
              ? "មិនទាន់មានការងារដែលបានប្រគល់ទេ។"
              : "No work tasks assigned yet."}
          </div>
        ) : (
          visibleTasks.map((task) => {
            const currentStatus = draftStatus[task.id] ?? task.status;
            const currentProgress = draftProgress[task.id] ?? task.progress;
            const currentNote = draftNote[task.id] ?? task.progressNote ?? "";

            return (
              <div
                key={task.id}
                className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-xs card-hover space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono font-bold text-[#1E50A2]">
                        {task.id}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          task.priority === "Urgent" || task.priority === "High"
                            ? "bg-[#FEE8E6] text-[#C53030]"
                            : "bg-[#FFF8E7] text-[#B7791F]"
                        }`}
                      >
                        {task.priority}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0C2D6B] mt-1">
                      {task.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {task.description}
                    </p>
                  </div>

                  {canAssign && (
                    <button
                      type="button"
                      onClick={() => setDeleteId(task.id)}
                      className="p-1.5 rounded-lg hover:bg-[#FEE8E6] text-slate-400 hover:text-[#C53030] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 bg-[#F5F7FB] px-3 py-2 rounded-xl">
                  <span>
                    {isKh ? "ទទួលបន្ទុក៖" : "Assigned to:"}{" "}
                    <b className="text-[#0C2D6B]">{task.assignedToName}</b>
                  </span>
                  <span>
                    {isKh ? "ផុតកំណត់៖" : "Due:"} <b>{task.dueDate}</b> ·{" "}
                    {task.updatedAt}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-600">
                      {isKh ? "វឌ្ឍនភាពការងារ" : "Processing Progress"}
                    </span>
                    <span className="font-mono font-bold text-[#0C2D6B]">
                      {currentProgress}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-[#F5F7FB] rounded-full overflow-hidden border border-[#E2E8F0]">
                    <div
                      className={`h-full transition-all duration-300 ${
                        currentStatus === "Completed"
                          ? "bg-[#22543D]"
                          : currentStatus === "Processing"
                          ? "bg-[#1E50A2]"
                          : "bg-amber-500"
                      }`}
                      style={{ width: `${currentProgress}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={currentProgress}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setDraftProgress((p) => ({ ...p, [task.id]: val }));
                      setDraftStatus((p) => ({
                        ...p,
                        [task.id]:
                          val === 100
                            ? "Completed"
                            : val > 0
                            ? "Processing"
                            : "Pending",
                      }));
                    }}
                    className="w-full accent-[#0C2D6B] cursor-pointer"
                  />
                </div>

                {/* Processing Status Buttons */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {(
                    [
                      { id: "Pending", label: isKh ? "រង់ចាំ" : "Pending", icon: Clock },
                      {
                        id: "Processing",
                        label: isKh ? "កំពុងដំណើរការ" : "Processing",
                        icon: Loader2,
                      },
                      {
                        id: "Completed",
                        label: isKh ? "បានបញ្ចប់" : "Completed",
                        icon: CheckCircle2,
                      },
                    ] as const
                  ).map((st) => {
                    const Icon = st.icon;
                    const active = currentStatus === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setDraftStatus((p) => ({ ...p, [task.id]: st.id }));
                          if (st.id === "Completed") {
                            setDraftProgress((p) => ({ ...p, [task.id]: 100 }));
                          } else if (
                            st.id === "Processing" &&
                            currentProgress === 0
                          ) {
                            setDraftProgress((p) => ({ ...p, [task.id]: 25 }));
                          }
                        }}
                        className={`px-3 py-1.5 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                          active
                            ? st.id === "Completed"
                              ? "bg-[#22543D] text-white"
                              : st.id === "Processing"
                              ? "bg-[#1E50A2] text-white"
                              : "bg-[#B7791F] text-white"
                            : "bg-[#F5F7FB] border border-[#E2E8F0] text-slate-600"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {st.label}
                      </button>
                    );
                  })}
                </div>

                {/* Note & Save Button */}
                <div className="flex gap-2 text-xs pt-1">
                  <input
                    type="text"
                    placeholder={
                      isKh
                        ? "កំណត់ត្រាដំណើរការ..."
                        : "Add processing note..."
                    }
                    value={currentNote}
                    onChange={(e) =>
                      setDraftNote((p) => ({ ...p, [task.id]: e.target.value }))
                    }
                    className="flex-1 bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveProgress(task)}
                    className="px-4 py-2 rounded-xl bg-[#0C2D6B] hover:bg-[#1E50A2] text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {isKh ? "រក្សាទុក" : "Update"}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <ConfirmModal
        open={!!deleteId}
        title="Delete Work Task"
        message="Remove this assigned work task?"
        onConfirm={() => {
          if (deleteId) {
            dispatch({ type: "DELETE_WORK_TASK", id: deleteId });
            onNotify("Work task deleted");
          }
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
