'use client';

import Link from 'next/link';
import { Printer } from 'lucide-react';

export type ActiveView = 'calculator' | 'evidence';

interface SiteHeaderProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
}

export function SiteHeader({ activeView, onChangeView }: SiteHeaderProps) {
  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#313244] bg-[#181825] no-print">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-8 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onChangeView('calculator')}
          className="font-display text-sm sm:text-base font-semibold tracking-tight text-[#cdd6f4] whitespace-nowrap shrink-0 min-h-[44px] flex items-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f9e2af]"
        >
          YKS Program
        </button>

        <nav
          aria-label="Ana gezinme"
          className="flex items-center gap-3 sm:gap-7 text-xs sm:text-sm font-medium"
        >
          <button
            type="button"
            onClick={() => onChangeView('calculator')}
            aria-current={activeView === 'calculator' ? 'page' : undefined}
            className={`min-h-[44px] px-1 inline-flex items-center border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f9e2af] ${
              activeView === 'calculator'
                ? 'border-[#f9e2af] text-[#cdd6f4]'
                : 'border-transparent text-[#a6adc8] hover:text-[#cdd6f4]'
            }`}
          >
            Hesaplayıcı
          </button>
          <Link
            href="/planim"
            className="min-h-[44px] px-1 inline-flex items-center border-b-2 border-transparent text-[#a6adc8] hover:text-[#f9e2af] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f9e2af]"
          >
            Planım
          </Link>
          <button
            type="button"
            onClick={() => onChangeView('evidence')}
            aria-current={activeView === 'evidence' ? 'page' : undefined}
            className={`min-h-[44px] px-1 inline-flex items-center border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f9e2af] ${
              activeView === 'evidence'
                ? 'border-[#f9e2af] text-[#cdd6f4]'
                : 'border-transparent text-[#a6adc8] hover:text-[#cdd6f4]'
            }`}
          >
            Kanıtlar
          </button>
        </nav>

        <button
          type="button"
          onClick={handlePrint}
          className="hidden sm:inline-flex min-h-[44px] items-center gap-2 px-3 text-sm font-medium text-[#cdd6f4] hover:text-[#f9e2af] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f9e2af]"
          aria-label="Programı yazdır"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Yazdır
        </button>
      </div>
    </header>
  );
}
