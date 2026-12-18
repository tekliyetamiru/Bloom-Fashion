"use client";

import { useState } from "react";
import { saveProduct } from "@/app/actions/catalog";
import { ActionForm, Field, inputCls } from "./Forms";
import { type Img, ImageUploader } from "./ImageUploader";

export interface ProductFormData {
  id?: string; name: string; categoryId: string; shortDesc: string; description: string; priceEtb: string; discountEtb: string;
  sku: string; lowStockLevel: string; stock: number; sizes: string; specs: { key: string; value: string }[];
  isActive: boolean; isFeatured: boolean; isNewArrival: boolean; images: Img[];
}

export function ProductForm({ initial, categories }: { initial: ProductFormData; categories: { id: string; name: string }[] }) {
  const [f, setF] = useState(initial);
  const [initialStock, setInitialStock] = useState("0");
  const set = <K extends keyof ProductFormData>(k: K, v: ProductFormData[K]) => setF((s) => ({ ...s, [k]: v }));
  const editing = !!f.id;

  const payload = JSON.stringify({
    id: f.id, name: f.name, categoryId: f.categoryId, shortDesc: f.shortDesc, description: f.description,
    priceEtb: f.priceEtb, discountEtb: f.discountEtb, sku: f.sku, lowStockLevel: f.lowStockLevel, initialStock,
    sizes: f.sizes.split(",").map((s) => s.trim()).filter(Boolean),
    specs: f.specs, isActive: f.isActive, isFeatured: f.isFeatured, isNewArrival: f.isNewArrival,
    images: f.images.map(({ id, url, publicId }) => ({ id, url, publicId })),
  });

  const check = (k: "isActive" | "isFeatured" | "isNewArrival", label: string) => (
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f[k]} onChange={(e) => set(k, e.target.checked)} /> {label}</label>
  );

  return (
    <ActionForm action={saveProduct} submit={editing ? "Save changes" : "Create product"} className="space-y-6">
      <input type="hidden" name="payload" value={payload} />

      <section className="space-y-4 rounded-xl border border-gold/20 bg-ink-2 p-5">
        <h2 className="font-semibold">Basics</h2>
        <Field label="Product name"><input className={inputCls} value={f.name} onChange={(e) => set("name", e.target.value)} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category">
            <select className={inputCls} value={f.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
              <option value="">Choose…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="SKU (unique code)"><input className={inputCls} value={f.sku} onChange={(e) => set("sku", e.target.value)} /></Field>
        </div>
        <Field label="Short description (shown on cards)"><input className={inputCls} value={f.shortDesc} onChange={(e) => set("shortDesc", e.target.value)} maxLength={200} /></Field>
        <Field label="Full description"><textarea className={inputCls} rows={5} value={f.description} onChange={(e) => set("description", e.target.value)} /></Field>
      </section>

      <section className="space-y-4 rounded-xl border border-gold/20 bg-ink-2 p-5">
        <h2 className="font-semibold">Price & stock</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Price (ETB)"><input type="number" min="0" step="0.01" className={inputCls} value={f.priceEtb} onChange={(e) => set("priceEtb", e.target.value)} /></Field>
          <Field label="Discount price (ETB)" hint="Leave empty for no discount"><input type="number" min="0" step="0.01" className={inputCls} value={f.discountEtb} onChange={(e) => set("discountEtb", e.target.value)} /></Field>
          <Field label="Low-stock alert at"><input type="number" min="0" className={inputCls} value={f.lowStockLevel} onChange={(e) => set("lowStockLevel", e.target.value)} /></Field>
        </div>
        {editing ? (
          <p className="text-sm text-muted">Current stock: <b className="text-white">{f.stock}</b> · change it from the <a href="/admin/inventory" className="text-gold underline">Inventory</a> page so every change is recorded.</p>
        ) : (
          <Field label="Starting stock"><input type="number" min="0" className={inputCls} value={initialStock} onChange={(e) => setInitialStock(e.target.value)} /></Field>
        )}
        <Field label="Sizes (comma separated, leave empty if none)" hint="Example: 36, 37, 38, 39  or  S, M, L, XL"><input className={inputCls} value={f.sizes} onChange={(e) => set("sizes", e.target.value)} /></Field>
      </section>

      <section className="space-y-3 rounded-xl border border-gold/20 bg-ink-2 p-5">
        <h2 className="font-semibold">Photos</h2>
        <ImageUploader value={f.images} onChange={(v) => set("images", v)} />
      </section>

      <section className="space-y-3 rounded-xl border border-gold/20 bg-ink-2 p-5">
        <h2 className="font-semibold">Specifications</h2>
        {f.specs.map((s, i) => (
          <div key={i} className="flex gap-2">
            <input placeholder="e.g. Material" className={inputCls} value={s.key} onChange={(e) => set("specs", f.specs.map((x, n) => (n === i ? { ...x, key: e.target.value } : x)))} />
            <input placeholder="e.g. Cotton" className={inputCls} value={s.value} onChange={(e) => set("specs", f.specs.map((x, n) => (n === i ? { ...x, value: e.target.value } : x)))} />
            <button type="button" onClick={() => set("specs", f.specs.filter((_, n) => n !== i))} className="px-2 text-red-400">✕</button>
          </div>
        ))}
        <button type="button" onClick={() => set("specs", [...f.specs, { key: "", value: "" }])} className="text-sm text-gold underline">+ Add specification</button>
      </section>

      <section className="flex flex-wrap gap-6 rounded-xl border border-gold/20 bg-ink-2 p-5">
        {check("isActive", "Visible in shop")}{check("isFeatured", "Featured")}{check("isNewArrival", "New arrival")}
      </section>
    </ActionForm>
  );
}
