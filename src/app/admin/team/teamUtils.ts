import { DEPARTMENTS, DEPARTMENT_LABELS } from "@/lib/departments";

export type ApiErrorShape = {
  response?: { data?: { message?: string; error?: string } };
  message?: string;
};

export function errorText(err: unknown, fallback: string) {
  const e = err as ApiErrorShape;
  return (
    e?.response?.data?.message ??
    e?.response?.data?.error ??
    e?.message ??
    fallback
  );
}

export interface ApiTeam {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  scholarId: string | null;
  teamId: string;
  position: string | null;
  year: string | null;
  department: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface MemberForm {
  name: string;
  email: string;
  phone: string;
  scholarId: string;
  department: string;
  year: string;
  position: string;
}

export const EMPTY_FORM: MemberForm = {
  name: "",
  email: "",
  phone: "",
  scholarId: "",
  department: "",
  year: "",
  position: "",
};

export const POSITIONS = ["Lead", "Co-lead", "Member"];

export const DEPT_OPTIONS = DEPARTMENTS.map((code) => ({
  value: code,
  label: `${code} — ${DEPARTMENT_LABELS[code]}`,
}));

export const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all";

export function getInitials(name?: string | null) {
  if (!name) return "TM";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TM";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}
