export default function Loading() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8" aria-busy="true" aria-label="Loading products">
      <div className="skeleton h-9 w-48" />
      <div className="mt-5 flex gap-2">{Array.from({ length: 5 }, (_, i) => <div key={i} className="skeleton h-9 w-24 rounded-full" />)}</div>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => <div key={i}><div className="skeleton aspect-[3/4] w-full" /><div className="skeleton mt-3 h-4 w-3/4" /><div className="skeleton mt-2 h-4 w-1/3" /></div>)}
      </div>
    </main>
  );
}
