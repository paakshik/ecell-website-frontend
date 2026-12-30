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
  Calendar,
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
import AdminLoader from "@/components/admin/AdminLoader";
import { downloadBlob } from "@/lib/download";
import { DEPARTMENT_LABELS } from "@/lib/departments";

import {
  KpiCard,
  CompactKpiCard,
  SectionTitle,
  EmptyNote,
  SignupLineChart,
  DonutChart,
  BarChart,
  HorizontalBars,
  RANGE_LABELS,
  RANGE_FULL_LABELS,
  type AnalyticsData,
  type BlogSummary,
  type Range,
} from "./dashboardParts";
import { getErrorMessage } from "@/lib/apiError";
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
    } catch (err: unknown) {
      const msg = getErrorMessage(err, "Failed to load analytics");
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
    } catch (err: unknown) {
      const msg = getErrorMessage(err, "Export failed");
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

  if (authLoading) {
    return <AdminLoader variant="screen" label="Checking access..." />;
  }

  const quickAccessItems = [
    {
      title: "Blog Moderation",
      description: "Approve, edit, or reject student articles.",
      href: "/admin/blogs",
      icon: <FileText size={18} />,
      iconWrap: "border-emerald-200 bg-emerald-50 text-emerald-600",
    },
    {
      title: "Webinars",
      description: "Schedule sessions and manage registrations.",
      href: "/admin/webinars",
      icon: <Video size={18} />,
      iconWrap: "border-blue-200 bg-blue-50 text-blue-600",
    },
    {
      title: "Contact Messages",
      description: "Reply to inquiries from ecell@nits.ac.in.",
      href: "/admin/messages",
      icon: <MessageSquare size={18} />,
      iconWrap: "border-cyan-200 bg-cyan-50 text-cyan-600",
    },
    {
      title: "EIC 2026 Modules",
      description: "Inspect team registrations & export CSV.",
      href: "/admin/modules",
      icon: <Layers size={18} />,
      iconWrap: "border-amber-200 bg-amber-50 text-amber-600",
    },
    {
      title: "User Roles",
      description: "Promote admins and manage member access.",
      href: "/admin/users",
      icon: <Shield size={18} />,
      iconWrap: "border-indigo-200 bg-indigo-50 text-indigo-600",
    },
    {
      title: "Recruitment",
      description: "Filter Tech & Non-Tech applicants.",
      href: "/admin/recruitment",
      icon: <ClipboardList size={18} />,
      iconWrap: "border-purple-200 bg-purple-50 text-purple-600",
    },
    {
      title: "Team Management",
      description: "Add, edit, and export E-Cell team rosters.",
      href: "/admin/team",
      icon: <UserCog size={18} />,
      iconWrap: "border-sky-200 bg-sky-50 text-sky-600",
    },
    {
      title: "Email Campaigns",
      description: "Send announcements and track delivery status.",
      href: "/admin/email",
      icon: <Mail size={18} />,
      iconWrap: "border-rose-200 bg-rose-50 text-rose-600",
    },
  ];

  return (
    <div className="flex min-h-screen bg-[#f7f8fb] text-slate-900">
      <main className="admin-main flex min-w-0 flex-1 flex-col px-4 pt-6 pb-12 sm:px-6 lg:px-10 lg:pt-8">
        <div className="mx-auto w-full max-w-7xl space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-blue-600 uppercase">
                E-CELL NIT SILCHAR / ADMIN OVERVIEW
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Admin Command Center
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Platform overview, operations, and analytics.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                EIC 2026 Live
              </span>

              <div className="flex rounded-lg border border-slate-200 bg-white p-1">
                {(["7d", "30d", "90d"] as Range[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRange(r)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      range === r
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-500 hover:text-slate-900"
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-900 disabled:opacity-50"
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900"
              >
                <Home size={14} />
                Back to Dashboard
              </button>
            </div>
          </div>

          {/* Welcome Banner */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <h2 className="text-xl font-bold tracking-tight text-slate-900">
                  Welcome back, {firstName}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                  Manage users, review pending blog submissions, coordinate EIC
                  2026 event modules, and track recruitment applications from
                  one unified workspace.
                </p>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => router.push("/admin/blogs")}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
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
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
                >
                  <Download size={15} />
                  {exporting === "applications"
                    ? "Exporting..."
                    : "Export Recruitment CSV"}
                </button>
              </div>
            </div>
          </div>

          {loading && !data && <AdminLoader label="Loading analytics..." />}

          {error && !data && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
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
                  iconBg="border-blue-200 bg-blue-50 text-blue-600"
                />
                <KpiCard
                  icon={<UserCog size={18} />}
                  label="Team Members"
                  value={data.totals.teamMembers}
                  subtext={`${pendingBlogs.length} pending blogs · ${data.totals.newsletter} newsletter`}
                  iconBg="border-amber-200 bg-amber-50 text-amber-600"
                />
                <KpiCard
                  icon={<MessageSquare size={18} />}
                  label="Unread Queries"
                  value={data.totals.unreadQueries}
                  subtext={`${data.totals.queries} total contact messages · ${data.queries.last7d} last 7d`}
                  iconBg="border-cyan-200 bg-cyan-50 text-cyan-600"
                />
                <KpiCard
                  icon={<ClipboardList size={18} />}
                  label="Recruitment Apps"
                  value={data.totals.applications}
                  subtext={`${data.recruitment.submitted} submitted · ${data.recruitment.draft} drafts`}
                  iconBg="border-purple-200 bg-purple-50 text-purple-600"
                />
              </div>

              {/* 2-Column Command Grid: Quick Access + Attention Needed */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                {/* Quick Access */}
                <div className="xl:col-span-7">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-base font-semibold text-slate-900">
                      Quick access
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {quickAccessItems.map((item) => (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => router.push(item.href)}
                        className="group rounded-lg border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300 hover:bg-slate-50"
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-lg border ${item.iconWrap}`}
                          >
                            {item.icon}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition-colors group-hover:text-blue-600">
                            Open
                            <ArrowRight size={13} />
                          </span>
                        </div>
                        <h3 className="mt-4 text-sm font-semibold text-slate-900">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">
                          {item.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Attention Needed */}
                <div className="xl:col-span-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-base font-semibold text-slate-900">
                      Needs attention
                    </h2>
                  </div>
                  <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    {pendingBlogs.slice(0, 2).map((b) => (
                      <div
                        key={b.id}
                        className="flex items-start justify-between gap-3 p-4 sm:p-5"
                      >
                        <div className="min-w-0">
                          <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700">
                            Blog pending
                          </span>
                          <p className="mt-2 truncate text-sm font-semibold text-slate-900">
                            {b.title ?? "Untitled submission"}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            {b.writerName
                              ? `by ${b.writerName}`
                              : "Awaiting editorial review"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => router.push("/admin/blogs")}
                          className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          Review
                        </button>
                      </div>
                    ))}

                    {data.queries.unread > 0 && (
                      <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
                        <div className="min-w-0">
                          <span className="inline-flex rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700">
                            Unread query
                          </span>
                          <p className="mt-2 text-sm font-semibold text-slate-900">
                            {data.queries.unread} unread contact{" "}
                            {data.queries.unread === 1 ? "query" : "queries"}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {data.queries.last7d} received in last 7 days
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => router.push("/admin/messages")}
                          className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          Reply
                        </button>
                      </div>
                    )}

                    {data.recruitment.draft > 0 && (
                      <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
                        <div className="min-w-0">
                          <span className="inline-flex rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-[11px] font-medium text-purple-600">
                            Recruitment
                          </span>
                          <p className="mt-2 text-sm font-semibold text-slate-900">
                            {data.recruitment.draft} draft applications
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {data.recruitment.submitted} submitted ·{" "}
                            {data.recruitment.tech} tech
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => router.push("/admin/recruitment")}
                          className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          View
                        </button>
                      </div>
                    )}

                    {data.emails.failed > 0 && (
                      <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
                        <div className="min-w-0">
                          <span className="inline-flex rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-medium text-red-700">
                            Emails
                          </span>
                          <p className="mt-2 text-sm font-semibold text-slate-900">
                            {data.emails.failed} failed email deliveries
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {data.emails.sent} sent across{" "}
                            {data.emails.campaigns} campaigns
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => router.push("/admin/email")}
                          className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          Inspect
                        </button>
                      </div>
                    )}

                    {usersWithoutDept > 0 && (
                      <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
                        <div className="min-w-0">
                          <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700">
                            Users
                          </span>
                          <p className="mt-2 text-sm font-semibold text-slate-900">
                            {usersWithoutDept} users without department
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Assign departments in User Management
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => router.push("/admin/users")}
                          className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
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
                        <div className="flex items-center gap-3 p-6 text-sm text-emerald-600">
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
                  accent="text-cyan-600"
                />
                <CompactKpiCard
                  icon={<Star size={16} />}
                  label="Avg Rating"
                  value={data.feedback.averageRating}
                  accent="text-yellow-600"
                />
                <CompactKpiCard
                  icon={<MessageSquare size={16} />}
                  label="Total Queries"
                  value={data.totals.queries}
                  accent="text-blue-600"
                />
                <CompactKpiCard
                  icon={<Calendar size={16} />}
                  label="Feedback Entries"
                  value={data.totals.feedback}
                  accent="text-emerald-600"
                />
              </div>

              {/* Signups */}
              <SectionTitle>Signups ({RANGE_FULL_LABELS[range]})</SectionTitle>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                {data.signups.length === 0 ? (
                  <EmptyNote text="No signup data." />
                ) : (
                  <SignupLineChart data={data.signups} />
                )}
              </div>

              {/* Two column: domain donut + department bars */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h3 className="mb-3 text-sm font-semibold text-slate-900">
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
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h3 className="mb-3 text-sm font-semibold text-slate-900">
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
                  accent="text-slate-500"
                />
                <CompactKpiCard
                  icon={<ClipboardList size={16} />}
                  label="Submitted"
                  value={data.recruitment.submitted}
                  accent="text-emerald-600"
                />
                <CompactKpiCard
                  icon={<ClipboardList size={16} />}
                  label="Tech"
                  value={data.recruitment.tech}
                  accent="text-blue-600"
                />
                <CompactKpiCard
                  icon={<ClipboardList size={16} />}
                  label="Other"
                  value={data.recruitment.other}
                  accent="text-purple-600"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h3 className="mb-3 text-sm font-semibold text-slate-900">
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
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h3 className="mb-3 text-sm font-semibold text-slate-900">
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
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="mb-3 text-sm font-semibold text-slate-900">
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
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                {data.events.length === 0 ? (
                  <EmptyNote text="No data." />
                ) : (
                  <div className="space-y-2.5">
                    {data.events.map((e) => (
                      <div
                        key={e.event}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"
                      >
                        <span className="text-sm font-medium text-slate-900">
                          {e.event}
                        </span>
                        <div className="flex gap-4 text-xs text-slate-500">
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
                  accent="text-emerald-600"
                />
                <CompactKpiCard
                  icon={<MessageSquare size={16} />}
                  label="Unread"
                  value={data.queries.unread}
                  accent="text-amber-600"
                />
                <CompactKpiCard
                  icon={<MessageSquare size={16} />}
                  label="Last 7 days"
                  value={data.queries.last7d}
                  accent="text-blue-600"
                />
              </div>

              {/* Feedback */}
              <SectionTitle>Feedback</SectionTitle>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h3 className="mb-3 text-sm font-semibold text-slate-900">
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
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h3 className="mb-3 text-sm font-semibold text-slate-900">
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
                  accent="text-blue-600"
                />
                <CompactKpiCard
                  icon={<Mail size={16} />}
                  label="Sent"
                  value={data.emails.sent}
                  accent="text-emerald-600"
                />
                <CompactKpiCard
                  icon={<Mail size={16} />}
                  label="Failed"
                  value={data.emails.failed}
                  accent="text-red-600"
                />
              </div>

              {/* Contacts by department table */}
              <SectionTitle>
                Contacts by department (unique emails)
              </SectionTitle>
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <table className="w-full text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50">
                    <tr className="text-left text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                      <th className="px-5 py-3">Department</th>
                      <th className="px-5 py-3 text-right">Contacts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.contactsByDepartment.map((d) => (
                      <tr
                        key={d.department}
                        className="transition-colors hover:bg-slate-50"
                      >
                        <td className="px-5 py-3 text-slate-700">
                          {DEPARTMENT_LABELS[
                            d.department as keyof typeof DEPARTMENT_LABELS
                          ] ?? d.department}{" "}
                          <span className="text-slate-500">
                            ({d.department})
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right font-semibold text-slate-900">
                          {d.count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Roles */}
              <SectionTitle>Users by role</SectionTitle>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap gap-3">
                  {data.usersByRole.map((r) => (
                    <div
                      key={r.role}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm"
                    >
                      <span className="text-slate-500">{r.role}: </span>
                      <span className="font-semibold text-slate-900">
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
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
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
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900"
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
