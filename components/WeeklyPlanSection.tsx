'use client';

import { Download, FileJson, Printer } from 'lucide-react';
import { STUDY_METHODS, type StudyMethod } from '@/lib/yks-data';
import {
  exportReportToJSON,
  exportScheduleToCSV,
  type SimulationInput,
  type SimulationReport,
} from '@/lib/yks-engine';

interface WeeklyPlanSectionProps {
  input: SimulationInput;
  report: SimulationReport;
}

function formatHours(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} dk`;
  if (m === 0) return `${h} sa`;
  return `${h} sa ${m} dk`;
}

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function WeeklyPlanSection({ input, report }: WeeklyPlanSectionProps) {
  const methodMeta = STUDY_METHODS[input.studyMethod as StudyMethod];

  const handleDownloadCsv = () => {
    const csv = exportScheduleToCSV(report);
    triggerDownload(
      `yks-haftalik-plan-${input.track.toLowerCase()}.csv`,
      `\uFEFF${csv}`,
      'text/csv;charset=utf-8;'
    );
  };

  const handleDownloadJson = () => {
    const json = exportReportToJSON(input, report);
    triggerDownload(
      `yks-program-rapor-${input.track.toLowerCase()}.json`,
      json,
      'application/json;charset=utf-8;'
    );
  };

  return (
    <section
      id="haftalik-plan"
      className="mx-auto max-w-6xl scroll-mt-20 border-t border-[#e4e7ec] px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#111827] text-balance">
            Haftalık Çalışma Programı
          </h2>
          <p className="mt-1 text-sm text-[#4b5563]">
            Yöntem: {methodMeta.label} · Dağılım: %{Math.round(methodMeta.split.learning * 100)}{' '}
            konu, %{Math.round(methodMeta.split.activeTest * 100)} aktif test, %
            {Math.round(methodMeta.split.interleaved * 100)} karma soru, %
            {Math.round(methodMeta.split.spacedReview * 100)} aralıklı tekrar
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#d1d5db] bg-white px-3 py-2 text-xs font-medium text-[#111827] hover:bg-[#f4f5f7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            CSV İndir
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#d1d5db] bg-white px-3 py-2 text-xs font-medium text-[#111827] hover:bg-[#f4f5f7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
            JSON İndir
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#d1d5db] bg-white px-3 py-2 text-xs font-medium text-[#111827] hover:bg-[#f4f5f7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Yazdır
          </button>
        </div>
      </div>

      {/* Subject priority strip */}
      <div className="mt-6 overflow-x-auto rounded-lg border border-[#e4e7ec] bg-white">
        <table className="w-full min-w-[680px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#e4e7ec] bg-[#f8f9fb] text-left text-xs font-medium text-[#4b5563]">
              <th className="px-4 py-2.5 font-medium">Öncelikli Ders</th>
              <th className="px-4 py-2.5 text-right font-medium">Mevcut → Tahmini / Hedef</th>
              <th className="px-4 py-2.5 text-right font-medium">1 Net ≈ Puan</th>
              <th className="px-4 py-2.5 text-right font-medium">Gereken Süre</th>
              <th className="px-4 py-2.5 text-right font-medium">Haftalık Pay</th>
            </tr>
          </thead>
          <tbody>
            {report.priorities.map((p) => (
              <tr key={p.key} className="border-b border-[#e4e7ec] last:border-b-0">
                <td className="px-4 py-2.5 font-medium text-[#111827]">
                  {p.label}
                  <span className="ml-2 text-xs font-normal text-[#6b7280]">
                    {p.cognitiveLoad === 'high' ? 'Yüksek bilişsel yük' : 'Orta yük'}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#374151]">
                  {p.currentNet.toFixed(1).replace('.', ',')} →{' '}
                  <strong className="text-[#111827]">
                    {p.projectedNet.toFixed(1).replace('.', ',')}
                  </strong>{' '}
                  <span className="text-xs text-[#6b7280]">
                    / {p.targetNet.toFixed(1).replace('.', ',')}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#374151]">
                  {p.marginalPointsPerNet.toFixed(2).replace('.', ',')} p
                </td>
                <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#374151]">
                  {p.estimatedEffectiveHoursNeeded.toFixed(1).replace('.', ',')} sa
                </td>
                <td className="px-4 py-2.5 text-right font-mono font-medium tabular-nums text-[#1e3a5f]">
                  {p.weeklyHoursAllocated.toFixed(1).replace('.', ',')} sa/hf
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 7-day plan */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {report.weeklyPlan.map((day) => (
          <article
            key={day.dayIndex}
            className="print-break-inside-avoid rounded-lg border border-[#e4e7ec] bg-white p-4 flex flex-col"
          >
            <div className="flex items-baseline justify-between border-b border-[#e4e7ec] pb-2">
              <h3 className="text-sm font-semibold text-[#111827]">{day.dayName}</h3>
              <span className="font-mono text-xs tabular-nums text-[#6b7280]">
                {day.isRestDay ? 'Dinlenme' : formatHours(day.totalMinutes)}
              </span>
            </div>

            {day.isRestDay ? (
              <p className="py-5 text-xs leading-relaxed text-[#6b7280]">
                Bilişsel toparlanma ve uyku dengesi günü. Hafif okuma veya eksik konu gözden
                geçirme dışında yoğun blok önerilmez.
              </p>
            ) : (
              <ul className="mt-3 space-y-3 flex-1">
                {day.blocks.map((block, idx) => (
                  <li
                    key={`${day.dayIndex}-${block.subjectKey}-${idx}`}
                    className="border-b border-dashed border-[#e4e7ec] pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium text-[#111827]">{block.label}</span>
                      <span className="font-mono text-xs tabular-nums text-[#1e3a5f] whitespace-nowrap">
                        {block.minutes} dk
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-[11px] leading-relaxed tabular-nums text-[#4b5563]">
                      Konu {block.breakdown.learningMinutes} · Test{' '}
                      {block.breakdown.activeTestMinutes} · Karma{' '}
                      {block.breakdown.interleavedMinutes} · Tekrar{' '}
                      {block.breakdown.spacedReviewMinutes}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6b7280]">{block.breakHint}</p>
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>

      <div className="mt-4 space-y-1.5 text-xs text-[#6b7280]">
        <p>
          <strong className="font-medium text-[#374151]">Mola kuralı (Albulescu et al., 2022):</strong>{' '}
          {report.breakPolicy.summary}
        </p>
        <p>
          <strong className="font-medium text-[#374151]">Başlama planı (Gollwitzer &amp; Sheeran, 2006; d=0,65):</strong>{' '}
          Planı uygulamayı kolaylaştırmak için bir tetikleyici yazın: <em>“Eğer saat 18:00 olursa, telefonu diğer odaya bırakıp ilk 50 dk {report.priorities[0]?.shortLabel ?? 'ders'} bloğuna başlayacağım.”</em>
        </p>
        {input.track === 'DIL' && (
          <p>
            <strong className="font-medium text-[#374151]">YDT notu (Brunmair &amp; Richter, 2019):</strong>{' '}
            Karma çalışma matematikte faydalıdır (g=0,34); ancak kelime ezberinde bloklu tekrar daha etkilidir (karma: g=−0,39).
          </p>
        )}
      </div>
    </section>
  );
}
