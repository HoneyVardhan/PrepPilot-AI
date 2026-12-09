import type { Metadata } from "next";
import { AuthenticatedPage } from "@/components/layout/authenticated-page";
import { getStudentDashboardData } from "@/services/dashboard";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <AuthenticatedPage
      render={async ({ userId }) => {
        const data = await getStudentDashboardData(userId);
        return <DashboardClient data={data} />;
      }}
    />
  );
}
