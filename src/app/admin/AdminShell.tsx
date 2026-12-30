"use client";

import { useEffect, useState, type ReactNode } from "react";
import AdminNavigation from "./AdminNavigation";

interface AdminShellProps {
  initialCollapsed: boolean;
  children: ReactNode;
}

const NAV_COOKIE = "adminNavCollapsed";

function readCollapsedCookie(): boolean | null {
  if (typeof document === "undefined") return null;
  const match = new RegExp(`(?:^|;\\s*)${NAV_COOKIE}=([^;]*)`).exec(
    document.cookie,
  );
  if (!match) return null;
  return match[1] === "1";
}

export default function AdminShell({
  initialCollapsed,
  children,
}: AdminShellProps) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);

  // The server reads the cookie for the first paint. Sync once on mount in
  // case the client has a newer value (for example after a soft navigation).
  useEffect(() => {
    const stored = readCollapsedCookie();
    if (stored !== null) setCollapsed(stored);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      if (typeof document !== "undefined") {
        const secure = window.location.protocol === "https:" ? "; Secure" : "";
        document.cookie = `${NAV_COOKIE}=${next ? "1" : "0"}; path=/; max-age=31536000; SameSite=Lax${secure}`;
      }
      return next;
    });
  };

  return (
    <>
      <AdminNavigation collapsed={collapsed} onToggle={toggleCollapsed} />
      <div
        className={`min-w-0 flex-1 ${collapsed ? "admin-nav-collapsed" : ""}`}
      >
        {children}
      </div>
    </>
  );
}
