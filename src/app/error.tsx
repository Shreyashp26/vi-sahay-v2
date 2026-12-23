"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted">Please try again. If life is in danger, call <a className="font-bold text-white underline" href="tel:112">112</a>.</p>
      <button onClick={reset} className="mt-6 rounded-xl bg-flame px-6 py-3 font-semibold text-white hover:brightness-110">Try again</button>
    </main>
  );
}
