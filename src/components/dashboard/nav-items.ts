import { Receipt, type LucideIcon } from "lucide-react";

export interface DashboardNavItem {
  href: string;
  label: string;
  /** Bottom-nav label, short enough for four tabs at 375px. */
  shortLabel: string;
  icon: LucideIcon;
}

export const DASHBOARD_NAV: DashboardNavItem[] = [
  { href: "/dashboard", label: "Struk saya", shortLabel: "Struk", icon: Receipt },
];

/** `/dashboard` itself only matches exactly, or it would light up on every page below it. */
export function isActiveNav(item: DashboardNavItem, pathname: string): boolean {
  if (item.href === "/dashboard") return pathname === "/dashboard";
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
