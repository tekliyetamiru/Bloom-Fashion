import type { Metadata } from "next";
import { Page } from "@/components/Prose";
import { getSettings } from "@/lib/catalog";

export const metadata: Metadata = { title: "Privacy Policy" };

// TEMPLATE: reflects what this application actually does; have it reviewed before launch.
export default async function Privacy() {
  const s = await getSettings();
  return (
    <Page title="Privacy Policy" updated="[date]">
      <p>This policy explains what personal data {s.siteName} collects and why.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Account details: name, email address, phone number and a securely hashed password.</li>
        <li>Delivery details: address, city and phone number you enter at checkout.</li>
        <li>Order and payment records: items, amounts, payment status and transaction references. Card and mobile-money details are handled by Chapa and are never stored by us.</li>
        <li>Basic technical data such as IP address, used for security and fraud prevention.</li>
      </ul>
      <h2>How we use it</h2>
      <p>To process and deliver your orders, confirm payments, send order emails, provide support and keep the site secure. We do not sell your data.</p>
      <h2>Who we share it with</h2>
      <p>Chapa (payments), our delivery couriers (name, phone and address for your order), our hosting, database and email providers, and authorities when required by law.</p>
      <h2>Cookies</h2>
      <p>We use a secure session cookie to keep you signed in, and a small cookie that remembers recently viewed products on your device.</p>
      <h2>Your choices</h2>
      <p>You can update your details from your account, or contact us to request a copy or deletion of your data (we may keep order records as required for accounting).</p>
      <h2>Contact</h2>
      <p>{s.contactEmail || "[email]"}{s.contactPhone ? ` · ${s.contactPhone}` : ""}</p>
    </Page>
  );
}
