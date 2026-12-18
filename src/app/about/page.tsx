import Link from "next/link";
import type { Metadata } from "next";
import { Page } from "@/components/Prose";
import { getSettings } from "@/lib/catalog";

export const metadata: Metadata = { title: "About us" };

export default async function About() {
  const s = await getSettings();
  return (
    <Page title={`About ${s.siteName ?? "us"}`}>
      <p>{s.siteDescription ?? "We bring trending fashion to your door."} We are an Ethiopian online store selling women&apos;s clothing, sleepwear, shoes and bags, with delivery across Ethiopia and prices in Ethiopian Birr.</p>
      <h2>What we promise</h2>
      <ul>
        <li>Clear prices in ETB, with the delivery fee shown before you pay.</li>
        <li>Secure online payment through Chapa — we never see or store your card details.</li>
        <li>Order tracking from confirmation to delivery.</li>
        <li>Friendly support on Telegram.</li>
      </ul>
      <p><Link href="/contact">Contact us</Link> or <Link href="/products">start shopping</Link>.</p>
    </Page>
  );
}
