"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Eye, Code2, Users, Filter, Download } from "lucide-react";
import api from "@/lib/api";
import { csvCell, downloadCsvText } from "@/lib/download";
import DataTable, { type DataTableColumn } from "@/components/admin/DataTable";

interface Application {
  id: string;
  name: string;
  email: string;
  scholarId: string;
  whatsappNumber?: string;
  type: "TECH" | "OTHER";
  status: "DRAFT" | "SUBMITTED";
  techDomain?: string;
  teamSelection?: string[];
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
    picture?: string;
  } | null;
}

interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

function formatAppliedDate(dateStr: string): string {
  if (!dateStr || Number.isNaN(Date.parse(dateStr))) return "—";
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AdminRecruitmentPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [teamFilter, setTeamFilter] = useState("ALL");

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{
        data: { applications: Application[]; pagination: Pagination };
      }>("/api/recruitment/admin/applications?page=1&limit=10000");
      setApplications(res.data.data.applications);
      setTotal(res.data.data.pagination.total);
    } catch (err: unknown) {
      const e = err as {
        response?: { data?: { message?: string; error?: string } };
        message?: string;
      };
      const msg =
        e?.response?.data?.message ??
        e?.response?.data?.error ??
        e?.message ??
        "Failed to load applications. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchApplications();
  }, [fetchApplications]);

  const submittedCount = useMemo(
    () => applications.filter((a) => a.status === "SUBMITTED").length,
    [applications],
  );
  const draftCount = useMemo(
    () => applications.filter((a) => a.status === "DRAFT").length,
    [applications],
  );

  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      if (filterType && app.type !== filterType) return false;
      if (filterStatus && app.status !== filterStatus) return false;
      if (teamFilter !== "ALL") {
        if (app.type === "TECH") {
          if (app.techDomain !== teamFilter) return false;
        } else if (!app.teamSelection?.includes(teamFilter)) {
          return false;
        }
      }
      return true;
    });
  }, [applications, filterType, filterStatus, teamFilter]);

  const typeLabel = (app: Application) =>
    app.type === "TECH"
      ? `Tech${app.techDomain ? ` — ${app.techDomain}` : ""}`
      : app.teamSelection?.length
        ? app.teamSelection.join(", ")
        : "Other";

  const exportFileName = `recruitment_${teamFilter.replace(/ /g, "_")}.csv`;

  const handleHeaderExport = () => {
    if (filteredApplications.length === 0) return;
    const header = [
      "Applicant",
      "Email",
      "Scholar ID",
      "Type / Domain",
      "Status",
      "Applied",
    ];
    const lines = filteredApplications.map((app) => [
      app.name,
      app.email,
      app.scholarId,
      typeLabel(app),
      app.status,
      formatAppliedDate(app.createdAt),
    ]);
    downloadCsvText(exportFileName, header, lines, csvCell);
  };

  const columns = useMemo<DataTableColumn<Application>[]>(
    () => [
      {
        id: "applicant",
        header: "Applicant",
        value: (app) => `${app.name} ${app.email}`,
        render: (app) => (
          <div>
            <p className="font-semibold text-white">{app.name}</p>
            <p className="text-xs text-slate-400">{app.email}</p>
          </div>
        ),
      },
      {
        id: "scholarId",
        header: "Scholar ID",
        value: (app) => app.scholarId,
        render: (app) => (
          <span className="font-mono text-xs text-slate-300">
            {app.scholarId}
          </span>
        ),
      },
      {
        id: "type",
        header: "Type / Domain",
        value: (app) => typeLabel(app),
        render: (app) => (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
              app.type === "TECH"
                ? "border-blue-500/30 bg-blue-500/15 text-blue-300"
                : "border-purple-500/30 bg-purple-500/15 text-purple-300"
            }`}
          >
            {app.type === "TECH" ? (
              <Code2 className="h-3 w-3 shrink-0" />
            ) : (
              <Users className="h-3 w-3 shrink-0" />
            )}
            <span>{typeLabel(app)}</span>
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        value: (app) => app.status,
        render: (app) => (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-wider uppercase ${
              app.status === "SUBMITTED"
                ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                : "border-amber-500/30 bg-amber-500/15 text-amber-300"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                app.status === "SUBMITTED" ? "bg-emerald-400" : "bg-amber-400"
              }`}
            />
            {app.status}
          </span>
        ),
      },
      {
        id: "createdAt",
        header: "Applied",
        value: (app) => app.createdAt,
        render: (app) => (
          <span className="text-xs whitespace-nowrap text-slate-400">
            {formatAppliedDate(app.createdAt)}
          </span>
        ),
      },
      {
        id: "action",
        header: "Action",
        headerClassName: "text-right",
        className: "text-right",
        render: (app) => (
          <Link
            href={`/admin/recruitment/${app.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/30 bg-blue-600/15 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-blue-300 transition-colors hover:bg-blue-600/25"
          >
            <Eye className="h-3.5 w-3.5" />
            View
          </Link>
        ),
      },
    ],
    [],
  );

  const teamSelectEl = (
    <select
      aria-label="Filter by team"
      className="rounded-xl border border-white/[0.08] bg-[#070d1b] px-3.5 py-2 text-xs text-white transition-colors outline-none focus:border-blue-500/60"
      value={teamFilter}
      onChange={(e) => setTeamFilter(e.target.value)}
    >
      <option value="ALL">All Teams</option>
      <optgroup label="Tech Domains">
        <option value="WEB">Full-Stack Engineering</option>
        <option value="AI">AI/ML</option>
        <option value="UIUX">UI/UX</option>
      </optgroup>
      <optgroup label="Other Teams">
        <option value="Marketing Team">Marketing Team</option>
        <option value="Design Team">Design Team</option>
        <option value="Videography Team">Videography Team</option>
        <option value="Publicity Team">Publicity Team</option>
        <option value="Content Team">Content Team</option>
        <option value="Curation X Startup Team">Curation X Startup Team</option>
        <option value="Event Management Team">Event Management Team</option>
        <option value="Collaboration and Outreach Team">
          Collaboration and Outreach Team
        </option>
      </optgroup>
    </select>
  );

  return (
    <div className="flex min-h-screen bg-[#050914] bg-[radial-gradient(ellipse_70%_45%_at_50%_100%,rgba(30,64,175,0.12),transparent)] text-white">
      <main className="admin-main min-w-0 flex-1 px-4 pt-20 pb-12 sm:px-6 lg:px-8 lg:pt-8 xl:px-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto w-full max-w-7xl space-y-6"
        >
          {/* Header */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-blue-400/90 uppercase">
                ADMIN / RECRUITMENT
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Recruitment Applications
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                {total} total applications · {submittedCount} submitted ·{" "}
                {draftCount} drafts
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {teamSelectEl}
              <button
                type="button"
                onClick={handleHeaderExport}
                disabled={filteredApplications.length === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-600/20 transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Download size={14} />
                Export CSV
              </button>
            </div>
          </div>

          {/* DataTable */}
          <div className="rounded-2xl border border-white/[0.07] bg-[#0b1222]/95">
            <DataTable
              columns={columns}
              rows={filteredApplications}
              getRowId={(app) => app.id}
              loading={loading}
              error={error}
              searchPlaceholder="Search by name, email, or scholar ID..."
              emptyMessage="No applications found"
              exportFileName={exportFileName}
              initialPageSize={20}
              toolbar={
                <>
                  <div className="relative">
                    <Filter className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                    <select
                      aria-label="Filter by type"
                      className="appearance-none rounded-xl border border-white/[0.08] bg-[#070d1b] py-2 pr-4 pl-8 text-xs text-white transition-colors outline-none focus:border-blue-500/60"
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value)}
                    >
                      <option value="">All Types</option>
                      <option value="TECH">Tech</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>

                  <select
                    aria-label="Filter by status"
                    className="appearance-none rounded-xl border border-white/[0.08] bg-[#070d1b] px-3 py-2 text-xs text-white transition-colors outline-none focus:border-blue-500/60"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <option value="">All Status</option>
                    <option value="SUBMITTED">Submitted</option>
                    <option value="DRAFT">Draft</option>
                  </select>
                </>
              }
            />
          </div>
        </motion.div>
      </main>
    </div>
  );
}
