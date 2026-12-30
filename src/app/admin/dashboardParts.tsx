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
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-slate-300">
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${iconBg}`}
        >
          {icon}
        </span>
      </div>
      <div className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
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

/* ---------- Line chart (signups) ---------- */
export function SignupLineChart({ data }: { data: SignupPoint[] }) {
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
          stroke="rgba(148,163,184,0.35)"
        />
        <line
          x1={pad}
          y1={pad}
          x2={pad}
          y2={height - pad}
          stroke="rgba(148,163,184,0.35)"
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
}: {
  items: { label: string; value: number }[];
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
                background: CHART_COLORS[i % CHART_COLORS.length],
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
