"use client";

import { useState } from "react";
import { saveCategory } from "@/app/actions/catalog";
import { ActionForm, Field, inputCls } from "./Forms";
import { type Img, ImageUploader } from "./ImageUploader";

export function CategoryForm({ initial }: { initial?: { id: string; name: string; description: string; imageUrl: string; sortOrder: number; isActive: boolean } }) {
  const [img, setImg] = useState<Img[]>(initial?.imageUrl ? [{ url: initial.imageUrl }] : []);
  return (
    <ActionForm action={saveCategory} submit={initial ? "Save category" : "Add category"} className="space-y-4 rounded-xl border border-gold/20 bg-ink-2 p-5">
      <h2 className="font-semibold">{initial ? `Edit “${initial.name}”` : "New category"}</h2>
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="imageUrl" value={img[0]?.url ?? ""} />
      <Field label="Name"><input name="name" defaultValue={initial?.name} required className={inputCls} /></Field>
      <Field label="Description"><input name="description" defaultValue={initial?.description} className={inputCls} /></Field>
      <Field label="Display order"><input name="sortOrder" type="number" min="0" defaultValue={initial?.sortOrder ?? 0} className={inputCls} /></Field>
      <div><p className="mb-1 text-sm text-muted">Category image (optional)</p><ImageUploader value={img} onChange={(v) => setImg(v.slice(-1))} max={1} /></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={initial?.isActive ?? true} /> Visible in shop</label>
    </ActionForm>
  );
}
