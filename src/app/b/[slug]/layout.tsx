import { PageFrame } from "@/components/layout/page-frame";

export default function BillLayout({ children }: LayoutProps<"/b/[slug]">) {
  return <PageFrame>{children}</PageFrame>;
}
