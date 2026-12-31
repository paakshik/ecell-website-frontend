// src/components/Dashboard/DashboardContentServer.tsx
// Renders the client wrapper that loads dashboard data from the API.
"use client";

import { DashboardClientWrapper } from "./DashboardClientWrapper";

export function DashboardContent() {
  return <DashboardClientWrapper initialUser={null} initialAllUsers={[]} />;
}
