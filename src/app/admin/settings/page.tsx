import type { Metadata } from "next";
import { saveSettings } from "@/app/actions/people";
import { ActionForm, Field, inputCls } from "@/components/admin/Forms";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/catalog";

export const metadata: Metadata = { title: "Admin · Settings" };
export const dynamic = "force-dynamic";

export default async function AdminSettings() {
  const me = await requireAdmin();
  const s = await getSettings();
  if (me.role.name !== "SUPER_ADMIN") return <p className="rounded-xl border border-gold/20 bg-ink-2 p-8 text-muted">Only a super admin can change site settings.</p>;
  const t = (name: string, label: string, ph = "", hint?: string) => <Field label={label} hint={hint}><input name={name} defaultValue={s[name] ?? ""} placeholder={ph} className={inputCls} /></Field>;
  return (
    <div className="max-w-2xl">
      <h1 className="gold-text mb-5 text-3xl font-bold">Site settings</h1>
      <ActionForm action={saveSettings} submit="Save settings" className="space-y-6">
        <section className="space-y-4 rounded-xl border border-gold/20 bg-ink-2 p-5">
          <h2 className="font-semibold">Store</h2>
          {t("siteName", "Website name")}{t("siteDescription", "Short description")}
        </section>
        <section className="space-y-4 rounded-xl border border-gold/20 bg-ink-2 p-5">
          <h2 className="font-semibold">Contact & support</h2>
          {t("contactPhone", "Contact phone", "+251911234567")}{t("contactEmail", "Contact email")}
          {t("telegramLink", "Telegram support link", "https://t.me/your_username", "Shown on the homepage button, footer and contact page.")}
        </section>
        <section className="space-y-4 rounded-xl border border-gold/20 bg-ink-2 p-5">
          <h2 className="font-semibold">Social media</h2>
          {t("facebookLink", "Facebook page", "https://facebook.com/…")}{t("instagramLink", "Instagram", "https://instagram.com/…")}{t("tiktokLink", "TikTok", "https://tiktok.com/@…")}
        </section>
        <section className="space-y-4 rounded-xl border border-gold/20 bg-ink-2 p-5">
          <h2 className="font-semibold">Notifications</h2>
          {t("adminNotifyEmail", "Email for new-order and low-stock alerts", "", "Alerts appear in-app now; email delivery arrives in the final stage.")}
        </section>
      </ActionForm>
      <p className="mt-4 text-xs text-muted">Payment modes (Demo / Live) are managed on the Payments page. Delivery fees are on the Delivery page.</p>
    </div>
  );
}
