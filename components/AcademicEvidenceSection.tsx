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
                0–4s: ×0,92 · 4–6s: ×0,72 · 6–8s: ×0,48 · 8s+: ×0,22
              </dd>
            </div>
            <div>
              <dt className="font-medium text-[#111827]">4. Dinamik Tekrar Aralığı (Cepeda 2008)</dt>
              <dd className="mt-1 font-mono text-[#374151]">
                Oran = clamp(0,42 − 0,135 × log₁₀(Gün), 0,06, 0,35) · ISI = Gün × Oran
              </dd>
            </div>
            <div>
              <dt className="font-medium text-[#111827]">5. Nesnel Süre ve Zorluk Modeli (Çift Kesinti Yok)</dt>
              <dd className="mt-1 font-mono text-[#374151]">
                Net Süre = Odak × Uyku × Yöntem (0,65–1,00) × (0,94 dinlenme yoksa) × (1 − Sapma) · Zorluk(r) = 0,60 + 1,20·r²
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
              <strong className="font-medium text-[#111827]">Literatür vs. kalibrasyon ayrımı:</strong>{' '}
              Aralıklı tekrar (Cepeda), aktif geri çağırma (Roediger), pasif/karma oranları (Dunlosky) ve uyku etkisi (Rasch &amp; Born) doğrudan hakemli bulgulara dayanır. Ders başına saat katsayıları ise tipik YKS verisi için kalibre edilmiş şeffaf varsayımlardır.
            </li>
            <li>
              <strong className="font-medium text-[#111827]">Belirsizlik ve duyarlılık bandı:</strong>{' '}
              ÖSYM yıllık standart sapma farkı için ±11–14 puanlık bant; bireysel öğrenme hızı farkları için ayrıca ±%20 hız duyarlılık aralığı gösterilir.
            </li>
            <li>
              <strong className="font-medium text-[#111827]">Deneme çözümü kayıp sayılmaz:</strong>{' '}
              Zamanlı denemeler ve hata analizi toplam bütçeden silinmek yerine aktif test payının içinde sayılır.
            </li>
          </ul>
        </div>
      </div>

      {/* Honest mistakes log */}
      <div className="mt-6 rounded-lg border border-[#e4e7ec] bg-white p-5">
        <h3 className="text-sm font-semibold text-[#111827]">
          Kabul Edilen Hatalar ve Uygulanan Düzeltmeler
        </h3>
        <ul className="mt-3 grid grid-cols-1 gap-2.5 text-xs leading-relaxed text-[#4b5563] sm:grid-cols-2">
          <li>
            <strong className="font-medium text-[#111827]">1. Aşırı iyimser bonus saat hatası:</strong>{' '}
            İlk sürümdeki ×1,24 çarpanı gerçekte var olmayan çalışma saati üretiyordu; ×1,00 referansına çekildi.
          </li>
          <li>
            <strong className="font-medium text-[#111827]">2. Aşırı kötümser çift kesinti hatası:</strong>{' '}
            İkinci sürüm denemeleri sıfır verimli kayıp sayıp (%20) zorluk katsayısıyla üst üste çarpıyordu; çift kesinti kaldırıldı.
          </li>
          <li>
            <strong className="font-medium text-[#111827]">3. Genelleştirilmiş karma çalışma hatası:</strong>{' '}
            Brunmair &amp; Richter (2019), karma çalışmanın matematikte yararlı (g=0,34) ama kelime ezberinde olumsuz (g=−0,39) olduğunu gösteriyor; YDT uyarısı eklendi.
          </li>
          <li>
            <strong className="font-medium text-[#111827]">4. Elle sayı yazma hatası:</strong>{' '}
            Diploma notu ve net kutuları her tuşta sınırlandığı için 85 gibi değerler yazılamıyordu; tüm alanlar virgül destekli gecikmeli doğrulamaya taşındı.
          </li>
        </ul>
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
