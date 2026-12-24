import type { Metadata } from "next";
import { AuthUnavailable } from "@/components/auth/auth-unavailable";
import { Groups } from "@/components/dashboard/groups/groups";
import { listGroups } from "@/server/account/service";
import { requirePageUser } from "@/server/auth/viewer";

export const metadata: Metadata = {
  title: "Grup teman",
  robots: { index: false },
};

export default async function GroupsPage() {
  const access = await requirePageUser("/dashboard/groups");
  if (access.kind === "unconfigured") return <AuthUnavailable message={access.message} />;
  return <Groups groups={await listGroups(access.user.id)} />;
}
