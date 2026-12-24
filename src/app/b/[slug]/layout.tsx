import { MobileFrame } from "@/components/layout/mobile-frame";

export default function BillLayout({ children }: LayoutProps<"/b/[slug]">) {
  return <MobileFrame>{children}</MobileFrame>;
}
