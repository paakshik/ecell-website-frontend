"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserX,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import adminApi from "@/lib/adminApi";
import { downloadBlob } from "@/lib/download";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import AdminLoader from "@/components/admin/AdminLoader";
import {
  errorText,
  getInitials,
  EMPTY_FORM,
  type ApiTeam,
  type TeamMember,
  type MemberForm,
} from "./teamUtils";
import MemberDrawer from "./MemberDrawer";

export default function AdminTeamPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPERADMIN";
  // Only a SUPERADMIN may deactivate, reactivate or remove members.
  const canChangeStatus = user?.role === "SUPERADMIN";

  const [teams, setTeams] = useState<ApiTeam[]>([]);
  const [teamId, setTeamId] = useState<string>("");
  const [teamName, setTeamName] = useState<string>("");

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<"true" | "false" | "all">(
    "true",
  );

  const [drawer, setDrawer] = useState<
    { mode: "add" } | { mode: "edit"; member: TeamMember } | null
  >(null);
  const [form, setForm] = useState<MemberForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<TeamMember | null>(null);
  const [statusTarget, setStatusTarget] = useState<TeamMember | null>(null);

  // Debounce the search box.
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Load the team list for the selector (admins only).
  useEffect(() => {
    if (!isAdmin) return;
    const load = async () => {
      try {
        const res = await adminApi.get<{ data?: ApiTeam[] }>(
          "/api/admin/teams",
        );
        const list = (res.data.data ?? []).filter((t) => t.isActive);
        setTeams(list);
        setTeamId((prev) => prev || (list[0]?.id ?? ""));
      } catch (err) {
        toast.error(errorText(err, "Failed to load teams"));
      }
    };
    void load();
  }, [isAdmin]);

  const loadMembers = useCallback(async () => {
    if (!user) return;
    if (isAdmin && !teamId) return;
    setLoading(true);
    try {
      const params: Record<string, string> = { active: activeFilter };
      if (search) params.search = search;
      if (isAdmin) params.teamId = teamId;
      const res = await adminApi.get<{
        team?: { id: string; name: string; slug: string } | null;
        data?: TeamMember[];
      }>("/api/admin/team", { params });
      setMembers(res.data.data ?? []);
      setTeamName(res.data.team?.name ?? "");
    } catch (err) {
      toast.error(errorText(err, "Failed to load team members"));
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin, teamId, activeFilter, search]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const selectedTeamName = useMemo(
    () => teams.find((t) => t.id === teamId)?.name ?? teamName,
    [teams, teamId, teamName],
  );

  const selectedTeamSlug = useMemo(
    () => teams.find((t) => t.id === teamId)?.slug ?? "team",
    [teams, teamId],
  );

  const activeCount = useMemo(
    () => members.filter((m) => m.isActive).length,
    [members],
  );

  const leadsCount = useMemo(
    () =>
      members.filter((m) => m.position === "Lead" || m.position === "Co-lead")
        .length,
    [members],
  );

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setDrawer({ mode: "add" });
  };

  const openEdit = (member: TeamMember) => {
    setForm({
      name: member.name,
      email: member.email,
      phone: member.phone ?? "",
      scholarId: member.scholarId ?? "",
      department: member.department ?? "",
      year: member.year ?? "",
      position: member.position ?? "",
    });
    setDrawer({ mode: "edit", member });
  };

  const handleSubmit = async () => {
    if (!drawer || saving) return;
    if (!form.name.trim() || !form.email.trim()) {
      toast.error("Name and email are required");
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, string> = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        scholarId: form.scholarId.trim(),
        department: form.department,
        year: form.year.trim(),
        position: form.position,
      };

      if (drawer.mode === "add") {
        if (isAdmin) payload.teamId = teamId;
        const res = await adminApi.post<{
          message?: string;
          emailSent?: boolean;
          warning?: string;
        }>("/api/admin/team", payload);
        if (res.data.emailSent === false) {
          toast.error(
            res.data.warning ??
              "Member added, but the welcome email could not be sent.",
          );
        } else {
          toast.success(res.data.message ?? "Member added");
        }
      } else {
        const res = await adminApi.patch<{ message?: string }>(
          `/api/admin/team/${drawer.member.id}`,
          payload,
        );
        toast.success(res.data.message ?? "Member updated");
      }
      setDrawer(null);
      await loadMembers();
    } catch (err) {
      toast.error(
        errorText(
          err,
          drawer.mode === "add"
            ? "Failed to add member"
            : "Failed to update member",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmToggleActive = async () => {
    const member = statusTarget;
    if (!member || busyId || !canChangeStatus) return;
    setBusyId(member.id);
    try {
      await adminApi.patch(`/api/admin/team/${member.id}`, {
        isActive: !member.isActive,
      });
      toast.success(
        member.isActive ? "Member set to inactive" : "Member set to active",
      );
      setStatusTarget(null);
      await loadMembers();
    } catch (err) {
      toast.error(errorText(err, "Failed to change status"));
    } finally {
      setBusyId(null);
    }
  };

  const confirmRemove = async () => {
    const member = removeTarget;
    if (!member || busyId) return;
    setBusyId(member.id);
    try {
      await adminApi.delete(`/api/admin/team/${member.id}`);
      toast.success("Member removed");
      setRemoveTarget(null);
      await loadMembers();
    } catch (err) {
      toast.error(errorText(err, "Failed to remove member"));
    } finally {
      setBusyId(null);
    }
  };

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const res = await adminApi.get<Blob>("/api/admin/team/export", {
        params: {
          ...(teamId ? { teamId } : {}),
          active: activeFilter,
        },
        responseType: "blob",
      });
      downloadBlob(res.data, `${selectedTeamSlug}-members.csv`);
      toast.success("CSV downloaded");
    } catch (err) {
      toast.error(errorText(err, "Failed to export CSV"));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#f7f8fb] text-slate-900">
      <main className="admin-main min-w-0 flex-1 px-4 pt-6 pb-12 sm:px-6 lg:px-10 lg:pt-8">
        <div className="mx-auto w-full max-w-7xl space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-blue-600 uppercase">
                ADMIN / TEAM
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Team Management
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Pick a team and manage its members.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isAdmin && (
                <>
                  <select
                    aria-label="Select team"
                    value={teamId}
                    onChange={(e) => setTeamId(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-400"
                  >
                    {teams.length === 0 && (
                      <option value="" className="bg-white">
                        Loading teams...
                      </option>
                    )}
                    {teams.map((team) => (
                      <option
                        key={team.id}
                        value={team.id}
                        className="bg-white"
                      >
                        {team.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={exporting || !teamId}
                    onClick={() => void handleExport()}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Download className="h-4 w-4" />
                    {exporting ? "Exporting..." : "Export CSV"}
                  </button>
                </>
              )}
              <button
                type="button"
                disabled={isAdmin && !teamId}
                onClick={openAdd}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
                Add member
              </button>
            </div>
          </div>

          {/* Summary Pills */}
          <div className="flex flex-wrap items-center gap-2.5">
            {selectedTeamName && (
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                {selectedTeamName}
              </span>
            )}
            <span className="rounded-full border border-slate-200 bg-white px-3.5 py-1 text-xs font-medium text-slate-700">
              {members.length} shown
            </span>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-medium text-emerald-700">
              {activeCount} active
            </span>
            <span className="rounded-full border border-slate-200 bg-white px-3.5 py-1 text-xs font-medium text-slate-700">
              {leadsCount} leads / co-leads
            </span>
          </div>

          {/* Table Card with Integrated Toolbar */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="relative w-full sm:max-w-sm">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  aria-label="Search members"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by name or email..."
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-10 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-blue-400 focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div className="flex items-center gap-3">
                <select
                  aria-label="Filter by status"
                  value={activeFilter}
                  onChange={(e) =>
                    setActiveFilter(e.target.value as "true" | "false" | "all")
                  }
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-400"
                >
                  <option value="true" className="bg-white">
                    Active
                  </option>
                  <option value="false" className="bg-white">
                    Inactive
                  </option>
                  <option value="all" className="bg-white">
                    All
                  </option>
                </select>
                <span className="text-xs whitespace-nowrap text-slate-500">
                  {members.length} member{members.length === 1 ? "" : "s"}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                    <th className="px-4 py-3.5">Member</th>
                    <th className="px-4 py-3.5">Email</th>
                    <th className="px-4 py-3.5">Phone</th>
                    <th className="px-4 py-3.5">Scholar ID</th>
                    <th className="px-4 py-3.5">Department</th>
                    <th className="px-4 py-3.5">Year</th>
                    <th className="px-4 py-3.5">Position</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="px-4 py-14 text-center text-slate-500"
                      >
                        <AdminLoader
                          label="Loading members..."
                          bordered={false}
                          className="py-10"
                        />
                      </td>
                    </tr>
                  ) : members.length === 0 ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="px-4 py-14 text-center text-slate-500"
                      >
                        No members found.
                      </td>
                    </tr>
                  ) : (
                    members.map((member) => (
                      <tr
                        key={member.id}
                        className="transition-colors hover:bg-slate-50"
                      >
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-blue-50 text-[11px] font-bold text-blue-700">
                              {getInitials(member.name)}
                            </div>
                            <span className="font-semibold text-slate-900">
                              {member.name}
                            </span>
                          </div>
                        </td>
                        <td className="max-w-[220px] truncate px-4 py-3.5 text-slate-700">
                          {member.email}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-500">
                          {member.phone ?? "—"}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-500">
                          {member.scholarId ?? "—"}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-500">
                          {member.department ?? "—"}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-500">
                          {member.year ?? "—"}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {member.position ? (
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                member.position === "Lead"
                                  ? "border-blue-200 bg-blue-50 text-blue-700"
                                  : member.position === "Co-lead"
                                    ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                                    : "border-slate-200 bg-slate-100 text-slate-700"
                              }`}
                            >
                              {member.position}
                            </span>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              member.isActive
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-slate-200 bg-slate-100 text-slate-500"
                            }`}
                          >
                            {member.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              title="Edit"
                              disabled={busyId === member.id}
                              onClick={() => openEdit(member)}
                              className="rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            {canChangeStatus && (
                              <button
                                type="button"
                                title={
                                  member.isActive
                                    ? "Set inactive"
                                    : "Set active"
                                }
                                disabled={busyId === member.id}
                                onClick={() => setStatusTarget(member)}
                                className={`rounded-lg border p-1.5 transition-colors disabled:opacity-40 ${
                                  member.isActive
                                    ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                                    : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                }`}
                              >
                                {member.isActive ? (
                                  <UserX className="h-3.5 w-3.5" />
                                ) : (
                                  <UserCheck className="h-3.5 w-3.5" />
                                )}
                              </button>
                            )}
                            {canChangeStatus && (
                              <button
                                type="button"
                                title="Remove"
                                disabled={
                                  busyId === member.id || !member.isActive
                                }
                                onClick={() => setRemoveTarget(member)}
                                className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-700 transition-colors hover:bg-red-100 disabled:opacity-40"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Add / Edit drawer */}
        {drawer && (
          <MemberDrawer
            drawer={drawer}
            form={form}
            setForm={setForm}
            saving={saving}
            selectedTeamName={selectedTeamName}
            onClose={() => setDrawer(null)}
            onSubmit={() => void handleSubmit()}
          />
        )}
        <ConfirmDialog
          open={removeTarget !== null}
          title="Remove member?"
          message={
            removeTarget
              ? `Remove ${removeTarget.name} from the team? The row is kept as inactive.`
              : ""
          }
          confirmLabel="Remove"
          variant="danger"
          loading={busyId === removeTarget?.id}
          onConfirm={() => void confirmRemove()}
          onCancel={() => {
            if (!busyId) setRemoveTarget(null);
          }}
        />

        <ConfirmDialog
          open={statusTarget !== null}
          title={
            statusTarget?.isActive
              ? "Set member inactive?"
              : "Set member active?"
          }
          message={
            statusTarget?.isActive
              ? `${statusTarget.name} will be marked inactive and will not get team emails.`
              : `${statusTarget?.name ?? "This member"} will be marked active again.`
          }
          confirmLabel={statusTarget?.isActive ? "Set inactive" : "Set active"}
          variant={statusTarget?.isActive ? "warning" : "success"}
          loading={busyId === statusTarget?.id}
          onConfirm={() => void confirmToggleActive()}
          onCancel={() => {
            if (!busyId) setStatusTarget(null);
          }}
        />
      </main>
    </div>
  );
}
