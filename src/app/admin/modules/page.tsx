"use client";

import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  ShieldAlert,
  Rocket,
  Gavel,
  BrainCircuit,
  Building2,
  Megaphone,
  Gamepad2,
  ArrowRight,
  ArrowDown,
  ChevronLeft,
  Download,
  Search,
  LayoutGrid,
  Table2,
  Loader2,
  type LucideIcon,
} from "lucide-react";

import axios from "axios";

import { csvCell, downloadCsvText } from "@/lib/download";
import AdminLoader from "@/components/admin/AdminLoader";
import DataTable, { type DataTableColumn } from "@/components/admin/DataTable";

/* ================= TYPES ================= */

type View = "EVENTS" | "MODULES" | "RESPONSES";
type DisplayMode = "cards" | "table";

interface MainEvent {
  id: string;
  name: string;
  desc: string;
  status: string;
  icon: LucideIcon;
  iconColor: string;
}

interface EventModule {
  id: string;
  name: string;
  desc: string;
  apiPath: string;
  icon: LucideIcon;
  iconColor: string;
}

interface Member {
  name: string;
  role?: string;
  year?: number;
  phone?: string;
  id?: string;
}

interface RegistrationRecord {
  id: string;
  branch: string;
  contactEmail: string;
  members?: Member[];
  [key: string]: unknown; // Allow other dynamic fields
}

/* ================= HARDCODED DATA ================= */

const EIC_API_URL = process.env.NEXT_PUBLIC_EIC_API_URL ?? "";
const API_CONFIGURED = Boolean(EIC_API_URL);
// A separate axios instance for the outside EIC API. It has no auth
// interceptors, so the admin token is never sent to that host.
const externalApi = axios.create();

const EIC_EVENT: MainEvent = {
  id: "eic2026",
  name: "EIC 2026",
  desc: "The flagship Entrepreneurship & Innovation Challenge 2026.",
  status: "Live",
  icon: Rocket,
  iconColor: "border-blue-200 bg-blue-50 text-blue-600",
};

const MODULES: EventModule[] = [
  {
    id: "chairmans-conclave",
    name: "Chairman's Conclave",
    desc: "Boardroom Property Event",
    apiPath: "/api/chairmans-conclave",
    icon: Gavel,
    iconColor: "border-amber-200 bg-amber-50 text-amber-600",
  },
  {
    id: "boardroom-trivia",
    name: "Boardroom Trivia (Stakes & Biz)",
    desc: "Utility Property Quiz Event",
    apiPath: "/api/stakes-business",
    icon: BrainCircuit,
    iconColor: "border-blue-200 bg-blue-50 text-blue-600",
  },
  {
    id: "campus-capitalist",
    name: "Campus Capitalist",
    desc: "Premium Property Pitch Event",
    apiPath: "/api/campus-capitalist",
    icon: Building2,
    iconColor: "border-rose-200 bg-rose-50 text-rose-600",
  },
  {
    id: "ado-shuffle",
    name: "AdoShuffle",
    desc: "Media Property Marketing Event",
    apiPath: "/api/ado-shuffle",
    icon: Megaphone,
    iconColor: "border-emerald-200 bg-emerald-50 text-emerald-600",
  },
  {
    id: "dealroom-escape",
    name: "The Deal Room",
    desc: "Luxury Property Escape Room Event",
    apiPath: "/api/dealroom-escape",
    icon: Gamepad2,
    iconColor: "border-purple-200 bg-purple-50 text-purple-600",
  },
];

/* ================= HELPERS ================= */

const BASE_KEYS = new Set(["id", "branch", "contactEmail", "members"]);

function formatFieldValue(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "string" && /^\d{4}-\d{2}-\d{2}T/.test(val)) {
    const date = new Date(val);
    if (!isNaN(date.getTime())) {
      return new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
    }
  }
  if (typeof val === "string") return val;
  if (typeof val === "number" || typeof val === "boolean") {
    return String(val);
  }
  return "";
}

function getOtherKeys(rows: RegistrationRecord[]): string[] {
  const keys = new Set<string>();
  rows.forEach((r) => {
    Object.keys(r).forEach((k) => {
      if (!BASE_KEYS.has(k) && (r[k] === null || typeof r[k] !== "object")) {
        keys.add(k);
      }
    });
  });
  return [...keys];
}

function formatMembersText(members?: Member[]): string {
  return (members ?? [])
    .map((m) =>
      [m.name, m.role, m.year ? `Year ${m.year}` : "", m.phone]
        .filter(Boolean)
        .join(" · "),
    )
    .join("; ");
}

function exportModuleCsv(moduleName: string, rows: RegistrationRecord[]) {
  if (rows.length === 0) {
    toast.error("No registration records to export.");
    return;
  }
  const otherKeys = getOtherKeys(rows);
  const header = [
    "ID",
    "Branch",
    "Contact Email",
    ...otherKeys,
    "Team Members",
  ];
  const lines = rows.map((r) => [
    r.id ?? "",
    r.branch ?? "",
    r.contactEmail ?? "",
    ...otherKeys.map((k) => formatFieldValue(r[k])),
    formatMembersText(r.members),
  ]);
  downloadCsvText(`${moduleName}_Registrations.csv`, header, lines, csvCell);
}

/* ================= PAGE ================= */

export default function AdminModulesPage() {
  const [view, setView] = useState<View>("MODULES");
  const [selectedEvent, setSelectedEvent] = useState<MainEvent | null>(
    EIC_EVENT,
  );
  const [selectedModule, setSelectedModule] = useState<EventModule | null>(
    null,
  );

  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [countsByModule, setCountsByModule] = useState<Record<string, number>>(
    {},
  );
  const [loading, setLoading] = useState(false);
  const [exportingModuleId, setExportingModuleId] = useState<string | null>(
    null,
  );
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [displayMode, setDisplayMode] = useState<DisplayMode>("cards");

  const loadModuleData = async (module: EventModule) => {
    // The EIC URL can be an outside API. Use the plain instance so no admin
    // token is sent to it.
    const res = await externalApi.get(`${EIC_API_URL}${module.apiPath}/all`);
    const responseBody = res.data as { data?: unknown[] } | unknown[];
    const data =
      "data" in responseBody && responseBody.data
        ? responseBody.data
        : responseBody;

    if (Array.isArray(data)) {
      const records = data as RegistrationRecord[];
      setCountsByModule((prev) => ({ ...prev, [module.id]: records.length }));
      return records;
    }
    return [] as RegistrationRecord[];
  };

  const fetchRegistrations = async (module: EventModule) => {
    setLoading(true);
    setError("");
    setRegistrations([]);
    setSearch("");
    try {
      const records = await loadModuleData(module);
      setRegistrations(records);
    } catch (err: unknown) {
      const e = err as {
        response?: { data?: { message?: string; error?: string } };
        message?: string;
      };
      const msg =
        e?.response?.data?.message ??
        e?.response?.data?.error ??
        e?.message ??
        "Failed to fetch registrations from the backend.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCardExport = async (e: React.MouseEvent, module: EventModule) => {
    e.stopPropagation();
    if (selectedModule?.id === module.id && !loading && !error) {
      exportModuleCsv(module.name, registrations);
      return;
    }
    setExportingModuleId(module.id);
    try {
      const records = await loadModuleData(module);
      exportModuleCsv(module.name, records);
    } catch {
      toast.error(`Failed to export ${module.name}`);
    } finally {
      setExportingModuleId(null);
    }
  };

  const filteredRegistrations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return registrations;
    return registrations.filter((r) =>
      JSON.stringify(r).toLowerCase().includes(q),
    );
  }, [registrations, search]);

  const otherKeys = useMemo(() => getOtherKeys(registrations), [registrations]);

  const registrationColumns = useMemo<
    DataTableColumn<RegistrationRecord>[]
  >(() => {
    return [
      {
        id: "branch",
        header: "Branch",
        value: (r) => r.branch ?? "",
        render: (r) => (
          <span className="font-semibold text-blue-600">{r.branch || "—"}</span>
        ),
      },
      {
        id: "contactEmail",
        header: "Contact Email",
        value: (r) => r.contactEmail ?? "",
        render: (r) =>
          r.contactEmail ? (
            <a
              href={`mailto:${r.contactEmail}`}
              className="text-blue-600 hover:underline"
            >
              {r.contactEmail}
            </a>
          ) : (
            "—"
          ),
      },
      ...otherKeys.map<DataTableColumn<RegistrationRecord>>((key) => ({
        id: `field-${key}`,
        header: key,
        value: (r) => formatFieldValue(r[key]),
      })),
      {
        id: "members",
        header: "Team Members",
        value: (r) => formatMembersText(r.members),
        render: (r) => {
          const members = r.members ?? [];
          if (members.length === 0) return "—";
          return (
            <div className="space-y-1">
              {members.map((m, i) => (
                <div key={i} className="text-xs">
                  <span className="font-semibold text-slate-900">{m.name}</span>
                  {Boolean(m.role ?? m.year ?? m.phone) && (
                    <span className="text-slate-500">
                      {" — "}
                      {[m.role, m.year ? `Year ${m.year}` : "", m.phone]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  )}
                </div>
              ))}
            </div>
          );
        },
      },
    ];
  }, [otherKeys]);

  // Load team counts for every module so all cards show their totals.
  useEffect(() => {
    if (view !== "MODULES" || !API_CONFIGURED) return;
    let cancelled = false;
    const loadAllCounts = async () => {
      const results = await Promise.allSettled(
        MODULES.map((m) => loadModuleData(m)),
      );
      if (cancelled) return;
      setCountsByModule((prev) => {
        const next = { ...prev };
        results.forEach((result, index) => {
          if (result.status === "fulfilled") {
            next[MODULES[index]!.id] = result.value.length;
          }
        });
        return next;
      });
    };
    void loadAllCounts();
    return () => {
      cancelled = true;
    };
  }, [view]);

  const totalKnownTeams = useMemo(
    () => Object.values(countsByModule).reduce((sum, n) => sum + n, 0),
    [countsByModule],
  );

  return (
    <div className="flex min-h-screen bg-[#f7f8fb] text-slate-900">
      <main className="admin-main min-w-0 flex-1 overflow-x-hidden px-4 pt-20 pb-12 sm:px-6 lg:px-8 lg:pt-8 xl:px-10">
        <div className="mx-auto w-full max-w-7xl space-y-8">
          {/* ================= EVENTS ================= */}
          {view === "EVENTS" && (
            <>
              <div>
                <p className="text-[11px] font-semibold tracking-[0.14em] text-blue-600 uppercase">
                  Admin / Active events
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Active Events
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Manage modules inside the active EIC event.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedEvent(EIC_EVENT);
                  setView("MODULES");
                }}
                className="group flex w-full flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-blue-300 focus:ring-2 focus:ring-blue-500 focus:outline-none sm:flex-row sm:items-center sm:p-6"
              >
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border ${EIC_EVENT.iconColor}`}
                  >
                    <EIC_EVENT.icon size={22} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-lg font-bold text-slate-900">
                        {EIC_EVENT.name}
                      </h2>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        {EIC_EVENT.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      {EIC_EVENT.desc}
                    </p>
                  </div>
                </div>

                <div className="flex items-center sm:border-l sm:border-slate-200 sm:pl-6">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 transition-colors group-hover:text-blue-700">
                    Manage Modules
                    <ArrowRight size={16} />
                  </span>
                </div>
              </button>
            </>
          )}

          {/* ================= MODULES & RESPONSES ================= */}
          {(view === "MODULES" || view === "RESPONSES") &&
            selectedEvent &&
            (!API_CONFIGURED ? (
              <>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.14em] text-blue-600 uppercase">
                      Admin / Active events / {selectedEvent.name} modules
                    </p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                      {selectedEvent.name} — Event Modules
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                      Select an event module to inspect team registrations and
                      export CSV sheets
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setView("EVENTS");
                      setSelectedEvent(null);
                      setSelectedModule(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-900"
                  >
                    <ChevronLeft size={15} />
                    Back to Events
                  </button>
                </div>

                <div className="flex min-h-[45vh] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
                  <ShieldAlert size={52} className="mb-4 text-amber-600" />
                  <h2 className="mb-2 text-xl font-bold text-slate-900 sm:text-2xl">
                    Module Data Unavailable
                  </h2>
                  <p className="mb-1 max-w-md text-sm text-slate-500">
                    The EIC registration API is currently not configured.
                    Registration data and event modules cannot be accessed at
                    this time.
                  </p>
                  <p className="max-w-md text-sm text-slate-500">
                    Please contact the{" "}
                    <span className="font-semibold text-blue-600">
                      Technical Team
                    </span>{" "}
                    for further details or to restore access.
                  </p>
                </div>
              </>
            ) : (
              <>
                {/* Header */}
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                      {selectedEvent.name} — Event Modules
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                      Select an event module to inspect team registrations and
                      export CSV sheets
                      {totalKnownTeams > 0
                        ? ` (${totalKnownTeams} teams total).`
                        : "."}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setView("EVENTS");
                        setSelectedModule(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-900"
                    >
                      <ChevronLeft size={15} />
                      Back to Events
                    </button>
                  </div>
                </div>

                {/* 5 Module Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {MODULES.map((m) => {
                    const Icon = m.icon;
                    const isSelected =
                      view === "RESPONSES" && selectedModule?.id === m.id;
                    const count = countsByModule[m.id];

                    return (
                      <div
                        key={m.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          setSelectedModule(m);
                          setView("RESPONSES");
                          void fetchRegistrations(m);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedModule(m);
                            setView("RESPONSES");
                            void fetchRegistrations(m);
                          }
                        }}
                        className={`flex cursor-pointer flex-col justify-between rounded-2xl border bg-white p-5 text-left transition-all outline-none focus:ring-2 focus:ring-blue-500 ${
                          isSelected
                            ? "border-blue-300 ring-1 ring-blue-200"
                            : "border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div
                              className={`flex h-11 w-11 items-center justify-center rounded-lg border ${m.iconColor}`}
                            >
                              <Icon size={20} />
                            </div>
                            {count !== undefined && (
                              <span
                                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                  isSelected
                                    ? "border-blue-200 bg-blue-50 text-blue-700"
                                    : "border-slate-200 bg-slate-50 text-slate-700"
                                }`}
                              >
                                {count} {count === 1 ? "Team" : "Teams"}
                              </span>
                            )}
                          </div>

                          <h3 className="mt-4 text-base font-bold text-slate-900">
                            {m.name}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            {m.desc}
                          </p>
                        </div>

                        <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-200 pt-3.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600">
                            {isSelected ? (
                              <>
                                Viewing Below
                                <ArrowDown size={13} />
                              </>
                            ) : (
                              <>
                                View Registrations
                                <ArrowRight size={13} />
                              </>
                            )}
                          </span>

                          <button
                            type="button"
                            onClick={(e) => void handleCardExport(e, m)}
                            disabled={exportingModuleId === m.id}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                              isSelected
                                ? "bg-emerald-600 text-white hover:bg-emerald-500"
                                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            } disabled:opacity-50`}
                          >
                            {exportingModuleId === m.id ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <Download size={12} />
                            )}
                            Export CSV
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Registrations Panel */}
                {view === "RESPONSES" && selectedModule && (
                  <section className="space-y-5 border-t border-slate-200 pt-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div>
                        <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                          {selectedModule.name} — Registrations
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Total Registrations: {filteredRegistrations.length}
                          {filteredRegistrations.length !== registrations.length
                            ? ` (filtered from ${registrations.length})`
                            : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        {displayMode === "cards" && (
                          <div className="relative w-full sm:w-72">
                            <Search
                              size={14}
                              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-500"
                            />
                            <input
                              type="text"
                              value={search}
                              onChange={(e) => setSearch(e.target.value)}
                              placeholder="Filter registrations (Global JSON text search)"
                              className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3.5 pl-9 text-xs text-slate-900 transition-colors outline-none placeholder:text-slate-500 focus:border-blue-500"
                            />
                          </div>
                        )}

                        {/* Cards / Table toggle */}
                        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                          <button
                            type="button"
                            onClick={() => setDisplayMode("cards")}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                              displayMode === "cards"
                                ? "bg-blue-600 text-white"
                                : "text-slate-500 hover:text-slate-900"
                            }`}
                          >
                            <LayoutGrid size={13} />
                            Cards
                          </button>
                          <button
                            type="button"
                            onClick={() => setDisplayMode("table")}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                              displayMode === "table"
                                ? "bg-blue-600 text-white"
                                : "text-slate-500 hover:text-slate-900"
                            }`}
                          >
                            <Table2 size={13} />
                            Table
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            exportModuleCsv(
                              selectedModule.name,
                              filteredRegistrations,
                            )
                          }
                          disabled={filteredRegistrations.length === 0}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Download size={14} />
                          Export to CSV
                        </button>
                      </div>
                    </div>

                    {error ? (
                      <div className="rounded-2xl border border-red-200 bg-red-50 py-10 text-center text-red-600">
                        <p className="text-sm">{error}</p>
                        <button
                          type="button"
                          onClick={() =>
                            void fetchRegistrations(selectedModule)
                          }
                          className="mt-4 rounded-lg border border-red-200 bg-red-100 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          Retry Connection
                        </button>
                      </div>
                    ) : displayMode === "table" ? (
                      <DataTable
                        columns={registrationColumns}
                        rows={registrations}
                        getRowId={(r, index) => r.id ?? String(index)}
                        loading={loading}
                        searchPlaceholder="Filter registrations..."
                        searchText={(r) => JSON.stringify(r)}
                        emptyMessage="No registration records found for this module."
                        exportFileName={`${selectedModule.name}_Registrations.csv`}
                      />
                    ) : loading ? (
                      <AdminLoader label="Loading registrations..." />
                    ) : filteredRegistrations.length === 0 ? (
                      <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center text-sm text-slate-500">
                        No registration records found for this module.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        {filteredRegistrations.map((r, idx) => {
                          const members = r.members ?? [];
                          const isAlt = idx % 2 === 1;
                          const recordKeys = Object.keys(r).filter(
                            (k) =>
                              !BASE_KEYS.has(k) &&
                              (r[k] === null || typeof r[k] !== "object") &&
                              formatFieldValue(r[k]) !== "",
                          );

                          return (
                            <div
                              key={r.id ?? String(idx)}
                              className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 pl-6"
                            >
                              <div
                                className={`absolute inset-y-0 left-0 w-1 ${
                                  isAlt ? "bg-violet-500" : "bg-blue-500"
                                }`}
                              />

                              {/* Card Header */}
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="text-xs font-medium text-slate-500">
                                    Registration #{idx + 1}
                                  </p>
                                  <h3
                                    className={`mt-0.5 truncate text-base font-bold ${
                                      isAlt
                                        ? "text-purple-600"
                                        : "text-blue-600"
                                    }`}
                                  >
                                    {r.branch || "—"}
                                  </h3>
                                </div>
                                {r.id && (
                                  <span className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] text-slate-700">
                                    {r.id}
                                  </span>
                                )}
                              </div>

                              {/* Contact Email */}
                              <p className="mt-2.5 text-xs text-slate-500">
                                Contact Email:{" "}
                                {r.contactEmail ? (
                                  <a
                                    href={`mailto:${r.contactEmail}`}
                                    className="text-blue-600 hover:underline"
                                  >
                                    {r.contactEmail}
                                  </a>
                                ) : (
                                  <span className="text-slate-500">—</span>
                                )}
                              </p>

                              {/* Other Details */}
                              {recordKeys.length > 0 && (
                                <div className="mt-4">
                                  <p className="mb-2 text-xs font-medium text-slate-500">
                                    Other details
                                  </p>
                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                    {recordKeys.map((key) => (
                                      <div
                                        key={key}
                                        className="rounded-lg border border-slate-200 bg-white px-3 py-2.5"
                                      >
                                        <p className="truncate text-[11px] font-medium tracking-wide text-slate-500 uppercase">
                                          {key}
                                        </p>
                                        <p className="mt-1 text-xs font-medium break-words text-slate-900">
                                          {formatFieldValue(r[key])}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Team Members */}
                              {members.length > 0 && (
                                <div className="mt-4">
                                  <p className="mb-2 text-xs font-medium text-slate-500">
                                    Team members ({members.length})
                                  </p>
                                  <div className="space-y-2">
                                    {members.map((m, mIdx) => (
                                      <div
                                        key={m.id ?? `${idx}-${mIdx}`}
                                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5"
                                      >
                                        <div>
                                          <p className="text-xs font-semibold text-slate-900">
                                            {m.name}
                                          </p>
                                          {m.role && (
                                            <p
                                              className={`mt-0.5 text-[11px] font-semibold ${
                                                m.role
                                                  .toLowerCase()
                                                  .includes("lead")
                                                  ? "text-blue-600"
                                                  : "text-slate-500"
                                              }`}
                                            >
                                              {m.role}
                                            </p>
                                          )}
                                        </div>
                                        <div className="text-xs text-slate-500">
                                          {[
                                            m.year ? `Year: ${m.year}` : "",
                                            m.phone ? `Phone: ${m.phone}` : "",
                                          ]
                                            .filter(Boolean)
                                            .join(" · ")}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                )}
              </>
            ))}
        </div>
      </main>
    </div>
  );
}
