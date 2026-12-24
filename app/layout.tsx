import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'YKS Program Hesaplayıcısı — Kanıta Dayalı Çalışma ve Puan Modeli',
  description:
    'everycalculators.com SAT aracının güvenilirlik analizi ve bilişsel psikoloji araştırmalarıyla iyileştirilmiş, YKS (TYT-AYT-YDT) için sade ve şeffaf çalışma programı hesaplayıcısı.',
  openGraph: {
    title: 'YKS Program Hesaplayıcısı — Kanıta Dayalı Çalışma ve Puan Modeli',
    description:
      'ÖSYM ağırlıkları, aralıklı tekrar (Cepeda 2008), test etkisi (Roediger & Karpicke 2006) ve azalan verim (Plant & Ericsson 2005) modelleriyle YKS çalışma planı.',
    type: 'website',
    locale: 'tr_TR',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'YKS Program Hesaplayıcısı',
    description:
      'YKS için akademik kanıtlara dayalı, sade ve şeffaf çalışma programı ve puan optimizasyon aracı.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="tr"
      className={`${plusJakarta.variable} ${ibmPlexMono.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased bg-[#fafafa] text-[#111827] selection:bg-[#1e3a5f]/15 selection:text-[#111827]">
        {children}
      </body>
    </html>
  );
}
