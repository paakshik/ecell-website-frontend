import type { Metadata } from "next";
import { cookies } from "next/headers";
import AdminShell from "./AdminShell";
import AdminGuard from "./AdminGuard";

export const metadata: Metadata = {
  title: "Admin Panel",
  description: "E-Cell NIT Silchar administration panel.",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const initialCollapsed = cookieStore.get("adminNavCollapsed")?.value === "1";

  return (
    <AdminGuard>
      <AdminShell initialCollapsed={initialCollapsed}>{children}</AdminShell>
    </AdminGuard>
  );
}
