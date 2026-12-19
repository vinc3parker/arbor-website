import type { ReactNode } from "react";
import { Newsreader } from "next/font/google";
import "./planner.css";

// Newsreader is the planner's writing and book face; Poppins (from the root
// layout) stays Arbor's voice.
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["400", "500"],
});

export default function YearLayout({ children }: { children: ReactNode }) {
  return <div className={`${newsreader.variable} flex-1`}>{children}</div>;
}
