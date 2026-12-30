export type ApiErrorBody = { error?: string; message?: string };

export function errorText(err: unknown, fallback: string) {
  const body = (err as { response?: { data?: ApiErrorBody } }).response?.data;
  return body?.error ?? body?.message ?? fallback;
}

export interface ApiUser {
  id: string;
  name: string;
  email: string;
  role: string;
  department?: string | null;
  teamId?: string | null;
  ledTeam?: { id: string; name: string; slug: string } | null;
  createdAt: string;
}

export type RoleFilter = "ALL" | "SUPERADMIN" | "ADMIN" | "CLIENT";

export function getInitials(name?: string | null, email?: string) {
  const trimmedName = name?.trim();
  const emailHandle = email?.split("@")[0]?.trim();
  const source =
    trimmedName && trimmedName.length > 0
      ? trimmedName
      : emailHandle && emailHandle.length > 0
        ? emailHandle
        : "U";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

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

export function formatJoined(dateStr?: string) {
  if (!dateStr) return "Member";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "Member";
  return `Joined ${d.toLocaleDateString("en-US", { month: "short", year: "numeric" })}`;
}
