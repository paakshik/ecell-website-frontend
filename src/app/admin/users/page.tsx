"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";

import adminApi from "@/lib/adminApi";
import DataTable, { type DataTableColumn } from "@/components/admin/DataTable";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { DEPARTMENTS, DEPARTMENT_LABELS } from "@/lib/departments";

import {
  errorText,
  roleLabel,
  type ApiUser,
  type RoleFilter,
} from "./userUtils";
import { buildUserColumns } from "./userColumns";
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
  const loadUsers = useCallback(async (showError = true) => {
    try {
      const { data } = await adminApi.get<{ data?: ApiUser[] }>(
        "/api/admin/users",
      );
      setUsers(data.data ?? []);
    } catch (err: unknown) {
      if (showError) toast.error(errorText(err, "Failed to load users"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authUser) return;
    void loadUsers();
  }, [authUser, loadUsers]);

  const handleRoleChange = async () => {
    if (!roleDialog) return;
    const { user, targetRole } = roleDialog;
    setUpdatingId(user.id);
    try {
      await adminApi.put(
        targetRole === "ADMIN"
          ? `/api/admin/make-admin/${user.id}`
          : `/api/admin/make-client/${user.id}`,
      );
      // Clear the old team link and team lead data, then reload the list so
      // the UI matches the database.
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id
            ? { ...u, role: targetRole, teamId: null, ledTeam: null }
            : u,
        ),
      );
      void loadUsers(false);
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

  const handleDepartmentChange = useCallback(
    async (user: ApiUser, value: string) => {
      setSavingDeptId(user.id);
      try {
        const { data } = await adminApi.patch<{
          data?: { department?: string | null };
        }>(`/api/admin/users/${user.id}/department`, { department: value });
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
    },
    [],
  );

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

  const columns = useMemo<DataTableColumn<ApiUser>[]>(
    () =>
      buildUserColumns({
        currentUserId: String(authUser?.id),
        updatingId,
        savingDeptId,
        onDepartmentChange: (u, value) => void handleDepartmentChange(u, value),
        onRoleDialog: setRoleDialog,
      }),
    [authUser?.id, updatingId, savingDeptId, handleDepartmentChange],
  );

  return (
    <div className="flex min-h-screen bg-[#f7f8fb] text-slate-900">
      <main className="admin-main flex min-w-0 flex-1 flex-col px-4 pt-6 pb-12 sm:px-6 lg:px-10 lg:pt-8">
        <div className="mx-auto w-full max-w-7xl space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-blue-600 uppercase">
                Admin / Users
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                User Management
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage member accounts, departments, and promote or demote admin
                privileges. Super admins are protected and cannot be demoted.
              </p>
            </div>
          </div>

          {/* Summary line */}
          <p className="text-sm text-slate-600">
            {users.length} account{users.length === 1 ? "" : "s"},{" "}
            {privilegedCount} admin
            {privilegedCount === 1 ? "" : "s"}
          </p>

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
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-400"
                >
                  <option value="ALL" className="bg-white">
                    All roles
                  </option>
                  <option value="SUPERADMIN" className="bg-white">
                    Super admin
                  </option>
                  <option value="ADMIN" className="bg-white">
                    Admin
                  </option>
                  <option value="CLIENT" className="bg-white">
                    Member
                  </option>
                </select>
                <select
                  aria-label="Filter by department"
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-400"
                >
                  <option value="ALL" className="bg-white">
                    All departments
                  </option>
                  <option value="NEEDS" className="bg-white">
                    Needs department ({needsDepartmentCount})
                  </option>
                  {DEPARTMENTS.map((code) => (
                    <option key={code} value={code} className="bg-white">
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
                <span className="font-semibold text-slate-900">
                  {roleDialog.user.name ?? roleDialog.user.email}
                </span>{" "}
                from{" "}
                <span className="font-semibold text-slate-900">
                  {roleLabel(roleDialog.user.role)}
                </span>{" "}
                to{" "}
                <span className="font-semibold text-slate-900">
                  {roleLabel(roleDialog.targetRole)}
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
