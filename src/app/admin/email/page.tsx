"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  RotateCcw,
  Send,
  Users,
  XCircle,
} from "lucide-react";
import adminApi from "@/lib/adminApi";
import {
  Bars,
  StatusBadge,
  CheckGroup,
  ComposeEditor,
  EMPTY_FILTERS,
  SOURCES,
  ROLES,
  roleLabel,
  DEPARTMENTS,
  EVENTS,
  buildSegment,
  fillPreview,
  departmentPreviewLabel,
  plainTextLength,
  sanitizeEmailPreview,
  inputClass,
  type Filters,
  type AudienceCounts,
  type PreviewResult,
  type Campaign,
  type CampaignDetail,
} from "./emailParts";

/* ================= PAGE ================= */

export default function AdminEmailPage() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [counts, setCounts] = useState<AudienceCounts | null>(null);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Step 2 (compose) state.
  const [subject, setSubject] = useState("");
  const [html, setHtml] = useState("");
  const [testState, setTestState] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const [testMessage, setTestMessage] = useState<string | null>(null);

  // Step 3 (review and campaigns) state.
  const [confirmText, setConfirmText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendMessage, setSendMessage] = useState<string | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [campaignsLoading, setCampaignsLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<CampaignDetail | null>(null);
  const [actionBusy, setActionBusy] = useState<"cancel" | "retry" | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [serverError, setServerError] = useState(false);

  const segment = useMemo(() => buildSegment(filters), [filters]);

  // Load audience counts once for the charts.
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await adminApi.get<{
          status: string;
          data: AudienceCounts;
        }>("/api/admin/email/audiences");
        if (!cancelled) setCounts(res.data.data);
      } catch {
        // Charts are optional. The live count still works.
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Live count with a 400 ms debounce after the last filter change.
  useEffect(() => {
    let cancelled = false;
    setLoadingPreview(true);
    setError(null);

    const timer = window.setTimeout(() => {
      const run = async () => {
        try {
          const res = await adminApi.post<{
            status: string;
            data: PreviewResult;
          }>("/api/admin/email/preview", segment);
          if (!cancelled) {
            setPreview(res.data.data);
            setLoadingPreview(false);
          }
        } catch (err: unknown) {
          const e = err as {
            response?: { data?: { message?: string; error?: string } };
            message?: string;
          };
          const msg =
            e?.response?.data?.message ??
            e?.response?.data?.error ??
            e?.message ??
            "Failed to load audience";
          if (!cancelled) {
            setError(msg);
            setLoadingPreview(false);
          }
        }
      };
      void run();
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [segment]);

  const toggle = (key: "sources" | "roles" | "departments", value: string) => {
    setFilters((prev) => {
      const list = prev[key];
      return {
        ...prev,
        [key]: list.includes(value)
          ? list.filter((item) => item !== value)
          : [...list, value],
      };
    });
  };

  const setField = (
    key:
      | "emailDomains"
      | "teams"
      | "recruitmentType"
      | "recruitmentStatus"
      | "techDomain"
      | "event"
      | "search",
    value: string,
  ) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const topDomains = useMemo(
    () => (counts?.byDomain ?? []).slice(0, 8),
    [counts],
  );

  const count = preview?.count ?? 0;
  const sample = preview?.sample[0] ?? null;
  const hasFilters = Object.keys(segment).length > 0;

  // Compose checks (same limits as the backend).
  const subjectValid =
    subject.trim().length >= 3 && subject.trim().length <= 150;
  const bodyValid = plainTextLength(html) >= 10;
  const composeValid = subjectValid && bodyValid;

  // Re-check the audience when step 3 opens. If the count changed since the
  // filters were set, warn before the admin confirms the send.
  useEffect(() => {
    if (step !== 3) return;
    let cancelled = false;
    const checkAudience = async () => {
      try {
        const res = await adminApi.post<{
          status: string;
          data: PreviewResult;
        }>("/api/admin/email/preview", segment);
        if (cancelled) return;
        const fresh = res.data.data;
        if (fresh.count !== count) {
          setPreview(fresh);
          setConfirmText("");
          setSendMessage(
            `Audience changed from ${count} to ${fresh.count} recipients. Review the new count and type it to confirm.`,
          );
        }
      } catch {
        // The send handler checks the count again before sending.
      }
    };
    void checkAudience();
    return () => {
      cancelled = true;
    };
    // Run once when the review step opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const loadCampaigns = async () => {
    try {
      const res = await adminApi.get<{
        status: string;
        data: Campaign[];
      }>("/api/admin/email/campaigns");
      setCampaigns(res.data.data);
      setServerError(false);
    } catch {
      // Keep the last list on a failed poll and warn the admin.
      setServerError(true);
    }
  };

  const loadDetail = async (id: string) => {
    try {
      const res = await adminApi.get<{
        status: string;
        data: CampaignDetail;
      }>(`/api/admin/email/campaigns/${id}`);
      setDetail(res.data.data);
      setServerError(false);
    } catch {
      // Keep the last detail on a failed poll and warn the admin.
      setServerError(true);
    }
  };

  // Load campaigns and the selected detail when step 3 opens.
  useEffect(() => {
    if (step !== 3) return;
    let cancelled = false;
    const run = async () => {
      setCampaignsLoading(true);
      await loadCampaigns();
      if (!cancelled) setCampaignsLoading(false);
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [step]);

  // Poll while any campaign or the selected detail is SENDING.
  const hasSending = useMemo(
    () =>
      campaigns.some((item) => item.status === "SENDING") ||
      detail?.status === "SENDING",
    [campaigns, detail],
  );

  useEffect(() => {
    if (step !== 3 || !hasSending) return;
    const timer = window.setInterval(() => {
      void loadCampaigns();
      if (selectedId) void loadDetail(selectedId);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [step, hasSending, selectedId]);

  const handleSendCampaign = async () => {
    if (!composeValid || sending || confirmText.trim() !== String(count))
      return;
    setSending(true);
    setSendMessage(null);
    try {
      // Re-check the audience count right before sending. The audience can
      // change while the campaign is being reviewed.
      const freshPreview = await adminApi.post<{
        status: string;
        data: PreviewResult;
      }>("/api/admin/email/preview", segment);
      const freshCount = freshPreview.data.data.count;
      if (freshCount !== count) {
        setPreview(freshPreview.data.data);
        setConfirmText("");
        setSendMessage(
          `Audience changed from ${count} to ${freshCount}. Type the new count to confirm.`,
        );
        return;
      }

      const res = await adminApi.post<{
        status: string;
        message?: string;
        data: Campaign;
      }>("/api/admin/email/send", {
        subject: subject.trim(),
        html: html.trim(),
        segment,
      });
      const campaign = res.data.data;
      setSelectedId(campaign.id);
      setDetail({
        ...campaign,
        counts: { SENT: 0, FAILED: 0, SKIPPED: 0 },
        failed: [],
      });
      setCampaigns((prev) => [
        campaign,
        ...prev.filter((c) => c.id !== campaign.id),
      ]);
      setConfirmText("");
      setActionMessage(null);
      setSendMessage(
        `Campaign started. Sending to ${campaign.total} recipients.`,
      );
      void loadCampaigns();
    } catch (err: unknown) {
      const e = err as {
        response?: { data?: { message?: string; error?: string } };
        message?: string;
      };
      setSendMessage(
        e?.response?.data?.message ??
          e?.response?.data?.error ??
          e?.message ??
          "Failed to start campaign",
      );
    } finally {
      setSending(false);
    }
  };

  const handleCancel = async (id: string) => {
    if (actionBusy) return;
    setActionBusy("cancel");
    setActionMessage(null);
    try {
      await adminApi.post(`/api/admin/email/campaigns/${id}/cancel`);
      setActionMessage("Campaign cancelled.");
      await Promise.all([loadDetail(id), loadCampaigns()]);
    } catch (err: unknown) {
      const e = err as {
        response?: { data?: { message?: string; error?: string } };
        message?: string;
      };
      setActionMessage(
        e?.response?.data?.message ??
          e?.response?.data?.error ??
          e?.message ??
          "Failed to cancel campaign",
      );
    } finally {
      setActionBusy(null);
    }
  };

  const handleRetry = async (id: string) => {
    if (actionBusy) return;
    setActionBusy("retry");
    setActionMessage(null);
    try {
      await adminApi.post(`/api/admin/email/campaigns/${id}/retry`);
      setActionMessage("Retry started. Failed addresses are sending again.");
      await Promise.all([loadDetail(id), loadCampaigns()]);
    } catch (err: unknown) {
      const e = err as {
        response?: { data?: { message?: string; error?: string } };
        message?: string;
      };
      setActionMessage(
        e?.response?.data?.message ??
          e?.response?.data?.error ??
          e?.message ??
          "Failed to retry campaign",
      );
    } finally {
      setActionBusy(null);
    }
  };

  const handleSendTest = async () => {
    if (!composeValid || testState === "sending") return;
    setTestState("sending");
    setTestMessage(null);
    try {
      const res = await adminApi.post<{
        status: string;
        message?: string;
        data?: { sentTo?: string };
      }>("/api/admin/email/test", {
        subject: subject.trim(),
        html: html.trim(),
        segment,
      });
      setTestState("sent");
      setTestMessage(
        `Test email sent to ${res.data.data?.sentTo ?? "your email"}.`,
      );
    } catch (err: unknown) {
      const e = err as {
        response?: { data?: { message?: string; error?: string } };
        message?: string;
      };
      setTestState("error");
      setTestMessage(
        e?.response?.data?.message ??
          e?.response?.data?.error ??
          e?.message ??
          "Failed to send test email",
      );
    }
  };

  const steps = [
    { n: 1 as const, label: "Audience" },
    { n: 2 as const, label: "Compose" },
    { n: 3 as const, label: "Review" },
  ];

  return (
    <div className="flex min-h-screen bg-[#f7f8fb] text-slate-900">
      <main className="admin-main min-w-0 flex-1 px-4 pt-6 pb-12 sm:px-6 lg:px-10 lg:pt-8">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto w-full max-w-7xl space-y-6"
        >
          {/* Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-blue-600 uppercase">
                Admin / Email
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Email Campaigns
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Pick who gets the email, write it, then review and send.
              </p>
            </div>
          </div>

          {/* Steps */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
            {steps.map((item) => {
              const isDone = item.n < step;
              const isActive = item.n === step;
              return (
                <div
                  key={item.n}
                  className={`flex items-center gap-2 rounded-full border px-4 py-1.5 font-medium transition-colors ${
                    isActive
                      ? "border-blue-300 bg-blue-50 text-blue-700"
                      : isDone
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-white text-slate-500"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                      isActive
                        ? "bg-blue-600 text-white"
                        : isDone
                          ? "bg-emerald-500 text-white"
                          : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {item.n}
                  </span>
                  {item.label}
                </div>
              );
            })}
          </div>

          {/* ========== STEP 1: AUDIENCE ========== */}
          {step === 1 && (
            <>
              <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <CheckGroup
                  title="Source"
                  options={SOURCES}
                  selected={filters.sources}
                  onToggle={(value) => toggle("sources", value)}
                />

                <CheckGroup
                  title="Role"
                  options={ROLES.map((role) => ({
                    value: role,
                    label: roleLabel(role),
                  }))}
                  selected={filters.roles}
                  onToggle={(value) => toggle("roles", value)}
                />

                <CheckGroup
                  title="Department"
                  options={DEPARTMENTS.map((dept) => ({
                    value: dept,
                    label: dept === "OTHER" ? "Other" : dept,
                  }))}
                  selected={filters.departments}
                  onToggle={(value) => toggle("departments", value)}
                />

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label
                      htmlFor="email-domains"
                      className="mb-2 block text-xs font-medium text-slate-500"
                    >
                      Email domains
                    </label>
                    <input
                      id="email-domains"
                      className={inputClass}
                      placeholder="gmail.com, nits.ac.in"
                      value={filters.emailDomains}
                      onChange={(e) => setField("emailDomains", e.target.value)}
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      Separate with commas.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="teams"
                      className="mb-2 block text-xs font-medium text-slate-500"
                    >
                      Teams
                    </label>
                    <input
                      id="teams"
                      className={inputClass}
                      placeholder="Design Team, WEB"
                      value={filters.teams}
                      onChange={(e) => setField("teams", e.target.value)}
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      Separate with commas.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="search"
                      className="mb-2 block text-xs font-medium text-slate-500"
                    >
                      Search
                    </label>
                    <input
                      id="search"
                      className={inputClass}
                      placeholder="Name or email"
                      value={filters.search}
                      onChange={(e) => setField("search", e.target.value)}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="recruitment-type"
                      className="mb-2 block text-xs font-medium text-slate-500"
                    >
                      Recruitment type
                    </label>
                    <select
                      id="recruitment-type"
                      className={inputClass}
                      value={filters.recruitmentType}
                      onChange={(e) =>
                        setField("recruitmentType", e.target.value)
                      }
                    >
                      <option value="">Any</option>
                      <option value="TECH">Tech</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="recruitment-status"
                      className="mb-2 block text-xs font-medium text-slate-500"
                    >
                      Recruitment status
                    </label>
                    <select
                      id="recruitment-status"
                      className={inputClass}
                      value={filters.recruitmentStatus}
                      onChange={(e) =>
                        setField("recruitmentStatus", e.target.value)
                      }
                    >
                      <option value="">Any</option>
                      <option value="SUBMITTED">Submitted</option>
                      <option value="DRAFT">Draft</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="tech-domain"
                      className="mb-2 block text-xs font-medium text-slate-500"
                    >
                      Tech domain
                    </label>
                    <select
                      id="tech-domain"
                      className={inputClass}
                      value={filters.techDomain}
                      onChange={(e) => setField("techDomain", e.target.value)}
                    >
                      <option value="">Any</option>
                      <option value="WEB">WEB</option>
                      <option value="AI">AI</option>
                      <option value="UIUX">UIUX</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="event"
                      className="mb-2 block text-xs font-medium text-slate-500"
                    >
                      Event
                    </label>
                    <select
                      id="event"
                      className={inputClass}
                      value={filters.event}
                      onChange={(e) => setField("event", e.target.value)}
                    >
                      <option value="">Any</option>
                      {EVENTS.map((event) => (
                        <option key={event.value} value={event.value}>
                          {event.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setFilters(EMPTY_FILTERS)}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-900"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Clear filters
                  </button>
                </div>
              </div>

              {/* Live count + sample */}
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-2">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        Matching recipients
                      </p>
                      {loadingPreview ? (
                        <p className="mt-1 text-2xl font-bold text-slate-500">
                          Counting...
                        </p>
                      ) : error ? (
                        <p className="mt-1 text-sm text-red-600">{error}</p>
                      ) : (
                        <p className="mt-1 flex items-center gap-2 text-3xl font-bold text-slate-900">
                          <Users className="h-6 w-6 text-blue-600" />
                          {hasFilters ? (
                            <>
                              {count}{" "}
                              <span className="text-base font-normal text-slate-500">
                                recipient{count === 1 ? "" : "s"}
                              </span>
                            </>
                          ) : (
                            <span className="text-base font-normal text-slate-500">
                              All {count} contacts
                            </span>
                          )}
                        </p>
                      )}
                      {!loadingPreview && !error && preview && (
                        <p className="mt-1 text-xs text-slate-500">
                          Skipped invalid emails: {preview.skipped.length}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={loadingPreview || count === 0}
                      onClick={() => {
                        setTestState("idle");
                        setTestMessage(null);
                        setStep(2);
                      }}
                      className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-4 text-[13px] font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
                    >
                      Next: Compose
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Sample table */}
                  <div className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                        <tr>
                          <th className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 uppercase">
                            Email
                          </th>
                          <th className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 uppercase">
                            Name
                          </th>
                          <th className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 uppercase">
                            Department
                          </th>
                          <th className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 uppercase">
                            Team
                          </th>
                          <th className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 uppercase">
                            Sources
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {preview && preview.sample.length > 0 ? (
                          preview.sample.map((row) => (
                            <tr
                              key={row.email}
                              className="border-t border-slate-100"
                            >
                              <td className="px-3.5 py-2.5 text-slate-900">
                                {row.email}
                              </td>
                              <td className="px-3.5 py-2.5 text-slate-500">
                                {row.name ?? "—"}
                              </td>
                              <td className="px-3.5 py-2.5 text-slate-500">
                                {departmentPreviewLabel(row.department)}
                              </td>
                              <td className="px-3.5 py-2.5 text-slate-500">
                                {row.team ?? "—"}
                              </td>
                              <td className="px-3.5 py-2.5 text-slate-500">
                                {row.sources.join(", ")}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td
                              colSpan={5}
                              className="px-3.5 py-6 text-center text-slate-500"
                            >
                              {loadingPreview
                                ? "Loading sample..."
                                : "No recipients match these filters"}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Charts */}
                <div className="space-y-6">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <h2 className="mb-1 text-sm font-semibold text-slate-900">
                      Email domains
                    </h2>
                    <p className="mb-3 text-[11px] text-slate-500">
                      All contacts, top 8
                    </p>
                    <Bars rows={topDomains} emptyText="No domain data yet" />
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <h2 className="mb-1 text-sm font-semibold text-slate-900">
                      Departments
                    </h2>
                    <p className="mb-3 text-[11px] text-slate-500">
                      All contacts
                    </p>
                    <Bars
                      rows={counts?.byDepartment ?? []}
                      emptyText="No department data yet"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ========== STEP 2: COMPOSE ========== */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                  <p className="mb-4 text-sm text-slate-500">
                    Sending to{" "}
                    <span className="font-semibold text-slate-900">
                      {count} recipient{count === 1 ? "" : "s"}
                    </span>{" "}
                    from your step 1 filters.
                  </p>

                  <label
                    htmlFor="email-subject"
                    className="mb-2 block text-xs font-medium text-slate-500"
                  >
                    Subject
                  </label>
                  <input
                    id="email-subject"
                    className={inputClass}
                    placeholder="Big news from E-Cell NIT Silchar"
                    value={subject}
                    onChange={(e) => {
                      setSubject(e.target.value);
                      setTestState("idle");
                      setTestMessage(null);
                    }}
                  />
                  <p
                    className={`mt-1 text-[11px] ${
                      subject.trim().length > 0 && !subjectValid
                        ? "text-red-600"
                        : "text-slate-500"
                    }`}
                  >
                    {subject.trim().length}/150 characters (min 3).
                  </p>

                  <div className="mt-4 mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500">
                      Body
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Merge tags fill in each recipient&apos;s details.
                    </span>
                  </div>
                  <ComposeEditor value={html} onChange={setHtml} />
                  <p
                    className={`mt-1 text-[11px] ${
                      html.length > 0 && !bodyValid
                        ? "text-red-600"
                        : "text-slate-500"
                    }`}
                  >
                    Body text: {plainTextLength(html)} characters (min 10).
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={!composeValid || testState === "sending"}
                      onClick={() => void handleSendTest()}
                      className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
                    >
                      <Send className="h-4 w-4" />
                      {testState === "sending"
                        ? "Sending test..."
                        : "Send test to me"}
                    </button>
                    {testMessage && (
                      <p
                        className={`text-xs ${
                          testState === "sent"
                            ? "text-emerald-600"
                            : "text-red-600"
                        }`}
                      >
                        {testMessage}
                      </p>
                    )}
                  </div>
                </div>

                {/* Preview */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                  <h2 className="mb-1 text-sm font-semibold text-slate-900">
                    Preview
                  </h2>
                  <p className="mb-3 text-[11px] text-slate-500">
                    {sample
                      ? `Merge tags are filled with ${sample.email} for this preview.`
                      : "No sample recipient. Tags show placeholder values."}
                  </p>
                  <div className="rounded-xl border border-slate-200 bg-white p-4 text-black">
                    <p className="mb-3 border-b border-black/10 pb-2 text-base font-semibold">
                      {subject.trim() || "(No subject)"}
                    </p>
                    {html.trim() ? (
                      <div
                        className="prose max-w-none text-sm"
                        dangerouslySetInnerHTML={{
                          __html: sanitizeEmailPreview(
                            fillPreview(html, sample),
                          ),
                        }}
                      />
                    ) : (
                      <p className="text-sm text-black/40">
                        Email body will show here.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-900 sm:text-sm"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Audience
                </button>
                <button
                  type="button"
                  disabled={!composeValid}
                  onClick={() => setStep(3)}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-4 text-[13px] font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
                >
                  Next: Review
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* ========== STEP 3: REVIEW AND SEND ========== */}
          {step === 3 && (
            <div className="space-y-6">
              {/* Review card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="text-lg font-bold text-slate-900">Review</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Recipients
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {count}
                    </p>
                    {preview && preview.skipped.length > 0 && (
                      <p className="mt-1 text-xs text-slate-500">
                        Skipped invalid emails: {preview.skipped.length}
                      </p>
                    )}
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Subject
                    </p>
                    <p className="mt-1 text-sm font-medium break-words text-slate-900">
                      {subject.trim()}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <p className="mb-2 text-xs font-medium text-slate-500">
                    Body preview
                  </p>
                  <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 text-black">
                    <div
                      className="prose max-w-none text-sm"
                      dangerouslySetInnerHTML={{
                        __html: sanitizeEmailPreview(fillPreview(html, sample)),
                      }}
                    />
                  </div>
                </div>

                <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm text-amber-900">
                    This sends a real email to {count} recipient
                    {count === 1 ? "" : "s"}. Type the number of recipients to
                    confirm.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <input
                      aria-label="Type recipient count to confirm"
                      className="w-40 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-blue-500"
                      placeholder={String(count)}
                      value={confirmText}
                      onChange={(e) => {
                        setConfirmText(e.target.value);
                        setSendMessage(null);
                      }}
                    />
                    <button
                      type="button"
                      disabled={
                        !composeValid ||
                        sending ||
                        count === 0 ||
                        confirmText.trim() !== String(count)
                      }
                      onClick={() => void handleSendCampaign()}
                      className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-4 text-[13px] font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
                    >
                      <Send className="h-4 w-4" />
                      {sending ? "Starting..." : "Send campaign"}
                    </button>
                  </div>
                  {sendMessage && (
                    <p className="mt-2 text-xs text-amber-900">{sendMessage}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-900 sm:text-sm"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Compose
                </button>
              </div>

              {/* Selected campaign progress */}
              {detail && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">
                        Campaign progress
                      </h2>
                      <p className="mt-1 text-xs break-words text-slate-500">
                        {detail.subject}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={detail.status} />
                      {detail.status === "SENDING" && (
                        <button
                          type="button"
                          disabled={actionBusy !== null}
                          onClick={() => void handleCancel(detail.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-100 disabled:opacity-40"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {actionBusy === "cancel" ? "Cancelling..." : "Cancel"}
                        </button>
                      )}
                      {(detail.status === "SENT" ||
                        detail.status === "FAILED") &&
                        detail.failedCount > 0 && (
                          <button
                            type="button"
                            disabled={actionBusy !== null}
                            onClick={() => void handleRetry(detail.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100 disabled:opacity-40"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {actionBusy === "retry"
                              ? "Retrying..."
                              : "Retry failed"}
                          </button>
                        )}
                    </div>
                  </div>

                  {serverError && (
                    <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                      Cannot reach the server. The campaign status may be out of
                      date. Check that the server is running.
                    </p>
                  )}

                  {actionMessage && (
                    <p className="mt-3 text-xs text-amber-700">
                      {actionMessage}
                    </p>
                  )}

                  <div className="mt-4">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-50">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          detail.status === "FAILED"
                            ? "bg-red-500"
                            : detail.status === "CANCELLED"
                              ? "bg-amber-500"
                              : "bg-blue-500"
                        }`}
                        style={{
                          width: `${
                            detail.total > 0
                              ? Math.min(
                                  100,
                                  Math.round(
                                    ((detail.sentCount + detail.failedCount) /
                                      detail.total) *
                                      100,
                                  ),
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span>
                        Processed: {detail.sentCount + detail.failedCount} /{" "}
                        {detail.total}
                      </span>
                      <span className="text-emerald-600">
                        Sent: {detail.sentCount}
                      </span>
                      <span className="text-red-600">
                        Failed: {detail.failedCount}
                      </span>
                      <span>Skipped: {detail.counts.SKIPPED}</span>
                    </div>
                  </div>

                  {detail.failed.length > 0 && (
                    <div className="mt-4">
                      <p className="mb-2 text-xs font-medium text-slate-500">
                        Failed addresses
                      </p>
                      <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                            <tr>
                              <th className="px-3.5 py-2 font-semibold">
                                Email
                              </th>
                              <th className="px-3.5 py-2 font-semibold">
                                Error
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {detail.failed.map((row) => (
                              <tr
                                key={row.email}
                                className="border-t border-slate-100"
                              >
                                <td className="px-3.5 py-2 text-slate-900">
                                  {row.email}
                                </td>
                                <td className="px-3.5 py-2 text-slate-500">
                                  {row.error ?? "—"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Campaign table */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-sm font-semibold text-slate-900">
                    All campaigns
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      void loadCampaigns();
                      if (selectedId) void loadDetail(selectedId);
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-900"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Refresh
                  </button>
                </div>
                <div className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                      <tr>
                        <th className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 uppercase">
                          Subject
                        </th>
                        <th className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 uppercase">
                          Status
                        </th>
                        <th className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 uppercase">
                          Progress
                        </th>
                        <th className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 uppercase">
                          Failed
                        </th>
                        <th className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 uppercase">
                          Created
                        </th>
                        <th className="px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 uppercase">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {campaigns.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-3.5 py-6 text-center text-slate-500"
                          >
                            {campaignsLoading
                              ? "Loading campaigns..."
                              : "No campaigns yet"}
                          </td>
                        </tr>
                      ) : (
                        campaigns.map((campaign) => {
                          const processed =
                            campaign.sentCount + campaign.failedCount;
                          const percent =
                            campaign.total > 0
                              ? Math.min(
                                  100,
                                  Math.round(
                                    (processed / campaign.total) * 100,
                                  ),
                                )
                              : 0;
                          const isSelected = selectedId === campaign.id;
                          return (
                            <tr
                              key={campaign.id}
                              className={`border-t border-slate-100 transition-colors ${isSelected ? "bg-blue-50" : "hover:bg-slate-50"}`}
                            >
                              <td className="max-w-[240px] truncate px-3.5 py-2.5 font-medium text-slate-900">
                                {campaign.subject}
                              </td>
                              <td className="px-3.5 py-2.5">
                                <StatusBadge status={campaign.status} />
                              </td>
                              <td className="px-3.5 py-2.5">
                                <div className="flex items-center gap-2">
                                  <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200">
                                    <div
                                      className="h-1.5 rounded-full bg-blue-500"
                                      style={{ width: `${percent}%` }}
                                    />
                                  </div>
                                  <span className="whitespace-nowrap text-slate-500">
                                    {processed}/{campaign.total}
                                  </span>
                                </div>
                              </td>
                              <td className="px-3.5 py-2.5 text-red-600">
                                {campaign.failedCount}
                              </td>
                              <td className="px-3.5 py-2.5 whitespace-nowrap text-slate-500">
                                {new Date(campaign.createdAt).toLocaleString()}
                              </td>
                              <td className="px-3.5 py-2.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedId(campaign.id);
                                      setActionMessage(null);
                                      void loadDetail(campaign.id);
                                    }}
                                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-900"
                                  >
                                    View
                                  </button>
                                  {campaign.status === "SENDING" && (
                                    <button
                                      type="button"
                                      disabled={actionBusy !== null}
                                      onClick={() => {
                                        setSelectedId(campaign.id);
                                        void handleCancel(campaign.id);
                                      }}
                                      className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-700 transition-colors hover:bg-red-100 disabled:opacity-40"
                                    >
                                      Cancel
                                    </button>
                                  )}
                                  {(campaign.status === "SENT" ||
                                    campaign.status === "FAILED") &&
                                    campaign.failedCount > 0 && (
                                      <button
                                        type="button"
                                        disabled={actionBusy !== null}
                                        onClick={() => {
                                          setSelectedId(campaign.id);
                                          void handleRetry(campaign.id);
                                        }}
                                        className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-700 transition-colors hover:bg-blue-100 disabled:opacity-40"
                                      >
                                        Retry
                                      </button>
                                    )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
