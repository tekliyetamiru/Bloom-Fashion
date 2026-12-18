import type { Metadata } from "next";
import { Page } from "@/components/Prose";
import { getSettings } from "@/lib/catalog";

export const metadata: Metadata = { title: "Terms & Conditions" };

// TEMPLATE: review and complete the [bracketed] items, and have a lawyer check it before launch.
export default async function Terms() {
  const s = await getSettings();
  return (
    <Page title="Terms & Conditions" updated="[date]">
      <p>These terms apply to purchases made on {s.siteName} (&quot;we&quot;, &quot;us&quot;), operated by [legal business name], [business address], Ethiopia.</p>
      <h2>Orders and prices</h2>
      <p>All prices are in Ethiopian Birr (ETB). An order is placed when you complete checkout and is confirmed once payment is verified. We may cancel an order if an item is unavailable or a price was displayed in error; if you already paid, you will be refunded.</p>
      <h2>Payment</h2>
      <p>Payments are processed by Chapa. We do not store your card or mobile-money details.</p>
      <h2>Delivery</h2>
      <p>Delivery fees and estimated times depend on your location and are shown at checkout. Estimates are not guarantees. Please provide an accurate address and a phone number we can reach.</p>
      <h2>Returns and exchanges</h2>
      <p>Contact us within [number] days of delivery if an item is faulty, damaged or not as described. Items must be unused and in original condition. [Describe who pays return delivery and how refunds are issued.]</p>
      <h2>Accounts</h2>
      <p>You are responsible for keeping your password confidential. We may suspend accounts that are used fraudulently.</p>
      <h2>Contact</h2>
      <p>Questions about these terms: {s.contactEmail || "[email]"}{s.contactPhone ? ` or ${s.contactPhone}` : ""}.</p>
    </Page>
  );
}
