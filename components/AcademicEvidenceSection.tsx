'use client';

import { ACADEMIC_CITATIONS, SITE_CRITIQUE_ROWS } from '@/lib/yks-data';

export function AcademicEvidenceSection() {
  return (
    <section
      id="akademik-temel"
      className="mx-auto max-w-6xl scroll-mt-20 border-t border-[#e4e7ec] px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="max-w-3xl">
        <h2 className="text-2xl font-semibold tracking-tight text-[#111827] text-balance">
          Güvenilirlik Analizi ve Akademik Kanıtlar
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">
          Referans verilen{' '}
          <span className="font-mono text-xs text-[#111827] break-all">
            everycalculators.com/program-calculator-for-sat.html
          </span>{' '}
          sayfası hem teknik şeffaflık hem de sınav ve bilişsel psikoloji uyumu açısından
          doğrudan kopyalanmaya uygun değildir. Aşağıda tespit edilen eksiklikler, YKS
          karşılıkları ve uygulanan her düzeltmenin hakemli akademik dayanağı şeffaf
          biçimde listelenmiştir.
        </p>
      </div>

      {/* Critique comparison table */}
      <div className="mt-6 overflow-x-auto rounded-lg border border-[#e4e7ec] bg-white">
        <table className="w-full min-w-[700px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#e4e7ec] bg-[#f8f9fb] text-left text-xs font-medium text-[#4b5563]">
              <th className="px-4 py-3 font-medium">Boyut</th>
              <th className="px-4 py-3 font-medium">Referans Sitedeki Eksiklik / Risk</th>
              <th className="px-4 py-3 font-medium">YKS Sürümünde Uygulanan Düzeltme</th>
              <th className="px-4 py-3 font-medium">Dayanak</th>
            </tr>
          </thead>
          <tbody>
            {SITE_CRITIQUE_ROWS.map((row) => (
              <tr key={row.area} className="border-b border-[#e4e7ec] last:border-b-0 align-top">
                <td className="px-4 py-3 font-medium text-[#111827] whitespace-nowrap">
                  {row.area}
                </td>
                <td className="px-4 py-3 text-xs leading-relaxed text-[#4b5563]">
                  {row.originalIssue}
                </td>
                <td className="px-4 py-3 text-xs leading-relaxed text-[#111827]">
                  {row.yksFix}
                </td>
                <td className="px-4 py-3 text-xs leading-relaxed text-[#1e3a5f]">
                  {row.citation}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Transparent mathematical model */}
      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-[#e4e7ec] bg-white p-5">
          <h3 className="text-sm font-semibold text-[#111827]">
            Açık Matematiksel Formüller
          </h3>
          <dl className="mt-4 space-y-3 text-xs leading-relaxed">
            <div>
              <dt className="font-medium text-[#111827]">1. ÖSYM Net ve OBP Hesabı</dt>
              <dd className="mt-1 font-mono text-[#374151]">
                Net = D − Y/4 · OBP = Diploma × 5 (250–500) · Katkı = OBP × 0,12 (kırık: 0,06)
              </dd>
            </div>
            <div>
              <dt className="font-medium text-[#111827]">2. Oturum Ağırlıkları (Tahmini Puan)</dt>
              <dd className="mt-1 font-mono text-[#374151]">
                Ham = 100 + 400 × (0,40·TYT + 0,60·AYT/YDT) · Yerleştirme = Ham + OBP Katkı ± Belirsizlik
              </dd>
            </div>
            <div>
              <dt className="font-medium text-[#111827]">3. Azalan Verimli Günlük Etkin Saat</dt>
              <dd className="mt-1 font-mono text-[#374151]">
                0–3,0s: ×0,90 · 3,0–4,5s: ×0,55 · 4,5–6,5s: ×0,25 · 6,5s+: ×0,08
              </dd>
            </div>
            <div>
              <dt className="font-medium text-[#111827]">4. Dinamik Tekrar Aralığı (Cepeda 2008)</dt>
              <dd className="mt-1 font-mono text-[#374151]">
                Oran = clamp(0,42 − 0,135 × log₁₀(Gün), 0,06, 0,35) · ISI = Gün × Oran
              </dd>
            </div>
            <div>
              <dt className="font-medium text-[#111827]">5. Katı Kesinti Zinciri (Buehler 1994)</dt>
              <dd className="mt-1 font-mono text-[#374151]">
                Net Süre = Odak × Uyku × Yöntem (maks. 1,00) × (0,88 dinlenme yoksa) × (1 − Fire) × 0,80 (deneme payı)
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-lg border border-[#e4e7ec] bg-white p-5">
          <h3 className="text-sm font-semibold text-[#111827]">
            Sınırlılıklar ve Dürüstlük Notu
          </h3>
          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#4b5563]">
            <li>
              <strong className="font-medium text-[#111827]">Yıllık standart sapma farkı:</strong>{' '}
              ÖSYM gerçek puanları her yıl aday dağılımının ortalama ve standart sapmasıyla
              hesaplar; bu nedenle araç tek kesin puan yerine ±11–14 puanlık belirsizlik
              bandı gösterir.
            </li>
            <li>
              <strong className="font-medium text-[#111827]">Bireysel başlangıç farkı:</strong>{' '}
              Ders başına tahmini saat katsayıları tipik lise/mezun adayı ortalamasıdır;
              temel bilgi düzeyi, okul/kurs desteği ve odak kalitesi gerçek hızı değiştirir.
            </li>
            <li>
              <strong className="font-medium text-[#111827]">Veri gizliliği:</strong>{' '}
              Hiçbir sunucuya veri gönderilmez; girdiğiniz net ve program bilgileri yalnızca
              tarayıcınızın yerel belleğinde (<span className="font-mono">localStorage</span>)
              saklanır.
            </li>
          </ul>
        </div>
      </div>

      {/* Verified citations list */}
      <div className="mt-10">
        <h3 className="text-sm font-semibold text-[#111827]">
          Doğrulanmış Akademik Kaynakça ({ACADEMIC_CITATIONS.length} çalışma)
        </h3>
        <ol className="mt-4 divide-y divide-[#e4e7ec] border-t border-b border-[#e4e7ec]">
          {ACADEMIC_CITATIONS.map((cite, index) => (
            <li key={cite.id} className="py-3.5 text-xs leading-relaxed">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                <p className="text-[#111827]">
                  <span className="mr-2 font-mono text-[#6b7280] tabular-nums">
                    [{index + 1}]
                  </span>
                  <span className="font-medium">{cite.authors}</span> ({cite.year}).{' '}
                  <span className="italic">{cite.title}</span>{' '}
                  <span className="text-[#4b5563]">{cite.journal}</span>
                </p>
              </div>
              <p className="mt-1 pl-0 sm:pl-7 text-[#4b5563]">
                {cite.keyFinding}{' '}
                <span className="text-[#1e3a5f]">Uygulama yeri: {cite.roleInCalculator}</span>
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
