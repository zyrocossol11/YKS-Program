'use client';

import { ChevronDown } from 'lucide-react';
import {
  ACADEMIC_CITATIONS,
  MODEL_ASSUMPTIONS_LIST,
  type AuditStatus,
} from '@/lib/yks-data';

const AUDIT_LABELS: Record<AuditStatus, { label: string; colorClass: string }> = {
  supported: {
    label: 'Doğrudan uyumlu',
    colorClass: 'text-[#a6e3a1]',
  },
  partial: {
    label: 'Kapsam sınırlı',
    colorClass: 'text-[#f9e2af]',
  },
  assumption_needed: {
    label: 'Katsayı varsayım',
    colorClass: 'text-[#a6adc8]',
  },
};

export function AcademicEvidenceSection() {
  return (
    <section
      id="kanitlar"
      aria-label="Formüller, sınırlılıklar ve akademik kaynaklar"
      className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 print-surface"
    >
      <header className="max-w-2xl pb-6 border-b border-[#313244]">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#cdd6f4] print-surface text-balance">
          Kanıtlar ve varsayımlar
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#a6adc8] print-muted">
          Hesaplamada kullanılan saat ve verim katsayıları evrensel YKS ölçümleri değil,
          açıkça belirtilmiş başlangıç varsayımlarıdır. İsterseniz formülleri, sınırlılıkları
          ve kaynak denetimini aşağıdan açıp inceleyebilirsiniz.
        </p>
      </header>

      <div className="divide-y divide-[#313244] border-b border-[#313244]">
        {/* 1. Formulas (collapsed by default) */}
        <details className="group py-1">
          <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 py-2 text-base font-medium text-[#cdd6f4] print-surface focus-visible:outline-2 focus-visible:outline-[#f9e2af]">
            <span className="font-display">Kullanılan formüller</span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-[#a6adc8] transition-transform duration-200 group-open:rotate-180 no-print"
              aria-hidden="true"
            />
          </summary>
          <div className="pb-5 pt-2 text-sm leading-relaxed text-[#a6adc8] space-y-4">
            <div>
              <h2 className="font-medium text-[#cdd6f4]">1. Net ve diploma katkısı</h2>
              <p className="mt-1 tabular-nums">
                Net = Doğru − Yanlış / 4. Diploma notu (50–100) önce 5 ile çarpılır; normalde
                0,12 ile (30–60 puan), geçen yıl yerleşenlerde 0,06 ile (15–30 puan) eklenir.
              </p>
            </div>
            <div>
              <h2 className="font-medium text-[#cdd6f4]">2. Ders bazlı üstel net artış eğrisi</h2>
              <p className="mt-1 tabular-nums">
                süre(n₀ → n₁) = τ × ln((C − n₀) / (C − n₁)). Burada C dersin soru sayısıdır;
                varsayılan hız katsayısı τ = k × C / 2 olarak alınır (varsayım). Tersi:
                n₁ = C − (C − n₀) × exp(−süre / τ).
              </p>
              <p className="mt-1">
                Haftalık saatler her adımda 1 saatlik puan getirisi en yüksek derse atanır:
                (1 net puanı) × (C − n) / τ.
              </p>
            </div>
            <div>
              <h2 className="font-medium text-[#cdd6f4]">3. Günlük verimli saat ve tekrar aralığı</h2>
              <p className="mt-1 tabular-nums">
                0–4 saat arası ×0,92; 4–6 saat arası ×0,72; 6–8 saat arası ×0,48; 8 saat
                üzeri ×0,22 (tümü varsayım). İlk tekrar aralığı kalan gün sayısına göre
                oran = clamp(0,42 − 0,135 × log₁₀(Gün), 0,06, 0,35) formülüyle yaklaşık
                olarak bulunur.
              </p>
            </div>
          </div>
        </details>

        {/* 2. Limitations (collapsed by default) */}
        <details className="group py-1">
          <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 py-2 text-base font-medium text-[#cdd6f4] print-surface focus-visible:outline-2 focus-visible:outline-[#f9e2af]">
            <span className="font-display">Sınırlılıklar ve dürüstlük notu</span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-[#a6adc8] transition-transform duration-200 group-open:rotate-180 no-print"
              aria-hidden="true"
            />
          </summary>
          <ul className="pb-5 pt-2 space-y-3 text-sm leading-relaxed text-[#a6adc8]">
            <li>
              <strong className="font-medium text-[#cdd6f4]">Saat katsayıları varsayımdır:</strong>{' '}
              Akademik literatürde YKS’ye özel ölçülmüş evrensel bir saat-net katsayısı yoktur.
              Varsayılan hız katsayısı (τ) ve ±%20 belirsizlik bandı bu nedenle varsayım olarak
              kullanılır; kendi deneme sonuçlarınızla güncelleyebilirsiniz.
            </li>
            <li>
              <strong className="font-medium text-[#cdd6f4]">Tam puan sınırı:</strong>{' '}
              Üstel eğride bir dersteki tüm soruları hatasız yapmak matematiksel olarak sonsuz
              süre ister. Bu yüzden tam puan güvenilir tahmin edilemez; hesaplama her ders için
              C − 1 net ile sınırlandırılır.
            </li>
            <li>
              <strong className="font-medium text-[#cdd6f4]">Yıllık sınav zorluğu:</strong>{' '}
              ÖSYM puan ve sıralamaları her yıl adayların ortalamasına ve standart sapmasına
              göre yeniden hesaplanır. Kesin tercih kararları için her zaman resmi ÖSYM ve YÖK
              Atlas kılavuzları esas alınmalıdır.
            </li>
          </ul>
        </details>

        {/* 3. Uncited assumptions table (collapsed by default) */}
        <details className="group py-1">
          <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 py-2 text-base font-medium text-[#cdd6f4] print-surface focus-visible:outline-2 focus-visible:outline-[#f9e2af]">
            <span className="font-display">Varsayım sayılan sabitler</span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-[#a6adc8] transition-transform duration-200 group-open:rotate-180 no-print"
              aria-hidden="true"
            />
          </summary>
          <div className="overflow-x-auto pb-5 pt-2">
            <table className="w-full min-w-[520px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#313244] text-left text-xs font-medium text-[#a6adc8]">
                  <th className="py-2 pr-3 font-medium">Parametre</th>
                  <th className="py-2 px-3 font-medium">Değer</th>
                  <th className="py-2 pl-3 font-medium">Açıklama</th>
                </tr>
              </thead>
              <tbody>
                {MODEL_ASSUMPTIONS_LIST.map((item) => (
                  <tr
                    key={item.parameter}
                    className="border-b border-[#313244] last:border-b-0 align-top"
                  >
                    <td className="py-2.5 pr-3 font-medium text-[#cdd6f4]">
                      {item.parameter}
                    </td>
                    <td className="py-2.5 px-3 tabular-nums text-[#f9e2af] whitespace-nowrap">
                      {item.value}
                    </td>
                    <td className="py-2.5 pl-3 text-xs leading-relaxed text-[#a6adc8]">
                      {item.reason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>

        {/* 4. Academic references (collapsed by default) */}
        <details className="group py-1">
          <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 py-2 text-base font-medium text-[#cdd6f4] print-surface focus-visible:outline-2 focus-visible:outline-[#f9e2af]">
            <span className="font-display">
              Akademik kaynakça ({ACADEMIC_CITATIONS.length} çalışma)
            </span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-[#a6adc8] transition-transform duration-200 group-open:rotate-180 no-print"
              aria-hidden="true"
            />
          </summary>
          <ol className="pb-5 pt-2 divide-y divide-[#313244]">
            {ACADEMIC_CITATIONS.map((cite, index) => {
              const status = AUDIT_LABELS[cite.auditStatus];
              return (
                <li key={cite.id} className="py-3 text-sm leading-relaxed">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                    <p className="text-[#cdd6f4]">
                      <span className="mr-2 tabular-nums text-[#a6adc8]">[{index + 1}]</span>
                      <span className="font-medium">{cite.authors}</span> ({cite.year}).{' '}
                      <span className="italic">{cite.title}</span>{' '}
                      <span className="text-[#a6adc8]">{cite.journal}</span>
                    </p>
                    <span
                      className={`shrink-0 text-xs font-medium whitespace-nowrap ${status.colorClass}`}
                    >
                      {status.label}
                    </span>
                  </div>
                  <p className="mt-1 sm:pl-7 text-xs text-[#a6adc8]">{cite.keyFinding}</p>
                  <p className="mt-0.5 sm:pl-7 text-xs text-[#a6adc8]">{cite.auditNote}</p>
                </li>
              );
            })}
          </ol>
        </details>
      </div>
    </section>
  );
}
