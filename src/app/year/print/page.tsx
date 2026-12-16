import { PrintYear } from "@/components/year/PrintYear";

export const metadata = {
  title: "Print my year — Arbor Year",
  robots: { index: false, follow: false },
};

export default function YearPrintPage() {
  return <PrintYear />;
}
