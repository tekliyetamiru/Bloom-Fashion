import { LogoutButton } from "@/components/AuthForms";
import { ResendVerification } from "@/components/ResendVerification";
import { requireUser } from "@/lib/auth";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ verified?: string }> }) {
  const user = await requireUser("/account");
  const { verified } = await searchParams;
  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="gold-text text-3xl font-bold">My Account</h1>
      {verified && <p className="mt-4 rounded-lg bg-green-500/10 px-3 py-2 text-sm text-green-400">Email verified. Thank you!</p>}
      <div className="mt-6 space-y-2 rounded-xl border border-gold/30 bg-ink-2 p-6">
        <p><span className="text-muted">Name:</span> {user.fullName}</p>
        <p><span className="text-muted">Email:</span> {user.email} {user.emailVerifiedAt ? "✓ verified" : "(not verified)"}</p>
        <p><span className="text-muted">Phone:</span> {user.phone ?? "—"}</p>
        <p><span className="text-muted">Role:</span> {user.role.name}</p>
      </div>
      {!user.emailVerifiedAt && <ResendVerification />}
      <div className="mt-6"><LogoutButton /></div>
    </main>
  );
}
