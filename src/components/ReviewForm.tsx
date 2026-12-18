"use client";

import { submitReview } from "@/app/actions/reviews";
import { ActionForm, inputCls } from "./admin/Forms";

export function ReviewForm({ productId }: { productId: string }) {
  return (
    <ActionForm action={submitReview} submit="Submit review" className="mb-5 space-y-3 rounded-xl border border-gold/30 bg-ink-2 p-4">
      <p className="font-semibold">Rate this product</p>
      <input type="hidden" name="productId" value={productId} />
      <select name="rating" defaultValue="5" className={inputCls}>
        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)}{"☆".repeat(5 - n)} ({n})</option>)}
      </select>
      <textarea name="comment" rows={3} maxLength={800} placeholder="Tell others what you think (optional)" className={inputCls} />
    </ActionForm>
  );
}
