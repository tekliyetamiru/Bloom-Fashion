import Link from "next/link";
import type { Metadata } from "next";
import { deleteReview, setReviewApproved } from "@/app/actions/sales";
import { ActionButton } from "@/components/admin/Forms";
import { Stars } from "@/components/Stars";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Admin · Reviews" };
export const dynamic = "force-dynamic";

export default async function AdminReviews() {
  await requireAdmin();
  const reviews = await db.review.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { user: { select: { fullName: true, email: true } }, product: { select: { name: true, slug: true } } } });
  return (
    <div>
      <h1 className="gold-text mb-5 text-3xl font-bold">Review moderation</h1>
      <div className="space-y-3">
        {reviews.map((r) => (
          <div key={r.id} className={`rounded-xl border p-4 ${r.isApproved ? "border-gold/20 bg-ink-2" : "border-red-500/30 bg-red-500/5"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><Stars avg={r.rating} /> <Link href={`/products/${r.product.slug}`} className="ml-2 text-sm text-gold">{r.product.name}</Link></div>
              <span className="text-xs text-muted">{r.user.fullName} · {r.createdAt.toLocaleDateString("en-GB")}</span>
            </div>
            {r.comment && <p className="mt-2 text-sm text-muted">{r.comment}</p>}
            <div className="mt-3 space-x-2">
              <ActionButton action={setReviewApproved.bind(null, r.id, !r.isApproved)} label={r.isApproved ? "Hide" : "Show again"} tone={r.isApproved ? "gold" : "green"} />
              <ActionButton action={deleteReview.bind(null, r.id)} label="Delete" tone="red" confirmText="Delete this review permanently?" />
            </div>
          </div>
        ))}
        {reviews.length === 0 && <p className="rounded-xl border border-gold/20 bg-ink-2 p-10 text-center text-muted">No reviews yet. Customers can review products after delivery.</p>}
      </div>
    </div>
  );
}
