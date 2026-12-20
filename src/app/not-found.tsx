import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <p className="gold-text font-display text-7xl font-bold">404</p>
      <h1 className="mt-3 text-2xl font-bold">We couldn&apos;t find that page</h1>
      <p className="mt-2 text-muted">The link may be old, or the product may no longer be available.</p>
      <div className="mt-6 flex gap-3"><Link href="/" className="btn-outline rounded-full px-6 py-2.5">Home</Link><Link href="/products" className="btn-gold rounded-full px-6 py-2.5">Browse products</Link></div>
    </main>
  );
}
