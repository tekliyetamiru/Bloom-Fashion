import type { Metadata } from "next";
import { getSettings } from "@/lib/catalog";

export const metadata: Metadata = { title: "Contact us" };

export default async function ContactPage() {
  const s = await getSettings();
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="gold-text text-3xl font-bold">Contact us</h1>
      <p className="mt-2 text-muted">Questions about an order, sizes or delivery? We usually reply within a few hours.</p>
      <div className="mt-8 space-y-4">
        {s.telegramLink && (
          <a href={s.telegramLink} target="_blank" rel="noopener noreferrer" className="btn-gold block rounded-xl p-5 text-center text-lg">💬 Chat with us on Telegram</a>
        )}
        <div className="rounded-xl border border-gold/20 bg-ink-2 p-5 text-sm">
          {s.contactPhone && <p><span className="text-muted">Phone:</span> {s.contactPhone}</p>}
          {s.contactEmail && <p className="mt-2"><span className="text-muted">Email:</span> {s.contactEmail}</p>}
        </div>
      </div>
    </main>
  );
}
