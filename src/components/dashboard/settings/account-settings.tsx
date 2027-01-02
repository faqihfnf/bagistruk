import { Mail, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/format-date";
import { initials } from "@/lib/initials";
import { scansLeft, type ScanQuota } from "@/lib/scan-quota";
import type { ReminderTone } from "@/lib/wa-reminder";
import { PageHeader } from "../page-header";
import { SignOutButton } from "../sign-out-button";
import { ThemeSetting } from "./theme-setting";
import { ToneSetting } from "./tone-setting";

interface AccountSettingsProps {
  profile: { name: string; email: string; reminderTone: ReminderTone; hasGoogle: boolean };
  quota: ScanQuota;
}

export function AccountSettings({ profile, quota }: AccountSettingsProps) {
  const percent = Math.min(100, Math.round((quota.used / quota.limit) * 100));
  const left = scansLeft(quota);

  return (
    <div className="mx-auto max-w-3xl space-y-4 md:space-y-6">
      <PageHeader title="Pengaturan" description="Akun, kuota scan AI, dan nada pengingat." />

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-12 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-pending text-base font-extrabold"
          >
            {initials(profile.name, profile.email)}
          </span>
          <div className="min-w-0">
            <p className="break-words text-base font-extrabold">{profile.name || profile.email.split("@")[0]}</p>
            <p className="break-all text-xs font-medium text-ink-soft">{profile.email}</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-ink bg-paid px-2.5 py-1 text-xs font-extrabold">
          {profile.hasGoogle ? (
            <>
              <ShieldCheck aria-hidden="true" className="size-4" /> Google terhubung
            </>
          ) : (
            <>
              <Mail aria-hidden="true" className="size-4" /> Masuk lewat email
            </>
          )}
        </span>
      </Card>

      <Card className="space-y-3 p-4">
        <div>
          <h2 className="text-xs font-extrabold uppercase tracking-wide text-ink-soft">Kuota scan AI bulan ini</h2>
          <p className="mt-0.5 font-mono text-xl font-extrabold tabular-nums">
            {quota.used} / {quota.limit} scan
          </p>
        </div>
        <div
          role="progressbar"
          aria-label="Scan AI terpakai"
          aria-valuemin={0}
          aria-valuemax={quota.limit}
          aria-valuenow={Math.min(quota.used, quota.limit)}
          className="h-4 overflow-hidden rounded-lg border-2 border-ink bg-muted p-0.5"
        >
          <div className="h-full rounded-sm bg-cta" style={{ width: `${percent}%` }} />
        </div>
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs font-medium text-ink-soft">
          <p>
            {left > 0 ? (
              <>
                Sisa <span className="font-mono font-bold tabular-nums">{left}</span> scan. Kembali penuh pada{" "}
                {formatDate(quota.resetAt)}.
              </>
            ) : (
              <>Kuota habis. Kembali penuh pada {formatDate(quota.resetAt)}.</>
            )}
          </p>
          <p>Input manual selalu tanpa batas.</p>
        </div>
      </Card>

      <ToneSetting initial={profile.reminderTone} />

      <ThemeSetting />

      <SignOutButton />
    </div>
  );
}
