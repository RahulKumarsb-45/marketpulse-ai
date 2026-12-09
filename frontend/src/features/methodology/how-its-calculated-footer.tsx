'use client';

import Link from 'next/link';

export function HowItsCalculatedFooter() {
  return (
    <footer className="mt-10 border-t pt-6 pb-8 print:hidden">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1 text-xs text-muted-foreground">
          <p className="text-sm font-semibold text-foreground">MarketPulse AI</p>
          <p>Marketing Intelligence &amp; Decision Platform.</p>
          <p>Copyright &copy; 2026 MarketPulse AI.</p>
        </div>
        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground"
        >
          <Link href="/about" className="transition-colors hover:text-foreground">
            About
          </Link>
          <Link href="/pricing" className="transition-colors hover:text-foreground">
            Pricing
          </Link>
          <Link href="/contact" className="transition-colors hover:text-foreground">
            Contact
          </Link>
          <Link
            href="/methodology"
            className="transition-colors hover:text-foreground"
          >
            How It’s Calculated
          </Link>
        </nav>
      </div>
    </footer>
  );
}
