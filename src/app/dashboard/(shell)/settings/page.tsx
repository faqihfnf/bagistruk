import type { Metadata } from "next";
import { AuthUnavailable } from "@/components/auth/auth-unavailable";
import { AccountSettings } from "@/components/dashboard/settings/account-settings";
import { getAccountOverview } from "@/server/account/service";
import { requirePageUser } from "@/server/auth/viewer";

export const metadata: Metadata = {
  title: "Pengaturan",
  robots: { index: false },
};

export default async function SettingsPage() {
  const access = await requirePageUser("/dashboard/settings");
  if (access.kind === "unconfigured") return <AuthUnavailable message={access.message} />;
  const { profile, quota } = await getAccountOverview(access.user.id);
  return <AccountSettings profile={profile} quota={quota} />;
}
