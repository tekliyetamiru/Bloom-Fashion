export function Page({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="gold-text text-3xl font-bold">{title}</h1>
      {updated && <p className="mt-1 text-xs text-muted">Last updated: {updated}</p>}
      <div className="mt-6 space-y-4 text-muted [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-white [&_a]:text-gold [&_a]:underline [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">{children}</div>
    </main>
  );
}
