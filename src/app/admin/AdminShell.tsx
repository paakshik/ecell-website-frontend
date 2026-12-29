"use client";

import { useState, type ReactNode } from "react";
import AdminNavigation from "./AdminNavigation";

interface AdminShellProps {
  initialCollapsed: boolean;
  children: ReactNode;
}

export default function AdminShell({
  initialCollapsed,
  children,
}: AdminShellProps) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      // Save to a cookie so the server can render the same state on reload.
      document.cookie = `adminNavCollapsed=${next ? "1" : "0"}; path=/; max-age=31536000; SameSite=Lax`;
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
