import type { Metadata } from 'next';
import { Bricolage_Grotesque, Schibsted_Grotesk } from 'next/font/google';
import './globals.css';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin', 'latin-ext'],
  weight: ['500', '600', '700'],
  variable: '--font-bricolage',
  display: 'swap',
});

const schibsted = Schibsted_Grotesk({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-schibsted',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'YKS Program Hesaplayıcısı',
  description:
    'Puanını veya TYT/AYT netini gir; tahmini puan aralığını, hedefe kalan mesafeyi ve dengeli haftalık çalışma programını hemen gör.',
  openGraph: {
    title: 'YKS Program Hesaplayıcısı',
    description:
      'ÖSYM kuralları ve güncel sıralama verileriyle YKS için sade çalışma programı ve puan hesaplayıcısı.',
    type: 'website',
    locale: 'tr_TR',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'YKS Program Hesaplayıcısı',
    description:
      'YKS için sade, hızlı ve şeffaf haftalık çalışma programı ve puan hesaplayıcısı.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="tr"
      className={`${bricolage.variable} ${schibsted.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased bg-[#1e1e2e] text-[#cdd6f4] selection:bg-[#f9e2af]/25 selection:text-[#cdd6f4]">
        {children}
      </body>
    </html>
  );
}
