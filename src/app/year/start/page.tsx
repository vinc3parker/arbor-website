import { Suspense } from "react";
import { YearFlow } from "@/components/year/YearFlow";

export const metadata = {
  title: "Plan your year — Arbor Year",
  robots: { index: false, follow: true },
};

export default function YearStart() {
  return (
    <Suspense fallback={<div className="min-h-[100svh]" aria-busy="true" />}>
      <YearFlow />
    </Suspense>
  );
}
