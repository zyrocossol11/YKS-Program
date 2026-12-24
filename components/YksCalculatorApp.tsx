'use client';

import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ChevronDown, Eraser } from 'lucide-react';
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
  type MockExamEntry,
  type SimulationInput,
} from '@/lib/yks-engine';
import {
  estimateRankFromRawScore,
  findMostLikelyProgram,
  formatRankTr,
  type ProgramMatchResult,
} from '@/lib/yks-rankings';
import { SiteHeader, type ActiveView } from './SiteHeader';
import { OpticalRadioGroup, type OpticalOption } from './OpticalRadioGroup';
import { ElasticSlider } from './ElasticSlider';
import { OdometerScore } from './OdometerScore';
import { BendingCapacityLine } from './BendingCapacityLine';
import { SubjectNetEditor } from './SubjectNetEditor';
import { TauCalibrationEditor } from './TauCalibrationEditor';
import { NumericInput } from './NumericInput';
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

const TRACK_OPTIONS: OpticalOption<TrackId>[] = TRACK_IDS.map((tid) => ({
  value: tid,
  label: TRACK_DEFINITIONS[tid].shortName,
  bubbleText: tid.slice(0, 1),
  ariaLabel: `${TRACK_DEFINITIONS[tid].name} puan türü`,
}));

const DAY_OPTIONS: OpticalOption<number>[] = [3, 4, 5, 6, 7].map((d) => ({
  value: d,
  label: `${d} gün`,
  bubbleText: String(d),
  ariaLabel: `Haftada ${d} gün çalışma`,
}));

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
    const subjectMocks: Partial<Record<SubjectKey, MockExamEntry[]>> = {};
    if (parsed.subjectMocks && typeof parsed.subjectMocks === 'object') {
      for (const [k, list] of Object.entries(parsed.subjectMocks)) {
        if (Array.isArray(list)) {
          const validRows = list.filter(
            (item): item is MockExamEntry =>
              Boolean(item) &&
              typeof item === 'object' &&
              typeof item.id === 'string' &&
              typeof item.net === 'number' &&
              Number.isFinite(item.net) &&
              typeof item.hoursSincePrev === 'number' &&
              Number.isFinite(item.hoursSincePrev)
          );
          if (validRows.length > 0) {
            subjectMocks[k as SubjectKey] = validRows;
          }
        }
      }
    }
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
      subjectMocks,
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

function describeGapInWords(
  meetsCurrent: boolean,
  meetsTarget: boolean,
  shortfall: number,
  surplus: number,
  isOverload: boolean
): { text: string; toneClass: string } {
  if (!meetsCurrent || !meetsTarget) {
    return {
      text: 'Puan hesaplamak için en az temel derslerde 0,5 net gerekir.',
      toneClass: 'text-[#a6adc8]',
    };
  }
  if (isOverload) {
    return {
      text: 'Günlük tempo veya uyku sınırı sürdürülebilir aralığın dışında.',
      toneClass: 'text-[#f38ba8]',
    };
  }
  if (shortfall > 0.4) {
    return {
      text: `Hedefin ${shortfall.toFixed(1).replace('.', ',')} puan gerisinde.`,
      toneClass: 'text-[#f38ba8]',
    };
  }
  if (surplus > 0.4) {
    return {
      text: `Hedefin ${surplus.toFixed(1).replace('.', ',')} puan önünde.`,
      toneClass: 'text-[#a6e3a1]',
    };
  }
  return {
    text: 'Hedefe tam yetişiyor.',
    toneClass: 'text-[#a6e3a1]',
  };
}

function RankMajorLine({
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
    <div id={id} className="mt-2 pt-2 border-t border-[#313244] text-xs leading-snug">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-medium tabular-nums text-[#f9e2af]">
          {meetsThreshold && estimatedRank !== null
            ? `Yaklaşık ${formatRankTr(estimatedRank)}. sıra`
            : 'Baraj altı'}
        </span>
        <span className="text-[11px] text-[#a6adc8] whitespace-nowrap">2026 ham puan</span>
      </div>
      <p className="mt-0.5 text-[#a6adc8] break-words">
        {programResult.match ? (
          <>
            Olası program:{' '}
            <span className="text-[#cdd6f4]">
              {programResult.match.university} {programResult.match.major}
            </span>{' '}
            <span className="tabular-nums">({formatRankTr(programResult.match.rank)})</span>
          </>
        ) : (
          programResult.note ?? 'Uygun program bulunamadı'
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

  const [activeView, setActiveView] = useState<ActiveView>('calculator');
  const [entryMode, setEntryMode] = useState<'score' | 'net'>('score');
  const [showNetEditor, setShowNetEditor] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isErasing, setIsErasing] = useState(false);
  const eraseTimerRef = useRef<number | null>(null);

  const input = useMemo(() => parseStoredInput(rawStored), [rawStored]);

  const persistInput = useCallback((updater: (prev: SimulationInput) => SimulationInput) => {
    const current = parseStoredInput(getStorageSnapshot());
    const next = updater(current);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors in restricted browsing contexts
    }
    window.dispatchEvent(new Event(STORAGE_EVENT));
  }, []);

  const report = useMemo(() => buildSimulationReport(input), [input]);

  const handleReset = () => {
    if (eraseTimerRef.current !== null) {
      window.clearTimeout(eraseTimerRef.current);
    }
    setIsErasing(true);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(STORAGE_EVENT));
    eraseTimerRef.current = window.setTimeout(() => {
      setIsErasing(false);
    }, 480);
  };

  const handleChangeView = (view: ActiveView) => {
    setActiveView(view);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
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

  const updateSubjectMocks = (key: SubjectKey, mocks: MockExamEntry[]) => {
    persistInput((prev) => ({
      ...prev,
      subjectMocks: {
        ...(prev.subjectMocks ?? {}),
        [key]: mocks,
      },
    }));
  };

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

  const gapCopy = describeGapInWords(
    report.currentScore.meetsThreshold,
    report.targetScore.meetsThreshold,
    report.scoreShortfall,
    report.scoreSurplus,
    report.feasibility === 'overload'
  );

  const calibratedCount = report.tauCalibrations.filter((c) => !c.usedDefault).length;

  return (
    <div className="min-h-screen bg-[#1e1e2e] text-[#cdd6f4]">
      <SiteHeader activeView={activeView} onChangeView={handleChangeView} />

      {activeView === 'evidence' ? (
        <main className="pb-16">
          <AcademicEvidenceSection />
        </main>
      ) : (
        <main className="pb-20 lg:pb-12">
          <section
            id="hesaplayici"
            className="mx-auto max-w-6xl scroll-mt-16 px-4 pt-8 pb-10 sm:px-6 lg:px-8"
          >
            <div className="max-w-2xl pb-6 border-b border-[#313244] no-print">
              <h1 className="font-display text-[clamp(1.9rem,3.6vw,2.6rem)] font-semibold leading-[1.12] tracking-tight text-[#cdd6f4] text-balance">
                YKS puan ve çalışma planı
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#a6adc8] text-pretty">
                Puan türünü, mevcut ve hedef durumunu, günlük süreni seç; tahmini puan
                aralığını ve haftalık dağılımı anında gör.
              </p>
            </div>

            {/* Desktop: inputs left, sticky result right. Mobile: single column */}
            <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-12 no-print">
              {/* Left column: Minimal inputs with rubber eraser overlay */}
              <div className="relative min-w-0 lg:col-span-7 overflow-hidden">
                {isErasing && (
                  <div
                    aria-hidden="true"
                    className="eraser-sweep-active pointer-events-none absolute inset-y-0 left-0 z-20 w-24 bg-[#f9e2af]/85"
                  />
                )}

                <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#313244]">
                  <h2 className="font-display text-lg font-semibold text-[#cdd6f4]">
                    Bilgilerini gir
                  </h2>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex min-h-[44px] items-center gap-2 px-2 text-sm font-medium text-[#a6adc8] hover:text-[#f9e2af] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
                  >
                    <Eraser className="h-4 w-4" aria-hidden="true" />
                    Sıfırla
                  </button>
                </div>

                <div className="divide-y divide-[#313244]">
                  {/* 1. Exam track — Turkish optical answer sheet bubbles */}
                  <div className="py-6">
                    <OpticalRadioGroup
                      legend="Puan türü"
                      name="track-choice"
                      options={TRACK_OPTIONS}
                      value={input.track}
                      columnsClass="grid grid-cols-4 gap-x-1 gap-y-2 sm:flex sm:flex-wrap sm:gap-x-5"
                      onChange={(tid) => persistInput((prev) => ({ ...prev, track: tid }))}
                    />
                  </div>

                  {/* 2. Manual current & target (score OR TYT/AYT nets) */}
                  <div className="py-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-sm font-medium text-[#cdd6f4]">
                        Mevcut ve hedef
                      </span>
                      <div
                        className="inline-flex items-center gap-4"
                        role="group"
                        aria-label="Giriş şekli"
                      >
                        <button
                          type="button"
                          aria-pressed={entryMode === 'score'}
                          onClick={() => setEntryMode('score')}
                          className={`min-h-[44px] border-b-2 px-1 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af] ${
                            entryMode === 'score'
                              ? 'border-[#f9e2af] text-[#f9e2af]'
                              : 'border-transparent text-[#a6adc8] hover:text-[#cdd6f4]'
                          }`}
                        >
                          Puan ile
                        </button>
                        <button
                          type="button"
                          aria-pressed={entryMode === 'net'}
                          onClick={() => setEntryMode('net')}
                          className={`min-h-[44px] border-b-2 px-1 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af] ${
                            entryMode === 'net'
                              ? 'border-[#f9e2af] text-[#f9e2af]'
                              : 'border-transparent text-[#a6adc8] hover:text-[#cdd6f4]'
                          }`}
                        >
                          Net ile
                        </button>
                      </div>
                    </div>

                    {entryMode === 'score' ? (
                      <div className="mt-4 grid grid-cols-1 gap-8 sm:grid-cols-2">
                        <div>
                          <div className="flex items-baseline justify-between gap-3">
                            <label
                              htmlFor="current-score-input"
                              className="text-sm text-[#a6adc8]"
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
                              className="w-24 min-h-[44px] border-b border-[#45475a] bg-[#181825] px-2.5 text-right text-base font-medium tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                            />
                          </div>
                          <div className="mt-1">
                            <ElasticSlider
                              id="current-score-slider"
                              min={scoreBounds.min}
                              max={scoreBounds.max}
                              step={1}
                              value={currentPlacementDisplay}
                              ariaLabel="Mevcut yerleştirme puanı kaydırıcısı"
                              onChange={updateCurrentScore}
                            />
                          </div>
                          <div className="flex items-baseline justify-between text-xs tabular-nums text-[#a6adc8]">
                            <span>
                              {report.currentScore.meetsThreshold
                                ? `TYT ${currentSessions.tytNet.toFixed(0)}, ${currentSessions.branchLabel} ${currentSessions.branchNet.toFixed(0)}`
                                : 'Baraj altı'}
                            </span>
                            <span>
                              {scoreBounds.min.toFixed(0)}–{scoreBounds.max.toFixed(0)}
                            </span>
                          </div>
                          <RankMajorLine
                            id="current-rank-summary"
                            estimatedRank={currentRank}
                            programResult={currentProgram}
                            meetsThreshold={report.currentScore.meetsThreshold}
                          />
                        </div>

                        <div>
                          <div className="flex items-baseline justify-between gap-3">
                            <label
                              htmlFor="target-score-input"
                              className="text-sm text-[#a6adc8]"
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
                              className="w-24 min-h-[44px] border-b border-[#45475a] bg-[#181825] px-2.5 text-right text-base font-medium tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                            />
                          </div>
                          <div className="mt-1">
                            <ElasticSlider
                              id="target-score-slider"
                              min={scoreBounds.min}
                              max={scoreBounds.max}
                              step={1}
                              value={targetPlacementDisplay}
                              ariaLabel="Hedef yerleştirme puanı kaydırıcısı"
                              onChange={updateTargetScore}
                            />
                          </div>
                          <div className="flex items-baseline justify-between text-xs tabular-nums text-[#a6adc8]">
                            <span>
                              {report.targetScore.meetsThreshold
                                ? `TYT ${targetSessions.tytNet.toFixed(0)}, ${targetSessions.branchLabel} ${targetSessions.branchNet.toFixed(0)}`
                                : 'Baraj altı'}
                            </span>
                            <span>
                              {scoreBounds.min.toFixed(0)}–{scoreBounds.max.toFixed(0)}
                            </span>
                          </div>
                          <RankMajorLine
                            id="target-rank-summary"
                            estimatedRank={targetRank}
                            programResult={targetProgram}
                            meetsThreshold={report.targetScore.meetsThreshold}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="mt-4 grid grid-cols-1 gap-8 sm:grid-cols-2">
                        <div>
                          <span className="block text-sm text-[#a6adc8]">Mevcut net</span>
                          <div className="mt-3 grid grid-cols-2 gap-4">
                            <label className="block">
                              <span className="block text-xs text-[#a6adc8]">TYT (120)</span>
                              <NumericInput
                                id="current-tyt-net-input"
                                value={Math.round(currentSessions.tytNet * 100) / 100}
                                min={0}
                                max={120}
                                step={0.25}
                                allowDecimals
                                ariaLabel="Mevcut TYT neti"
                                onCommit={(val) => updateCurrentSessionNet('tyt', val)}
                                className="mt-1 w-full min-h-[44px] border-b border-[#45475a] bg-[#181825] px-2.5 text-right text-base font-medium tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                              />
                            </label>
                            <label className="block">
                              <span className="block text-xs text-[#a6adc8]">
                                {currentSessions.branchLabel} (80)
                              </span>
                              <NumericInput
                                id="current-branch-net-input"
                                value={Math.round(currentSessions.branchNet * 100) / 100}
                                min={0}
                                max={80}
                                step={0.25}
                                allowDecimals
                                ariaLabel={`Mevcut ${currentSessions.branchLabel} neti`}
                                onCommit={(val) => updateCurrentSessionNet('branch', val)}
                                className="mt-1 w-full min-h-[44px] border-b border-[#45475a] bg-[#181825] px-2.5 text-right text-base font-medium tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                              />
                            </label>
                          </div>
                          <div className="mt-2 flex items-baseline justify-between text-xs tabular-nums text-[#a6adc8]">
                            <span>{currentTotalNet.toFixed(1).replace('.', ',')} / 200 net</span>
                            <span>
                              {report.currentScore.meetsThreshold
                                ? `Yaklaşık ${report.currentScore.placementScore.toFixed(1).replace('.', ',')} puan`
                                : 'Baraj altı'}
                            </span>
                          </div>
                          <RankMajorLine
                            id="current-rank-summary"
                            estimatedRank={currentRank}
                            programResult={currentProgram}
                            meetsThreshold={report.currentScore.meetsThreshold}
                          />
                        </div>

                        <div>
                          <span className="block text-sm text-[#a6adc8]">Hedef net</span>
                          <div className="mt-3 grid grid-cols-2 gap-4">
                            <label className="block">
                              <span className="block text-xs text-[#a6adc8]">TYT (120)</span>
                              <NumericInput
                                id="target-tyt-net-input"
                                value={Math.round(targetSessions.tytNet * 100) / 100}
                                min={0}
                                max={120}
                                step={0.25}
                                allowDecimals
                                ariaLabel="Hedef TYT neti"
                                onCommit={(val) => updateTargetSessionNet('tyt', val)}
                                className="mt-1 w-full min-h-[44px] border-b border-[#45475a] bg-[#181825] px-2.5 text-right text-base font-medium tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                              />
                            </label>
                            <label className="block">
                              <span className="block text-xs text-[#a6adc8]">
                                {targetSessions.branchLabel} (80)
                              </span>
                              <NumericInput
                                id="target-branch-net-input"
                                value={Math.round(targetSessions.branchNet * 100) / 100}
                                min={0}
                                max={80}
                                step={0.25}
                                allowDecimals
                                ariaLabel={`Hedef ${targetSessions.branchLabel} neti`}
                                onCommit={(val) => updateTargetSessionNet('branch', val)}
                                className="mt-1 w-full min-h-[44px] border-b border-[#45475a] bg-[#181825] px-2.5 text-right text-base font-medium tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                              />
                            </label>
                          </div>
                          <div className="mt-2 flex items-baseline justify-between text-xs tabular-nums text-[#a6adc8]">
                            <span>{targetTotalNet.toFixed(1).replace('.', ',')} / 200 net</span>
                            <span>
                              {report.targetScore.meetsThreshold
                                ? `Yaklaşık ${report.targetScore.placementScore.toFixed(1).replace('.', ',')} puan`
                                : 'Baraj altı'}
                            </span>
                          </div>
                          <RankMajorLine
                            id="target-rank-summary"
                            estimatedRank={targetRank}
                            programResult={targetProgram}
                            meetsThreshold={report.targetScore.meetsThreshold}
                          />
                        </div>
                      </div>
                    )}

                    {isTargetBelowCurrent && (
                      <p className="mt-3 text-xs text-[#a6adc8]">
                        Hedef mevcut seviyenin altında; ek çalışma açığı sıfır olarak hesaplanıyor.
                      </p>
                    )}

                    <p className="mt-3 text-xs text-[#a6adc8]">
                      Sıralamalar 2026 ÖSYM ham puan verisinden, örnek bölümler 2026 YÖK Atlas
                      verisinden alınır; tercih için yokatlas.yok.gov.tr esas alınmalıdır.
                    </p>
                  </div>

                  {/* 3. Timeline & Daily study hours */}
                  <div className="py-6 grid grid-cols-1 gap-8 sm:grid-cols-2">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <label htmlFor="days-input" className="text-sm font-medium text-[#cdd6f4]">
                          Sınava kalan süre
                        </label>
                        <span className="text-base font-semibold tabular-nums text-[#f9e2af]">
                          {input.daysUntilExam} gün
                        </span>
                      </div>
                      <ElasticSlider
                        id="days-input"
                        min={7}
                        max={365}
                        step={1}
                        value={input.daysUntilExam}
                        ariaLabel="Sınava kalan gün sayısı"
                        onChange={(val) =>
                          persistInput((prev) => ({ ...prev, daysUntilExam: val }))
                        }
                      />
                      <div className="flex items-center gap-4">
                        {QUICK_DAYS.map((opt) => (
                          <button
                            key={opt.days}
                            type="button"
                            onClick={() =>
                              persistInput((prev) => ({ ...prev, daysUntilExam: opt.days }))
                            }
                            className={`min-h-[44px] text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af] ${
                              input.daysUntilExam === opt.days
                                ? 'text-[#f9e2af] underline underline-offset-4'
                                : 'text-[#a6adc8] hover:text-[#cdd6f4]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <label htmlFor="hours-input" className="text-sm font-medium text-[#cdd6f4]">
                          Günlük çalışma süresi
                        </label>
                        <span className="text-base font-semibold tabular-nums text-[#f9e2af]">
                          {input.dailyRawHours.toFixed(1).replace('.', ',')} saat
                        </span>
                      </div>
                      <ElasticSlider
                        id="hours-input"
                        min={1}
                        max={12}
                        step={0.5}
                        value={input.dailyRawHours}
                        ariaLabel="Günlük çalışma süresi"
                        onChange={(val) =>
                          persistInput((prev) => ({ ...prev, dailyRawHours: val }))
                        }
                      />
                      <p className="text-xs tabular-nums text-[#a6adc8]">
                        Verimli karşılığı günde {report.effectiveDailyHours.toFixed(1).replace('.', ',')} saat
                      </p>
                    </div>
                  </div>

                  {/* 4. Weekly study days — Turkish optical answer sheet bubbles */}
                  <div className="py-6">
                    <OpticalRadioGroup
                      legend="Haftalık çalışma günü"
                      name="study-days-choice"
                      options={DAY_OPTIONS}
                      value={input.studyDaysPerWeek}
                      onChange={(days) =>
                        persistInput((prev) => ({ ...prev, studyDaysPerWeek: days }))
                      }
                    />
                  </div>

                  {/* 5. Diploma grade (plain Turkish, zero OBP jargon) */}
                  <div className="py-6 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <label htmlFor="diploma-input" className="text-sm font-medium text-[#cdd6f4]">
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
                        className="w-20 min-h-[44px] border-b border-[#45475a] bg-[#181825] px-2.5 text-right text-base tabular-nums text-[#cdd6f4] focus:border-[#f9e2af] focus:outline-none"
                      />
                      <span className="text-xs tabular-nums text-[#a6adc8]">
                        +{report.currentScore.obpContribution.toFixed(1).replace('.', ',')} puan katkı
                      </span>
                    </div>

                    <label className="inline-flex min-h-[44px] items-center gap-2.5 text-sm text-[#cdd6f4] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={input.isBrokenOBP}
                        onChange={(e) =>
                          persistInput((prev) => ({ ...prev, isBrokenOBP: e.target.checked }))
                        }
                        className="h-5 w-5 accent-[#f9e2af]"
                      />
                      Geçen yıl yerleştim (katkı yarıya iner)
                    </label>
                  </div>

                  {/* Disclosure 1: Per-subject nets */}
                  <div className="py-2">
                    <button
                      type="button"
                      aria-expanded={showNetEditor}
                      onClick={() => setShowNetEditor((v) => !v)}
                      className="flex min-h-[52px] w-full items-center justify-between gap-3 py-2 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
                    >
                      <span className="text-sm font-medium text-[#cdd6f4]">
                        Ders bazlı netleri düzenle
                      </span>
                      <span className="inline-flex items-center gap-2 text-xs tabular-nums text-[#a6adc8]">
                        <span>
                          {currentTotalNet.toFixed(1).replace('.', ',')} →{' '}
                          {targetTotalNet.toFixed(1).replace('.', ',')}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 ${
                            showNetEditor ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </span>
                    </button>
                    {showNetEditor && (
                      <div className="pb-4">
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

                  {/* Disclosure 2: Advanced settings (includes optional personal speed calibration) */}
                  <div className="py-2">
                    <button
                      type="button"
                      aria-expanded={showAdvanced}
                      onClick={() => setShowAdvanced((v) => !v)}
                      className="flex min-h-[52px] w-full items-center justify-between gap-3 py-2 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
                    >
                      <span className="text-sm font-medium text-[#cdd6f4]">İnce ayarlar</span>
                      <span className="inline-flex items-center gap-2 text-xs text-[#a6adc8]">
                        <span className="hidden sm:inline">
                          Uyku, sapma, yöntem{calibratedCount > 0 ? `, ${calibratedCount} kişisel hız` : ''}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 ${
                            showAdvanced ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </span>
                    </button>

                    {showAdvanced && (
                      <div className="space-y-6 pb-5 pt-2">
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                          <div>
                            <div className="flex items-baseline justify-between gap-2">
                              <label htmlFor="sleep-input" className="text-sm text-[#cdd6f4]">
                                Günlük uyku
                              </label>
                              <span className="text-sm tabular-nums text-[#f9e2af]">
                                {input.sleepHours.toFixed(1).replace('.', ',')} sa
                              </span>
                            </div>
                            <ElasticSlider
                              id="sleep-input"
                              min={4}
                              max={10}
                              step={0.5}
                              value={input.sleepHours}
                              ariaLabel="Günlük uyku süresi"
                              onChange={(val) =>
                                persistInput((prev) => ({ ...prev, sleepHours: val }))
                              }
                            />
                          </div>

                          <div>
                            <div className="flex items-baseline justify-between gap-2">
                              <label htmlFor="friction-input" className="text-sm text-[#cdd6f4]">
                                Planlama sapma payı
                              </label>
                              <span className="text-sm tabular-nums text-[#f9e2af]">
                                %{Math.round((input.frictionRate ?? 0.15) * 100)}
                              </span>
                            </div>
                            <ElasticSlider
                              id="friction-input"
                              min={0}
                              max={40}
                              step={1}
                              value={Math.round((input.frictionRate ?? 0.15) * 100)}
                              ariaLabel="Planlama sapma payı yüzdesi"
                              onChange={(val) =>
                                persistInput((prev) => ({ ...prev, frictionRate: val / 100 }))
                              }
                            />
                          </div>
                        </div>

                        <div>
                          <span className="block text-sm text-[#cdd6f4]">Konu altyapısı</span>
                          <div
                            className="mt-2 flex flex-wrap gap-5"
                            role="group"
                            aria-label="Konu altyapısı seçimi"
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
                                  className={`min-h-[44px] border-b-2 px-1 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af] ${
                                    active
                                      ? 'border-[#f9e2af] text-[#f9e2af]'
                                      : 'border-transparent text-[#a6adc8] hover:text-[#cdd6f4]'
                                  }`}
                                >
                                  {meta.shortLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <span className="block text-sm text-[#cdd6f4]">Çalışma yöntemi</span>
                          <div
                            className="mt-2 flex flex-wrap gap-5"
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
                                  className={`min-h-[44px] border-b-2 px-1 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af] ${
                                    active
                                      ? 'border-[#f9e2af] text-[#f9e2af]'
                                      : 'border-transparent text-[#a6adc8] hover:text-[#cdd6f4]'
                                  }`}
                                >
                                  {meta.shortLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <TauCalibrationEditor
                          track={input.track}
                          subjectMocks={input.subjectMocks ?? {}}
                          calibrations={report.tauCalibrations}
                          onChangeMocks={updateSubjectMocks}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right column: Sticky minimalist result */}
              <aside
                aria-label="Hesaplanan sonuç"
                className="min-w-0 lg:col-span-5 lg:sticky lg:top-20 lg:border-l lg:border-[#313244] lg:pl-10"
              >
                <div className="space-y-6">
                  <div>
                    <p className="text-sm text-[#a6adc8]">
                      Beklenen puan ({TRACK_DEFINITIONS[input.track].shortName})
                    </p>
                    <div className="mt-1">
                      {report.projectedScore.meetsThreshold ? (
                        <OdometerScore
                          value={report.projectedScore.placementScore}
                          className="text-[clamp(3.2rem,6vw,4.5rem)] font-bold tracking-tight text-[#cdd6f4]"
                        />
                      ) : (
                        <span className="font-display text-5xl font-bold text-[#a6adc8]">—</span>
                      )}
                    </div>

                    {report.projectedScore.meetsThreshold && (
                      <p className="mt-2 text-sm tabular-nums text-[#a6adc8]">
                        Tahmini aralık:{' '}
                        <span className="text-[#cdd6f4]">
                          {report.sensitivity.slowerScore.toFixed(0)}–
                          {report.sensitivity.fasterScore.toFixed(0)} puan
                        </span>
                      </p>
                    )}

                    <p className={`mt-2 text-base font-medium ${gapCopy.toneClass}`}>
                      {gapCopy.text}
                    </p>
                  </div>

                  {/* Bending capacity line */}
                  <BendingCapacityLine
                    coverageRatio={report.coverageRatio}
                    isOverload={report.feasibility === 'overload'}
                  />

                  <dl className="divide-y divide-[#313244] border-t border-b border-[#313244] text-sm">
                    <div className="flex items-baseline justify-between gap-3 py-3">
                      <dt className="text-[#a6adc8]">Mevcut ve hedef</dt>
                      <dd className="tabular-nums text-[#cdd6f4] whitespace-nowrap">
                        {report.currentScore.meetsThreshold
                          ? report.currentScore.placementScore.toFixed(1).replace('.', ',')
                          : 'Baraj altı'}{' '}
                        / {report.targetScore.meetsThreshold
                          ? report.targetScore.placementScore.toFixed(1).replace('.', ',')
                          : '—'}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 py-3">
                      <dt className="text-[#a6adc8]">Verimli süre / gereken</dt>
                      <dd className="tabular-nums text-[#cdd6f4] whitespace-nowrap">
                        {Math.round(report.totalEffectiveHoursRemaining)} /{' '}
                        {Math.round(report.hoursNeededLow)}–{Math.round(report.hoursNeededHigh)} sa
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 py-3">
                      <dt className="text-[#a6adc8]">İlk tekrar aralığı</dt>
                      <dd className="tabular-nums text-[#cdd6f4] whitespace-nowrap">
                        {report.spacing.optimalIntervalDays} gün
                      </dd>
                    </div>
                  </dl>

                  {report.hasCeilingCappedTarget && (
                    <p
                      id="ceiling-cap-warning"
                      className="text-xs leading-relaxed text-[#f38ba8]"
                    >
                      Tam puan ({report.ceilingCappedSubjects.join(', ')}) güvenilir biçimde tahmin
                      edilemez; hesap ders başına soru sayısının 1 eksiğiyle sınırlandı.
                    </p>
                  )}

                  <a
                    href="#haftalik-plan"
                    className="inline-flex min-h-[48px] w-full items-center justify-center bg-[#f9e2af] px-6 text-sm font-semibold text-[#181825] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f9e2af]"
                  >
                    Haftalık planı gör
                  </a>

                  <p className="text-xs leading-relaxed text-[#a6adc8]">
                    Saat katsayıları başlangıç varsayımlarıdır. Ayrıntı için{' '}
                    <button
                      type="button"
                      onClick={() => handleChangeView('evidence')}
                      className="text-[#f9e2af] underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
                    >
                      Kanıtlar
                    </button>{' '}
                    bölümüne bakabilirsiniz.
                  </p>
                </div>
              </aside>
            </div>
          </section>

          <WeeklyPlanSection input={input} report={report} />

          {/* Compact mobile sticky score bar at the bottom (keeps aggregate sticky < 15%) */}
          <div
            aria-label="Hızlı puan özeti"
            className="fixed inset-x-0 bottom-0 z-20 flex h-14 items-center justify-between gap-3 border-t border-[#313244] bg-[#181825] px-4 lg:hidden no-print"
          >
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-xl font-bold tabular-nums text-[#cdd6f4]">
                  {report.projectedScore.meetsThreshold
                    ? report.projectedScore.placementScore.toFixed(1).replace('.', ',')
                    : '—'}
                </span>
                <span
                  className={`truncate text-xs font-medium ${
                    report.scoreShortfall > 0.4 || report.feasibility === 'overload'
                      ? 'text-[#f38ba8]'
                      : 'text-[#a6e3a1]'
                  }`}
                >
                  {gapCopy.text}
                </span>
              </div>
            </div>
            <a
              href="#haftalik-plan"
              className="inline-flex min-h-[40px] shrink-0 items-center bg-[#f9e2af] px-3.5 text-xs font-semibold text-[#181825] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#f9e2af]"
            >
              Planım
            </a>
          </div>
        </main>
      )}

      <footer className="border-t border-[#313244] bg-[#181825] no-print">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-[#a6adc8] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>YKS Program Hesaplayıcısı. Hesaplamalar tarayıcıda çalışır, veri toplanmaz.</p>
          <p>Resmi kurallar için her zaman ÖSYM’nin güncel YKS kılavuzunu esas alın.</p>
        </div>
      </footer>
    </div>
  );
}
