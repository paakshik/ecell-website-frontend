/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-floating-promises */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Shield, ShieldOff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

import api from "@/lib/axios";
import DataTable, { type DataTableColumn } from "@/components/admin/DataTable";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { DEPARTMENTS, DEPARTMENT_LABELS } from "@/lib/departments";

// The backend sends { error } for 401/403 and { message } for other errors.
type ApiErrorBody = { error?: string; message?: string };

function errorText(err: unknown, fallback: string) {
  const body = (err as { response?: { data?: ApiErrorBody } }).response?.data;
  return body?.error ?? body?.message ?? fallback;
}

interface ApiUser {
  id: string;
  name: string;
  email: string;
  role: string;
  department?: string | null;
  teamId?: string | null;
  ledTeam?: { id: string; name: string; slug: string } | null;
  createdAt: string;
}

type RoleFilter = "ALL" | "SUPERADMIN" | "ADMIN" | "CLIENT";

function getInitials(name?: string | null, email?: string) {
  const trimmedName = name?.trim();
  const emailHandle = email?.split("@")[0]?.trim();
  const source =
    trimmedName && trimmedName.length > 0
      ? trimmedName
      : emailHandle && emailHandle.length > 0
        ? emailHandle
        : "U";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

function formatJoined(dateStr?: string) {
  if (!dateStr) return "Member";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "Member";
  return `Joined ${d.toLocaleDateString("en-US", { month: "short", year: "numeric" })}`;
}

export default function AdminUsersPage() {
  const { user: authUser, loading: isLoading } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [savingDeptId, setSavingDeptId] = useState<string | null>(null);
  const [departmentFilter, setDepartmentFilter] = useState<string>("ALL");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [roleDialog, setRoleDialog] = useState<{
    user: ApiUser;
    targetRole: "ADMIN" | "CLIENT";
  } | null>(null);

  // Redirect if not admin/superadmin
  useEffect(() => {
    if (
      !isLoading &&
      (!authUser ||
        (authUser.role !== "ADMIN" && authUser.role !== "SUPERADMIN"))
    ) {
      toast.error("Access denied. Admin privileges required.");
      router.push("/dashboard");
    }
  }, [isLoading, authUser, router]);

  // Fetch all users
  useEffect(() => {
    if (!authUser) return;
    const fetchUsers = async () => {
      try {
        const { data } = await api.get("/admin/users");
        setUsers(data.data ?? []);
      } catch (err: unknown) {
        toast.error(errorText(err, "Failed to load users"));
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, [authUser]);

  const handleRoleChange = async () => {
    if (!roleDialog) return;
    const { user, targetRole } = roleDialog;
    setUpdatingId(user.id);
    try {
      await api.put(
        targetRole === "ADMIN"
          ? `/admin/make-admin/${user.id}`
          : `/admin/make-client/${user.id}`,
      );
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id
            ? { ...u, role: targetRole, teamId: null, ledTeam: null }
            : u,
        ),
      );
      toast.success(
        targetRole === "ADMIN"
          ? "User promoted to Admin!"
          : "User demoted to Client",
      );
      setRoleDialog(null);
    } catch (err: unknown) {
      toast.error(errorText(err, "Failed to update role"));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDepartmentChange = async (user: ApiUser, value: string) => {
    setSavingDeptId(user.id);
    try {
      const { data } = await api.patch<{
        data?: { department?: string | null };
      }>(`/admin/users/${user.id}/department`, { department: value });
      const saved = data.data?.department ?? (value || null);
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, department: saved } : u)),
      );
      toast.success(
        saved ? `Department set to ${saved}` : "Department cleared",
      );
    } catch (err: unknown) {
      toast.error(errorText(err, "Failed to update department"));
    } finally {
      setSavingDeptId(null);
    }
  };

  const visibleUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (departmentFilter === "ALL") return true;
      if (departmentFilter === "NEEDS") {
        return !u.department || u.department === "UNKNOWN";
      }
      return u.department === departmentFilter;
    });
  }, [users, departmentFilter, roleFilter]);

  const needsDepartmentCount = useMemo(
    () =>
      users.filter((u) => !u.department || u.department === "UNKNOWN").length,
    [users],
  );

  const privilegedCount = useMemo(
    () =>
      users.filter((u) => u.role === "ADMIN" || u.role === "SUPERADMIN").length,
    [users],
  );

  const standardCount = useMemo(
    () => users.filter((u) => u.role === "CLIENT").length,
    [users],
  );

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "SUPERADMIN":
        return "border-red-500/35 bg-red-500/15 text-red-300";
      case "ADMIN":
        return "border-blue-500/35 bg-blue-500/15 text-blue-300";
      default:
        return "border-slate-500/30 bg-slate-500/10 text-slate-300";
    }
  };

  const getAvatarTone = (role: string) => {
    switch (role) {
      case "SUPERADMIN":
        return "border-red-500/35 bg-red-500/15 text-red-300";
      case "ADMIN":
        return "border-blue-500/35 bg-blue-500/15 text-blue-300";
      default:
        return "border-white/[0.12] bg-[#111a2e] text-slate-300";
    }
  };

  const columns = useMemo<DataTableColumn<ApiUser>[]>(
    () => [
      {
        id: "name",
        header: "User",
        value: (u) => u.name ?? "",
        render: (u) => {
          const isYou = u.id === String(authUser?.id);
          return (
            <div className="flex items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${getAvatarTone(u.role)}`}
              >
                {getInitials(u.name, u.email)}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate font-semibold text-white">
                    {u.name ?? "—"}
                  </p>
                  {isYou && (
                    <span className="rounded-md border border-blue-500/35 bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-blue-300 uppercase">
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
          <p className="truncate text-sm text-slate-300">{u.email}</p>
        ),
      },
      {
        id: "role",
        header: "Role",
        value: (u) => u.role,
        render: (u) => (
          <span
            className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wider uppercase ${getRoleBadge(u.role)}`}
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
              onChange={(e) => void handleDepartmentChange(u, e.target.value)}
              className={`min-w-[165px] rounded-xl border px-3 py-1.5 text-xs transition-colors outline-none disabled:opacity-50 ${
                current
                  ? "border-white/[0.09] bg-[#070d1b] text-slate-200 focus:border-blue-500/50"
                  : "border-amber-500/35 bg-amber-500/10 text-amber-300 focus:border-amber-400"
              }`}
            >
              <option value="" className="bg-[#0b1222] text-white">
                Needs department
              </option>
              {DEPARTMENTS.map((code) => (
                <option
                  key={code}
                  value={code}
                  className="bg-[#0b1222] text-white"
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
            ) : u.id === String(authUser?.id) ? (
              <span className="text-xs text-slate-500 italic">You</span>
            ) : (
              <>
                {u.role !== "ADMIN" && (
                  <button
                    type="button"
                    onClick={() =>
                      setRoleDialog({ user: u, targetRole: "ADMIN" })
                    }
                    disabled={updatingId === u.id}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-[0_0_16px_rgba(37,99,235,0.28)] transition-all hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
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
                      setRoleDialog({ user: u, targetRole: "CLIENT" })
                    }
                    disabled={updatingId === u.id}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#070d1b] px-3.5 py-1.5 text-xs font-semibold text-slate-300 transition-all hover:border-white/20 hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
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
    ],
    [authUser?.id, updatingId, savingDeptId],
  );

  return (
    <div className="admin-canvas flex min-h-screen text-white">
      <main className="admin-main flex min-w-0 flex-1 flex-col px-4 pt-6 pb-12 sm:px-6 lg:pt-8 xl:px-8 2xl:px-10 2xl:pt-10">
        <div className="mx-auto w-full max-w-7xl space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-blue-400/90 uppercase">
                ADMIN / USERS
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                User Management
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Manage member accounts, departments, and promote or demote admin
                privileges
              </p>
            </div>
          </div>

          {/* 3 KPI Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-[#0b1222]/90 p-5 shadow-[0_8px_30px_rgba(0,0,0,0.28)]">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.12em] text-slate-400 uppercase">
                  TOTAL ACCOUNTS
                </p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-white">
                  {users.length}
                </p>
              </div>
              <span className="rounded-full border border-white/[0.1] bg-white/[0.04] px-3 py-1 text-xs font-medium text-slate-300">
                Active
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-[#0b1222]/90 p-5 shadow-[0_8px_30px_rgba(0,0,0,0.28)]">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.12em] text-slate-400 uppercase">
                  ADMINS &amp; SUPERADMINS
                </p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-blue-400">
                  {privilegedCount}
                </p>
              </div>
              <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-300">
                Privileged
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-[#0b1222]/90 p-5 shadow-[0_8px_30px_rgba(0,0,0,0.28)]">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.12em] text-slate-400 uppercase">
                  STANDARD MEMBERS
                </p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-white">
                  {standardCount}
                </p>
              </div>
              <span className="rounded-full border border-white/[0.1] bg-white/[0.04] px-3 py-1 text-xs font-medium text-slate-300">
                Client Role
              </span>
            </div>
          </div>

          {/* Users Table */}
          <DataTable
            columns={columns}
            rows={visibleUsers}
            getRowId={(u) => u.id}
            loading={loading}
            searchPlaceholder="Search by name or email..."
            emptyMessage="No users found."
            exportFileName="users.csv"
            toolbar={
              <>
                <select
                  aria-label="Filter by role"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
                  className="rounded-xl border border-white/[0.08] bg-[#070d1b] px-3 py-2 text-xs text-white outline-none focus:border-blue-500/50"
                >
                  <option value="ALL" className="bg-[#0b1222]">
                    All Roles
                  </option>
                  <option value="SUPERADMIN" className="bg-[#0b1222]">
                    SUPERADMIN
                  </option>
                  <option value="ADMIN" className="bg-[#0b1222]">
                    ADMIN
                  </option>
                  <option value="CLIENT" className="bg-[#0b1222]">
                    CLIENT
                  </option>
                </select>
                <select
                  aria-label="Filter by department"
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="rounded-xl border border-white/[0.08] bg-[#070d1b] px-3 py-2 text-xs text-white outline-none focus:border-blue-500/50"
                >
                  <option value="ALL" className="bg-[#0b1222]">
                    All departments
                  </option>
                  <option value="NEEDS" className="bg-[#0b1222]">
                    Needs department ({needsDepartmentCount})
                  </option>
                  {DEPARTMENTS.map((code) => (
                    <option key={code} value={code} className="bg-[#0b1222]">
                      {code} — {DEPARTMENT_LABELS[code]}
                    </option>
                  ))}
                </select>
              </>
            }
          />
        </div>

        <ConfirmDialog
          open={roleDialog !== null}
          title={
            roleDialog?.targetRole === "ADMIN"
              ? "Promote to Admin"
              : "Demote to Client"
          }
          message={
            roleDialog ? (
              <>
                Are you sure you want to{" "}
                {roleDialog.targetRole === "ADMIN" ? "promote" : "demote"}{" "}
                <span className="font-semibold text-white">
                  {roleDialog.user.name ?? roleDialog.user.email}
                </span>{" "}
                from{" "}
                <span className="font-semibold text-white">
                  {roleDialog.user.role}
                </span>{" "}
                to{" "}
                <span className="font-semibold text-white">
                  {roleDialog.targetRole}
                </span>
                ? This will change the user&apos;s permissions.
              </>
            ) : (
              ""
            )
          }
          confirmLabel={
            roleDialog?.targetRole === "ADMIN" ? "Yes, Promote" : "Yes, Demote"
          }
          variant={roleDialog?.targetRole === "ADMIN" ? "primary" : "warning"}
          loading={updatingId !== null}
          onConfirm={() => void handleRoleChange()}
          onCancel={() => {
            if (updatingId === null) setRoleDialog(null);
          }}
        />
      </main>
    </div>
  );
}
