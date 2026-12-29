import type { Metadata } from "next";
import { NotMe } from "./NotMe";

export const metadata: Metadata = {
  title: "Leave out my visits | Arbor",
  robots: { index: false, follow: false },
};

export default function NotMePage() {
  return (
    <main className="flex min-h-svh items-center bg-bg text-fg">
      <div className="page-shell page-shell-narrow">
        <NotMe />
      </div>
    </main>
  );
}
