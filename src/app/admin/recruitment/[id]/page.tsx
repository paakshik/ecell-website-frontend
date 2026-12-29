"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2, ExternalLink, Code2, Users } from "lucide-react";
import api from "@/lib/api";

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
    <div className="flex flex-col gap-1.5 border-b border-white/[0.05] py-3.5 sm:flex-row sm:items-center sm:gap-6">
      <span className="min-w-[240px] text-[11px] font-semibold tracking-[0.08em] text-slate-400 uppercase">
        {label}
      </span>
      {isLink ? (
        <a
          href={value}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm break-all text-blue-400 transition-colors hover:text-blue-300"
        >
          <span>{value.length > 60 ? value.slice(0, 60) + "..." : value}</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
        </a>
      ) : (
        <span className="text-sm whitespace-pre-wrap text-white">{value}</span>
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
      api
        .get<{ data: { application: Application } }>(
          `/api/recruitment/admin/applications/${idStr}`,
        )
        .then((res) => setApplication(res.data.data.application))
        .catch((err) => console.error("Failed to fetch application", err))
        .finally(() => setLoading(false));
    }
  }, [params.id]);

  if (loading) {
    return (
      <Shell>
        <div className="flex min-h-[45vh] items-center justify-center rounded-2xl border border-white/[0.07] bg-[#0b1222]/95">
          <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
        </div>
      </Shell>
    );
  }

  if (!application) {
    return (
      <Shell>
        <div className="rounded-2xl border border-white/[0.07] bg-[#0b1222]/95 py-16 text-center">
          <p className="text-slate-400">Application not found</p>
          <Link
            href="/admin/recruitment"
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#070d1b] px-4 py-2 text-xs font-medium text-blue-400 hover:text-blue-300"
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
            className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0b1222] px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-white/20 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Applications
          </Link>

          <div className="inline-flex items-center rounded-xl border border-white/[0.08] bg-[#0b1222] p-1 text-xs">
            <span
              className={`rounded-lg px-3 py-1.5 font-semibold ${
                application.type === "TECH"
                  ? "bg-blue-600 text-white"
                  : "text-slate-400"
              }`}
            >
              Tech Application
            </span>
            <span
              className={`rounded-lg px-3 py-1.5 font-semibold ${
                application.type === "OTHER"
                  ? "bg-purple-600 text-white"
                  : "text-slate-400"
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
          className="rounded-2xl border border-white/[0.07] bg-[#0b1222]/95 p-6 sm:p-8"
        >
          {/* Header */}
          <div className="mb-6 flex flex-col gap-4 border-b border-white/[0.07] pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-600/15 text-sm font-bold text-blue-300">
                {getInitials(application.name)}
              </div>
              <div>
                <h1 className="text-xl font-bold text-white sm:text-2xl">
                  {application.name}
                </h1>
                <p className="mt-0.5 text-sm text-slate-400">
                  {application.email}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  application.type === "TECH"
                    ? "border-blue-500/30 bg-blue-500/15 text-blue-300"
                    : "border-purple-500/30 bg-purple-500/15 text-purple-300"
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
                    ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                    : "border-amber-500/30 bg-amber-500/15 text-amber-300"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    application.status === "SUBMITTED"
                      ? "bg-emerald-400"
                      : "bg-amber-400"
                  }`}
                />
                {application.status}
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
              <span>
                Created: {new Date(application.createdAt).toLocaleString()}
              </span>
              <span>
                Updated: {new Date(application.updatedAt).toLocaleString()}
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-[#050914] bg-[radial-gradient(ellipse_70%_45%_at_50%_100%,rgba(30,64,175,0.12),transparent)] text-white">
      <main className="admin-main min-w-0 flex-1 px-4 pt-20 pb-12 sm:px-6 lg:px-8 lg:pt-8 xl:px-10">
        <div className="mx-auto w-full max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
