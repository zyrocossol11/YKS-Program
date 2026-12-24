'use client';

import { Calendar, RefreshCw } from 'lucide-react';
import {
  PLANNER_SUBJECT_ROWS,
  YDT_DISTRIBUTION_NOTICE,
  getTopicsForSubject,
} from '@/lib/yks-topics';
import { exportPlanToICS, triggerFileDownload } from '@/lib/planner-storage';
import type { PlannerState, PlannerWeekPlan } from '@/lib/planner-types';

interface PlannerWeekViewProps {
  state: PlannerState;
  plan: PlannerWeekPlan;
  onRegenerate: () => void;
  onSkipWeek: () => void;
}

function formatMinutesTr(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} dk`;
  if (m === 0) return `${h} sa`;
  return `${h} sa ${m} dk`;
}

export function PlannerWeekView({
  state,
  plan,
  onRegenerate,
  onSkipWeek,
}: PlannerWeekViewProps) {
  const maxDayMinutes = Math.max(
    60,
    ...plan.days.filter((d) => !d.isRestDay).map((d) => d.maxMinutes)
  );
  const totalCalendarMinutes = plan.days.reduce((s, d) => s + d.totalMinutes, 0);

  const handleExportICS = () => {
    const ics = exportPlanToICS(plan);
    triggerFileDownload(ics, `yks-planim-${plan.weekStartDate}.ics`, 'text/calendar;charset=utf-8');
  };

  const ydtTopics = state.profile.track === 'DIL' ? getTopicsForSubject('ydt') : [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-[#313244] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#cdd6f4]">
            Haftalık plan
          </h1>
          <p className="mt-1 text-sm tabular-nums text-[#a6adc8]">
            {plan.weekStartDate} haftası, toplam {formatMinutesTr(totalCalendarMinutes)} ham /{' '}
            {plan.weeklyEffectiveHours.toFixed(1).replace('.', ',')} etkin saat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={handleExportICS}
            className="inline-flex min-h-[44px] items-center gap-2 border-b border-[#45475a] px-1 text-sm font-medium text-[#cdd6f4] hover:border-[#f9e2af] hover:text-[#f9e2af] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
          >
            <Calendar className="h-4 w-4" aria-hidden="true" />
            .ics indir
          </button>
          <button
            type="button"
            onClick={onRegenerate}
            className="inline-flex min-h-[44px] items-center gap-2 border-b border-[#45475a] px-1 text-sm font-medium text-[#cdd6f4] hover:border-[#f9e2af] hover:text-[#f9e2af] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Yenile
          </button>
          <button
            type="button"
            onClick={onSkipWeek}
            className="min-h-[44px] px-1 text-sm text-[#a6adc8] hover:text-[#f38ba8] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
          >
            Haftayı atla
          </button>
        </div>
      </div>

      {/* Honest weight / ceiling / reachability warnings */}
      {(plan.hasEqualWeightWarning || plan.hasYdtDefaultWarning || plan.hasCeilingCapWarning || !plan.isTargetReachable) && (
        <div className="space-y-1.5 border-l-2 border-[#f9e2af] pl-3 text-xs leading-relaxed text-[#a6adc8]">
          {!plan.isTargetReachable && (
            <p className="text-[#f38ba8]">
              Mevcut hedef kalan sürede yetişmiyor ({Math.round(plan.unreachableGapHours)} etkin saat açık). Tablodaki “Gerçekçi hedef” sütunu en yakın ulaşılabilir netleri gösterir.
            </p>
          )}
          {plan.hasEqualWeightWarning && (
            <p>
              Geçmiş ÖSYM konu soru ağırlıkları henüz girilmediği için TYT/AYT konuları eşit ağırlıklı sayılıyor.
            </p>
          )}
          {plan.hasYdtDefaultWarning && <p>{YDT_DISTRIBUTION_NOTICE}</p>}
          {plan.hasCeilingCapWarning && (
            <p>
              Tam puana eşit hedefler üstel modelde güvenilir tahmin edilemediği için C−1 net üzerinden sınırlandırıldı.
            </p>
          )}
        </div>
      )}

      {/* 7 columns desktop, swipeable days mobile */}
      <div
        aria-label="Yedi günlük haftalık ders dağılımı"
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 no-scrollbar lg:mx-0 lg:grid lg:grid-cols-7 lg:gap-3 lg:overflow-visible lg:px-0"
      >
        {plan.days.map((day) => (
          <article
            key={day.date}
            className="w-[82vw] max-w-[290px] shrink-0 snap-start border-t border-[#45475a] pt-3 lg:w-auto lg:max-w-none lg:shrink"
          >
            <header className="flex items-baseline justify-between gap-1.5 pb-2 border-b border-[#313244]">
              <h2 className="font-display text-sm font-semibold text-[#cdd6f4] whitespace-nowrap">
                {day.dayName}
              </h2>
              <span className="text-[11px] tabular-nums text-[#a6adc8] whitespace-nowrap shrink-0">
                {day.isRestDay ? 'Dinlenme' : `${day.totalMinutes} dk`}
              </span>
            </header>

            {day.schoolNote && (
              <p className="mt-1.5 text-[11px] text-[#a6adc8] truncate" title={day.schoolNote}>
                {day.schoolNote}
              </p>
            )}

            {day.isRestDay ? (
              <p className="mt-3 text-xs leading-relaxed text-[#a6adc8]">
                Dinlenme günü korunur; telafi yükü buraya eklenmez.
              </p>
            ) : day.blocks.length === 0 ? (
              <p className="mt-3 text-xs text-[#a6adc8]">Boş süre yok.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {day.blocks.map((blk) => {
                  const pct = blk.minutes / maxDayMinutes;
                  const blockHeight = Math.max(58, Math.round(pct * 220));
                  const statusBar =
                    blk.status === 'done'
                      ? 'bg-[#a6e3a1]'
                      : blk.status === 'skipped'
                      ? 'bg-[#f38ba8]'
                      : blk.status === 'partial'
                      ? 'bg-[#f9e2af]'
                      : 'bg-[#45475a]';
                  return (
                    <div
                      key={blk.id}
                      style={{ minHeight: `${blockHeight}px` }}
                      className="flex flex-col justify-between bg-[#313244] p-2.5 text-left"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-1.5">
                          <span className="text-xs font-semibold text-[#cdd6f4] leading-tight">
                            {blk.subjectLabel}
                          </span>
                          <span className="shrink-0 text-[11px] tabular-nums text-[#f9e2af]">
                            {blk.minutes} dk
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-[#cdd6f4]/90 line-clamp-2">
                          {blk.topicName}
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#a6adc8] tabular-nums">
                          {blk.activity} · {blk.questionCount} soru
                        </p>
                      </div>
                      <div className="mt-2 pt-1.5 border-t border-[#45475a]/60">
                        <span className={`block h-[2px] w-full ${statusBar}`} aria-hidden="true" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </article>
        ))}
      </div>

      {/* Exact subject allocation table */}
      <section aria-label="Ders bazlı haftalık dağılım" className="pt-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#313244]">
          <h2 className="font-display text-lg font-semibold text-[#cdd6f4]">
            Ders bazlı dağılım ve net-artış hesabı
          </h2>
          <span className="text-xs tabular-nums text-[#a6adc8]">
            Takvim toplamı: {formatMinutesTr(totalCalendarMinutes)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#313244] text-xs text-[#a6adc8]">
                <th className="py-2.5 pr-3 font-medium">Ders (C)</th>
                <th className="py-2.5 px-3 text-right font-medium">Mevcut</th>
                <th className="py-2.5 px-3 text-right font-medium">Hedef</th>
                <th className="py-2.5 px-3 text-right font-medium">Gerçekçi</th>
                <th className="py-2.5 px-3 text-right font-medium">τ [Varsayım]</th>
                <th className="py-2.5 pl-3 text-right font-medium">Haftalık</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#313244]">
              {plan.subjectAllocations.map((alloc) => (
                <tr key={alloc.subjectKey}>
                  <td className="py-2.5 pr-3 text-[#cdd6f4]">
                    {alloc.label}{' '}
                    <span className="text-xs tabular-nums text-[#a6adc8]">({alloc.questionCount})</span>
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-[#a6adc8]">
                    {alloc.currentNet.toFixed(1).replace('.', ',')}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-[#cdd6f4]">
                    {alloc.targetNet.toFixed(1).replace('.', ',')}
                    {alloc.cappedAtCeiling ? ' (C−1)' : ''}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-[#a6e3a1]">
                    {(plan.closestRealisticNets[alloc.subjectKey] ?? alloc.projectedNet)
                      .toFixed(1)
                      .replace('.', ',')}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-[#a6adc8]">
                    {alloc.tau.toFixed(0)} sa
                  </td>
                  <td className="py-2.5 pl-3 text-right font-medium tabular-nums text-[#f9e2af]">
                    {formatMinutesTr(alloc.weeklyRawMinutes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* YDT question type tracking for DİL students */}
      {state.profile.track === 'DIL' && ydtTopics.length > 0 && (
        <section aria-label="YDT soru tipi takibi" className="pt-2">
          <div className="pb-3 border-b border-[#313244]">
            <h2 className="font-display text-lg font-semibold text-[#cdd6f4]">
              YDT soru tipi doğruluk ve süre takibi
            </h2>
            <p className="mt-0.5 text-xs text-[#a6adc8]">{YDT_DISTRIBUTION_NOTICE}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#313244] text-xs text-[#a6adc8]">
                  <th className="py-2.5 pr-3 font-medium">Soru tipi</th>
                  <th className="py-2.5 px-3 text-right font-medium">Varsayılan</th>
                  <th className="py-2.5 px-3 text-right font-medium">Doğruluk</th>
                  <th className="py-2.5 pl-3 text-right font-medium">Ort. süre/soru</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#313244]">
                {ydtTopics.map((t) => {
                  const prog = state.topicProgress[t.id];
                  const totalQ = (prog?.correct ?? 0) + (prog?.wrong ?? 0) + (prog?.blank ?? 0);
                  const acc = totalQ > 0 ? Math.round(((prog?.correct ?? 0) / totalQ) * 100) : null;
                  const avgSec =
                    totalQ > 0 && (prog?.totalMinutes ?? 0) > 0
                      ? Math.round(((prog.totalMinutes * 60) / totalQ))
                      : null;
                  return (
                    <tr key={t.id}>
                      <td className="py-2.5 pr-3 text-[#cdd6f4]">{t.name}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-[#a6adc8]">
                        {t.defaultExamWeight ?? '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-[#cdd6f4]">
                        {acc !== null ? `%${acc}` : 'Veri yok'}
                      </td>
                      <td className="py-2.5 pl-3 text-right tabular-nums text-[#a6adc8]">
                        {avgSec !== null ? `${avgSec} sn` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Compact reference to subjects count */}
      <p className="text-xs text-[#a6adc8]">
        Her dersin haftalık süresi tablodakiyle birebir eşittir ({PLANNER_SUBJECT_ROWS[plan.subjectAllocations[0]?.subjectKey ?? 'tyt_mat'].exam} dahil {plan.subjectAllocations.length} ders).
      </p>
    </div>
  );
}
