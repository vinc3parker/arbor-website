import type { ReactNode } from "react";

/**
 * What someone is agreeing to, in one card above Stripe's form: the price, that
 * it renews, how to cancel, the 14 days and when reminders come.
 *
 * UK subscription rules (Digital Markets, Competition and Consumers Act 2024,
 * memberships started from 1 January 2027) want these together, apart from
 * anything else, and readable without a click. The full policy is section 10 of
 * the Terms (src/content/legal.ts): keep the two in step. Core repeats the main
 * part under Stripe's pay button.
 */
export function MembershipTerms({
  name,
  summary,
  price,
  email,
  keepDaysUsed = false,
}: {
  name: string;
  summary: string;
  price: string;
  email: string;
  /** Cancelling in the first 14 days costs the days they've had, because they tick a box to say so. */
  keepDaysUsed?: boolean;
}) {
  const link = "underline underline-offset-4";
  // Links open beside the checkout, so a half-filled card form isn't lost.
  const beside = { target: "_blank", rel: "noopener" };
  const terms: { label: string; text: ReactNode }[] = [
    {
      label: "Renews",
      text: `${price} today, then ${price} every month until you cancel. ${price} is all you have to pay if you cancel before the next payment.`,
    },
    {
      label: "Cancelling",
      text: (
        <>
          Any time, in{" "}
          <a href="/account#subscription" {...beside} className={link}>
            your Arbor account
          </a>{" "}
          or{" "}
          <a href={`mailto:${email}`} className={link}>
            by email
          </a>
          . After your first 14 days, you keep it until the end of the month you’ve paid for.
        </>
      ),
    },
    {
      label: "First 14 days",
      text: keepDaysUsed
        ? "Change your mind and your membership ends straight away. We’ll refund what you paid, less the days you’ve had."
        : "Change your mind and your membership ends straight away. You’ll get your payment back in full.",
    },
    {
      label: "Reminders",
      text: "An email every six months, 7 to 14 days before that month’s payment.",
    },
  ];

  return (
    <div className="mt-6 rounded-2xl border border-line p-5 sm:px-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <div>
          <p className="type-label text-fg">{name}</p>
          <p className="mt-1 type-caption text-fg-2">{summary}</p>
        </div>
        <p className="shrink-0 text-fg-2">
          <span className="text-2xl font-semibold text-fg">{price}</span> a month
        </p>
      </div>
      <dl className="mt-4 text-base">
        {terms.map(({ label, text }) => (
          <div
            key={label}
            className="border-t border-line py-3 sm:grid sm:grid-cols-[8rem_1fr] sm:gap-4"
          >
            <dt className="font-medium">{label}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <p className="border-t border-line pt-3.5 type-caption">
        <a href="/terms#cancelling" {...beside} className={link}>
          Everything about membership, cancelling and refunds
        </a>
      </p>
    </div>
  );
}
