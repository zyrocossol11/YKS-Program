'use client';

import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Info,
  RotateCcw,
} from 'lucide-react';
import {
  BASELINE_PACES,
  DEFAULT_CURRENT_NETS,
  DEFAULT_TARGET_NETS,
  STUDY_METHODS,
  TRACK_DEFINITIONS,
  type BaselinePace,
  type StudyMethod,
  type SubjectKey,
  type TrackId,
} from '@/lib/yks-data';
import {
  buildSimulationReport,
  getPlacementScoreBounds,
  getSessionNetTotals,
  scaleNetsToPlacementScore,
  scaleSessionNets,
  type SimulationInput,
} from '@/lib/yks-engine';
import {
  estimateRankFromRawScore,
  findMostLikelyProgram,
  formatRankTr,
  type ProgramMatchResult,
} from '@/lib/yks-rankings';
import { SiteHeader } from './SiteHeader';
import { SubjectNetEditor } from './SubjectNetEditor';
import { NumericInput } from './NumericInput';
import { ScienceCharts } from './ScienceCharts';
import { WeeklyPlanSection } from './WeeklyPlanSection';
import { AcademicEvidenceSection } from './AcademicEvidenceSection';

const STORAGE_KEY = 'yks_program_hesaplayici_v2';
const STORAGE_EVENT = 'yks-storage-change';

const DEFAULT_INPUT: SimulationInput = {
  track: 'SAY',
  daysUntilExam: 180,
  studyDaysPerWeek: 6,
  dailyRawHours: 5,
  sleepHours: 7.5,
  frictionRate: 0.15,
  baselinePace: 'standard',
  diplomaGrade: 85,
  isBrokenOBP: false,
  studyMethod: 'active_spaced',
  currentNets: { ...DEFAULT_CURRENT_NETS },
  targetNets: { ...DEFAULT_TARGET_NETS },
};

const TRACK_IDS: TrackId[] = ['SAY', 'EA', 'SOZ', 'DIL'];
const METHOD_IDS: StudyMethod[] = ['passive', 'interleaved', 'active_spaced'];
const PACE_IDS: BaselinePace[] = ['foundation', 'standard', 'review'];
const QUICK_DAYS = [
  { label: '3 ay', days: 90 },
  { label: '6 ay', days: 180 },
  { label: '9 ay', days: 270 },
  { label: '12 ay', days: 365 },
];

function parseStoredInput(raw: string | null): SimulationInput {
  if (!raw) return DEFAULT_INPUT;
  try {
    const parsed = JSON.parse(raw) as Partial<SimulationInput>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_INPUT;
    if (!parsed.track || !TRACK_IDS.includes(parsed.track)) return DEFAULT_INPUT;
    if (!parsed.studyMethod || !METHOD_IDS.includes(parsed.studyMethod)) return DEFAULT_INPUT;
    const baselinePace: BaselinePace =
      parsed.baselinePace && PACE_IDS.includes(parsed.baselinePace)
        ? parsed.baselinePace
        : 'standard';
    return {
      track: parsed.track,
      daysUntilExam: Number(parsed.daysUntilExam) || DEFAULT_INPUT.daysUntilExam,
      studyDaysPerWeek: Number(parsed.studyDaysPerWeek) || DEFAULT_INPUT.studyDaysPerWeek,
      dailyRawHours: Number(parsed.dailyRawHours) || DEFAULT_INPUT.dailyRawHours,
      sleepHours: Number(parsed.sleepHours) || DEFAULT_INPUT.sleepHours,
      frictionRate:
        typeof parsed.frictionRate === 'number'
          ? Math.min(0.4, Math.max(0.0, parsed.frictionRate))
          : DEFAULT_INPUT.frictionRate,
      baselinePace,
      diplomaGrade:
        typeof parsed.diplomaGrade === 'number' && Number.isFinite(parsed.diplomaGrade)
          ? Math.min(100, Math.max(50, parsed.diplomaGrade))
          : DEFAULT_INPUT.diplomaGrade,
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

function RankMajorCaption({
  id,
  estimatedRank,
  programResult,
  meetsThreshold,
}: {
  id: string;
  estimatedRank: number | null;
  programResult: ProgramMatchResult;
  meetsThreshold: boolean;
}) {
  return (
    <div
      id={id}
      className="mt-2 border-t border-[#e4e7ec] pt-2 text-[11px] leading-snug"
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-mono font-medium tabular-nums text-[#1e3a5f]">
          {meetsThreshold && estimatedRank !== null
            ? `≈ ${formatRankTr(estimatedRank)} sıra`
            : 'Baraj altı'}
        </span>
        <span className="shrink-0 text-[10px] text-[#6b7280]">
          2026 ÖSYM ham puan
        </span>
      </div>
      <p className="mt-0.5 text-[#374151] break-words">
        {programResult.match ? (
          <>
            <span className="text-[#6b7280]">Olası: </span>
            <span className="font-medium text-[#111827]">
              {programResult.match.university} — {programResult.match.major}
            </span>{' '}
            <span className="font-mono text-[10px] tabular-nums text-[#6b7280]">
              ({formatRankTr(programResult.match.rank)})
            </span>
          </>
        ) : (
          <span className="text-[#6b7280]">
            {programResult.note ?? 'Uygun program bulunamadı'}
          </span>
        )}
      </p>
    </div>
  );
}

export function YksCalculatorApp() {
  const rawStored = useSyncExternalStore(
    subscribeToStorage,
    getStorageSnapshot,
    getServerSnapshot
  );

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showNetEditor, setShowNetEditor] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [entryMode, setEntryMode] = useState<'score' | 'net'>('score');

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

  const updateCurrentScore = (desiredScore: number) => {
    persistInput((prev) => ({
      ...prev,
      currentNets: scaleNetsToPlacementScore(
        prev.track,
        desiredScore,
        prev.diplomaGrade,
        prev.isBrokenOBP,
        prev.currentNets
      ),
    }));
  };

  const updateTargetScore = (desiredScore: number) => {
    persistInput((prev) => ({
      ...prev,
      targetNets: scaleNetsToPlacementScore(
        prev.track,
        desiredScore,
        prev.diplomaGrade,
        prev.isBrokenOBP,
        prev.targetNets
      ),
    }));
  };

  const updateCurrentSessionNet = (session: 'tyt' | 'branch', desiredTotal: number) => {
    persistInput((prev) => ({
      ...prev,
      currentNets: scaleSessionNets(prev.track, session, desiredTotal, prev.currentNets),
    }));
  };

  const updateTargetSessionNet = (session: 'tyt' | 'branch', desiredTotal: number) => {
    persistInput((prev) => ({
      ...prev,
      targetNets: scaleSessionNets(prev.track, session, desiredTotal, prev.targetNets),
    }));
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
  const scoreBounds = useMemo(
    () => getPlacementScoreBounds(input.diplomaGrade, input.isBrokenOBP),
    [input.diplomaGrade, input.isBrokenOBP]
  );
  const currentSessions = useMemo(
    () => getSessionNetTotals(input.track, input.currentNets),
    [input.track, input.currentNets]
  );
  const targetSessions = useMemo(
    () => getSessionNetTotals(input.track, input.targetNets),
    [input.track, input.targetNets]
  );
  const currentPlacementDisplay = report.currentScore.meetsThreshold
    ? Math.round(report.currentScore.placementScore * 10) / 10
    : scoreBounds.min;
  const targetPlacementDisplay = report.targetScore.meetsThreshold
    ? Math.round(report.targetScore.placementScore * 10) / 10
    : scoreBounds.min;
  const currentTotalNet = currentSessions.tytNet + currentSessions.branchNet;
  const targetTotalNet = targetSessions.tytNet + targetSessions.branchNet;
  const isTargetBelowCurrent =
    report.currentScore.meetsThreshold &&
    report.targetScore.meetsThreshold &&
    report.targetScore.placementScore < report.currentScore.placementScore;

  const currentRank = useMemo(
    () =>
      estimateRankFromRawScore(
        input.track,
        report.currentScore.rawScore,
        report.currentScore.meetsThreshold
      ),
    [input.track, report.currentScore.rawScore, report.currentScore.meetsThreshold]
  );
  const targetRank = useMemo(
    () =>
      estimateRankFromRawScore(
        input.track,
        report.targetScore.rawScore,
        report.targetScore.meetsThreshold
      ),
    [input.track, report.targetScore.rawScore, report.targetScore.meetsThreshold]
  );
  const currentProgram = useMemo(
    () => findMostLikelyProgram(input.track, currentRank),
    [input.track, currentRank]
  );
  const targetProgram = useMemo(
    () => findMostLikelyProgram(input.track, targetRank),
    [input.track, targetRank]
  );

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#111827]">
      <SiteHeader />

      <main>
        <section
          id="hesaplayici"
          className="mx-auto max-w-6xl scroll-mt-20 px-4 py-8 sm:px-6 lg:px-8"
        >
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl"
          >
            <h1 className="text-[clamp(1.75rem,3.2vw,2.4rem)] font-semibold leading-[1.15] tracking-tight text-[#111827] text-balance">
              15 saniyede YKS çalışma ve puan tahmini
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#4b5563] text-pretty">
              Puan türünü, puanını veya TYT/AYT netini ve günlük süreni gir; gerisi
              ÖSYM kuralları ve 15 akademik çalışmanın verileriyle anında hesaplansın.
            </p>
          </motion.div>

          {/* Main 2-column calculator grid */}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left column: Ultra-fast 4-step essentials + collapsible details */}
            <div className="min-w-0 lg:col-span-7 rounded-lg border border-[#e4e7ec] bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4 border-b border-[#e4e7ec] pb-3">
                <h2 className="text-sm font-semibold text-[#111827]">
                  Hızlı Kurulum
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

              {/* 1. Track selector */}
              <div className="mt-4">
                <span className="block text-xs font-medium text-[#4b5563]">
                  1. Puan türü
                </span>
                <div
                  className="mt-1.5 grid grid-cols-4 gap-1 rounded-md bg-[#f4f5f7] p-1"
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
                        className={`rounded px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-white text-[#111827] shadow-xs'
                            : 'text-[#4b5563] hover:text-[#111827]'
                        }`}
                      >
                        {TRACK_DEFINITIONS[tid].shortName}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Manual current & target input — either placement score OR TYT/120 + AYT/80 nets */}
              <div className="mt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#4b5563]">
                    2. Mevcut ve hedef ({entryMode === 'score' ? 'puan' : 'net'} — biri yeterli)
                  </span>
                  <div
                    className="inline-flex rounded-md bg-[#f4f5f7] p-0.5"
                    role="group"
                    aria-label="Giriş türü seçimi"
                  >
                    <button
                      type="button"
                      aria-pressed={entryMode === 'score'}
                      onClick={() => setEntryMode('score')}
                      className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        entryMode === 'score'
                          ? 'bg-white text-[#111827] shadow-xs'
                          : 'text-[#4b5563] hover:text-[#111827]'
                      }`}
                    >
                      Puan ile
                    </button>
                    <button
                      type="button"
                      aria-pressed={entryMode === 'net'}
                      onClick={() => setEntryMode('net')}
                      className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        entryMode === 'net'
                          ? 'bg-white text-[#111827] shadow-xs'
                          : 'text-[#4b5563] hover:text-[#111827]'
                      }`}
                    >
                      Net ile
                    </button>
                  </div>
                </div>

                {entryMode === 'score' ? (
                  <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-md border border-[#e4e7ec] bg-[#fafafa] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="current-score-input"
                          className="text-xs font-medium text-[#374151]"
                        >
                          Mevcut puan
                        </label>
                        <NumericInput
                          id="current-score-input"
                          value={currentPlacementDisplay}
                          min={scoreBounds.min}
                          max={scoreBounds.max}
                          step={0.1}
                          allowDecimals
                          ariaLabel="Mevcut yerleştirme puanı"
                          onCommit={updateCurrentScore}
                          className="w-24 rounded border border-[#d1d5db] bg-white px-2.5 py-1 text-right font-mono text-sm font-medium tabular-nums text-[#111827] focus:border-[#1e3a5f] focus:outline-none focus:ring-1 focus:ring-[#1e3a5f]"
                        />
                      </div>
                      <input
                        type="range"
                        aria-label="Mevcut yerleştirme puanı kaydırıcısı"
                        min={scoreBounds.min}
                        max={scoreBounds.max}
                        step={1}
                        value={currentPlacementDisplay}
                        onChange={(e) => updateCurrentScore(Number(e.target.value))}
                        className="mt-2.5 w-full cursor-pointer"
                      />
                      <div className="mt-1 flex items-baseline justify-between gap-2 text-[11px] text-[#6b7280]">
                        <span className="font-mono tabular-nums">
                          {report.currentScore.meetsThreshold
                            ? `TYT ${currentSessions.tytNet.toFixed(0)} · ${currentSessions.branchLabel} ${currentSessions.branchNet.toFixed(0)}`
                            : 'Baraj altı'}
                        </span>
                        <span className="font-mono tabular-nums">
                          {scoreBounds.min.toFixed(0)}–{scoreBounds.max.toFixed(0)}
                        </span>
                      </div>
                      <RankMajorCaption
                        id="current-rank-summary"
                        estimatedRank={currentRank}
                        programResult={currentProgram}
                        meetsThreshold={report.currentScore.meetsThreshold}
                      />
                    </div>

                    <div className="rounded-md border border-[#e4e7ec] bg-[#fafafa] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="target-score-input"
                          className="text-xs font-medium text-[#374151]"
                        >
                          Hedef puan
                        </label>
                        <NumericInput
                          id="target-score-input"
                          value={targetPlacementDisplay}
                          min={scoreBounds.min}
                          max={scoreBounds.max}
                          step={0.1}
                          allowDecimals
                          ariaLabel="Hedef yerleştirme puanı"
                          onCommit={updateTargetScore}
                          className="w-24 rounded border border-[#d1d5db] bg-white px-2.5 py-1 text-right font-mono text-sm font-medium tabular-nums text-[#111827] focus:border-[#1e3a5f] focus:outline-none focus:ring-1 focus:ring-[#1e3a5f]"
                        />
                      </div>
                      <input
                        type="range"
                        aria-label="Hedef yerleştirme puanı kaydırıcısı"
                        min={scoreBounds.min}
                        max={scoreBounds.max}
                        step={1}
                        value={targetPlacementDisplay}
                        onChange={(e) => updateTargetScore(Number(e.target.value))}
                        className="mt-2.5 w-full cursor-pointer"
                      />
                      <div className="mt-1 flex items-baseline justify-between gap-2 text-[11px] text-[#6b7280]">
                        <span className="font-mono tabular-nums">
                          {report.targetScore.meetsThreshold
                            ? `TYT ${targetSessions.tytNet.toFixed(0)} · ${targetSessions.branchLabel} ${targetSessions.branchNet.toFixed(0)}`
                            : 'Baraj altı'}
                        </span>
                        <span className="font-mono tabular-nums">
                          {scoreBounds.min.toFixed(0)}–{scoreBounds.max.toFixed(0)}
                        </span>
                      </div>
                      <RankMajorCaption
                        id="target-rank-summary"
                        estimatedRank={targetRank}
                        programResult={targetProgram}
                        meetsThreshold={report.targetScore.meetsThreshold}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-md border border-[#e4e7ec] bg-[#fafafa] p-3">
                      <span className="block text-xs font-medium text-[#374151]">
                        Mevcut net
                      </span>
                      <div className="mt-2 grid grid-cols-2 gap-2.5">
                        <label className="block">
                          <span className="block text-[11px] text-[#6b7280]">
                            TYT (/120)
                          </span>
                          <NumericInput
                            id="current-tyt-net-input"
                            value={Math.round(currentSessions.tytNet * 100) / 100}
                            min={0}
                            max={120}
                            step={0.25}
                            allowDecimals
                            ariaLabel="Mevcut TYT neti (120 üzerinden)"
                            onCommit={(val) => updateCurrentSessionNet('tyt', val)}
                            className="mt-1 w-full rounded border border-[#d1d5db] bg-white px-2.5 py-1.5 text-right font-mono text-sm font-medium tabular-nums text-[#111827] focus:border-[#1e3a5f] focus:outline-none focus:ring-1 focus:ring-[#1e3a5f]"
                          />
                        </label>
                        <label className="block">
                          <span className="block text-[11px] text-[#6b7280]">
                            {currentSessions.branchLabel} (/80)
                          </span>
                          <NumericInput
                            id="current-branch-net-input"
                            value={Math.round(currentSessions.branchNet * 100) / 100}
                            min={0}
                            max={80}
                            step={0.25}
                            allowDecimals
                            ariaLabel={`Mevcut ${currentSessions.branchLabel} neti (80 üzerinden)`}
                            onCommit={(val) => updateCurrentSessionNet('branch', val)}
                            className="mt-1 w-full rounded border border-[#d1d5db] bg-white px-2.5 py-1.5 text-right font-mono text-sm font-medium tabular-nums text-[#111827] focus:border-[#1e3a5f] focus:outline-none focus:ring-1 focus:ring-[#1e3a5f]"
                          />
                        </label>
                      </div>
                      <div className="mt-2 flex items-baseline justify-between gap-2 text-[11px] text-[#6b7280]">
                        <span className="font-mono tabular-nums">
                          {currentTotalNet.toFixed(1).replace('.', ',')} / 200
                        </span>
                        <span className="font-mono tabular-nums">
                          {report.currentScore.meetsThreshold
                            ? `≈ ${report.currentScore.placementScore.toFixed(1).replace('.', ',')} p`
                            : 'Baraj altı'}
                        </span>
                      </div>
                      <RankMajorCaption
                        id="current-rank-summary"
                        estimatedRank={currentRank}
                        programResult={currentProgram}
                        meetsThreshold={report.currentScore.meetsThreshold}
                      />
                    </div>

                    <div className="rounded-md border border-[#e4e7ec] bg-[#fafafa] p-3">
                      <span className="block text-xs font-medium text-[#374151]">
                        Hedef net
                      </span>
                      <div className="mt-2 grid grid-cols-2 gap-2.5">
                        <label className="block">
                          <span className="block text-[11px] text-[#6b7280]">
                            TYT (/120)
                          </span>
                          <NumericInput
                            id="target-tyt-net-input"
                            value={Math.round(targetSessions.tytNet * 100) / 100}
                            min={0}
                            max={120}
                            step={0.25}
                            allowDecimals
                            ariaLabel="Hedef TYT neti (120 üzerinden)"
                            onCommit={(val) => updateTargetSessionNet('tyt', val)}
                            className="mt-1 w-full rounded border border-[#d1d5db] bg-white px-2.5 py-1.5 text-right font-mono text-sm font-medium tabular-nums text-[#111827] focus:border-[#1e3a5f] focus:outline-none focus:ring-1 focus:ring-[#1e3a5f]"
                          />
                        </label>
                        <label className="block">
                          <span className="block text-[11px] text-[#6b7280]">
                            {targetSessions.branchLabel} (/80)
                          </span>
                          <NumericInput
                            id="target-branch-net-input"
                            value={Math.round(targetSessions.branchNet * 100) / 100}
                            min={0}
                            max={80}
                            step={0.25}
                            allowDecimals
                            ariaLabel={`Hedef ${targetSessions.branchLabel} neti (80 üzerinden)`}
                            onCommit={(val) => updateTargetSessionNet('branch', val)}
                            className="mt-1 w-full rounded border border-[#d1d5db] bg-white px-2.5 py-1.5 text-right font-mono text-sm font-medium tabular-nums text-[#111827] focus:border-[#1e3a5f] focus:outline-none focus:ring-1 focus:ring-[#1e3a5f]"
                          />
                        </label>
                      </div>
                      <div className="mt-2 flex items-baseline justify-between gap-2 text-[11px] text-[#6b7280]">
                        <span className="font-mono tabular-nums">
                          {targetTotalNet.toFixed(1).replace('.', ',')} / 200
                        </span>
                        <span className="font-mono tabular-nums">
                          {report.targetScore.meetsThreshold
                            ? `≈ ${report.targetScore.placementScore.toFixed(1).replace('.', ',')} p`
                            : 'Baraj altı'}
                        </span>
                      </div>
                      <RankMajorCaption
                        id="target-rank-summary"
                        estimatedRank={targetRank}
                        programResult={targetProgram}
                        meetsThreshold={report.targetScore.meetsThreshold}
                      />
                    </div>
                  </div>
                )}

                {isTargetBelowCurrent && (
                  <p className="mt-1.5 text-[11px] text-[#6b7280]">
                    Hedef mevcut seviyenin altında; ek çalışma açığı 0 saat olarak
                    hesaplanıyor.
                  </p>
                )}

                <p className="mt-2 text-[10.5px] leading-snug text-[#6b7280]">
                  Sıralamalar 2026 ÖSYM ham puan yığılma tablosundan, örnek bölümler
                  2026 YÖK Atlas/ÖSYM verilerinden alınır; tercih için{' '}
                  <span className="font-medium text-[#4b5563]">yokatlas.yok.gov.tr</span>{' '}
                  esas alınmalıdır.
                </p>
              </div>

              {/* 3. Time & Diploma essentials */}
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor="days-input"
                      className="text-xs font-medium text-[#4b5563]"
                    >
                      3. Sınava kalan süre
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
                  <div className="mt-1.5 flex items-center gap-1.5">
                    {QUICK_DAYS.map((opt) => (
                      <button
                        key={opt.days}
                        type="button"
                        onClick={() =>
                          persistInput((prev) => ({ ...prev, daysUntilExam: opt.days }))
                        }
                        className={`rounded px-2 py-0.5 text-[11px] transition-colors cursor-pointer ${
                          input.daysUntilExam === opt.days
                            ? 'bg-[#1e3a5f] text-white'
                            : 'bg-[#f4f5f7] text-[#4b5563] hover:text-[#111827]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor="hours-input"
                      className="text-xs font-medium text-[#4b5563]"
                    >
                      4. Günlük çalışma süresi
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
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#6b7280]">
                    <span className="font-mono tabular-nums">
                      Etkin: {report.effectiveDailyHours.toFixed(1)} sa/gün
                    </span>
                    <span className="font-mono tabular-nums">
                      {input.studyDaysPerWeek} gün/hf
                    </span>
                  </div>
                </div>
              </div>

              {/* 4. Diploma grade (bug-free typing) */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#e4e7ec] pt-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <label
                    htmlFor="diploma-input"
                    className="text-xs font-medium text-[#4b5563]"
                  >
                    Diploma notu (50–100)
                  </label>
                  <NumericInput
                    id="diploma-input"
                    value={input.diplomaGrade}
                    min={50}
                    max={100}
                    step={0.5}
                    allowDecimals
                    ariaLabel="Diploma notu"
                    onCommit={(val) =>
                      persistInput((prev) => ({ ...prev, diplomaGrade: val }))
                    }
                    className="w-20 rounded border border-[#d1d5db] bg-white px-2.5 py-1.5 text-right font-mono text-sm tabular-nums text-[#111827] focus:border-[#1e3a5f] focus:outline-none focus:ring-1 focus:ring-[#1e3a5f]"
                  />
                  <span className="font-mono text-xs tabular-nums text-[#6b7280]">
                    → +{report.currentScore.obpContribution.toFixed(1).replace('.', ',')} p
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
                  Kırık OBP
                </label>
              </div>

              {/* Collapsible: Individual subject nets */}
              <div className="mt-4 border-t border-[#e4e7ec] pt-3">
                <button
                  type="button"
                  aria-expanded={showNetEditor}
                  onClick={() => setShowNetEditor((v) => !v)}
                  className="flex w-full items-center justify-between gap-3 py-1.5 text-left cursor-pointer"
                >
                  <div>
                    <span className="text-xs font-semibold text-[#111827]">
                      Ders bazlı netleri elle düzenle
                    </span>
                    <span className="ml-2 font-mono text-xs tabular-nums text-[#6b7280]">
                      ({currentTotalNet.toFixed(1).replace('.', ',')} →{' '}
                      {targetTotalNet.toFixed(1).replace('.', ',')} toplam net)
                    </span>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#6b7280] transition-transform ${
                      showNetEditor ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {showNetEditor && (
                  <div className="mt-2">
                    <SubjectNetEditor
                      track={input.track}
                      currentNets={input.currentNets}
                      targetNets={input.targetNets}
                      onChangeCurrent={updateCurrentNet}
                      onChangeTarget={updateTargetNet}
                    />
                  </div>
                )}
              </div>

              {/* Collapsible: Advanced parameters */}
              <div className="mt-3 border-t border-[#e4e7ec] pt-3">
                <button
                  type="button"
                  aria-expanded={showAdvanced}
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="flex w-full items-center justify-between gap-3 py-1.5 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-[#111827]">
                      İnce ayarlar
                    </span>
                    <span className="ml-2 text-xs text-[#6b7280]">
                      {input.studyDaysPerWeek} gün · {input.sleepHours.toFixed(1)}s uyku · %
                      {Math.round((input.frictionRate ?? 0.15) * 100)} sapma ·{' '}
                      {BASELINE_PACES[input.baselinePace ?? 'standard'].shortLabel} ·{' '}
                      {STUDY_METHODS[input.studyMethod].shortLabel}
                    </span>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#6b7280] transition-transform ${
                      showAdvanced ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {showAdvanced && (
                  <div className="mt-4 space-y-5 pb-1">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <label
                            htmlFor="study-days-input"
                            className="text-xs font-medium text-[#4b5563]"
                          >
                            Haftalık gün
                          </label>
                          <span className="font-mono text-xs font-medium tabular-nums text-[#111827]">
                            {input.studyDaysPerWeek} gün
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
                            htmlFor="sleep-input"
                            className="text-xs font-medium text-[#4b5563]"
                          >
                            Günlük uyku
                          </label>
                          <span className="font-mono text-xs font-medium tabular-nums text-[#111827]">
                            {input.sleepHours.toFixed(1)} sa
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

                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <label
                            htmlFor="friction-input"
                            className="text-xs font-medium text-[#4b5563]"
                          >
                            Sapma payı
                          </label>
                          <span className="font-mono text-xs font-medium tabular-nums text-[#111827]">
                            %{Math.round((input.frictionRate ?? 0.15) * 100)}
                          </span>
                        </div>
                        <input
                          id="friction-input"
                          type="range"
                          min={0}
                          max={40}
                          step={1}
                          value={Math.round((input.frictionRate ?? 0.15) * 100)}
                          onChange={(e) =>
                            persistInput((prev) => ({
                              ...prev,
                              frictionRate: Number(e.target.value) / 100,
                            }))
                          }
                          className="mt-2 w-full cursor-pointer"
                        />
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-medium text-[#4b5563]">
                        Başlangıç altyapısı
                      </span>
                      <div
                        className="mt-1.5 grid grid-cols-3 gap-1 rounded-md bg-[#f4f5f7] p-1"
                        role="group"
                        aria-label="Başlangıç altyapısı seçimi"
                      >
                        {PACE_IDS.map((pid) => {
                          const meta = BASELINE_PACES[pid];
                          const active = (input.baselinePace ?? 'standard') === pid;
                          return (
                            <button
                              key={pid}
                              type="button"
                              aria-pressed={active}
                              onClick={() =>
                                persistInput((prev) => ({ ...prev, baselinePace: pid }))
                              }
                              className={`rounded px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                                active
                                  ? 'bg-white text-[#111827] shadow-xs'
                                  : 'text-[#4b5563] hover:text-[#111827]'
                              }`}
                            >
                              {meta.shortLabel} (×{meta.multiplier.toFixed(2)})
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-medium text-[#4b5563]">
                        Çalışma yöntemi
                      </span>
                      <div
                        className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-3"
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
                              className={`rounded-md border px-3 py-2 text-left transition-colors cursor-pointer ${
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
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right column: Clean Live Summary */}
            <aside
              aria-label="Hesaplanan sonuç özeti"
              className="min-w-0 lg:col-span-5 lg:sticky lg:top-20"
            >
              <div className="rounded-lg border border-[#e4e7ec] bg-white p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-[#6b7280]">
                    Beklenen Puan ({TRACK_DEFINITIONS[input.track].shortName})
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                      report.feasibility === 'sufficient'
                        ? 'text-[#166534]'
                        : report.feasibility === 'tight'
                        ? 'text-[#92400e]'
                        : 'text-[#991b1b]'
                    }`}
                  >
                    {report.feasibility === 'sufficient' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {report.feasibilityLabel}
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-baseline gap-2.5">
                  <span className="font-mono text-4xl font-semibold tracking-tight tabular-nums text-[#111827]">
                    {report.projectedScore.meetsThreshold
                      ? report.projectedScore.placementScore.toFixed(1).replace('.', ',')
                      : '—'}
                  </span>
                  {report.projectedScore.meetsThreshold && (
                    <span className="font-mono text-xs tabular-nums text-[#6b7280]">
                      ({report.projectedScore.uncertaintyLow.toFixed(0)}–
                      {report.projectedScore.uncertaintyHigh.toFixed(0)} ÖSYM bandı)
                    </span>
                  )}
                </div>

                {report.projectedScore.meetsThreshold && (
                  <p className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 font-mono text-[11px] tabular-nums text-[#4b5563]">
                    <span>Hız bandı:</span>
                    <span className="whitespace-nowrap">
                      −%20 {report.sensitivity.slowerScore.toFixed(1).replace('.', ',')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap text-[#111827]">
                      Merkezi {report.sensitivity.centralScore.toFixed(1).replace('.', ',')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">
                      +%20 {report.sensitivity.fasterScore.toFixed(1).replace('.', ',')}
                    </span>
                  </p>
                )}

                <dl className="mt-4 divide-y divide-[#e4e7ec] border-t border-[#e4e7ec] text-xs">
                  <div className="flex items-baseline justify-between py-2">
                    <dt className="text-[#4b5563]">Mevcut → Hedef</dt>
                    <dd className="font-mono tabular-nums text-[#111827]">
                      {report.currentScore.meetsThreshold
                        ? report.currentScore.placementScore.toFixed(1).replace('.', ',')
                        : 'Baraj altı'}{' '}
                      →{' '}
                      {report.targetScore.meetsThreshold
                        ? report.targetScore.placementScore.toFixed(1).replace('.', ',')
                        : '—'}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between py-2">
                    <dt className="text-[#4b5563]">Net etkin süre / Gereken</dt>
                    <dd className="font-mono font-medium tabular-nums text-[#111827]">
                      {Math.round(report.totalEffectiveHoursRemaining)} /{' '}
                      {Math.round(report.totalEffectiveHoursNeeded)} sa
                    </dd>
                  </div>
                </dl>

                {/* Progress bar */}
                <div className="mt-3">
                  <div className="flex items-baseline justify-between text-xs text-[#6b7280]">
                    <span>Kapasite / hedef oranı</span>
                    <span className="font-mono tabular-nums text-[#111827]">
                      %{Math.round(report.coverageRatio * 100)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#e5e7eb]">
                    <div
                      className={`h-full transition-all duration-200 ${
                        report.feasibility === 'overload' ||
                        report.feasibility === 'insufficient'
                          ? 'bg-[#991b1b]'
                          : report.feasibility === 'sufficient'
                          ? 'bg-[#1e3a5f]'
                          : 'bg-[#92400e]'
                      }`}
                      style={{ width: `${coveragePercent}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-3 no-print">
                  <a
                    href="#haftalik-plan"
                    className="inline-flex flex-1 items-center justify-center rounded-md bg-[#1e3a5f] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#162c49] transition-colors"
                  >
                    Haftalık Planı Gör
                  </a>
                  <button
                    type="button"
                    aria-expanded={showBreakdown}
                    onClick={() => setShowBreakdown((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#4b5563] hover:text-[#111827] cursor-pointer whitespace-nowrap"
                  >
                    Hesap detayı
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${
                        showBreakdown ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                {showBreakdown && (
                  <div className="mt-4 border-t border-[#e4e7ec] pt-3 space-y-2.5 text-xs">
                    <p className="leading-relaxed text-[#374151]">
                      {report.verdictSummary}
                    </p>
                    <dl className="divide-y divide-[#e4e7ec] text-xs">
                      <div className="flex items-baseline justify-between py-1.5">
                        <dt className="text-[#4b5563]">Ham planlanan süre</dt>
                        <dd className="font-mono tabular-nums text-[#6b7280]">
                          {Math.round(report.deductions.rawHoursRemaining)} sa
                        </dd>
                      </div>
                      <div className="flex items-baseline justify-between py-1.5">
                        <dt className="text-[#4b5563]">Odak, uyku ve yöntem sonrası</dt>
                        <dd className="font-mono tabular-nums text-[#374151]">
                          {Math.round(report.deductions.afterRestPenaltyHours)} sa
                        </dd>
                      </div>
                      <div className="flex items-baseline justify-between py-1.5">
                        <dt className="text-[#4b5563]">Optimal tekrar aralığı (ISI)</dt>
                        <dd className="font-mono tabular-nums text-[#111827]">
                          {report.spacing.optimalIntervalDays} gün (%
                          {Math.round(report.spacing.optimalGapRatio * 100)})
                        </dd>
                      </div>
                    </dl>
                    {report.warnings.map((w) => (
                      <p key={w} className="flex items-start gap-2 text-[#4b5563]">
                        <Info
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#64748b]"
                          aria-hidden="true"
                        />
                        <span>{w}</span>
                      </p>
                    ))}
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
