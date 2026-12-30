"use client";

/* ================= TYPES ================= */

export interface Totals {
  users: number;
  newsletter: number;
  teamMembers: number;
  queries: number;
  unreadQueries: number;
  applications: number;
  feedback: number;
}
export interface DomainCount {
  domain: string;
  count: number;
}
export interface RoleCount {
  role: string;
  count: number;
}
export interface DeptCount {
  department: string;
  count: number;
}
export interface SignupPoint {
  date: string;
  count: number;
}
export interface Recruitment {
  draft: number;
  submitted: number;
  tech: number;
  other: number;
  byDomain: { domain: string; count: number }[];
  byTeam: { team: string; count: number }[];
  byDepartment: { department: string; count: number }[];
}
export interface EventRow {
  event: string;
  teams: number;
  people: number;
}
export interface QueriesInfo {
  read: number;
  unread: number;
  last7d: number;
}
export interface FeedbackInfo {
  averageRating: number;
  byRating: { rating: number; count: number }[];
  sentiment: { sentiment: string; count: number }[];
}
export interface EmailsInfo {
  campaigns: number;
  sent: number;
  failed: number;
}
export interface AnalyticsData {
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

export interface BlogSummary {
  id: string;
  title: string | null;
  writerName: string | null;
  status: string | null;
  isAccepted: boolean;
}

export type Range = "7d" | "30d" | "90d";

export const RANGE_LABELS: Record<Range, string> = {
  "7d": "7d",
  "30d": "30d",
  "90d": "90d",
};

export const RANGE_FULL_LABELS: Record<Range, string> = {
  "7d": "7 days",
  "30d": "30 days",
  "90d": "90 days",
};

export const CHART_COLORS = [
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

export function KpiCard({
  icon,
  label,
  value,
  subtext,
  iconBg = "border-blue-200 bg-blue-50 text-blue-600",
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  subtext?: string;
  iconBg?: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:border-slate-300">
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${iconBg}`}
        >
          {icon}
        </span>
      </div>
      <div className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </div>
      {subtext && <p className="mt-1.5 text-xs text-slate-500">{subtext}</p>}
    </div>
  );
}

export function CompactKpiCard({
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
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="mb-2 flex items-center gap-2 text-slate-500">
        <span className={accent}>{icon}</span>
        <span className="text-sm font-medium text-slate-500">{label}</span>
      </div>
      <div className="text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </div>
    </div>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mt-8 mb-3 text-base font-semibold text-slate-900">
      {children}
    </h2>
  );
}

export function EmptyNote({ text }: { text: string }) {
  return <p className="py-6 text-center text-sm text-slate-500">{text}</p>;
}

/* ---------- Bar chart (signups, daily) ---------- */
function formatSignupDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function SignupBarChart({ data }: { data: SignupPoint[] }) {
  const n = data.length || 1;
  const max = Math.max(1, ...data.map((d) => d.count));
  const yMax = Math.ceil(max);
  const width = 900;
  const padLeft = 32;
  const padRight = 8;
  const padTop = 12;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = 200 - padTop - padBottom;
  const gap = n > 60 ? 1 : 2;
  const barW = Math.max(1.5, (plotW - gap * (n - 1)) / n);
  const labelEvery = Math.max(1, Math.ceil(n / 6));
  const halfY = Math.round(yMax / 2);
  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} 200`}
        className="h-48 w-full"
        preserveAspectRatio="none"
      >
        <line
          x1={padLeft}
          y1={padTop + plotH}
          x2={width - padRight}
          y2={padTop + plotH}
          stroke="rgba(148,163,184,0.35)"
        />
        <line
          x1={padLeft}
          y1={padTop}
          x2={padLeft}
          y2={padTop + plotH}
          stroke="rgba(148,163,184,0.35)"
        />
        {data.map((d, i) => {
          const x = padLeft + i * (barW + gap);
          const h = yMax > 0 ? (d.count / yMax) * plotH : 0;
          return (
            <rect
              key={i}
              x={x}
              y={padTop + plotH - Math.max(0, h)}
              width={barW}
              height={Math.max(d.count > 0 ? 1.5 : 0, h)}
              fill="#3b82f6"
              rx={1}
            />
          );
        })}
        <text
          x={padLeft - 6}
          y={padTop + 4}
          fontSize={9}
          fill="rgba(148,163,184,0.9)"
          textAnchor="end"
        >
          {yMax}
        </text>
        <text
          x={padLeft - 6}
          y={padTop + plotH / 2 + 3}
          fontSize={9}
          fill="rgba(148,163,184,0.9)"
          textAnchor="end"
        >
          {halfY}
        </text>
        <text
          x={padLeft - 6}
          y={padTop + plotH + 3}
          fontSize={9}
          fill="rgba(148,163,184,0.9)"
          textAnchor="end"
        >
          0
        </text>
        {data.map((d, i) => {
          if (i % labelEvery !== 0 && i !== n - 1) return null;
          const x = padLeft + i * (barW + gap) + barW / 2;
          return (
            <text
              key={`l-${i}`}
              x={x}
              y={192}
              fontSize={9}
              fill="rgba(148,163,184,0.9)"
              textAnchor="middle"
            >
              {formatSignupDate(d.date)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

/* ---------- Donut ---------- */
export function DonutChart({
  items,
}: {
  items: { label: string; count: number }[];
}) {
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
          stroke="rgba(148,163,184,0.18)"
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
          fill="#0f172a"
          fontWeight="bold"
        >
          {total}
        </text>
      </svg>
      <div className="flex flex-wrap gap-2 text-xs">
        {items.map((item, i) => (
          <div
            key={item.label}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1"
          >
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
            />
            <span className="text-slate-700">
              {item.label} ({item.count})
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Vertical bar chart ---------- */
export function BarChart({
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
            <span className="text-xs font-medium text-slate-700">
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
              className="max-w-[60px] truncate text-[10px] text-slate-500"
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
export function HorizontalBars({
  items,
  color,
}: {
  items: { label: string; value: number }[];
  color?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="space-y-2.5">
      {items.map((item, i) => (
        <div key={item.label} className="flex items-center gap-3">
          <span
            className="w-32 truncate text-xs text-slate-700"
            title={item.label}
          >
            {item.label}
          </span>
          <div className="relative h-3.5 flex-1 overflow-hidden rounded-full bg-slate-50">
            <div
              className="h-3.5 rounded-full"
              style={{
                width: `${(item.value / max) * 100}%`,
                background: color ?? CHART_COLORS[i % CHART_COLORS.length],
              }}
            />
          </div>
          <span className="w-8 text-right text-xs font-medium text-slate-700">
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
}
