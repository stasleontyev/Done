import { Suspense } from "react";

export default function BrandLayout({ children }: LayoutProps<"/b/[id]">) {
  return <Suspense fallback={null}>{children}</Suspense>;
}
