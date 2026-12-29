/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  Users,
  Mail,
  UserCog,
  MessageSquare,
  ClipboardList,
  Star,
  Download,
  RefreshCw,
  Building2,
  Calendar,
  AlertTriangle,
  Home,
  FileText,
  Video,
  Layers,
  Shield,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import adminApi from "@/lib/adminApi";
import { downloadBlob } from "@/lib/download";
import { DEPARTMENT_LABELS } from "@/lib/departments";

/* ================= TYPES ================= */

interface Totals {
  users: number;
  newsletter: number;
  teamMembers: number;
  queries: number;
  unreadQueries: number;
  applications: number;
  feedback: number;
}
interface DomainCount {
  domain: string;
  count: number;
}
interface RoleCount {
  role: string;
  count: number;
}
interface DeptCount {
  department: string;
  count: number;
}
interface SignupPoint {
  date: string;
  count: number;
}
interface Recruitment {
  draft: number;
  submitted: number;
  tech: number;
  other: number;
  byDomain: { domain: string; count: number }[];
  byTeam: { team: string; count: number }[];
  byDepartment: { department: string; count: number }[];
}
interface EventRow {
  event: string;
  teams: number;
  people: number;
}
interface QueriesInfo {
  read: number;
  unread: number;
  last7d: number;
}
interface FeedbackInfo {
  averageRating: number;
  byRating: { rating: number; count: number }[];
  sentiment: { sentiment: string; count: number }[];
}
interface EmailsInfo {
  campaigns: number;
  sent: number;
  failed: number;
}
interface AnalyticsData {
  totals: Totals;
  usersByDomain: DomainCount[];
  usersByRole: RoleCount[];
  usersByDepartment: DeptCount[];
  contactsByDepartment: DeptCount[];
  signups: SignupPoint[];
  recruitment: Recruitment;
  events: EventRow[];
  queries: QueriesInfo;
  feedback: FeedbackInfo;
  emails: EmailsInfo;
}

interface BlogSummary {
  id: string;
  title: string | null;
  writerName: string | null;
  status: string | null;
  isAccepted: boolean;
}

type Range = "7d" | "30d" | "90d";

const RANGE_LABELS: Record<Range, string> = {
  "7d": "7d",
  "30d": "30d",
  "90d": "90d",
};

const RANGE_FULL_LABELS: Record<Range, string> = {
  "7d": "7 days",
  "30d": "30 days",
  "90d": "90 days",
};

const CHART_COLORS = [
  "#3b82f6",
  "#06b6d4",
  "#22c55e",
  "#f59e0b",
  "#ef4444",
  "#a855f7",
  "#ec4899",
  "#14b8a6",
  "#f97316",
  "#84cc16",
];

/* ================= SMALL COMPONENTS ================= */

function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-blue-500" />
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  subtext,
  iconBg = "border-blue-500/25 bg-blue-500/10 text-blue-400",
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  subtext?: string;
  iconBg?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#0b1222]/90 p-5 shadow-[0_8px_30px_rgba(0,0,0,0.28)] transition-colors hover:border-white/[0.12]">
      <div className="flex items-start justify-between gap-3">
        <span className="text-[11px] font-semibold tracking-[0.12em] text-slate-400 uppercase">
          {label}
        </span>
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${iconBg}`}
        >
          {icon}
        </span>
      </div>
      <div className="mt-2 text-3xl font-bold tracking-tight text-white">
        {value}
      </div>
      {subtext && <p className="mt-1.5 text-xs text-slate-400">{subtext}</p>}
    </div>
  );
}

function CompactKpiCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#0b1222]/90 p-4">
      <div className="mb-2 flex items-center gap-2 text-slate-400">
        <span className={accent}>{icon}</span>
        <span className="text-[11px] font-semibold tracking-[0.1em] uppercase">
          {label}
        </span>
      </div>
      <div className="text-2xl font-bold tracking-tight text-white">
        {value}
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mt-8 mb-3 text-[11px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
      {children}
    </h2>
  );
}

function EmptyNote({ text }: { text: string }) {
  return <p className="py-6 text-center text-sm text-slate-500">{text}</p>;
}

/* ---------- Line chart (signups) ---------- */
function SignupLineChart({ data }: { data: SignupPoint[] }) {
  const width = 600;
  const height = 200;
  const pad = 30;
  const max = Math.max(1, ...data.map((d) => d.count));
  const n = data.length || 1;
  const stepX = (width - pad * 2) / Math.max(1, n - 1);
  const points = data.map((d, i) => {
    const x = pad + i * stepX;
    const y = height - pad - (d.count / max) * (height - pad * 2);
    return { x, y, d };
  });
  const pathD = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`)
    .join(" ");
  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-48 w-full">
        <line
          x1={pad}
          y1={height - pad}
          x2={width - pad}
          y2={height - pad}
          stroke="rgba(255,255,255,0.12)"
        />
        <line
          x1={pad}
          y1={pad}
          x2={pad}
          y2={height - pad}
          stroke="rgba(255,255,255,0.12)"
        />
        <path d={pathD} fill="none" stroke="#3b82f6" strokeWidth={2.5} />
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={3} fill="#60a5fa" />
        ))}
        {data.length > 0 && (
          <>
            <text
              x={pad}
              y={height - 8}
              fontSize={10}
              fill="rgba(148,163,184,0.8)"
            >
              {data[0]!.date}
            </text>
            <text
              x={width - pad}
              y={height - 8}
              fontSize={10}
              fill="rgba(148,163,184,0.8)"
              textAnchor="end"
            >
              {data[data.length - 1]!.date}
            </text>
            <text
              x={pad - 6}
              y={pad + 4}
              fontSize={10}
              fill="rgba(148,163,184,0.8)"
              textAnchor="end"
            >
              {max}
            </text>
          </>
        )}
      </svg>
    </div>
  );
}

/* ---------- Donut ---------- */
function DonutChart({ items }: { items: { label: string; count: number }[] }) {
  const total = items.reduce((s, i) => s + i.count, 0);
  const size = 160;
  const r = 60;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={20}
        />
        {items.map((item, i) => {
          if (total === 0) return null;
          const frac = item.count / total;
          const dash = frac * circumference;
          const gap = circumference - dash;
          const seg = (
            <circle
              key={item.label}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={CHART_COLORS[i % CHART_COLORS.length]}
              strokeWidth={20}
              strokeDasharray={`${dash} ${gap}`}
              strokeDashoffset={-offset}
              transform={`rotate(-90 ${cx} ${cy})`}
            />
          );
          offset += dash;
          return seg;
        })}
        <text
          x={cx}
          y={cy}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={16}
          fill="white"
          fontWeight="bold"
        >
          {total}
        </text>
      </svg>
      <div className="flex flex-wrap gap-2 text-xs">
        {items.map((item, i) => (
          <div
            key={item.label}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.06] bg-[#070d1b] px-2.5 py-1"
          >
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
            />
            <span className="text-slate-300">
              {item.label} ({item.count})
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Vertical bar chart ---------- */
function BarChart({
  items,
  maxOverride,
}: {
  items: { label: string; value: number }[];
  maxOverride?: number;
}) {
  const max = maxOverride ?? Math.max(1, ...items.map((i) => i.value));
  return (
    <div
      className="flex items-end gap-2.5 overflow-x-auto py-2"
      style={{ minHeight: 140 }}
    >
      {items.map((item, i) => {
        const h = (item.value / max) * 100;
        return (
          <div
            key={item.label}
            className="flex min-w-[44px] flex-col items-center gap-1"
          >
            <span className="text-xs font-medium text-slate-300">
              {item.value}
            </span>
            <div
              className="w-8 rounded-t-md"
              style={{
                height: `${Math.max(2, h)}px`,
                background: CHART_COLORS[i % CHART_COLORS.length],
              }}
            />
            <span
              className="max-w-[60px] truncate text-[10px] text-slate-400"
              title={item.label}
            >
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Horizontal bar list ---------- */
function HorizontalBars({
  items,
}: {
  items: { label: string; value: number }[];
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="space-y-2.5">
      {items.map((item, i) => (
        <div key={item.label} className="flex items-center gap-3">
          <span
            className="w-32 truncate text-xs text-slate-300"
            title={item.label}
          >
            {item.label}
          </span>
          <div className="relative h-3.5 flex-1 overflow-hidden rounded-full bg-[#070d1b]">
            <div
              className="h-3.5 rounded-full"
              style={{
                width: `${(item.value / max) * 100}%`,
                background: CHART_COLORS[i % CHART_COLORS.length],
              }}
            />
          </div>
          <span className="w-8 text-right text-xs font-medium text-slate-300">
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ================= PAGE ================= */

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [range, setRange] = useState<Range>("30d");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [blogs, setBlogs] = useState<BlogSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);

  useEffect(() => {
    if (
      !authLoading &&
      (!user || (user.role !== "ADMIN" && user.role !== "SUPERADMIN"))
    ) {
      toast.error("Access denied. Admin privileges required.");
      router.push("/dashboard");
    }
  }, [authLoading, user, router]);

  const fetchData = async (r: Range) => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.get<{ status: string; data: AnalyticsData }>(
        "/api/admin/analytics",
        { params: { range: r } },
      );
      setData(res.data.data);
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? "Failed to load analytics";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    void fetchData(range);
  }, [user, range]);

  // Non-blocking fetch of pending blog moderation counts for the Command Center cards.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const fetchBlogsSummary = async () => {
      try {
        const res = await adminApi.get<{ data?: BlogSummary[] }>(
          "/api/admin/blogs",
        );
        if (!cancelled) setBlogs(res.data.data ?? []);
      } catch {
        // Optional enhancement; analytics page continues normally.
      }
    };
    void fetchBlogsSummary();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleExport = async (type: "users" | "applications" | "team") => {
    setExporting(type);
    try {
      const res = await adminApi.get("/api/admin/analytics/export", {
        params: { type },
        responseType: "blob",
      });
      downloadBlob(res.data as Blob, `${type}.csv`);
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? "Export failed";
      toast.error(msg);
    } finally {
      setExporting(null);
    }
  };

  const usersWithoutDept = useMemo(() => {
    if (!data) return 0;
    const u = data.usersByDepartment.find((d) => d.department === "UNKNOWN");
    return u?.count ?? 0;
  }, [data]);

  const adminCount = useMemo(() => {
    if (!data) return 0;
    return data.usersByRole
      .filter((r) => r.role === "ADMIN" || r.role === "SUPERADMIN")
      .reduce((sum, r) => sum + r.count, 0);
  }, [data]);

  const recentSignups = useMemo(() => {
    if (!data) return 0;
    return data.signups.reduce((sum, p) => sum + p.count, 0);
  }, [data]);

  const pendingBlogs = useMemo(
    () =>
      blogs.filter((b) => {
        if (b.status === "pending") return true;
        if (b.status === "draft" || b.status === "published") return false;
        return !b.isAccepted;
      }),
    [blogs],
  );

  const firstName = user?.name?.trim()
    ? (user.name.trim().split(/\s+/)[0] ?? "Admin")
    : "Admin";

  if (authLoading) return null;

  const quickAccessItems = [
    {
      title: "Blog Moderation",
      description: "Approve, edit, or reject student articles.",
      href: "/admin/blogs",
      icon: <FileText size={18} />,
      iconWrap: "border-emerald-500/25 bg-emerald-500/10 text-emerald-400",
    },
    {
      title: "Webinars",
      description: "Schedule sessions and manage registrations.",
      href: "/admin/webinars",
      icon: <Video size={18} />,
      iconWrap: "border-blue-500/25 bg-blue-500/10 text-blue-400",
    },
    {
      title: "Contact Messages",
      description: "Reply to inquiries from ecell@nits.ac.in.",
      href: "/admin/messages",
      icon: <MessageSquare size={18} />,
      iconWrap: "border-cyan-500/25 bg-cyan-500/10 text-cyan-400",
    },
    {
      title: "EIC 2026 Modules",
      description: "Inspect team registrations & export XLSX.",
      href: "/admin/modules",
      icon: <Layers size={18} />,
      iconWrap: "border-amber-500/25 bg-amber-500/10 text-amber-400",
    },
    {
      title: "User Roles",
      description: "Promote admins and manage member access.",
      href: "/admin/users",
      icon: <Shield size={18} />,
      iconWrap: "border-indigo-500/25 bg-indigo-500/10 text-indigo-400",
    },
    {
      title: "Recruitment",
      description: "Filter Tech & Non-Tech applicants.",
      href: "/admin/recruitment",
      icon: <ClipboardList size={18} />,
      iconWrap: "border-purple-500/25 bg-purple-500/10 text-purple-400",
    },
    {
      title: "Team Management",
      description: "Add, edit, and export E-Cell team rosters.",
      href: "/admin/team",
      icon: <UserCog size={18} />,
      iconWrap: "border-sky-500/25 bg-sky-500/10 text-sky-400",
    },
    {
      title: "Email Campaigns",
      description: "Send announcements and track delivery status.",
      href: "/admin/email",
      icon: <Mail size={18} />,
      iconWrap: "border-rose-500/25 bg-rose-500/10 text-rose-400",
    },
  ];

  return (
    <div className="admin-canvas flex min-h-screen text-white">
      <main className="admin-main flex min-w-0 flex-1 flex-col px-4 pt-6 pb-12 sm:px-6 lg:pt-8 xl:px-8 2xl:px-10 2xl:pt-10">
        <div className="mx-auto w-full max-w-7xl space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-blue-400/90 uppercase">
                E-CELL NIT SILCHAR / ADMIN OVERVIEW
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Admin Command Center
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Platform overview, operations, and analytics
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                EIC 2026 Live
              </span>

              <div className="flex rounded-xl border border-white/[0.08] bg-[#0b1222] p-1">
                {(["7d", "30d", "90d"] as Range[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRange(r)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      range === r
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {RANGE_LABELS[r]}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => void fetchData(range)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0b1222] px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-white/15 hover:text-white disabled:opacity-50"
              >
                <RefreshCw
                  size={14}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>

              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0b1222] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-white/15 hover:bg-white/[0.05] hover:text-white"
              >
                <Home size={14} />
                Back to Dashboard
              </button>
            </div>
          </div>

          {/* Hero Welcome Banner */}
          <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#0e1933]/90 via-[#0b1222]/95 to-[#091020] p-6 shadow-[0_14px_45px_rgba(0,0,0,0.38)] sm:p-7">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <span className="inline-flex items-center rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-[10px] font-semibold tracking-[0.14em] text-blue-300 uppercase">
                  OPERATIONS &amp; MODERATION
                </span>
                <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Welcome back, {firstName}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Manage users, review pending blog submissions, coordinate EIC
                  2026 event modules, and track recruitment applications from
                  one unified workspace.
                </p>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
                <button
                  type="button"
                  onClick={() => router.push("/admin/blogs")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_22px_rgba(37,99,235,0.35)] transition-colors hover:bg-blue-500"
                >
                  <FileText size={16} />
                  {pendingBlogs.length > 0
                    ? `Review Pending Blogs (${pendingBlogs.length})`
                    : "Manage Blogs"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleExport("applications")}
                  disabled={exporting === "applications"}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-white/20 hover:bg-white/[0.08] disabled:opacity-50"
                >
                  <Download size={15} />
                  {exporting === "applications"
                    ? "Exporting..."
                    : "Export Recruitment CSV"}
                </button>
              </div>
            </div>
          </div>

          {loading && !data && <Spinner />}

          {error && !data && (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
              {error}
            </div>
          )}

          {data && (
            <>
              {/* 4 Primary KPI Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard
                  icon={<Users size={18} />}
                  label="Total Users"
                  value={data.totals.users}
                  subtext={`+${recentSignups} in ${RANGE_FULL_LABELS[range]} · ${adminCount} Admins`}
                  iconBg="border-blue-500/25 bg-blue-500/10 text-blue-400"
                />
                <KpiCard
                  icon={<UserCog size={18} />}
                  label="Team Members"
                  value={data.totals.teamMembers}
                  subtext={`${pendingBlogs.length} pending blogs · ${data.totals.newsletter} newsletter`}
                  iconBg="border-amber-500/25 bg-amber-500/10 text-amber-400"
                />
                <KpiCard
                  icon={<MessageSquare size={18} />}
                  label="Unread Queries"
                  value={data.totals.unreadQueries}
                  subtext={`${data.totals.queries} total contact messages · ${data.queries.last7d} last 7d`}
                  iconBg="border-cyan-500/25 bg-cyan-500/10 text-cyan-400"
                />
                <KpiCard
                  icon={<ClipboardList size={18} />}
                  label="Recruitment Apps"
                  value={data.totals.applications}
                  subtext={`${data.recruitment.submitted} submitted · ${data.recruitment.draft} drafts`}
                  iconBg="border-purple-500/25 bg-purple-500/10 text-purple-400"
                />
              </div>

              {/* 2-Column Command Grid: Quick Access + Attention Needed */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                {/* Quick Access */}
                <div className="xl:col-span-7">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-[11px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
                      QUICK ACCESS
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {quickAccessItems.map((item) => (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => router.push(item.href)}
                        className="group rounded-2xl border border-white/[0.07] bg-[#0b1222]/90 p-5 text-left transition-all hover:border-blue-500/35 hover:bg-[#0e172c]"
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl border ${item.iconWrap}`}
                          >
                            {item.icon}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 transition-colors group-hover:text-blue-400">
                            Open
                            <ArrowRight size={13} />
                          </span>
                        </div>
                        <h3 className="mt-4 text-sm font-semibold text-white">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-400">
                          {item.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Attention Needed */}
                <div className="xl:col-span-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-[11px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
                      ATTENTION NEEDED
                    </h2>
                  </div>
                  <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0b1222]/90">
                    {pendingBlogs.slice(0, 2).map((b) => (
                      <div
                        key={b.id}
                        className="flex items-start justify-between gap-3 p-4 sm:p-5"
                      >
                        <div className="min-w-0">
                          <span className="inline-flex rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-amber-300 uppercase">
                            BLOG PENDING
                          </span>
                          <p className="mt-2 truncate text-sm font-semibold text-white">
                            {b.title ?? "Untitled submission"}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-400">
                            {b.writerName
                              ? `by ${b.writerName}`
                              : "Awaiting editorial review"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => router.push("/admin/blogs")}
                          className="shrink-0 rounded-xl border border-white/[0.1] bg-[#070d1b] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-blue-500/40 hover:text-white"
                        >
                          Review
                        </button>
                      </div>
                    ))}

                    {data.queries.unread > 0 && (
                      <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
                        <div className="min-w-0">
                          <span className="inline-flex rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-blue-300 uppercase">
                            UNREAD QUERY
                          </span>
                          <p className="mt-2 text-sm font-semibold text-white">
                            {data.queries.unread} unread contact{" "}
                            {data.queries.unread === 1 ? "query" : "queries"}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {data.queries.last7d} received in last 7 days
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => router.push("/admin/messages")}
                          className="shrink-0 rounded-xl border border-white/[0.1] bg-[#070d1b] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-blue-500/40 hover:text-white"
                        >
                          Reply
                        </button>
                      </div>
                    )}

                    {data.recruitment.draft > 0 && (
                      <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
                        <div className="min-w-0">
                          <span className="inline-flex rounded-full border border-purple-500/30 bg-purple-500/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-purple-300 uppercase">
                            RECRUITMENT
                          </span>
                          <p className="mt-2 text-sm font-semibold text-white">
                            {data.recruitment.draft} draft applications
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {data.recruitment.submitted} submitted ·{" "}
                            {data.recruitment.tech} tech
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => router.push("/admin/recruitment")}
                          className="shrink-0 rounded-xl border border-white/[0.1] bg-[#070d1b] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-blue-500/40 hover:text-white"
                        >
                          View
                        </button>
                      </div>
                    )}

                    {data.emails.failed > 0 && (
                      <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
                        <div className="min-w-0">
                          <span className="inline-flex rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-red-300 uppercase">
                            EMAILS
                          </span>
                          <p className="mt-2 text-sm font-semibold text-white">
                            {data.emails.failed} failed email deliveries
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {data.emails.sent} sent across{" "}
                            {data.emails.campaigns} campaigns
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => router.push("/admin/email")}
                          className="shrink-0 rounded-xl border border-white/[0.1] bg-[#070d1b] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-blue-500/40 hover:text-white"
                        >
                          Inspect
                        </button>
                      </div>
                    )}

                    {usersWithoutDept > 0 && (
                      <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
                        <div className="min-w-0">
                          <span className="inline-flex rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-amber-300 uppercase">
                            USERS
                          </span>
                          <p className="mt-2 text-sm font-semibold text-white">
                            {usersWithoutDept} users without department
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            Assign departments in User Management
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => router.push("/admin/users")}
                          className="shrink-0 rounded-xl border border-white/[0.1] bg-[#070d1b] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-blue-500/40 hover:text-white"
                        >
                          Assign
                        </button>
                      </div>
                    )}

                    {pendingBlogs.length === 0 &&
                      data.queries.unread === 0 &&
                      data.recruitment.draft === 0 &&
                      data.emails.failed === 0 &&
                      usersWithoutDept === 0 && (
                        <div className="flex items-center gap-3 p-6 text-sm text-emerald-400">
                          <CheckCircle2 size={18} />
                          <span>All clear. Nothing needs attention.</span>
                        </div>
                      )}
                  </div>
                </div>
              </div>

              {/* Additional Platform Totals Strip */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <CompactKpiCard
                  icon={<Mail size={16} />}
                  label="Newsletter"
                  value={data.totals.newsletter}
                  accent="text-cyan-400"
                />
                <CompactKpiCard
                  icon={<Star size={16} />}
                  label="Avg Rating"
                  value={data.feedback.averageRating}
                  accent="text-yellow-400"
                />
                <CompactKpiCard
                  icon={<MessageSquare size={16} />}
                  label="Total Queries"
                  value={data.totals.queries}
                  accent="text-blue-400"
                />
                <CompactKpiCard
                  icon={<Calendar size={16} />}
                  label="Feedback Entries"
                  value={data.totals.feedback}
                  accent="text-emerald-400"
                />
              </div>

              {/* Signups */}
              <SectionTitle>Signups ({RANGE_FULL_LABELS[range]})</SectionTitle>
              <div className="rounded-2xl border border-white/[0.07] bg-[#0b1222]/90 p-5">
                {data.signups.length === 0 ? (
                  <EmptyNote text="No signup data." />
                ) : (
                  <SignupLineChart data={data.signups} />
                )}
              </div>

              {/* Two column: domain donut + department bars */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-2xl border border-white/[0.07] bg-[#0b1222]/90 p-5">
                  <h3 className="mb-3 text-sm font-semibold text-white">
                    Users by email domain
                  </h3>
                  {data.usersByDomain.length === 0 ? (
                    <EmptyNote text="No data." />
                  ) : (
                    <DonutChart
                      items={data.usersByDomain.map((d) => ({
                        label: d.domain || "(none)",
                        count: d.count,
                      }))}
                    />
                  )}
                </div>
                <div className="rounded-2xl border border-white/[0.07] bg-[#0b1222]/90 p-5">
                  <h3 className="mb-3 text-sm font-semibold text-white">
                    Users by department
                  </h3>
                  {data.usersByDepartment.every((d) => d.count === 0) ? (
                    <EmptyNote text="No data." />
                  ) : (
                    <BarChart
                      items={data.usersByDepartment.map((d) => ({
                        label: d.department,
                        value: d.count,
                      }))}
                    />
                  )}
                </div>
              </div>

              {/* Recruitment */}
              <SectionTitle>Recruitment</SectionTitle>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <CompactKpiCard
                  icon={<ClipboardList size={16} />}
                  label="Draft"
                  value={data.recruitment.draft}
                  accent="text-slate-400"
                />
                <CompactKpiCard
                  icon={<ClipboardList size={16} />}
                  label="Submitted"
                  value={data.recruitment.submitted}
                  accent="text-emerald-400"
                />
                <CompactKpiCard
                  icon={<ClipboardList size={16} />}
                  label="Tech"
                  value={data.recruitment.tech}
                  accent="text-blue-400"
                />
                <CompactKpiCard
                  icon={<ClipboardList size={16} />}
                  label="Other"
                  value={data.recruitment.other}
                  accent="text-purple-400"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-2xl border border-white/[0.07] bg-[#0b1222]/90 p-5">
                  <h3 className="mb-3 text-sm font-semibold text-white">
                    By tech domain
                  </h3>
                  {data.recruitment.byDomain.length === 0 ? (
                    <EmptyNote text="No data." />
                  ) : (
                    <HorizontalBars
                      items={data.recruitment.byDomain.map((d) => ({
                        label: d.domain,
                        value: d.count,
                      }))}
                    />
                  )}
                </div>
                <div className="rounded-2xl border border-white/[0.07] bg-[#0b1222]/90 p-5">
                  <h3 className="mb-3 text-sm font-semibold text-white">
                    By team selection
                  </h3>
                  {data.recruitment.byTeam.length === 0 ? (
                    <EmptyNote text="No data." />
                  ) : (
                    <HorizontalBars
                      items={data.recruitment.byTeam.map((d) => ({
                        label: d.team,
                        value: d.count,
                      }))}
                    />
                  )}
                </div>
              </div>
              <div className="rounded-2xl border border-white/[0.07] bg-[#0b1222]/90 p-5">
                <h3 className="mb-3 text-sm font-semibold text-white">
                  Applications by department
                </h3>
                {data.recruitment.byDepartment.every((d) => d.count === 0) ? (
                  <EmptyNote text="No data." />
                ) : (
                  <BarChart
                    items={data.recruitment.byDepartment.map((d) => ({
                      label: d.department,
                      value: d.count,
                    }))}
                  />
                )}
              </div>

              {/* Events */}
              <SectionTitle>Events</SectionTitle>
              <div className="rounded-2xl border border-white/[0.07] bg-[#0b1222]/90 p-5">
                {data.events.length === 0 ? (
                  <EmptyNote text="No data." />
                ) : (
                  <div className="space-y-2.5">
                    {data.events.map((e) => (
                      <div
                        key={e.event}
                        className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#070d1b] px-4 py-3"
                      >
                        <span className="text-sm font-medium text-white">
                          {e.event}
                        </span>
                        <div className="flex gap-4 text-xs text-slate-400">
                          <span>Teams: {e.teams}</span>
                          <span>People: {e.people}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Queries */}
              <SectionTitle>Queries</SectionTitle>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <CompactKpiCard
                  icon={<MessageSquare size={16} />}
                  label="Read"
                  value={data.queries.read}
                  accent="text-emerald-400"
                />
                <CompactKpiCard
                  icon={<MessageSquare size={16} />}
                  label="Unread"
                  value={data.queries.unread}
                  accent="text-amber-400"
                />
                <CompactKpiCard
                  icon={<MessageSquare size={16} />}
                  label="Last 7 days"
                  value={data.queries.last7d}
                  accent="text-blue-400"
                />
              </div>

              {/* Feedback */}
              <SectionTitle>Feedback</SectionTitle>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-2xl border border-white/[0.07] bg-[#0b1222]/90 p-5">
                  <h3 className="mb-3 text-sm font-semibold text-white">
                    Rating distribution
                  </h3>
                  {data.feedback.byRating.every((r) => r.count === 0) ? (
                    <EmptyNote text="No data." />
                  ) : (
                    <BarChart
                      items={data.feedback.byRating.map((r) => ({
                        label: String(r.rating),
                        value: r.count,
                      }))}
                    />
                  )}
                </div>
                <div className="rounded-2xl border border-white/[0.07] bg-[#0b1222]/90 p-5">
                  <h3 className="mb-3 text-sm font-semibold text-white">
                    Sentiment
                  </h3>
                  {data.feedback.sentiment.length === 0 ? (
                    <EmptyNote text="No data." />
                  ) : (
                    <HorizontalBars
                      items={data.feedback.sentiment.map((s) => ({
                        label: s.sentiment,
                        value: s.count,
                      }))}
                    />
                  )}
                </div>
              </div>

              {/* Emails */}
              <SectionTitle>Emails</SectionTitle>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <CompactKpiCard
                  icon={<Mail size={16} />}
                  label="Campaigns"
                  value={data.emails.campaigns}
                  accent="text-blue-400"
                />
                <CompactKpiCard
                  icon={<Mail size={16} />}
                  label="Sent"
                  value={data.emails.sent}
                  accent="text-emerald-400"
                />
                <CompactKpiCard
                  icon={<Mail size={16} />}
                  label="Failed"
                  value={data.emails.failed}
                  accent="text-red-400"
                />
              </div>

              {/* Contacts by department table */}
              <SectionTitle>
                Contacts by department (unique emails)
              </SectionTitle>
              <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0b1222]/90">
                <table className="w-full text-sm">
                  <thead className="border-b border-white/[0.06] bg-[#080e1d]">
                    <tr className="text-left text-[11px] font-semibold tracking-[0.12em] text-slate-400 uppercase">
                      <th className="px-5 py-3">Department</th>
                      <th className="px-5 py-3 text-right">Contacts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {data.contactsByDepartment.map((d) => (
                      <tr
                        key={d.department}
                        className="transition-colors hover:bg-white/[0.02]"
                      >
                        <td className="px-5 py-3 text-slate-300">
                          {DEPARTMENT_LABELS[
                            d.department as keyof typeof DEPARTMENT_LABELS
                          ] ?? d.department}{" "}
                          <span className="text-slate-500">
                            ({d.department})
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right font-semibold text-white">
                          {d.count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Roles */}
              <SectionTitle>Users by role</SectionTitle>
              <div className="rounded-2xl border border-white/[0.07] bg-[#0b1222]/90 p-5">
                <div className="flex flex-wrap gap-3">
                  {data.usersByRole.map((r) => (
                    <div
                      key={r.role}
                      className="rounded-xl border border-white/[0.08] bg-[#070d1b] px-4 py-2 text-sm"
                    >
                      <span className="text-slate-400">{r.role}: </span>
                      <span className="font-semibold text-white">
                        {r.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Exports */}
              <SectionTitle>Export data</SectionTitle>
              <div className="flex flex-wrap gap-3">
                {(["users", "applications", "team"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => void handleExport(t)}
                    disabled={exporting === t}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_16px_rgba(37,99,235,0.28)] transition-colors hover:bg-blue-500 disabled:opacity-50"
                  >
                    <Download size={16} />
                    {exporting === t ? "Exporting..." : `Export ${t}.csv`}
                  </button>
                ))}
              </div>

              {/* Back */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => router.push("/dashboard")}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0b1222] px-5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-white/15 hover:bg-white/[0.06] hover:text-white"
                >
                  <Home size={16} />
                  Back to Dashboard
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
