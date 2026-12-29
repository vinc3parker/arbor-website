import { cookies } from "next/headers";
import { fromUs } from "@/lib/planner/find";
import { NOT_ME_COOKIE } from "@/lib/visit-count";

// The longest browsers keep a cookie.
const MAX_AGE = 400 * 24 * 60 * 60;

/** Leaves this browser out of the visit counts ("out"), or puts it back ("in"). */
export async function POST(request: Request) {
  if (!fromUs(request)) return new Response(null, { status: 403 });
  const choice = (await request.text()).slice(0, 10);
  if (choice !== "out" && choice !== "in") return new Response(null, { status: 400 });
  (await cookies()).set(NOT_ME_COOKIE, choice === "out" ? "1" : "", {
    path: "/",
    maxAge: choice === "out" ? MAX_AGE : 0,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    // The page reads it before sending a visit, and it says nothing about anyone.
    httpOnly: false,
  });
  return new Response(null, { status: 204 });
}
