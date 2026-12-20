"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <p className="text-5xl">⚠️</p>
      <h1 className="mt-3 text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-muted">This is usually a slow connection. Please try again.</p>
      <button onClick={reset} className="btn-gold mt-6 rounded-full px-8 py-3">Try again</button>
    </main>
  );
}
