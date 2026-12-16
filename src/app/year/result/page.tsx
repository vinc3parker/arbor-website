import { Suspense } from "react";
import { YearResult } from "@/components/year/YearResult";

export const metadata = {
  title: "Your year — Arbor Year",
  robots: { index: false, follow: true },
};

export default function YearResultPage() {
  return (
    <Suspense fallback={<div className="min-h-[100svh]" aria-busy="true" />}>
      <YearResult />
    </Suspense>
  );
}
