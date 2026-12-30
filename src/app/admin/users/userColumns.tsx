import { Shield, ShieldOff } from "lucide-react";
import type { DataTableColumn } from "@/components/admin/DataTable";
import { DEPARTMENTS, DEPARTMENT_LABELS } from "@/lib/departments";
import { formatJoined, getInitials, type ApiUser } from "./userUtils";

function getRoleBadge(role: string) {
  switch (role) {
    case "SUPERADMIN":
      return "border-red-200 bg-red-50 text-red-700";
    case "ADMIN":
      return "border-blue-200 bg-blue-50 text-blue-700";
    default:
      return "border-slate-200 bg-slate-100 text-slate-700";
  }
}

function getAvatarTone(role: string) {
  switch (role) {
    case "SUPERADMIN":
      return "border-red-200 bg-red-50 text-red-700";
    case "ADMIN":
      return "border-blue-200 bg-blue-50 text-blue-700";
    default:
      return "border-slate-200 bg-slate-100 text-slate-500";
  }
}

export interface UserColumnsOptions {
  currentUserId: string;
  updatingId: string | null;
  savingDeptId: string | null;
  onDepartmentChange: (user: ApiUser, value: string) => void;
  onRoleDialog: (dialog: {
    user: ApiUser;
    targetRole: "ADMIN" | "CLIENT";
  }) => void;
}

export function buildUserColumns({
  currentUserId,
  updatingId,
  savingDeptId,
  onDepartmentChange,
  onRoleDialog,
}: UserColumnsOptions): DataTableColumn<ApiUser>[] {
  return [
    {
      id: "name",
      header: "User",
      value: (u) => u.name ?? "",
      render: (u) => {
        const isYou = u.id === currentUserId;
        return (
          <div className="flex items-center gap-3">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${getAvatarTone(u.role)}`}
            >
              {getInitials(u.name, u.email)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate font-semibold text-slate-900">
                  {u.name ?? "—"}
                </p>
                {isYou && (
                  <span className="rounded-md border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 uppercase">
                    YOU
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                {formatJoined(u.createdAt)}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      id: "email",
      header: "Email",
      value: (u) => u.email,
      render: (u) => (
        <p className="truncate text-sm text-slate-700">{u.email}</p>
      ),
    },
    {
      id: "role",
      header: "Role",
      value: (u) => u.role,
      render: (u) => (
        <span
          className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-semibold uppercase ${getRoleBadge(u.role)}`}
        >
          {u.role}
        </span>
      ),
    },
    {
      id: "department",
      header: "Department",
      value: (u) => u.department ?? "",
      render: (u) => {
        const current = u.department ?? "";
        return (
          <select
            aria-label={`Department for ${u.name ?? u.email}`}
            value={current}
            disabled={savingDeptId === u.id}
            onChange={(e) => onDepartmentChange(u, e.target.value)}
            className={`min-w-[165px] rounded-lg border px-3 py-1.5 text-xs transition-colors outline-none disabled:opacity-50 ${
              current
                ? "border-slate-200 bg-slate-50 text-slate-700 focus:border-blue-400"
                : "border-amber-200 bg-amber-50 text-amber-700 focus:border-amber-400"
            }`}
          >
            <option value="" className="bg-white text-slate-900">
              Needs department
            </option>
            {DEPARTMENTS.map((code) => (
              <option
                key={code}
                value={code}
                className="bg-white text-slate-900"
              >
                {code} — {DEPARTMENT_LABELS[code]}
              </option>
            ))}
          </select>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      headerClassName: "text-right",
      className: "text-right",
      render: (u) => (
        <div className="flex items-center justify-end gap-2">
          {u.role === "SUPERADMIN" ? (
            <span className="text-xs text-slate-500 italic">Protected</span>
          ) : u.id === currentUserId ? (
            <span className="text-xs text-slate-500 italic">You</span>
          ) : (
            <>
              {u.role !== "ADMIN" && (
                <button
                  type="button"
                  onClick={() => onRoleDialog({ user: u, targetRole: "ADMIN" })}
                  disabled={updatingId === u.id}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-all hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {updatingId === u.id ? (
                    <div className="h-3 w-3 animate-spin rounded-full border border-white/30 border-t-white" />
                  ) : (
                    <Shield size={13} />
                  )}
                  <span>Make Admin</span>
                </button>
              )}

              {u.role !== "CLIENT" && (
                <button
                  type="button"
                  onClick={() =>
                    onRoleDialog({ user: u, targetRole: "CLIENT" })
                  }
                  disabled={updatingId === u.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {updatingId === u.id ? (
                    <div className="h-3 w-3 animate-spin rounded-full border border-slate-400/30 border-t-slate-400" />
                  ) : (
                    <ShieldOff size={13} />
                  )}
                  <span>Make Client</span>
                </button>
              )}
            </>
          )}
        </div>
      ),
    },
  ];
}
