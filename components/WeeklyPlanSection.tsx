'use client';

import { motion, useReducedMotion } from 'motion/react';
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

function formatDuration(minutes: number): string {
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

const WEEK_AREA_HEIGHT_PX = 320;

export function WeeklyPlanSection({ input, report }: WeeklyPlanSectionProps) {
  const prefersReduced = useReducedMotion();
  const methodMeta = STUDY_METHODS[input.studyMethod as StudyMethod];

  const maxDayMinutes = Math.max(
    60,
    ...report.weeklyPlan.map((d) => (d.isRestDay ? 0 : d.totalMinutes))
  );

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

  const totalWeeklyRawMinutes = report.weeklyPlan.reduce((s, d) => s + d.totalMinutes, 0);

  return (
    <section
      id="haftalik-plan"
      className="mx-auto max-w-6xl scroll-mt-20 border-t border-[#313244] px-4 py-12 sm:px-6 lg:px-8 print-surface"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#cdd6f4] print-surface text-balance">
            Haftalık çalışma planı
          </h2>
          {/* Study-method split shown ONCE here instead of inside every block */}
          <p className="mt-2 text-sm leading-relaxed text-[#a6adc8] print-muted">
            {methodMeta.label}: her blokta %{Math.round(methodMeta.split.learning * 100)} konu, %
            {Math.round(methodMeta.split.activeTest * 100)} test çözümü, %
            {Math.round(methodMeta.split.interleaved * 100)} karma soru ve %
            {Math.round(methodMeta.split.spacedReview * 100)} eski konu tekrarı.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex min-h-[44px] items-center gap-2 border-b border-[#45475a] px-3 text-sm font-medium text-[#cdd6f4] hover:border-[#f9e2af] hover:text-[#f9e2af] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            CSV indir
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex min-h-[44px] items-center gap-2 border-b border-[#45475a] px-3 text-sm font-medium text-[#cdd6f4] hover:border-[#f9e2af] hover:text-[#f9e2af] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
          >
            <FileJson className="h-4 w-4" aria-hidden="true" />
            JSON indir
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center gap-2 border-b border-[#45475a] px-3 text-sm font-medium text-[#cdd6f4] hover:border-[#f9e2af] hover:text-[#f9e2af] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Yazdır
          </button>
        </div>
      </div>

      {/* 7-column proportional week on desktop, swipeable days on mobile */}
      <div className="mt-8">
        <div
          className="no-scrollbar flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory lg:grid lg:grid-cols-7 lg:gap-3 lg:overflow-visible print-week-grid"
          aria-label="Yedi günlük haftalık ders dağılımı"
        >
          {report.weeklyPlan.map((day) => (
            <article
              key={day.dayIndex}
              className="print-break-inside-avoid flex w-[76vw] max-w-[260px] shrink-0 snap-start flex-col lg:w-auto lg:max-w-none lg:shrink"
            >
              <div className="flex items-baseline justify-between gap-2 border-b border-[#45475a] pb-2 print-surface">
                <h3 className="font-display text-sm font-semibold text-[#cdd6f4] print-surface">
                  {day.dayName}
                </h3>
                <span className="text-xs tabular-nums text-[#a6adc8] print-muted whitespace-nowrap">
                  {day.isRestDay ? 'Dinlenme' : formatDuration(day.totalMinutes)}
                </span>
              </div>

              {day.isRestDay ? (
                <div
                  className="mt-3 flex items-start border-t border-dashed border-[#313244] pt-4 text-xs leading-relaxed text-[#a6adc8] print-muted"
                  style={{ minHeight: `${WEEK_AREA_HEIGHT_PX}px` }}
                >
                  Dinlenme ve toparlanma günü. Ağır ders bloğu planlanmadı.
                </div>
              ) : (
                <div
                  className="mt-3 flex flex-col gap-1.5"
                  style={{ height: `${WEEK_AREA_HEIGHT_PX}px` }}
                >
                  {day.blocks.map((block, idx) => {
                    const proportion = Math.max(0.08, block.minutes / maxDayMinutes);
                    const isHighLoad = block.cognitiveLoad === 'high';
                    const blockPercent = proportion * 100;

                    return (
                      <motion.div
                        key={`${day.dayIndex}-${block.subjectKey}-${idx}`}
                        layout
                        initial={prefersReduced ? false : { scaleY: 0.72, scaleX: 1.06, opacity: 0.85 }}
                        animate={{ scaleY: 1, scaleX: 1, opacity: 1 }}
                        transition={
                          prefersReduced
                            ? { duration: 0 }
                            : {
                                layout: { type: 'spring', stiffness: 320, damping: 22 },
                                scaleY: { type: 'spring', stiffness: 340, damping: 16 },
                                scaleX: { type: 'spring', stiffness: 380, damping: 20 },
                                opacity: { duration: 0.16 },
                              }
                        }
                        style={{
                          height: `calc(${blockPercent.toFixed(2)}% - 4px)`,
                          minHeight: '44px',
                          transformOrigin: 'bottom center',
                        }}
                        className={`print-block flex flex-col justify-between overflow-hidden rounded-sm px-2.5 py-2 ${
                          isHighLoad
                            ? 'bg-[#313244] border border-[#45475a]'
                            : 'bg-[#181825] border border-[#313244]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <span className="text-xs font-semibold leading-tight text-[#cdd6f4] print-surface truncate">
                            {block.label}
                          </span>
                          <span className="text-[11px] font-medium tabular-nums text-[#f9e2af] print-muted whitespace-nowrap shrink-0">
                            {block.minutes} dk
                          </span>
                        </div>
                        {block.minutes >= 80 && (
                          <span className="text-[11px] leading-tight text-[#a6adc8] print-muted truncate">
                            {block.breakHint}
                          </span>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </article>
          ))}
        </div>
        <p className="mt-2 text-xs text-[#a6adc8] lg:hidden no-print">
          Diğer günleri görmek için yana kaydırın.
        </p>
      </div>

      {/* Exact subject totals matching the calendar minute-for-minute */}
      <div className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2">
          <h3 className="font-display text-lg font-semibold text-[#cdd6f4] print-surface">
            Ders bazlı haftalık toplamlar
          </h3>
          <span className="text-xs tabular-nums text-[#a6adc8] print-muted">
            Takvim toplamı: {formatDuration(totalWeeklyRawMinutes)}
          </span>
        </div>

        <div className="overflow-x-auto border-t border-[#45475a]">
          <table className="w-full min-w-[540px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#313244] text-left text-xs font-medium text-[#a6adc8] print-muted">
                <th className="py-2.5 pr-3 font-medium">Ders</th>
                <th className="py-2.5 px-2 text-right font-medium">Mevcut net</th>
                <th className="py-2.5 px-2 text-right font-medium">Tahmini / Hedef</th>
                <th className="py-2.5 px-2 text-right font-medium">Toplam ihtiyaç</th>
                <th className="py-2.5 pl-3 text-right font-medium">Haftalık plan</th>
              </tr>
            </thead>
            <tbody>
              {report.priorities.map((p) => (
                <tr
                  key={p.key}
                  className="border-b border-[#313244] last:border-b-0 print-surface"
                >
                  <td className="py-3 pr-3">
                    <div className="font-medium text-[#cdd6f4] print-surface">{p.label}</div>
                    {p.cappedAtCeiling && (
                      <div className="mt-0.5 text-xs text-[#f38ba8]">
                        Tam puan tahmini belirsiz; hesap {p.effectiveTargetNet}/{p.maxQuestions} ile sınırlandı
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-2 text-right tabular-nums text-[#a6adc8] print-muted">
                    {p.currentNet.toFixed(1).replace('.', ',')}
                  </td>
                  <td className="py-3 px-2 text-right tabular-nums text-[#cdd6f4] print-surface">
                    <span className="font-semibold">
                      {p.projectedNet.toFixed(1).replace('.', ',')}
                    </span>
                    <span className="text-[#a6adc8] print-muted">
                      {' '}
                      / {p.targetNet.toFixed(1).replace('.', ',')}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-right tabular-nums text-[#a6adc8] print-muted whitespace-nowrap">
                    {p.estimatedEffectiveHoursNeeded > 0
                      ? `${Math.round(p.hoursNeededLow)}–${Math.round(p.hoursNeededHigh)} sa`
                      : '0 sa'}
                  </td>
                  <td className="py-3 pl-3 text-right tabular-nums whitespace-nowrap">
                    <span className="font-semibold text-[#f9e2af] print-surface">
                      {formatDuration(p.weeklyRawMinutes)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Plain-Turkish practical study note */}
      <div className="mt-6 space-y-2 border-t border-[#313244] pt-4 text-xs leading-relaxed text-[#a6adc8] print-muted">
        <p>
          <span className="font-medium text-[#cdd6f4] print-surface">Mola önerisi:</span>{' '}
          {report.breakPolicy.summary}
        </p>
        <p>
          <span className="font-medium text-[#cdd6f4] print-surface">Başlama kuralı:</span>{' '}
          Belirli bir saat seçip telefonu uzaklaştırarak ilk bloğa başlayın.
        </p>
        {input.track === 'DIL' && (
          <p>
            <span className="font-medium text-[#cdd6f4] print-surface">YDT notu:</span>{' '}
            Kelime tekrarlarında farklı konuları karıştırmak yerine bloklu tekrar daha etkilidir.
          </p>
        )}
      </div>
    </section>
  );
}
