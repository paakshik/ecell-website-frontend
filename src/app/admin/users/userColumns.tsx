import { MoreHorizontal } from "lucide-react";
import type { DataTableColumn } from "@/components/admin/DataTable";
import { DEPARTMENTS, DEPARTMENT_LABELS } from "@/lib/departments";
import { useEffect, useRef, useState } from "react";
import {
  formatJoined,
  getInitials,
  roleLabel,
  type ApiUser,
} from "./userUtils";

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

function UserRowMenu({
  user,
  currentUserId,
  updatingId,
  onRoleDialog,
}: {
  user: ApiUser;
  currentUserId: string;
  updatingId: string | null;
  onRoleDialog: UserColumnsOptions["onRoleDialog"];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  if (user.role === "SUPERADMIN") {
    return (
      <span
        title="Super admins cannot be demoted"
        className="text-xs text-slate-500 italic"
      >
        Protected
      </span>
    );
  }
  if (user.id === currentUserId) {
    return <span className="text-xs text-slate-500 italic">You</span>;
  }

  const busy = updatingId === user.id;
  const canMakeAdmin = user.role !== "ADMIN";
  const canMakeClient = user.role !== "CLIENT";

  if (!canMakeAdmin && !canMakeClient) return null;

  return (
    <div ref={ref} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={busy}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 disabled:opacity-50"
      >
        {busy ? (
          <div className="h-3 w-3 animate-spin rounded-full border border-slate-400/30 border-t-slate-400" />
        ) : (
          <MoreHorizontal size={14} />
        )}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-1 w-40 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {canMakeAdmin && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onRoleDialog({ user, targetRole: "ADMIN" });
              }}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              Make Admin
            </button>
          )}
          {canMakeClient && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onRoleDialog({ user, targetRole: "CLIENT" });
              }}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              Make Member
            </button>
          )}
        </div>
      )}
    </div>
  );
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
                  <span className="rounded-md border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                    You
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
          className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-semibold ${getRoleBadge(u.role)}`}
        >
          {roleLabel(u.role)}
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
        <UserRowMenu
          user={u}
          currentUserId={currentUserId}
          updatingId={updatingId}
          onRoleDialog={onRoleDialog}
        />
      ),
    },
  ];
}
