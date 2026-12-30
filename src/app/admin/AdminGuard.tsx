"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import AdminLoader from "@/components/admin/AdminLoader";
import toast from "react-hot-toast";

interface AdminGuardProps {
  children: ReactNode;
}

/** ADMIN may only open the Team page. */
const ADMIN_ALLOWED_PATHS = ["/admin/team"];

export default function AdminGuard({ children }: AdminGuardProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const cleanPath = (pathname ?? "").replace(/\/+$/, "") || "/";

  const isAdminRole = user?.role === "ADMIN" || user?.role === "SUPERADMIN";
  const isPathAllowedForRole =
    user?.role === "SUPERADMIN" ||
    (user?.role === "ADMIN" && ADMIN_ALLOWED_PATHS.includes(cleanPath));

  const isAllowed = !loading && !!user && isAdminRole && isPathAllowedForRole;

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.push("/login");
      return;
    }

    if (user.role !== "ADMIN" && user.role !== "SUPERADMIN") {
      toast.error("Access denied. Admin privileges required.");
      router.push(user.role === "CLIENT" ? "/" : "/dashboard");
      return;
    }

    if (user.role === "ADMIN" && !ADMIN_ALLOWED_PATHS.includes(cleanPath)) {
      toast.error("Admins can only access the Team page.");
      router.replace("/admin/team");
    }
  }, [user, loading, router, pathname, cleanPath]);

  if (loading) {
    return <AdminLoader variant="screen" label="Checking access..." />;
  }

  if (!isAllowed) {
    return <AdminLoader variant="screen" label="Redirecting..." />;
  }

  return <>{children}</>;
}
