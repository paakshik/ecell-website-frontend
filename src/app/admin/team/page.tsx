"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Download,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import adminApi from "@/lib/adminApi";
import { downloadBlob } from "@/lib/download";
import { DEPARTMENTS, DEPARTMENT_LABELS } from "@/lib/departments";
import ConfirmDialog from "@/components/admin/ConfirmDialog";

type ApiErrorShape = {
  response?: { data?: { message?: string; error?: string } };
  message?: string;
};

function errorText(err: unknown, fallback: string) {
  const e = err as ApiErrorShape;
  return (
    e?.response?.data?.message ??
    e?.response?.data?.error ??
    e?.message ??
    fallback
  );
}

interface ApiTeam {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
}

interface TeamMember {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  scholarId: string | null;
  teamId: string;
  position: string | null;
  year: string | null;
  department: string | null;
  isActive: boolean;
  createdAt: string;
}

interface MemberForm {
  name: string;
  email: string;
  phone: string;
  scholarId: string;
  department: string;
  year: string;
  position: string;
}

const EMPTY_FORM: MemberForm = {
  name: "",
  email: "",
  phone: "",
  scholarId: "",
  department: "",
  year: "",
  position: "",
};

const POSITIONS = ["Lead", "Co-lead", "Member"];

const DEPT_OPTIONS = [
  ...DEPARTMENTS.map((code) => ({
    value: code,
    label: `${code} — ${DEPARTMENT_LABELS[code]}`,
  })),
  { value: "UNKNOWN", label: "UNKNOWN — Not known" },
];

const inputClass =
  "w-full rounded-xl border border-white/[0.09] bg-[#070d1b] px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500/60 focus:ring-2 focus:ring-blue-500/15 transition-all";

function getInitials(name?: string | null) {
  if (!name) return "TM";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TM";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export default function AdminTeamPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPERADMIN";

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

  const handleToggleActive = async (member: TeamMember) => {
    if (busyId) return;
    setBusyId(member.id);
    try {
      await adminApi.patch(`/api/admin/team/${member.id}`, {
        isActive: !member.isActive,
      });
      toast.success(
        member.isActive ? "Member set to inactive" : "Member set to active",
      );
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
    <div className="admin-canvas flex min-h-screen text-white">
      <main className="admin-main min-w-0 flex-1 px-4 pt-6 pb-12 sm:px-6 lg:pt-8 xl:px-8 2xl:px-10 2xl:pt-10">
        <div className="mx-auto w-full max-w-7xl space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-blue-400/90 uppercase">
                ADMIN / TEAM
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Team Management
              </h1>
              <p className="mt-1 text-sm text-slate-400">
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
                    className="rounded-xl border border-white/[0.08] bg-[#0b1222] px-3.5 py-2 text-sm text-white outline-none focus:border-blue-500/50"
                  >
                    {teams.length === 0 && (
                      <option value="" className="bg-[#0b1222]">
                        Loading teams...
                      </option>
                    )}
                    {teams.map((team) => (
                      <option
                        key={team.id}
                        value={team.id}
                        className="bg-[#0b1222]"
                      >
                        {team.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={exporting || !teamId}
                    onClick={() => void handleExport()}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0b1222] px-3.5 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-white/15 hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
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
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-[0_0_18px_rgba(37,99,235,0.3)] transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
                Add member
              </button>
            </div>
          </div>

          {/* Summary Pills */}
          <div className="flex flex-wrap items-center gap-2.5">
            {selectedTeamName && (
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold text-blue-300">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                {selectedTeamName}
              </span>
            )}
            <span className="rounded-full border border-white/[0.08] bg-[#0b1222] px-3.5 py-1 text-xs font-medium text-slate-300">
              {members.length} shown
            </span>
            <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-300">
              {activeCount} active
            </span>
            <span className="rounded-full border border-white/[0.08] bg-[#0b1222] px-3.5 py-1 text-xs font-medium text-slate-300">
              {leadsCount} leads / co-leads
            </span>
          </div>

          {/* Table Card with Integrated Toolbar */}
          <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0b1222]/90 shadow-[0_12px_40px_rgba(0,0,0,0.35)]">
            <div className="flex flex-col gap-3 border-b border-white/[0.06] bg-[#080e1d] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="relative w-full sm:max-w-sm">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  aria-label="Search members"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by name or email..."
                  className="w-full rounded-xl border border-white/[0.08] bg-[#070d1b] py-2 pr-3 pl-10 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/15"
                />
              </div>

              <div className="flex items-center gap-3">
                <select
                  aria-label="Filter by status"
                  value={activeFilter}
                  onChange={(e) =>
                    setActiveFilter(e.target.value as "true" | "false" | "all")
                  }
                  className="rounded-xl border border-white/[0.08] bg-[#070d1b] px-3 py-2 text-xs text-white outline-none focus:border-blue-500/50"
                >
                  <option value="true" className="bg-[#0b1222]">
                    Active
                  </option>
                  <option value="false" className="bg-[#0b1222]">
                    Inactive
                  </option>
                  <option value="all" className="bg-[#0b1222]">
                    All
                  </option>
                </select>
                <span className="text-xs whitespace-nowrap text-slate-400">
                  {members.length} member{members.length === 1 ? "" : "s"}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs sm:text-sm">
                <thead className="border-b border-white/[0.06] bg-[#080e1d]">
                  <tr className="text-[11px] font-semibold tracking-[0.12em] text-slate-400 uppercase">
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
                <tbody className="divide-y divide-white/[0.05]">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="px-4 py-14 text-center text-slate-400"
                      >
                        <div className="flex items-center justify-center gap-2">
                          <Loader2 className="h-5 w-5 animate-spin text-blue-400" />
                          <span>Loading members...</span>
                        </div>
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
                        className="transition-colors hover:bg-white/[0.025]"
                      >
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-blue-500/30 bg-blue-500/15 text-[11px] font-bold text-blue-300">
                              {getInitials(member.name)}
                            </div>
                            <span className="font-semibold text-white">
                              {member.name}
                            </span>
                          </div>
                        </td>
                        <td className="max-w-[220px] truncate px-4 py-3.5 text-slate-300">
                          {member.email}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-400">
                          {member.phone ?? "—"}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-400">
                          {member.scholarId ?? "—"}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-400">
                          {member.department ?? "—"}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-400">
                          {member.year ?? "—"}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {member.position ? (
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                member.position === "Lead"
                                  ? "border-blue-500/35 bg-blue-500/15 text-blue-300"
                                  : member.position === "Co-lead"
                                    ? "border-indigo-500/35 bg-indigo-500/15 text-indigo-300"
                                    : "border-white/[0.1] bg-white/[0.04] text-slate-300"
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
                                ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                                : "border-slate-500/30 bg-slate-500/10 text-slate-400"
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
                              className="rounded-lg border border-white/[0.08] bg-[#070d1b] p-1.5 text-slate-300 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-white disabled:opacity-40"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                title={
                                  member.isActive
                                    ? "Set inactive"
                                    : "Set active"
                                }
                                disabled={busyId === member.id}
                                onClick={() => void handleToggleActive(member)}
                                className={`rounded-lg border p-1.5 transition-colors disabled:opacity-40 ${
                                  member.isActive
                                    ? "border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                                }`}
                              >
                                {member.isActive ? (
                                  <UserX className="h-3.5 w-3.5" />
                                ) : (
                                  <UserCheck className="h-3.5 w-3.5" />
                                )}
                              </button>
                            )}
                            {isAdmin && (
                              <button
                                type="button"
                                title="Remove"
                                disabled={
                                  busyId === member.id || !member.isActive
                                }
                                onClick={() => setRemoveTarget(member)}
                                className="rounded-lg border border-red-500/30 bg-red-500/10 p-1.5 text-red-300 transition-colors hover:bg-red-500/20 disabled:opacity-40"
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
          <div
            className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
            onClick={() => {
              if (!saving) setDrawer(null);
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-white/[0.08] bg-[#0b1222] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
            >
              <div className="mb-6 flex items-start justify-between gap-3 border-b border-white/[0.06] pb-4">
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.14em] text-blue-400 uppercase">
                    TEAM ROSTER
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-white">
                    {drawer.mode === "add" ? "Add member" : "Edit member"}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {drawer.mode === "add"
                      ? `Adds to ${selectedTeamName || "your team"}`
                      : `Editing ${drawer.member.name}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawer(null)}
                  aria-label="Close"
                  className="rounded-xl border border-white/[0.08] bg-[#070d1b] p-1.5 text-slate-400 transition-colors hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 space-y-4">
                <div>
                  <label
                    htmlFor="member-name"
                    className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase"
                  >
                    Name
                  </label>
                  <input
                    id="member-name"
                    className={inputClass}
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="Full name"
                  />
                </div>

                <div>
                  <label
                    htmlFor="member-email"
                    className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase"
                  >
                    Email
                  </label>
                  <input
                    id="member-email"
                    type="email"
                    className={inputClass}
                    value={form.email}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    placeholder="name@example.com"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="member-phone"
                      className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase"
                    >
                      Phone
                    </label>
                    <input
                      id="member-phone"
                      className={inputClass}
                      value={form.phone}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      placeholder="10 digit number"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="member-scholar"
                      className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase"
                    >
                      Scholar ID
                    </label>
                    <input
                      id="member-scholar"
                      className={inputClass}
                      value={form.scholarId}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          scholarId: e.target.value,
                        }))
                      }
                      placeholder="Scholar ID"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="member-department"
                      className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase"
                    >
                      Department
                    </label>
                    <select
                      id="member-department"
                      className={inputClass}
                      value={form.department}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          department: e.target.value,
                        }))
                      }
                    >
                      <option value="" className="bg-[#0b1222]">
                        Not set
                      </option>
                      {DEPT_OPTIONS.map((dept) => (
                        <option
                          key={dept.value}
                          value={dept.value}
                          className="bg-[#0b1222]"
                        >
                          {dept.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="member-year"
                      className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase"
                    >
                      Year
                    </label>
                    <input
                      id="member-year"
                      className={inputClass}
                      value={form.year}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, year: e.target.value }))
                      }
                      placeholder="2nd Year"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="member-position"
                    className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase"
                  >
                    Position
                  </label>
                  <select
                    id="member-position"
                    className={inputClass}
                    value={form.position}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, position: e.target.value }))
                    }
                  >
                    <option value="" className="bg-[#0b1222]">
                      Not set
                    </option>
                    {POSITIONS.map((pos) => (
                      <option key={pos} value={pos} className="bg-[#0b1222]">
                        {pos}
                      </option>
                    ))}
                  </select>
                </div>

                {drawer.mode === "add" && (
                  <p className="rounded-xl border border-blue-500/20 bg-blue-500/5 px-3 py-2 text-xs text-slate-400">
                    A welcome email is sent after the member is added.
                  </p>
                )}
              </div>

              <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-white/[0.06] pt-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setDrawer(null)}
                  className="rounded-xl border border-white/[0.09] bg-[#070d1b] px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:border-white/20 hover:text-white disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSubmit()}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-[0_0_18px_rgba(37,99,235,0.3)] transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : drawer.mode === "add"
                      ? "Add member"
                      : "Save changes"}
                </button>
              </div>
            </div>
          </div>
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
      </main>
    </div>
  );
}
