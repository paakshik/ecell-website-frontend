"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ExternalLink, Code2, Users } from "lucide-react";
import adminApi from "@/lib/adminApi";
import AdminLoader from "@/components/admin/AdminLoader";

interface Application {
  id: string;
  name: string;
  email: string;
  scholarId: string;
  branch?: string;
  type: "TECH" | "OTHER";
  status: "DRAFT" | "SUBMITTED";
  techDomain?: string;
  domainOfPriorProject?: string;
  resumeLink?: string;
  githubProfileLink?: string;
  taskPreviewLink?: string;
  taskGithubRepoLink?: string;
  taskSelection?: string;
  projectFigmaLink?: string;
  prototypeFigmaLink?: string;
  designInspirationLink?: string;
  whatsappNumber?: string;
  instituteEmail?: string;
  whyJoinECell?: string;
  teamSelection?: string[];
  pastContributions?: string;
  otherClubs?: string;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    picture?: string;
  };
}

function formatStamp(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}

function DetailRow({
  label,
  value,
  isLink,
}: {
  label: string;
  value?: string | null;
  isLink?: boolean;
}) {
  if (!value) return null;
  return (
    <div className="flex flex-col gap-1.5 border-b border-slate-100 py-3.5 sm:flex-row sm:items-center sm:gap-6">
      <span className="min-w-[240px] text-sm text-slate-500">{label}</span>
      {isLink ? (
        <a
          href={value}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm break-all text-blue-600 transition-colors hover:text-blue-700"
        >
          <span>{value.length > 60 ? value.slice(0, 60) + "..." : value}</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
        </a>
      ) : (
        <span className="text-sm font-medium whitespace-pre-wrap text-slate-900">
          {value}
        </span>
      )}
    </div>
  );
}

export default function AdminRecruitmentDetailPage() {
  const params = useParams();
  const [application, setApplication] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (params.id) {
      const idStr = Array.isArray(params.id) ? params.id[0] : params.id;
      adminApi
        .get<{ data: { application: Application } }>(
          `/api/recruitment/admin/applications/${idStr}`,
        )
        .then((res) => setApplication(res.data.data.application))
        .catch(() => undefined)
        .finally(() => setLoading(false));
    }
  }, [params.id]);

  if (loading) {
    return (
      <Shell>
        <AdminLoader label="Loading application..." />
      </Shell>
    );
  }

  if (!application) {
    return (
      <Shell>
        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center">
          <p className="text-slate-500">Application not found</p>
          <Link
            href="/admin/recruitment"
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-blue-600 hover:text-blue-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="space-y-6">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/admin/recruitment"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Applications
          </Link>

          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1 text-xs">
            <span
              className={`rounded-lg px-3 py-1.5 font-semibold ${
                application.type === "TECH"
                  ? "bg-blue-600 text-white"
                  : "text-slate-500"
              }`}
            >
              Tech Application
            </span>
            <span
              className={`rounded-lg px-3 py-1.5 font-semibold ${
                application.type === "OTHER"
                  ? "bg-purple-600 text-white"
                  : "text-slate-500"
              }`}
            >
              Other Teams Application
            </span>
          </div>
        </div>

        {/* Main Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
        >
          {/* Header */}
          <div className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-sm font-bold text-blue-700">
                {getInitials(application.name)}
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                  {application.name}
                </h1>
                <p className="mt-0.5 text-sm text-slate-500">
                  {application.email}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  application.type === "TECH"
                    ? "border-blue-200 bg-blue-50 text-blue-700"
                    : "border-purple-200 bg-purple-50 text-purple-600"
                }`}
              >
                {application.type === "TECH" ? (
                  <Code2 className="h-3.5 w-3.5" />
                ) : (
                  <Users className="h-3.5 w-3.5" />
                )}
                {application.type}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  application.status === "SUBMITTED"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-700"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    application.status === "SUBMITTED"
                      ? "bg-emerald-400"
                      : "bg-amber-400"
                  }`}
                />
                {application.status === "SUBMITTED" ? "Submitted" : "Draft"}
              </span>
            </div>
          </div>

          {/* Common Fields */}
          <DetailRow label="Scholar ID" value={application.scholarId} />
          <DetailRow
            label="WhatsApp Number"
            value={application.whatsappNumber}
          />
          <DetailRow label="Branch" value={application.branch} />

          {/* Tech Fields */}
          {application.type === "TECH" && (
            <>
              <DetailRow label="Tech Domain" value={application.techDomain} />
              <DetailRow
                label="Domain of Prior Project"
                value={application.domainOfPriorProject}
              />
              <DetailRow
                label="Resume Link"
                value={application.resumeLink}
                isLink
              />
              <DetailRow
                label="GitHub Profile"
                value={application.githubProfileLink}
                isLink
              />
              <DetailRow
                label="Task Selection"
                value={application.taskSelection?.replace(/_/g, " ")}
              />
              <DetailRow
                label="Task Preview"
                value={application.taskPreviewLink}
                isLink
              />
              <DetailRow
                label="Task GitHub Repo"
                value={application.taskGithubRepoLink}
                isLink
              />
              {/* UI/UX specific fields */}
              <DetailRow
                label="Project Developer Figma / Framer Link"
                value={application.projectFigmaLink}
                isLink
              />
              <DetailRow
                label="Prototype Figma / Framer Link"
                value={application.prototypeFigmaLink}
                isLink
              />
              <DetailRow
                label="Design Inspiration Document Link"
                value={application.designInspirationLink}
                isLink
              />
            </>
          )}

          {/* Other Teams Fields */}
          {application.type === "OTHER" && (
            <>
              <DetailRow
                label="Institute Email"
                value={application.instituteEmail}
              />
              <DetailRow
                label="Why Join E-Cell?"
                value={application.whyJoinECell}
              />
              <DetailRow
                label="Teams Applied"
                value={application.teamSelection?.join(", ")}
              />
              <DetailRow
                label="Past Contributions"
                value={application.pastContributions}
              />
              <DetailRow label="Other Clubs" value={application.otherClubs} />
            </>
          )}

          {/* Timestamps */}
          <div className="mt-6 pt-4">
            <div className="flex flex-wrap gap-6 text-xs text-slate-500">
              <span>Created: {formatStamp(application.createdAt)}</span>
              <span>Updated: {formatStamp(application.updatedAt)}</span>
            </div>
          </div>
        </motion.div>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-[#f7f8fb] text-slate-900">
      <main className="admin-main min-w-0 flex-1 px-4 pt-6 pb-12 sm:px-6 lg:px-10 lg:pt-8">
        <div className="mx-auto w-full max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
