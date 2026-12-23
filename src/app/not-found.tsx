import Link from "next/link";
import { Page } from "@/components/Shell";

export default function NotFound() {
  return (
    <Page>
      <div className="mx-auto max-w-md py-16 text-center">
        <p className="text-5xl" aria-hidden>🧭</p>
        <h1 className="mt-4 text-2xl font-bold">Page not found</h1>
        <p className="mt-2 text-sm text-muted">The link may be wrong or old. If you need help right now, ask for it below, or call 112.</p>
        <Link href="/help" className="mt-6 inline-block rounded-xl bg-flame px-6 py-3 font-semibold text-white hover:brightness-110">Ask for help</Link>
      </div>
    </Page>
  );
}
