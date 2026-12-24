'use client';

import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { getTodayISO } from '@/lib/planner-engine';
import type { BlockStatus, PlannerBlock, PlannerDayPlan, PlannerWeekPlan } from '@/lib/planner-types';
import { NumericInput } from '../NumericInput';

interface TodayViewProps {
  plan: PlannerWeekPlan;
  onRecordBlock: (
    blockId: string,
    status: BlockStatus,
    outcome: { correct: number; wrong: number; blank: number; elapsedMinutes?: number }
  ) => void;
  onSkipWeek: () => void;
  onOpenWeek: () => void;
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function TodayView({ plan, onRecordBlock, onSkipWeek, onOpenWeek }: TodayViewProps) {
  const todayISO = getTodayISO();
  const todayPlan: PlannerDayPlan =
    plan.days.find((d) => d.date === todayISO) ??
    plan.days.find((d) => !d.isRestDay && d.blocks.length > 0) ??
    plan.days[0];

  const isExactToday = todayPlan.date === todayISO;

  // Focus timer state (client-side only, no unexpected audio)
  const [timerBlockId, setTimerBlockId] = useState<string | null>(
    todayPlan.blocks.find((b) => b.status === 'pending')?.id ?? todayPlan.blocks[0]?.id ?? null
  );
  const activeTimerBlock = todayPlan.blocks.find((b) => b.id === timerBlockId) ?? todayPlan.blocks[0] ?? null;
  const defaultDurationSec = (activeTimerBlock?.minutes ?? 45) * 60;
  const [secondsLeft, setSecondsLeft] = useState(defaultDurationSec);
  const [running, setRunning] = useState(false);

  // Per-block inline feedback form
  const [openFeedbackId, setOpenFeedbackId] = useState<string | null>(null);
  const [fbStatus, setFbStatus] = useState<BlockStatus>('done');
  const [fbCorrect, setFbCorrect] = useState(0);
  const [fbWrong, setFbWrong] = useState(0);
  const [fbBlank, setFbBlank] = useState(0);
  const [fbMinutes, setFbMinutes] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const selectTimerBlock = (blk: PlannerBlock) => {
    setRunning(false);
    setTimerBlockId(blk.id);
    setSecondsLeft(blk.minutes * 60);
  };

  const openFeedback = (blk: PlannerBlock) => {
    if (openFeedbackId === blk.id) {
      setOpenFeedbackId(null);
      return;
    }
    setOpenFeedbackId(blk.id);
    setFbStatus(blk.status === 'pending' ? 'done' : blk.status);
    setFbCorrect(blk.outcome?.correct ?? 0);
    setFbWrong(blk.outcome?.wrong ?? 0);
    setFbBlank(blk.outcome?.blank ?? 0);
    setFbMinutes(blk.outcome?.elapsedMinutes ?? blk.minutes);
  };

  const submitFeedback = (blk: PlannerBlock) => {
    onRecordBlock(blk.id, fbStatus, {
      correct: fbCorrect,
      wrong: fbWrong,
      blank: fbBlank,
      elapsedMinutes: fbStatus === 'skipped' ? 0 : fbMinutes,
    });
    setOpenFeedbackId(null);
  };

  const doneCount = todayPlan.blocks.filter((b) => b.status === 'done').length;

  return (
    <div className="space-y-8">
      {/* Top status summary */}
      <div className="border-b border-[#313244] pb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#cdd6f4]">
              {isExactToday ? `Bugün (${todayPlan.dayName})` : `${todayPlan.dayName} (Plan başlangıcı)`}
            </h1>
            <p className="mt-1 text-sm text-[#a6adc8] tabular-nums">
              {todayPlan.isRestDay
                ? 'Dinlenme günü — ağır ders bloğu yok.'
                : `${doneCount}/${todayPlan.blocks.length} blok tamamlandı, toplam ${todayPlan.totalMinutes} dk (üst sınır ${todayPlan.maxMinutes} dk).`}
            </p>
          </div>
          <span className="text-xs tabular-nums text-[#a6adc8]">
            Sınava {plan.daysUntilExam} gün
          </span>
        </div>

        {!plan.isTargetReachable && (
          <p className="mt-4 border-l-2 border-[#f38ba8] pl-3 text-sm text-[#f38ba8]">
            Mevcut hedef kalan sürede yetişmiyor (yaklaşık {Math.round(plan.unreachableGapHours)} etkin saat açık).{' '}
            <button
              type="button"
              onClick={onOpenWeek}
              className="underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
            >
              En yakın gerçekçi hedefi gör
            </button>
            .
          </p>
        )}

        {plan.adaptationNotes.filter((n) => plan.isTargetReachable || !n.includes('yetişmiyor')).length > 0 && (
          <div className="mt-4 space-y-1 text-xs leading-relaxed text-[#a6adc8]">
            {plan.adaptationNotes
              .filter((n) => plan.isTargetReachable || !n.includes('yetişmiyor'))
              .slice(0, 2)
              .map((note, idx) => (
                <p key={idx}>{note}</p>
              ))}
          </div>
        )}
      </div>

      {/* Focus timer */}
      {!todayPlan.isRestDay && activeTimerBlock && (
        <section
          aria-label="Odak sayacı"
          className="flex flex-col gap-4 border-b border-[#313244] pb-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <p className="text-xs text-[#a6adc8]">Odak sayacı</p>
            <p className="mt-0.5 truncate text-sm font-medium text-[#cdd6f4]">
              {activeTimerBlock.subjectLabel}: {activeTimerBlock.topicName}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <span className="font-display text-4xl font-bold tabular-nums text-[#f9e2af]">
              {formatTimer(secondsLeft)}
            </span>
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              aria-label={running ? 'Sayacı duraklat' : 'Sayacı başlat'}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center bg-[#f9e2af] px-4 text-sm font-semibold text-[#181825] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
            >
              {running ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
              <span className="ml-1.5">{running ? 'Duraklat' : 'Başlat'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(activeTimerBlock.minutes * 60);
              }}
              aria-label="Sayacı sıfırla"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#a6adc8] hover:text-[#cdd6f4] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* Today's blocks */}
      {todayPlan.isRestDay ? (
        <div className="py-6 text-sm text-[#a6adc8]">
          Bugün planlı dinlenme günün. Kaçırılan dersler olsa bile dinlenme günün kesilmez; yeni haftada serbest saatlerine dengeli dağıtılır.
        </div>
      ) : todayPlan.blocks.length === 0 ? (
        <div className="py-6 text-sm text-[#a6adc8]">
          Bugün için boş çalışma saati tanımlanmadı. Haftalık dağılımı Hafta sekmesinden düzenleyebilirsin.
        </div>
      ) : (
        <div className="divide-y divide-[#313244] border-t border-b border-[#313244]">
          {todayPlan.blocks.map((blk) => {
            const isTimerTarget = activeTimerBlock?.id === blk.id;
            const isOpen = openFeedbackId === blk.id;
            const statusTone =
              blk.status === 'done'
                ? 'text-[#a6e3a1]'
                : blk.status === 'skipped'
                ? 'text-[#f38ba8]'
                : blk.status === 'partial'
                ? 'text-[#f9e2af]'
                : 'text-[#a6adc8]';
            const statusLabel =
              blk.status === 'done'
                ? 'Tamamlandı'
                : blk.status === 'skipped'
                ? 'Atlandı'
                : blk.status === 'partial'
                ? 'Kısmen'
                : 'Bekliyor';

            return (
              <article key={blk.id} className="py-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                      <h2 className="font-display text-base font-semibold text-[#cdd6f4]">
                        {blk.subjectLabel}: {blk.topicName}
                      </h2>
                      <span className={`text-xs font-medium ${statusTone}`}>{statusLabel}</span>
                    </div>
                    <p className="text-sm text-[#cdd6f4]">
                      {blk.activity}{' '}
                      <span className="tabular-nums text-[#a6adc8]">
                        ({blk.questionCount} soru, {blk.minutes} dk)
                      </span>
                    </p>
                    <p className="text-xs leading-relaxed text-[#a6adc8]">
                      <span className="text-[#f9e2af]">Neden bu?</span> {blk.reason}
                    </p>
                    {blk.outcome && (
                      <p className="text-xs tabular-nums text-[#a6adc8]">
                        Sonuç: {blk.outcome.correct} doğru, {blk.outcome.wrong} yanlış, {blk.outcome.blank} boş ({blk.outcome.elapsedMinutes} dk)
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    {!isTimerTarget && (
                      <button
                        type="button"
                        onClick={() => selectTimerBlock(blk)}
                        className="min-h-[44px] px-2 text-xs font-medium text-[#a6adc8] hover:text-[#cdd6f4] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
                      >
                        Sayaca al
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openFeedback(blk)}
                      aria-expanded={isOpen}
                      className="min-h-[44px] border-b border-[#45475a] px-2 text-sm font-medium text-[#f9e2af] hover:border-[#f9e2af] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
                    >
                      {blk.status === 'pending' ? 'Sonucu gir' : 'Güncelle'}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="mt-4 space-y-4 bg-[#181825] p-4">
                    <div className="flex flex-wrap gap-4" role="group" aria-label="Blok durumu">
                      {(
                        [
                          { id: 'done', label: 'Yaptım' },
                          { id: 'partial', label: 'Kısmen' },
                          { id: 'skipped', label: 'Atladım' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={fbStatus === opt.id}
                          onClick={() => setFbStatus(opt.id)}
                          className={`min-h-[44px] border-b-2 px-1 text-sm font-medium cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af] ${
                            fbStatus === opt.id
                              ? opt.id === 'done'
                                ? 'border-[#a6e3a1] text-[#a6e3a1]'
                                : opt.id === 'skipped'
                                ? 'border-[#f38ba8] text-[#f38ba8]'
                                : 'border-[#f9e2af] text-[#f9e2af]'
                              : 'border-transparent text-[#a6adc8] hover:text-[#cdd6f4]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {fbStatus !== 'skipped' && (
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                        <label className="block">
                          <span className="block text-xs text-[#a6adc8]">Doğru</span>
                          <NumericInput
                            id={`fb-d-${blk.id}`}
                            value={fbCorrect}
                            min={0}
                            max={200}
                            step={1}
                            ariaLabel="Doğru sayısı"
                            onCommit={setFbCorrect}
                            className="mt-1 min-h-[44px] w-full border-b border-[#45475a] bg-[#1e1e2e] px-2 text-right text-sm tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                          />
                        </label>
                        <label className="block">
                          <span className="block text-xs text-[#a6adc8]">Yanlış</span>
                          <NumericInput
                            id={`fb-y-${blk.id}`}
                            value={fbWrong}
                            min={0}
                            max={200}
                            step={1}
                            ariaLabel="Yanlış sayısı"
                            onCommit={setFbWrong}
                            className="mt-1 min-h-[44px] w-full border-b border-[#45475a] bg-[#1e1e2e] px-2 text-right text-sm tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                          />
                        </label>
                        <label className="block">
                          <span className="block text-xs text-[#a6adc8]">Boş</span>
                          <NumericInput
                            id={`fb-b-${blk.id}`}
                            value={fbBlank}
                            min={0}
                            max={200}
                            step={1}
                            ariaLabel="Boş sayısı"
                            onCommit={setFbBlank}
                            className="mt-1 min-h-[44px] w-full border-b border-[#45475a] bg-[#1e1e2e] px-2 text-right text-sm tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                          />
                        </label>
                        <label className="block">
                          <span className="block text-xs text-[#a6adc8]">Süre (dk)</span>
                          <NumericInput
                            id={`fb-m-${blk.id}`}
                            value={fbMinutes}
                            min={1}
                            max={300}
                            step={1}
                            ariaLabel="Harcanan dakika"
                            onCommit={setFbMinutes}
                            className="mt-1 min-h-[44px] w-full border-b border-[#45475a] bg-[#1e1e2e] px-2 text-right text-sm tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                          />
                        </label>
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-4">
                      <button
                        type="button"
                        onClick={() => setOpenFeedbackId(null)}
                        className="min-h-[44px] px-2 text-sm text-[#a6adc8] hover:text-[#cdd6f4] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
                      >
                        Vazgeç
                      </button>
                      <button
                        type="button"
                        onClick={() => submitFeedback(blk)}
                        className="min-h-[44px] bg-[#f9e2af] px-5 text-sm font-semibold text-[#181825] hover:opacity-90 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
                      >
                        Kaydet
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Quick secondary action */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
        <button
          type="button"
          onClick={onSkipWeek}
          className="min-h-[44px] text-[#a6adc8] underline underline-offset-4 hover:text-[#f9e2af] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
        >
          Bu haftayı atla ve yeniden planla
        </button>
        <button
          type="button"
          onClick={onOpenWeek}
          className="min-h-[44px] font-medium text-[#f9e2af] hover:underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
        >
          Tüm haftayı gör
        </button>
      </div>
    </div>
  );
}
