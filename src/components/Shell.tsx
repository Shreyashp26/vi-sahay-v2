import Link from "next/link";

export function Nav() {
  return (
    <header className="border-b border-line/70 bg-ink/70 backdrop-blur sticky top-0 z-[1100]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 whitespace-nowrap font-semibold tracking-tight">
          <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-flame text-white">✚</span>
          Vi-Sahay <span className="rounded bg-teal/15 px-1.5 text-xs font-medium text-teal">2.0</span>
        </Link>
        <nav className="flex items-center gap-0.5 text-sm sm:gap-1">
          <Link className="rounded-md px-2 py-1.5 text-muted sm:px-3 hover:text-white" href="/live">Live</Link>
          <Link className="rounded-md px-2 py-1.5 text-muted sm:px-3 hover:text-white" href="/volunteer">Volunteers</Link>
          <Link className="rounded-md px-2 py-1.5 text-muted sm:px-3 hover:text-white" href="/donate">Donate</Link>
          <Link className="rounded-md bg-flame px-3 py-1.5 font-medium text-white hover:brightness-110" href="/help">Get help</Link>
        </nav>
      </div>
    </header>
  );
}

export function EmergencyBar() {
  return (
    <div className="bg-red-950/70 px-4 py-1.5 text-center text-xs text-red-100">
      Demo project, not a real emergency service. If life is in danger, call <a className="font-bold underline" href="tel:112">112</a> now.
    </div>
  );
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line/70 px-4 py-8 text-center text-xs text-muted">
      Vi-Sahay 2.0 is a rebuild of the 2023 Vi-Sahay disaster alert system (VIVA TechNext). Demo units are fictional. Maps © OpenStreetMap contributors.
    </footer>
  );
}

export function Page({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <>
      <EmergencyBar />
      <Nav />
      <main className={`mx-auto w-full ${wide ? "max-w-7xl" : "max-w-6xl"} px-4 py-8`}>{children}</main>
      <Footer />
    </>
  );
}
