"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import DOMPurify from "isomorphic-dompurify";

/* ---------- Backend shapes ---------- */

export interface CountRow {
  domain?: string;
  department?: string;
  count: number;
}

export interface AudienceCounts {
  total: number;
  bySource: { source: string; count: number }[];
  byRole: { role: string; count: number }[];
  byDomain: { domain: string; count: number }[];
  byDepartment: { department: string; count: number }[];
}

export interface Recipient {
  email: string;
  name: string | null;
  department: string;
  team: string | null;
  sources: string[];
}

export interface SkippedEmail {
  email: string;
  source: string;
  reason: string;
}

export interface PreviewResult {
  count: number;
  sample: Recipient[];
  skipped: SkippedEmail[];
}

export interface Campaign {
  id: string;
  subject: string;
  status: string;
  total: number;
  sentCount: number;
  failedCount: number;
  createdAt: string;
  finishedAt: string | null;
}

export interface CampaignDetail extends Campaign {
  counts: { SENT: number; FAILED: number; SKIPPED: number };
  failed: { email: string; error: string | null; createdAt: string }[];
}

export interface Filters {
  sources: string[];
  roles: string[];
  departments: string[];
  emailDomains: string;
  teams: string;
  recruitmentType: string;
  recruitmentStatus: string;
  techDomain: string;
  event: string;
  search: string;
}

export interface AudienceSegment {
  sources?: string[];
  roles?: string[];
  departments?: string[];
  emailDomains?: string[];
  teams?: string[];
  recruitmentType?: string;
  recruitmentStatus?: string;
  techDomain?: string;
  event?: string;
  search?: string;
}

export const SOURCES: { value: string; label: string }[] = [
  { value: "users", label: "User accounts" },
  { value: "newsletter", label: "Newsletter" },
  { value: "recruitment", label: "Applicants" },
  { value: "event", label: "Event forms" },
  { value: "team", label: "Team members" },
];

export const ROLES = ["CLIENT", "ADMIN", "SUPERADMIN"];

export function roleLabel(role: string) {
  switch (role) {
    case "SUPERADMIN":
      return "Super admin";
    case "ADMIN":
      return "Admin";
    case "CLIENT":
      return "Member";
    default:
      return role;
  }
}

export const DEPARTMENTS = [
  "CSE",
  "EE",
  "EEE",
  "ECE",
  "EIE",
  "CE",
  "ME",
  "CHE",
  "MBA",
  "OTHER",
];

export const EVENTS: { value: string; label: string }[] = [
  { value: "businessHackathon", label: "Business Hackathon" },
  { value: "treasureHunt", label: "Treasure Hunt" },
  { value: "bidWise", label: "Bid-Wise" },
  { value: "adovation", label: "Adovation" },
  { value: "startupExpo", label: "Startup Expo" },
];

export const MERGE_TAGS = [
  "{{name}}",
  "{{email}}",
  "{{team}}",
  "{{department}}",
];

export const EMPTY_FILTERS: Filters = {
  sources: [],
  roles: [],
  departments: [],
  emailDomains: "",
  teams: "",
  recruitmentType: "",
  recruitmentStatus: "",
  techDomain: "",
  event: "",
  search: "",
};

export const CHART_COLORS = [
  "#3b82f6",
  "#8b5cf6",
  "#22c55e",
  "#f59e0b",
  "#06b6d4",
  "#ec4899",
  "#84cc16",
  "#f97316",
];

export const splitList = (text: string): string[] =>
  text
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item !== "");

/** Turn the form filters into the backend segment body. Empty fields are left out. */
export function buildSegment(filters: Filters): AudienceSegment {
  const segment: AudienceSegment = {};
  if (filters.sources.length > 0) segment.sources = filters.sources;
  if (filters.roles.length > 0) segment.roles = filters.roles;
  if (filters.departments.length > 0) segment.departments = filters.departments;
  const domains = splitList(filters.emailDomains);
  if (domains.length > 0) segment.emailDomains = domains;
  const teams = splitList(filters.teams);
  if (teams.length > 0) segment.teams = teams;
  if (filters.recruitmentType)
    segment.recruitmentType = filters.recruitmentType;
  if (filters.recruitmentStatus)
    segment.recruitmentStatus = filters.recruitmentStatus;
  if (filters.techDomain) segment.techDomain = filters.techDomain;
  if (filters.event) segment.event = filters.event;
  if (filters.search.trim()) segment.search = filters.search.trim();
  return segment;
}

export const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Friendly department text for previews and sample rows. */
export function departmentPreviewLabel(
  value: string | null | undefined,
): string {
  if (!value || value === "UNKNOWN") return "Not known";
  if (value === "OTHER") return "Other";
  return value;
}

/** Replace merge tags with sample recipient values for the preview. */
export function fillPreview(html: string, sample: Recipient | null): string {
  const values: Record<string, string> = {
    name: sample?.name ?? "Friend",
    email: sample?.email ?? "friend@example.com",
    team: sample?.team ?? "",
    department: departmentPreviewLabel(sample?.department),
  };
  return html.replace(
    /\{\{\s*(name|email|team|department)\s*\}\}/gi,
    (_match, key: string) => escapeHtml(values[key.toLowerCase()] ?? ""),
  );
}

/** Clean preview HTML. Scripts, frames, forms and event handlers are removed. */
export function sanitizeEmailPreview(html: string): string {
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: [
      "script",
      "style",
      "iframe",
      "object",
      "embed",
      "form",
      "input",
      "button",
      "textarea",
      "select",
      "meta",
      "link",
      "base",
    ],
    FORBID_ATTR: ["srcdoc", "formaction", "style"],
  });
}

const decodeEmailEntities = (value: string): string =>
  value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, code: string) => {
      const n = Number(code);
      return n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : " ";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => {
      const n = parseInt(code, 16);
      return n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : " ";
    });

/** Plain text of the email body. Matches the backend htmlToText. */
export const plainTextLength = (html: string): number =>
  decodeEmailEntities(
    html
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(script|style|head|title)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
      .replace(/<[^>]*>/g, " "),
  )
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim().length;

/* ---------- Small SVG-free bar charts ---------- */

export function Bars({
  rows,
  emptyText,
}: {
  rows: CountRow[];
  emptyText: string;
}) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  if (rows.length === 0 || rows.every((row) => row.count === 0)) {
    return (
      <p className="py-6 text-center text-sm text-slate-500">{emptyText}</p>
    );
  }
  return (
    <div className="space-y-2.5">
      {rows.map((row, index) => {
        const label = row.domain ?? departmentPreviewLabel(row.department);
        return (
          <div key={label} className="flex items-center gap-2.5">
            <span
              className="w-32 truncate text-xs text-slate-700"
              title={label}
            >
              {label}
            </span>
            <div className="relative h-3.5 flex-1 overflow-hidden rounded-full border border-slate-200 bg-slate-50">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${(row.count / max) * 100}%`,
                  background: CHART_COLORS[index % CHART_COLORS.length],
                }}
              />
            </div>
            <span className="w-8 text-right font-mono text-xs text-slate-500">
              {row.count}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Campaign status badge ---------- */

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    DRAFT: "border-slate-200 bg-slate-100 text-slate-700",
    SENDING: "border-blue-200 bg-blue-50 text-blue-700",
    SENT: "border-emerald-200 bg-emerald-50 text-emerald-700",
    FAILED: "border-red-200 bg-red-50 text-red-700",
    CANCELLED: "border-amber-200 bg-amber-50 text-amber-700",
  };
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
        styles[status] ?? styles.DRAFT
      }`}
    >
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}

/* ---------- Filter UI pieces ---------- */

export function CheckGroup({
  title,
  options,
  selected,
  onToggle,
}: {
  title: string;
  options: { value: string; label: string }[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium text-slate-500">{title}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const isOn = selected.includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onToggle(option.value)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                isOn
                  ? "border-blue-500 bg-blue-100 text-blue-700"
                  : "border-slate-300 bg-white text-slate-600 hover:border-slate-400 hover:text-slate-900"
              }`}
            >
              {isOn && <span aria-hidden="true">✓</span>}
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Compose editor (Tiptap) ---------- */

export function ComposeEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (html: string) => void;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: "Write your email here..." }),
    ],
    content: value,
    onUpdate({ editor: current }) {
      onChange(current.getHTML());
    },
    editorProps: {
      attributes: {
        className:
          "prose max-w-none min-h-[240px] p-4 text-slate-700 focus:outline-none",
      },
    },
    immediatelyRender: false,
  });

  if (!editor) return null;

  const toolButton =
    "rounded px-2 py-1.5 text-xs text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900";

  return (
    <div className="overflow-hidden rounded-lg border border-slate-300 bg-white focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-200">
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-white p-2">
        <button
          type="button"
          title="Bold"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`${toolButton} font-bold ${editor.isActive("bold") ? "bg-blue-100 text-blue-600" : ""}`}
        >
          B
        </button>
        <button
          type="button"
          title="Italic"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`${toolButton} italic ${editor.isActive("italic") ? "bg-blue-100 text-blue-600" : ""}`}
        >
          I
        </button>
        <div className="mx-1 h-5 w-px bg-slate-200" />
        <button
          type="button"
          title="Heading"
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
          className={`${toolButton} font-semibold ${editor.isActive("heading", { level: 2 }) ? "bg-blue-100 text-blue-600" : ""}`}
        >
          H2
        </button>
        <button
          type="button"
          title="Bullet list"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`${toolButton} ${editor.isActive("bulletList") ? "bg-blue-100 text-blue-600" : ""}`}
        >
          • List
        </button>
        <button
          type="button"
          title="Numbered list"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`${toolButton} ${editor.isActive("orderedList") ? "bg-blue-100 text-blue-600" : ""}`}
        >
          1. List
        </button>
        <div className="mx-1 h-5 w-px bg-slate-200" />
        {MERGE_TAGS.map((tag) => (
          <button
            key={tag}
            type="button"
            title={`Insert ${tag}`}
            onClick={() => editor.chain().focus().insertContent(tag).run()}
            className="rounded border border-blue-200 bg-blue-50 px-2 py-1 font-mono text-[11px] text-blue-700 transition-colors hover:bg-blue-100"
          >
            {tag}
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}

export const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-500 transition-colors focus:border-blue-500";
