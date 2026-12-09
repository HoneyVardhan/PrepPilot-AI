import type { Metadata } from "next";
import { AuthenticatedPage } from "@/components/layout/authenticated-page";
import { SettingsClient } from "@/components/settings/settings-client";

export const metadata: Metadata = {
  title: "Profile & Settings",
};

export default function SettingsPage() {
  return (
    <AuthenticatedPage
      render={({ profile }) => <SettingsClient profile={profile} />}
    />
  );
}
