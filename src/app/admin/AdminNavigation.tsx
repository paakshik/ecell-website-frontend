"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  FileText,
  Home,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  UsersRound,
  Video,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import adminApi from "@/lib/adminApi";

interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  roles: string[];
}

interface AdminNavigationProps {
  active?: string;
  collapsed: boolean;
  onToggle: () => void;
}

interface BlogSummary {
  status?: string | null;
  isAccepted?: boolean;
}

const ADMIN_ROLES = ["ADMIN", "SUPERADMIN"];

const NAV_ITEMS: NavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    href: "/admin",
    icon: LayoutDashboard,
    roles: ADMIN_ROLES,
  },
  {
    id: "users",
    label: "Users",
    href: "/admin/users",
    icon: Users,
    roles: ADMIN_ROLES,
  },
  {
    id: "team",
    label: "Team",
    href: "/admin/team",
    icon: UsersRound,
    roles: ADMIN_ROLES,
  },
  {
    id: "blogs",
    label: "Blogs",
    href: "/admin/blogs",
    icon: FileText,
    roles: ADMIN_ROLES,
  },
  {
    id: "email",
    label: "Email",
    href: "/admin/email",
    icon: Mail,
    roles: ADMIN_ROLES,
  },
  {
    id: "recruitment",
    label: "Recruitment",
    href: "/admin/recruitment",
    icon: ClipboardList,
    roles: ADMIN_ROLES,
  },
  {
    id: "messages",
    label: "Messages",
    href: "/admin/messages",
    icon: MessageSquare,
    roles: ADMIN_ROLES,
  },
  {
    id: "webinars",
    label: "Webinars",
    href: "/admin/webinars",
    icon: Video,
    roles: ADMIN_ROLES,
  },
  {
    id: "modules",
    label: "Modules",
    href: "/admin/modules",
    icon: Layers,
    roles: ADMIN_ROLES,
  },
];

function getInitials(name?: string | null): string {
  if (!name) return "AD";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AD";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

function UnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="ml-auto rounded-full bg-blue-600/80 px-2 py-0.5 text-[11px] font-semibold text-white">
      {count > 99 ? "99+" : count}
    </span>
  );
}

function PendingBlogsBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="ml-auto rounded-full bg-amber-500/90 px-2 py-0.5 text-[11px] font-bold text-slate-950">
      {count > 99 ? "99+" : count}
    </span>
  );
}

export default function AdminNavigation({
  active,
  collapsed,
  onToggle,
}: AdminNavigationProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pendingBlogsCount, setPendingBlogsCount] = useState(0);
  const { user, logout } = useAuth();

  const activeId =
    active ??
    (pathname === "/admin"
      ? "dashboard"
      : (pathname.split("/")[2] ?? "dashboard"));

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPERADMIN";

  const visibleItems = useMemo(
    () => NAV_ITEMS.filter((item) => user && item.roles.includes(user.role)),
    [user],
  );

  const initials = useMemo(() => getInitials(user?.name), [user?.name]);

  // Unread messages badge: load only for ADMIN and SUPERADMIN.
  useEffect(() => {
    if (!isAdmin) {
      setUnreadCount(0);
      return;
    }

    let cancelled = false;

    const loadCount = async () => {
      try {
        const res = await adminApi.get<{ count: number }>(
          "/api/query/unread-count",
        );
        if (!cancelled) setUnreadCount(res.data.count ?? 0);
      } catch {
        // Keep the last count if the request fails.
      }
    };

    void loadCount();

    const onUpdated = () => void loadCount();
    window.addEventListener("queries:updated", onUpdated);
    const timer = window.setInterval(() => void loadCount(), 60000);

    return () => {
      cancelled = true;
      window.removeEventListener("queries:updated", onUpdated);
      window.clearInterval(timer);
    };
  }, [isAdmin, pathname]);

  // Pending blogs badge: non-blocking fetch for ADMIN and SUPERADMIN.
  useEffect(() => {
    if (!isAdmin) {
      setPendingBlogsCount(0);
      return;
    }

    let cancelled = false;

    const loadPendingBlogs = async () => {
      try {
        const res = await adminApi.get<{ data?: BlogSummary[] }>(
          "/api/admin/blogs",
        );
        if (cancelled) return;
        const list = res.data.data ?? [];
        const pending = list.filter((b) => {
          if (b.status === "pending") return true;
          if (b.status === "draft" || b.status === "published") return false;
          return !b.isAccepted;
        }).length;
        setPendingBlogsCount(pending);
      } catch {
        // Keep last count if the request fails.
      }
    };

    void loadPendingBlogs();

    const onBlogsUpdated = () => void loadPendingBlogs();
    window.addEventListener("blogs:updated", onBlogsUpdated);
    const timer = window.setInterval(() => void loadPendingBlogs(), 60000);

    return () => {
      cancelled = true;
      window.removeEventListener("blogs:updated", onBlogsUpdated);
      window.clearInterval(timer);
    };
  }, [isAdmin, pathname]);

  const navLinkClass = (isActive: boolean, isCollapsed: boolean) =>
    `flex items-center rounded-xl border text-sm font-medium transition-all duration-200 ${
      isCollapsed
        ? "justify-center px-2 py-2.5"
        : "gap-3 px-3.5 py-2.5 2xl:px-4 2xl:py-3"
    } ${
      isActive
        ? "border-blue-500/35 bg-gradient-to-r from-blue-600/20 to-blue-500/10 text-white shadow-[0_0_20px_rgba(37,99,235,0.16)]"
        : "border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-100"
    }`;

  return (
    <>
      <aside
        className={`fixed top-0 left-0 z-30 hidden h-screen flex-col border-r border-white/[0.06] bg-[#070c1a] transition-[width,padding] duration-200 lg:flex ${
          collapsed
            ? "w-20 items-center px-3 py-5"
            : "w-64 px-4 py-5 2xl:w-72 2xl:px-5 2xl:py-6"
        }`}
      >
        {/* Brand + collapse toggle */}
        <div
          className={`mb-6 flex w-full ${
            collapsed
              ? "flex-col items-center gap-3"
              : "items-center justify-between gap-2"
          }`}
        >
          <Link
            href="/admin"
            className="flex min-w-0 items-center gap-3"
            title="E-Cell NITS Admin Console"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-500/35 bg-gradient-to-br from-blue-500/25 to-blue-600/10 text-blue-400 shadow-[0_0_18px_rgba(37,99,235,0.2)]">
              <Zap size={17} />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-wide text-white">
                  E-CELL NITS
                </p>
                <p className="truncate text-[11px] font-medium text-blue-400">
                  Admin Console
                </p>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={onToggle}
            title={collapsed ? "Expand menu" : "Collapse menu"}
            aria-label={collapsed ? "Expand admin menu" : "Collapse admin menu"}
            className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            {collapsed ? (
              <PanelLeftOpen size={18} />
            ) : (
              <PanelLeftClose size={18} />
            )}
          </button>
        </div>

        {/* Section label */}
        {!collapsed && (
          <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
            MANAGEMENT
          </p>
        )}

        {/* Navigation Items */}
        <nav className="w-full flex-1 space-y-1 overflow-y-auto pr-0.5">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeId === item.id;

            return (
              <Link
                key={item.id}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={navLinkClass(isActive, collapsed)}
              >
                <span className="relative flex flex-shrink-0 items-center justify-center">
                  <Icon
                    size={18}
                    className={isActive ? "text-blue-400" : "text-slate-400"}
                  />
                  {collapsed && item.id === "messages" && unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-blue-500 ring-2 ring-[#070c1a]" />
                  )}
                  {collapsed &&
                    item.id === "blogs" &&
                    pendingBlogsCount > 0 && (
                      <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-[#070c1a]" />
                    )}
                </span>
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && item.id === "blogs" && (
                  <PendingBlogsBadge count={pendingBlogsCount} />
                )}
                {!collapsed && item.id === "messages" && (
                  <UnreadBadge count={unreadCount} />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer: Back to Dashboard + User Profile Card */}
        <div className="mt-4 w-full space-y-2.5 border-t border-white/[0.06] pt-4">
          <Link
            href="/dashboard"
            title={collapsed ? "Back to Dashboard" : undefined}
            className={`flex w-full items-center rounded-xl text-xs font-medium text-slate-400 transition-colors hover:bg-white/[0.04] hover:text-white ${
              collapsed ? "justify-center p-2.5" : "gap-2.5 px-3 py-2"
            }`}
          >
            <Home size={16} className="shrink-0" />
            {!collapsed && <span>Back to Dashboard</span>}
          </Link>

          {collapsed ? (
            <div className="flex flex-col items-center gap-2">
              <div
                title={`${user?.name ?? "Admin"} (${user?.role ?? "ADMIN"})`}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-blue-500/35 bg-blue-600/20 text-xs font-bold text-blue-300"
              >
                {initials}
              </div>
              <button
                type="button"
                onClick={logout}
                title="Logout"
                aria-label="Logout"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.03] text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-white"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.03] p-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-blue-500/35 bg-blue-600/20 text-xs font-bold text-blue-300">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">
                  {user?.name ?? "Admin"}
                </p>
                <p className="truncate text-[10px] font-semibold tracking-wider text-blue-400 uppercase">
                  {user?.role ?? "ADMIN"}
                </p>
              </div>
              <button
                type="button"
                onClick={logout}
                title="Logout"
                aria-label="Logout"
                className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-white"
              >
                <LogOut size={15} />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* ========== MOBILE/TABLET HEADER WITH HAMBURGER MENU ========== */}
      <div className="fixed top-0 right-0 left-0 z-40 border-b border-white/[0.06] bg-[#070c1a]/95 backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/admin" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-500/35 bg-blue-500/15 text-blue-400">
              <Zap size={16} />
            </div>
            <div>
              <p className="text-sm font-bold tracking-wide text-white">
                E-CELL NITS
              </p>
              <p className="text-[10px] font-medium text-blue-400">
                Admin Console
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="relative rounded-xl border border-white/[0.08] bg-white/[0.03] p-2 transition-colors hover:bg-white/[0.08]"
            aria-label="Toggle menu"
          >
            {isOpen ? (
              <X size={20} className="text-white" />
            ) : (
              <Menu size={20} className="text-white" />
            )}
            {!isOpen && (unreadCount > 0 || pendingBlogsCount > 0) && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-blue-500" />
            )}
          </button>
        </div>
      </div>

      {/* ========== MOBILE/TABLET DROPDOWN MENU ========== */}
      {isOpen && (
        <div className="fixed top-[58px] right-0 left-0 z-30 max-h-[calc(100vh-58px)] overflow-y-auto border-b border-white/[0.06] bg-[#070c1a] shadow-2xl lg:hidden">
          <nav className="flex flex-col space-y-1.5 p-4 sm:p-5">
            <p className="mb-1 px-3 text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
              MANAGEMENT
            </p>
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeId === item.id;

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? "border-blue-500/35 bg-gradient-to-r from-blue-600/20 to-blue-500/10 text-white shadow-[0_0_20px_rgba(37,99,235,0.16)]"
                      : "border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  <Icon
                    size={18}
                    className={isActive ? "text-blue-400" : "text-slate-400"}
                  />
                  <span>{item.label}</span>
                  {item.id === "blogs" && (
                    <PendingBlogsBadge count={pendingBlogsCount} />
                  )}
                  {item.id === "messages" && (
                    <UnreadBadge count={unreadCount} />
                  )}
                </Link>
              );
            })}

            <div className="my-2 border-t border-white/[0.06]" />

            <Link
              href="/dashboard"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-400 transition-colors hover:bg-white/[0.04] hover:text-white"
            >
              <Home size={18} />
              <span>Back to Dashboard</span>
            </Link>

            <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-blue-500/35 bg-blue-600/20 text-xs font-bold text-blue-300">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    {user?.name ?? "Admin"}
                  </p>
                  <p className="truncate text-[10px] font-semibold tracking-wider text-blue-400 uppercase">
                    {user?.role ?? "ADMIN"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-white"
              >
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            </div>
          </nav>
        </div>
      )}

      {/* ========== CONTENT OFFSET FOR MOBILE HEADER ========== */}
      <div className="h-[58px] lg:hidden" />
    </>
  );
}
