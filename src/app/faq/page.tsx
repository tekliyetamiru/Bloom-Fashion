import Link from "next/link";
import type { Metadata } from "next";
import { Page } from "@/components/Prose";

export const metadata: Metadata = { title: "FAQ" };

const QA: [string, React.ReactNode][] = [
  ["How do I place an order?", "Create an account, add products to your cart, choose your delivery location at checkout and pay securely with Chapa."],
  ["Which payment methods can I use?", "Payments are processed by Chapa, which supports Ethiopian mobile money, bank options and cards. Your payment details are entered on Chapa's secure page, never on ours."],
  ["How much is delivery and how long does it take?", "The fee depends on your city and is shown in your cart and at checkout, together with the estimated number of days."],
  ["How can I track my order?", <>Sign in and open <Link href="/orders">My orders</Link> to see the current status: Pending, Confirmed, Processing, Shipped or Delivered.</>],
  ["Can I cancel an order?", "You can cancel an unpaid order yourself from the order page. For a paid order that has not shipped, contact us on Telegram and we will help."],
  ["My payment succeeded but my order still says unpaid.", <>Open the order and wait a minute — we confirm every payment with Chapa. If it still shows unpaid, message us on Telegram with your order number (see <Link href="/contact">Contact</Link>).</>],
  ["How do I choose my size?", "Pick a size on the product page. If you are unsure, message us before ordering and we will help."],
  ["How do I use a discount code?", "Enter the code in your cart and press Apply. Codes may have a minimum order amount or an end date."],
  ["How do I return or exchange an item?", <>Please contact us on Telegram as soon as you receive your order. See our <Link href="/terms">Terms</Link> for details.</>],
];

export default function Faq() {
  return (
    <Page title="Frequently asked questions">
      <div className="space-y-3">
        {QA.map(([q, a]) => (
          <details key={q} className="rounded-xl border border-gold/20 bg-ink-2 p-4">
            <summary className="cursor-pointer font-medium text-white">{q}</summary>
            <p className="mt-3">{a}</p>
          </details>
        ))}
      </div>
    </Page>
  );
}
