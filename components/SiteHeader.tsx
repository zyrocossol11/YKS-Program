'use client';

import { Printer } from 'lucide-react';

export function SiteHeader() {
  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#e4e7ec] bg-[#fafafa]/95 backdrop-blur-sm no-print">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#hesaplayici"
          className="text-base font-semibold tracking-tight text-[#111827] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1e3a5f]"
        >
          YKS Program
        </a>

        <nav
          aria-label="Ana gezinme"
          className="hidden sm:flex items-center gap-6 text-sm font-medium text-[#4b5563]"
        >
          <a
            href="#hesaplayici"
            className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
          >
            Hesaplayıcı
          </a>
          <a
            href="#haftalik-plan"
            className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
          >
            Haftalık Plan
          </a>
          <a
            href="#akademik-temel"
            className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
          >
            Kanıtlar
          </a>
        </nav>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-2 rounded-md bg-[#1e3a5f] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#162c49] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e3a5f] cursor-pointer"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          Yazdır
        </button>
      </div>
    </header>
  );
}
