import { BookReader } from "@/components/planner/BookReader";

export const metadata = {
  title: "Your book | Arbor Planner",
  robots: { index: false },
};

export default function BookPage() {
  return <BookReader />;
}
