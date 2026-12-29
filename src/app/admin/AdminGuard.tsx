"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import toast from "react-hot-toast";

interface AdminGuardProps {
  children: ReactNode;
}

export default function AdminGuard({ children }: AdminGuardProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const isAllowed =
    !loading && !!user && (user.role === "ADMIN" || user.role === "SUPERADMIN");

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.push("/login");
      return;
    }

    if (user.role !== "ADMIN" && user.role !== "SUPERADMIN") {
      toast.error("Access denied. Admin privileges required.");
      router.push(user.role === "CLIENT" ? "/" : "/dashboard");
    }
  }, [user, loading, router, pathname]);

  if (!isAllowed) return null;

  return <>{children}</>;
}
