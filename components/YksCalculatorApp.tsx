'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Info, RotateCcw } from 'lucide-react';
import {
  DEFAULT_CURRENT_NETS,
  DEFAULT_TARGET_NETS,
  STUDY_METHODS,
  TRACK_DEFINITIONS,
  type StudyMethod,
  type SubjectKey,
  type TrackId,
} from '@/lib/yks-data';
import { buildSimulationReport, type SimulationInput } from '@/lib/yks-engine';
import { SiteHeader } from './SiteHeader';
import { SubjectNetEditor } from './SubjectNetEditor';
import { ScienceCharts } from './ScienceCharts';
import { WeeklyPlanSection } from './WeeklyPlanSection';
import { AcademicEvidenceSection } from './AcademicEvidenceSection';

const STORAGE_KEY = 'yks_program_hesaplayici_v1';
const STORAGE_EVENT = 'yks-storage-change';

const DEFAULT_INPUT: SimulationInput = {
  track: 'SAY',
  daysUntilExam: 180,
  studyDaysPerWeek: 6,
  dailyRawHours: 5,
  sleepHours: 7.5,
  frictionRate: 0.22,
  diplomaGrade: 85,
  isBrokenOBP: false,
  studyMethod: 'active_spaced',
  currentNets: { ...DEFAULT_CURRENT_NETS },
  targetNets: { ...DEFAULT_TARGET_NETS },
};

const TRACK_IDS: TrackId[] = ['SAY', 'EA', 'SOZ', 'DIL'];
const METHOD_IDS: StudyMethod[] = ['passive', 'interleaved', 'active_spaced'];

function parseStoredInput(raw: string | null): SimulationInput {
  if (!raw) return DEFAULT_INPUT;
  try {
    const parsed = JSON.parse(raw) as Partial<SimulationInput>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_INPUT;
    if (!parsed.track || !TRACK_IDS.includes(parsed.track)) return DEFAULT_INPUT;
    if (!parsed.studyMethod || !METHOD_IDS.includes(parsed.studyMethod)) return DEFAULT_INPUT;
    return {
      track: parsed.track,
      daysUntilExam: Number(parsed.daysUntilExam) || DEFAULT_INPUT.daysUntilExam,
      studyDaysPerWeek: Number(parsed.studyDaysPerWeek) || DEFAULT_INPUT.studyDaysPerWeek,
      dailyRawHours: Number(parsed.dailyRawHours) || DEFAULT_INPUT.dailyRawHours,
      sleepHours: Number(parsed.sleepHours) || DEFAULT_INPUT.sleepHours,
      frictionRate:
        typeof parsed.frictionRate === 'number'
          ? Math.min(0.35, Math.max(0.1, parsed.frictionRate))
          : DEFAULT_INPUT.frictionRate,
      diplomaGrade: Number(parsed.diplomaGrade) || DEFAULT_INPUT.diplomaGrade,
      isBrokenOBP: Boolean(parsed.isBrokenOBP),
      studyMethod: parsed.studyMethod,
      currentNets: { ...DEFAULT_CURRENT_NETS, ...(parsed.currentNets ?? {}) },
      targetNets: { ...DEFAULT_TARGET_NETS, ...(parsed.targetNets ?? {}) },
    };
  } catch {
    return DEFAULT_INPUT;
  }
}

function subscribeToStorage(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getStorageSnapshot(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getServerSnapshot(): string | null {
  return null;
}

export function YksCalculatorApp() {
  const rawStored = useSyncExternalStore(
    subscribeToStorage,
    getStorageSnapshot,
    getServerSnapshot
  );

  const input = useMemo(() => parseStoredInput(rawStored), [rawStored]);

  const persistInput = useCallback((updater: (prev: SimulationInput) => SimulationInput) => {
    const current = parseStoredInput(getStorageSnapshot());
    const next = updater(current);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors in restricted browsing contexts
    }
    window.dispatchEvent(new Event(STORAGE_EVENT));
  }, []);

  const report = useMemo(() => buildSimulationReport(input), [input]);

  const handleReset = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(STORAGE_EVENT));
  };

  const updateCurrentNet = (key: SubjectKey, value: number) => {
    persistInput((prev) => ({
      ...prev,
      currentNets: { ...prev.currentNets, [key]: value },
    }));
  };

  const updateTargetNet = (key: SubjectKey, value: number) => {
    persistInput((prev) => ({
      ...prev,
      targetNets: { ...prev.targetNets, [key]: value },
    }));
  };

  const coveragePercent = Math.min(100, Math.round(report.coverageRatio * 100));

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#111827]">
      <SiteHeader />

      <main>
        {/* Hero + Calculator two-zone layout */}
        <section
          id="hesaplayici"
          className="mx-auto max-w-6xl scroll-mt-20 px-4 py-10 sm:px-6 lg:px-8"
        >
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl"
          >
            <h1 className="text-[clamp(1.9rem,3.6vw,2.75rem)] font-semibold leading-[1.15] tracking-tight text-[#111827] text-balance">
              YKS için kanıta dayalı çalışma programı hesaplayıcısı
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#4b5563] text-pretty">
              YKS’de hesap makinesi yasaktır; bu nedenle SAT araçlarındaki formül kısayolları
              yerine ÖSYM ağırlıkları, azalan verim, uyku pekiştirmesi ve aralıklı tekrar
              bilimine göre haftalık plan ve tahmini puan aralığı üretir.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 no-print">
              <a
                href="#haftalik-plan"
                className="inline-flex items-center rounded-md bg-[#1e3a5f] px-4 py-2 text-sm font-medium text-white hover:bg-[#162c49] transition-colors whitespace-nowrap shrink-0"
              >
                Haftalık Planı Gör
              </a>
              <a
                href="#akademik-temel"
                className="text-sm font-medium text-[#1e3a5f] underline-offset-4 hover:underline whitespace-nowrap shrink-0"
              >
                Güvenilirlik analizi ve kaynaklar
              </a>
            </div>
          </motion.div>

          {/* Main 2-column calculator grid */}
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Left column: Simple Inputs */}
            <div className="min-w-0 lg:col-span-7 rounded-lg border border-[#e4e7ec] bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4 border-b border-[#e4e7ec] pb-4">
                <h2 className="text-base font-semibold text-[#111827]">
                  Sınav ve Tempo Bilgileri
                </h2>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6b7280] hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 cursor-pointer no-print"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Sıfırla
                </button>
              </div>

              {/* Track selector */}
              <div className="mt-5">
                <span className="block text-xs font-medium text-[#4b5563]">
                  Puan Türü
                </span>
                <div
                  className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-md bg-[#f4f5f7] p-1"
                  role="group"
                  aria-label="YKS puan türü seçimi"
                >
                  {TRACK_IDS.map((tid) => {
                    const active = input.track === tid;
                    return (
                      <button
                        key={tid}
                        type="button"
                        aria-pressed={active}
                        onClick={() => persistInput((prev) => ({ ...prev, track: tid }))}
                        className={`rounded px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-white text-[#111827] shadow-xs'
                            : 'text-[#4b5563] hover:text-[#111827]'
                        }`}
                      >
                        {TRACK_DEFINITIONS[tid].name} ({TRACK_DEFINITIONS[tid].shortName})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sliders grid */}
              <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor="days-input"
                      className="text-xs font-medium text-[#4b5563]"
                    >
                      Sınava kalan gün
                    </label>
                    <span className="font-mono text-sm font-medium tabular-nums text-[#111827]">
                      {input.daysUntilExam} gün
                    </span>
                  </div>
                  <input
                    id="days-input"
                    type="range"
                    min={7}
                    max={365}
                    step={1}
                    value={input.daysUntilExam}
                    onChange={(e) =>
                      persistInput((prev) => ({
                        ...prev,
                        daysUntilExam: Number(e.target.value),
                      }))
                    }
                    className="mt-2 w-full cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor="study-days-input"
                      className="text-xs font-medium text-[#4b5563]"
                    >
                      Haftalık çalışma günü
                    </label>
                    <span className="font-mono text-sm font-medium tabular-nums text-[#111827]">
                      {input.studyDaysPerWeek} gün/hf
                    </span>
                  </div>
                  <input
                    id="study-days-input"
                    type="range"
                    min={3}
                    max={7}
                    step={1}
                    value={input.studyDaysPerWeek}
                    onChange={(e) =>
                      persistInput((prev) => ({
                        ...prev,
                        studyDaysPerWeek: Number(e.target.value),
                      }))
                    }
                    className="mt-2 w-full cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor="hours-input"
                      className="text-xs font-medium text-[#4b5563]"
                    >
                      Günlük planlanan süre
                    </label>
                    <span className="font-mono text-sm font-medium tabular-nums text-[#111827]">
                      {input.dailyRawHours.toFixed(1)} saat
                    </span>
                  </div>
                  <input
                    id="hours-input"
                    type="range"
                    min={1}
                    max={12}
                    step={0.5}
                    value={input.dailyRawHours}
                    onChange={(e) =>
                      persistInput((prev) => ({
                        ...prev,
                        dailyRawHours: Number(e.target.value),
                      }))
                    }
                    className="mt-2 w-full cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor="sleep-input"
                      className="text-xs font-medium text-[#4b5563]"
                    >
                      Günlük uyku süresi
                    </label>
                    <span className="font-mono text-sm font-medium tabular-nums text-[#111827]">
                      {input.sleepHours.toFixed(1)} saat
                    </span>
                  </div>
                  <input
                    id="sleep-input"
                    type="range"
                    min={4}
                    max={10}
                    step={0.5}
                    value={input.sleepHours}
                    onChange={(e) =>
                      persistInput((prev) => ({
                        ...prev,
                        sleepHours: Number(e.target.value),
                      }))
                    }
                    className="mt-2 w-full cursor-pointer"
                  />
                </div>

                <div className="sm:col-span-2 pt-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor="friction-input"
                      className="text-xs font-medium text-[#4b5563]"
                    >
                      Gerçek hayat fire payı (Planlama yanılgısı — Buehler et al., 1994)
                    </label>
                    <span className="font-mono text-sm font-medium tabular-nums text-[#111827]">
                      %{Math.round((input.frictionRate ?? 0.22) * 100)}
                    </span>
                  </div>
                  <input
                    id="friction-input"
                    type="range"
                    min={10}
                    max={35}
                    step={1}
                    value={Math.round((input.frictionRate ?? 0.22) * 100)}
                    onChange={(e) =>
                      persistInput((prev) => ({
                        ...prev,
                        frictionRate: Number(e.target.value) / 100,
                      }))
                    }
                    className="mt-2 w-full cursor-pointer"
                  />
                  <p className="mt-1 text-[11px] text-[#6b7280]">
                    Okul sınavları, hastalık, odak kopması ve ertelenen günler için kesinti. Ayrıca kalan sürenin %20’si tam deneme ve hata analizine ayrılır.
                  </p>
                </div>
              </div>

              {/* OBP Row */}
              <div className="mt-6 flex flex-col gap-3 border-t border-[#e4e7ec] pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-3">
                  <label
                    htmlFor="diploma-input"
                    className="text-xs font-medium text-[#4b5563] whitespace-nowrap"
                  >
                    Diploma notu
                  </label>
                  <input
                    id="diploma-input"
                    type="number"
                    min={50}
                    max={100}
                    step={0.5}
                    value={input.diplomaGrade}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        persistInput((prev) => ({
                          ...prev,
                          diplomaGrade: Math.min(100, Math.max(50, val)),
                        }));
                      }
                    }}
                    className="w-20 rounded border border-[#d1d5db] bg-white px-2.5 py-1.5 text-right font-mono text-sm tabular-nums text-[#111827] focus:border-[#1e3a5f] focus:outline-none focus:ring-1 focus:ring-[#1e3a5f]"
                  />
                  <span className="font-mono text-xs tabular-nums text-[#6b7280]">
                    → +{report.currentScore.obpContribution.toFixed(2)} puan
                  </span>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-[#374151] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={input.isBrokenOBP}
                    onChange={(e) =>
                      persistInput((prev) => ({ ...prev, isBrokenOBP: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-[#d1d5db] accent-[#1e3a5f]"
                  />
                  Kırık OBP (geçen yıl yerleştim)
                </label>
              </div>

              {/* Study Method Selector */}
              <div className="mt-6 border-t border-[#e4e7ec] pt-5">
                <span className="block text-xs font-medium text-[#4b5563]">
                  Çalışma Yöntemi (Kalıcılık Katsayısı)
                </span>
                <div
                  className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3"
                  role="group"
                  aria-label="Çalışma yöntemi seçimi"
                >
                  {METHOD_IDS.map((mid) => {
                    const meta = STUDY_METHODS[mid];
                    const active = input.studyMethod === mid;
                    return (
                      <button
                        key={mid}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          persistInput((prev) => ({ ...prev, studyMethod: mid }))
                        }
                        className={`rounded-md border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#1e3a5f] bg-[#1e3a5f]/5 text-[#111827]'
                            : 'border-[#e4e7ec] bg-white text-[#4b5563] hover:border-[#cbd5e1]'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-semibold">{meta.shortLabel}</span>
                          <span className="font-mono text-[11px] tabular-nums text-[#1e3a5f]">
                            ×{meta.retentionMultiplier.toFixed(2)}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-[#6b7280]">
                          {meta.evidenceTag}
                        </p>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-[#6b7280]">
                  {STUDY_METHODS[input.studyMethod].summary}
                </p>
              </div>

              {/* Net editor table */}
              <SubjectNetEditor
                track={input.track}
                currentNets={input.currentNets}
                targetNets={input.targetNets}
                onChangeCurrent={updateCurrentNet}
                onChangeTarget={updateTargetNet}
              />
            </div>

            {/* Right column: Clean Live Summary */}
            <aside
              aria-label="Hesaplanan sonuç özeti"
              className="min-w-0 lg:col-span-5 lg:sticky lg:top-20 space-y-5"
            >
              <div className="rounded-lg border border-[#e4e7ec] bg-white p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-[#6b7280]">
                    Ulaşılabilir Puan Tahmini ({TRACK_DEFINITIONS[input.track].shortName})
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                      report.feasibility === 'realistic'
                        ? 'text-[#166534]'
                        : report.feasibility === 'borderline'
                        ? 'text-[#92400e]'
                        : 'text-[#991b1b]'
                    }`}
                  >
                    {report.feasibility === 'realistic' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {report.feasibilityLabel}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-baseline gap-2.5">
                  <span className="font-mono text-4xl font-semibold tracking-tight tabular-nums text-[#111827]">
                    {report.projectedScore.meetsThreshold
                      ? report.projectedScore.placementScore.toFixed(1).replace('.', ',')
                      : '—'}
                  </span>
                  {report.projectedScore.meetsThreshold && (
                    <span className="font-mono text-xs tabular-nums text-[#6b7280]">
                      ({report.projectedScore.uncertaintyLow.toFixed(0)}–
                      {report.projectedScore.uncertaintyHigh.toFixed(0)} bandı)
                    </span>
                  )}
                </div>

                <p className="mt-1.5 text-xs leading-relaxed text-[#4b5563]">
                  Hedef:{' '}
                  <span className="font-mono font-medium tabular-nums text-[#111827]">
                    {report.targetScore.meetsThreshold
                      ? report.targetScore.placementScore.toFixed(1).replace('.', ',')
                      : '—'}
                  </span>
                  {report.scoreShortfall > 0 && (
                    <span className="font-mono font-medium tabular-nums text-[#991b1b]">
                      {' '}
                      (−{report.scoreShortfall.toFixed(1).replace('.', ',')} puan açık)
                    </span>
                  )}{' '}
                  · Mevcut:{' '}
                  <span className="font-mono tabular-nums text-[#111827]">
                    {report.currentScore.meetsThreshold
                      ? report.currentScore.placementScore.toFixed(1).replace('.', ',')
                      : 'Baraj altı'}
                  </span>
                </p>

                <p className="mt-3 text-xs leading-relaxed text-[#374151]">
                  {report.verdictSummary}
                </p>

                {/* Strict deduction funnel */}
                <dl className="mt-5 divide-y divide-[#e4e7ec] border-t border-[#e4e7ec] text-xs">
                  <div className="flex items-baseline justify-between py-2.5">
                    <dt className="text-[#4b5563]">Toplam ham planlanan süre</dt>
                    <dd className="font-mono tabular-nums text-[#6b7280]">
                      {Math.round(report.deductions.rawHoursRemaining)} sa
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between py-2.5">
                    <dt className="text-[#4b5563]">Odak + uyku + dinlenme sonrası</dt>
                    <dd className="font-mono tabular-nums text-[#374151]">
                      {Math.round(report.deductions.afterRestPenaltyHours)} sa
                      {report.restDayPenaltyFactor < 1 && (
                        <span className="ml-1 text-[#991b1b]">(−%12 yorgunluk)</span>
                      )}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between py-2.5">
                    <dt className="text-[#4b5563]">
                      Fire (−%{Math.round(report.frictionRate * 100)}) &amp; deneme (−%20) sonrası
                    </dt>
                    <dd className="font-mono font-medium tabular-nums text-[#111827]">
                      {Math.round(report.totalEffectiveHoursRemaining)} sa
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between py-2.5">
                    <dt className="text-[#4b5563]">Hedef netler için gereken</dt>
                    <dd className="font-mono font-medium tabular-nums text-[#111827]">
                      {Math.round(report.totalEffectiveHoursNeeded)} sa
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between py-2.5">
                    <dt className="text-[#4b5563]">Optimal tekrar aralığı (ISI)</dt>
                    <dd className="font-mono tabular-nums text-[#111827]">
                      {report.spacing.optimalIntervalDays} gün{' '}
                      <span className="text-[#6b7280]">
                        (%{Math.round(report.spacing.optimalGapRatio * 100)})
                      </span>
                    </dd>
                  </div>
                </dl>

                {/* Progress bar */}
                <div className="mt-4">
                  <div className="flex items-baseline justify-between text-xs text-[#6b7280]">
                    <span>Hedef süre karşılama oranı (≥%115 güvenli)</span>
                    <span className="font-mono tabular-nums text-[#111827]">
                      %{Math.round(report.coverageRatio * 100)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#e5e7eb]">
                    <div
                      className={`h-full transition-all duration-200 ${
                        report.feasibility === 'burnout' ||
                        report.feasibility === 'unrealistic'
                          ? 'bg-[#991b1b]'
                          : report.feasibility === 'realistic'
                          ? 'bg-[#1e3a5f]'
                          : 'bg-[#92400e]'
                      }`}
                      style={{ width: `${coveragePercent}%` }}
                    />
                  </div>
                </div>

                {/* Spacing advice */}
                <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-[#4b5563]">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1e3a5f]" aria-hidden="true" />
                  <span>{report.spacing.retentionNote}</span>
                </p>

                {/* Evidence-backed warnings */}
                {report.warnings.length > 0 && (
                  <div className="mt-5 border-t border-[#e4e7ec] pt-4 space-y-2">
                    <h3 className="text-xs font-semibold text-[#111827]">
                      Gerçeklik Kontrolleri ve Uyarılar
                    </h3>
                    <ul className="space-y-2 text-xs leading-relaxed text-[#7c2d12]">
                      {report.warnings.map((w) => (
                        <li key={w} className="flex items-start gap-2">
                          <AlertTriangle
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9a3412]"
                            aria-hidden="true"
                          />
                          <span>{w}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </aside>
          </div>

          {/* Live Science Charts */}
          <div className="mt-8">
            <ScienceCharts
              dailyRawHours={input.dailyRawHours}
              daysUntilExam={input.daysUntilExam}
              sleepHours={input.sleepHours}
              report={report}
            />
          </div>
        </section>

        <WeeklyPlanSection input={input} report={report} />
        <AcademicEvidenceSection />
      </main>

      <footer className="border-t border-[#e4e7ec] bg-white no-print">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-[#6b7280] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            YKS Program Hesaplayıcısı · Tüm hesaplamalar tarayıcıda çalışır, veri
            toplanmaz.
          </p>
          <p>
            Resmi sınav kuralları için her zaman ÖSYM’nin güncel YKS kılavuzunu esas
            alın.
          </p>
        </div>
      </footer>
    </div>
  );
}
