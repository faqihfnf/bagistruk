import { CreditCard, Receipt, Settings, Users, type LucideIcon } from "lucide-react";

export interface DashboardNavItem {
  href: string;
  label: string;
  /** Bottom-nav label, short enough for four tabs at 375px. */
  shortLabel: string;
  icon: LucideIcon;
}

export const DASHBOARD_NAV: DashboardNavItem[] = [
  { href: "/dashboard", label: "Struk saya", shortLabel: "Struk", icon: Receipt },
  { href: "/dashboard/payments", label: "Rekening & QRIS", shortLabel: "Rekening", icon: CreditCard },
  { href: "/dashboard/groups", label: "Grup teman", shortLabel: "Grup", icon: Users },
  { href: "/dashboard/settings", label: "Pengaturan", shortLabel: "Akun", icon: Settings },
];

/** `/dashboard` itself only matches exactly, or it would light up on every page below it. */
export function isActiveNav(item: DashboardNavItem, pathname: string): boolean {
  if (item.href === "/dashboard") return pathname === "/dashboard";
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
