import {
  STUDY_METHODS,
  SUBJECT_DEFINITIONS,
  TRACK_DEFINITIONS,
  TURKISH_WEEKDAYS,
  type StudyMethod,
  type SubjectKey,
  type TrackId,
} from './yks-data';

/** Fraction of total effective study time reserved for timed mock exams and error review */
export const MOCK_EXAM_OVERHEAD_RATIO = 0.2;

export interface SimulationInput {
  track: TrackId;
  daysUntilExam: number;
  studyDaysPerWeek: number;
  dailyRawHours: number;
  sleepHours: number;
  /** Fraction of planned schedule actually lost to real-world friction (0.10 - 0.35, default 0.22) */
  frictionRate?: number;
  diplomaGrade: number;
  isBrokenOBP: boolean;
  studyMethod: StudyMethod;
  currentNets: Record<SubjectKey, number>;
  targetNets: Record<SubjectKey, number>;
}

export interface ScoreBreakdown {
  tytPoints: number;
  branchPoints: number;
  rawScore: number;
  obpRaw: number;
  obpContribution: number;
  placementScore: number;
  uncertaintyLow: number;
  uncertaintyHigh: number;
  meetsThreshold: boolean;
}

export interface SpacingPlan {
  optimalGapRatio: number;
  optimalIntervalDays: number;
  reviewMilestonesDays: number[];
  retentionNote: string;
}

export interface BreakPolicy {
  blockMinutes: number;
  microBreakMinutes: number;
  recoveryBreakMinutes: number;
  summary: string;
}

export interface SubjectPriority {
  key: SubjectKey;
  label: string;
  shortLabel: string;
  exam: 'TYT' | 'AYT' | 'YDT';
  cognitiveLoad: 'high' | 'medium';
  currentNet: number;
  targetNet: number;
  projectedNet: number;
  maxQuestions: number;
  netGap: number;
  weightShare: number;
  marginalPointsPerNet: number;
  estimatedEffectiveHoursNeeded: number;
  weeklyHoursAllocated: number;
  priorityScore: number;
}

export interface WeeklyBlock {
  subjectKey: SubjectKey;
  label: string;
  cognitiveLoad: 'high' | 'medium';
  minutes: number;
  breakdown: {
    learningMinutes: number;
    activeTestMinutes: number;
    interleavedMinutes: number;
    spacedReviewMinutes: number;
  };
  breakHint: string;
}

export interface WeeklyDayPlan {
  dayIndex: number;
  dayName: string;
  isRestDay: boolean;
  totalMinutes: number;
  blocks: WeeklyBlock[];
}

export type FeasibilityStatus = 'realistic' | 'borderline' | 'unrealistic' | 'burnout';

export interface DeductionBreakdown {
  rawHoursRemaining: number;
  afterFocusCurveHours: number;
  afterSleepHours: number;
  afterMethodHours: number;
  afterRestPenaltyHours: number;
  afterFrictionHours: number;
  afterMockExamReserveHours: number;
  mockExamReservedHours: number;
  frictionRate: number;
  restDayPenaltyFactor: number;
}

export interface SimulationReport {
  currentScore: ScoreBreakdown;
  targetScore: ScoreBreakdown;
  projectedScore: ScoreBreakdown;
  scoreShortfall: number;
  effectiveDailyHours: number;
  dailyEfficiencyRatio: number;
  sleepFactor: number;
  strategyMultiplier: number;
  restDayPenaltyFactor: number;
  frictionRate: number;
  netEffectiveDailyHours: number;
  totalRawHoursRemaining: number;
  totalEffectiveHoursRemaining: number;
  totalEffectiveHoursNeeded: number;
  coverageRatio: number;
  feasibility: FeasibilityStatus;
  feasibilityLabel: string;
  verdictSummary: string;
  deductions: DeductionBreakdown;
  warnings: string[];
  spacing: SpacingPlan;
  breakPolicy: BreakPolicy;
  priorities: SubjectPriority[];
  weeklyPlan: WeeklyDayPlan[];
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * ÖSYM net rule: 4 wrong answers cancel 1 correct answer.
 */
export function calculateNet(correct: number, wrong: number, maxQuestions: number): number {
  const safeMax = Math.max(1, maxQuestions);
  const safeCorrect = clamp(Math.floor(correct), 0, safeMax);
  const safeWrong = clamp(Math.floor(wrong), 0, safeMax - safeCorrect);
  return round2(safeCorrect - safeWrong / 4);
}

/**
 * ÖSYM OBP calculation:
 * Diploma (50-100) * 5 = OBP (250-500).
 * Normal multiplier: 0.12 (30-60 placement points).
 * Broken OBP multiplier (placed previous year): 0.06 (15-30 placement points).
 */
export function calculateOBP(
  diplomaGrade: number,
  isBrokenOBP: boolean
): { obpRaw: number; coefficient: number; contribution: number } {
  const safeDiploma = clamp(diplomaGrade, 50, 100);
  const obpRaw = round2(safeDiploma * 5);
  const coefficient = isBrokenOBP ? 0.06 : 0.12;
  const contribution = round2(obpRaw * coefficient);
  return { obpRaw, coefficient, contribution };
}

/**
 * Transparent approximate YKS score model following ÖSYM's official %40 TYT + %60 AYT/YDT split.
 * Base = 100 points, max raw test contribution = 400 points, plus 30-60 OBP points.
 * Because ÖSYM rescales each test yearly via cohort mean and SD, an uncertainty band is reported.
 */
export function calculateYKSScore(
  track: TrackId,
  nets: Record<SubjectKey, number>,
  diplomaGrade: number,
  isBrokenOBP: boolean
): ScoreBreakdown {
  const trackDef = TRACK_DEFINITIONS[track];

  const tytKeys: SubjectKey[] = ['tyt_tr', 'tyt_mat', 'tyt_sos', 'tyt_fen'];
  const branchKeys = trackDef.subjects.filter((k) => !tytKeys.includes(k));

  const tytWeightedSum = tytKeys.reduce((sum, key) => {
    const def = SUBJECT_DEFINITIONS[key];
    const safeNet = clamp(nets[key] ?? 0, 0, def.maxQuestions);
    return sum + (safeNet / def.maxQuestions) * def.weightShare[track];
  }, 0);

  const branchWeightedSum = branchKeys.reduce((sum, key) => {
    const def = SUBJECT_DEFINITIONS[key];
    const safeNet = clamp(nets[key] ?? 0, 0, def.maxQuestions);
    return sum + (safeNet / def.maxQuestions) * def.weightShare[track];
  }, 0);

  const tytTurkishNet = clamp(nets.tyt_tr ?? 0, 0, SUBJECT_DEFINITIONS.tyt_tr.maxQuestions);
  const tytMathNet = clamp(nets.tyt_mat ?? 0, 0, SUBJECT_DEFINITIONS.tyt_mat.maxQuestions);
  const meetsTytThreshold = tytTurkishNet >= 0.5 || tytMathNet >= 0.5;
  const meetsBranchThreshold = branchKeys.some(
    (k) => clamp(nets[k] ?? 0, 0, SUBJECT_DEFINITIONS[k].maxQuestions) >= 0.5
  );
  const meetsThreshold = meetsTytThreshold && meetsBranchThreshold;

  const maxTrackWeight =
    tytKeys.reduce((s, k) => s + SUBJECT_DEFINITIONS[k].weightShare[track], 0) +
    branchKeys.reduce((s, k) => s + SUBJECT_DEFINITIONS[k].weightShare[track], 0);

  const normalizationScale = maxTrackWeight > 0 ? 400 / maxTrackWeight : 400;

  const tytPoints = round2(tytWeightedSum * normalizationScale);
  const branchPoints = round2(branchWeightedSum * normalizationScale);
  const rawScore = meetsThreshold ? round2(100 + tytPoints + branchPoints) : 0;

  const obp = calculateOBP(diplomaGrade, isBrokenOBP);
  const placementScore = meetsThreshold ? round2(rawScore + obp.contribution) : 0;
  const uncertainty = trackDef.baseUncertaintyPoints;

  return {
    tytPoints,
    branchPoints,
    rawScore,
    obpRaw: obp.obpRaw,
    obpContribution: obp.contribution,
    placementScore,
    uncertaintyLow: meetsThreshold ? round1(Math.max(100, placementScore - uncertainty)) : 0,
    uncertaintyHigh: meetsThreshold ? round1(Math.min(560, placementScore + uncertainty)) : 0,
    meetsThreshold,
  };
}

/**
 * Strict diminishing returns curve informed by Plant, Ericsson, Hill & Asberg (2005)
 * and Nonis & Hudson (2010): deep deliberate practice caps sharply beyond 3-4.5h/day.
 */
export function calculateEffectiveDailyHours(rawHours: number): number {
  const h = clamp(rawHours, 0, 14);
  if (h <= 3.0) {
    return round2(h * 0.9);
  }
  if (h <= 4.5) {
    return round2(3.0 * 0.9 + (h - 3.0) * 0.55);
  }
  if (h <= 6.5) {
    return round2(3.0 * 0.9 + 1.5 * 0.55 + (h - 4.5) * 0.25);
  }
  // Above 6.5 raw hours/day, acute mental fatigue drives marginal returns near zero
  return round2(3.0 * 0.9 + 1.5 * 0.55 + 2.0 * 0.25 + (h - 6.5) * 0.08);
}

/**
 * Strict sleep consolidation penalty based on Rasch & Born (2013):
 * memory transfer from hippocampus to neocortex drops sharply below 7 hours.
 */
export function calculateSleepFactor(sleepHours: number): number {
  const s = clamp(sleepHours, 3, 11);
  if (s >= 7.5 && s <= 9) return 1.0;
  if (s > 9) return round2(Math.max(0.9, 1.0 - (s - 9) * 0.05));
  if (s >= 7.0) return round2(0.94 + ((s - 7.0) / 0.5) * 0.06);
  if (s >= 6.5) return round2(0.84 + ((s - 6.5) / 0.5) * 0.1);
  if (s >= 6.0) return round2(0.7 + ((s - 6.0) / 0.5) * 0.14);
  // Below 6 hours: severe consolidation impairment
  return round2(Math.max(0.35, 0.7 - (6.0 - s) * 0.22));
}

export function calculateStrategyMultiplier(method: StudyMethod): number {
  return STUDY_METHODS[method].retentionMultiplier;
}

/**
 * Temporal ridgeline spacing formula informed by Cepeda et al. (2008).
 */
export function calculateOptimalSpacing(daysUntilExam: number): SpacingPlan {
  const days = Math.round(clamp(daysUntilExam, 3, 540));
  const logD = Math.log10(Math.max(days, 3));
  const rawRatio = 0.42 - 0.135 * logD;
  const optimalGapRatio = round2(clamp(rawRatio, 0.06, 0.35));
  const optimalIntervalDays = Math.max(1, Math.round(days * optimalGapRatio));

  const reviewMilestonesDays = [
    Math.max(1, Math.round(optimalIntervalDays * 0.25)),
    Math.max(2, optimalIntervalDays),
    Math.max(4, Math.min(days - 1, Math.round(optimalIntervalDays * 2.1))),
  ].filter((v, idx, arr) => v < days && arr.indexOf(v) === idx);

  let retentionNote =
    'Uzun vade: İlk tekrarı hemen ertesi gün değil, hafif unutma eşiğinde yapmak kalıcılığı korur.';
  if (days <= 21) {
    retentionNote =
      'Sınava çok az süre kaldı: Yeni konu açmak yerine yüksek getirili eksikler ve 1–3 günlük hata tekrarına odaklanın.';
  } else if (days <= 90) {
    retentionNote =
      'Orta vade: Konuları yaklaşık 1–2 haftalık aralıklarla süreli karma soru setleri halinde yeniden çağırın.';
  }

  return {
    optimalGapRatio,
    optimalIntervalDays,
    reviewMilestonesDays,
    retentionNote,
  };
}

/**
 * Break policy informed by Albulescu et al. (2022).
 */
export function calculateBreakPolicy(dailyRawHours: number): BreakPolicy {
  if (dailyRawHours >= 6.5) {
    return {
      blockMinutes: 45,
      microBreakMinutes: 10,
      recoveryBreakMinutes: 30,
      summary:
        'Yüksek günlük yük: Her 45 dk bloktan sonra 10 dk mikro mola ve iki blok sonunda en az 30 dk ekransız toparlanma zorunludur.',
    };
  }
  if (dailyRawHours >= 4) {
    return {
      blockMinutes: 50,
      microBreakMinutes: 10,
      recoveryBreakMinutes: 20,
      summary:
        'Ağır derslerde (AYT Mat/Fen) 50 dk odak + 10 dk mikro mola; her 2 blok sonunda 20 dk aktif dinlenme uygulayın.',
    };
  }
  return {
    blockMinutes: 45,
    microBreakMinutes: 8,
    recoveryBreakMinutes: 15,
    summary:
      '45 dk tek görev odaklı çalışma ardından 8 dk zihin dinlendirme molası yeterlidir.',
  };
}

/**
 * Steep asymptotic net-ceiling difficulty model:
 * moving toward >80-85% of a subject's max questions takes sharply more hours per net.
 */
export function estimateHoursForNetGap(
  baseHoursPerNet: number,
  currentNet: number,
  targetNet: number,
  maxQuestions: number
): number {
  const gap = Math.max(0, targetNet - currentNet);
  if (gap <= 0) return 0;

  // Integrate in 0.5-net slices so high-ceiling targets pay true asymptotic cost
  let total = 0;
  const steps = Math.max(1, Math.ceil(gap / 0.5));
  const stepSize = gap / steps;
  for (let i = 0; i < steps; i++) {
    const midNet = currentNet + (i + 0.5) * stepSize;
    const ratio = clamp(midNet / maxQuestions, 0, 1);
    const asymptoticFactor = 0.85 + 2.5 * ratio * ratio;
    const tailPenalty = ratio > 0.82 ? 1.35 : 1.0;
    total += stepSize * baseHoursPerNet * asymptoticFactor * tailPenalty;
  }
  return round1(total);
}

/**
 * Computes subject net gaps, marginal ÖSYM points per net, asymptotic hours needed,
 * and realistically achievable projected nets given the available budget.
 */
export function calculateSubjectPriorities(
  track: TrackId,
  currentNets: Record<SubjectKey, number>,
  targetNets: Record<SubjectKey, number>,
  weeklyEffectiveHours: number,
  coverageRatio: number = 1
): SubjectPriority[] {
  const trackDef = TRACK_DEFINITIONS[track];
  const maxTrackWeight = trackDef.subjects.reduce(
    (sum, k) => sum + SUBJECT_DEFINITIONS[k].weightShare[track],
    0
  );
  const scale = maxTrackWeight > 0 ? 400 / maxTrackWeight : 400;

  const rawItems = trackDef.subjects.map((key) => {
    const def = SUBJECT_DEFINITIONS[key];
    const currentNet = round2(clamp(currentNets[key] ?? 0, 0, def.maxQuestions));
    const targetNet = round2(clamp(targetNets[key] ?? 0, 0, def.maxQuestions));
    const netGap = round2(Math.max(0, targetNet - currentNet));
    const weightShare = def.weightShare[track];
    const marginalPointsPerNet = round2((weightShare / def.maxQuestions) * scale);

    const estimatedEffectiveHoursNeeded = estimateHoursForNetGap(
      def.baseHoursPerNet,
      currentNet,
      targetNet,
      def.maxQuestions
    );

    const roiPointsPerHour =
      estimatedEffectiveHoursNeeded > 0
        ? (netGap * marginalPointsPerNet) / estimatedEffectiveHoursNeeded
        : 0;
    const priorityScore = round2(netGap > 0 ? roiPointsPerHour * 100 + netGap * 0.4 : 0);

    return {
      key,
      label: def.label,
      shortLabel: def.shortLabel,
      exam: def.exam,
      cognitiveLoad: def.cognitiveLoad,
      currentNet,
      targetNet,
      projectedNet: targetNet,
      maxQuestions: def.maxQuestions,
      netGap,
      weightShare,
      marginalPointsPerNet,
      estimatedEffectiveHoursNeeded,
      weeklyHoursAllocated: 0,
      priorityScore,
    };
  });

  const totalHoursNeeded = rawItems.reduce((s, item) => s + item.estimatedEffectiveHoursNeeded, 0);
  const boundedCoverage = clamp(coverageRatio, 0, 1);

  return rawItems
    .map((item) => {
      let share = 0;
      if (totalHoursNeeded > 0) {
        share = item.estimatedEffectiveHoursNeeded / totalHoursNeeded;
      } else {
        share = maxTrackWeight > 0 ? item.weightShare / maxTrackWeight : 1 / rawItems.length;
      }

      // Concave realistic attainment: even partial time rarely closes the hardest tail nets
      const projectedGain =
        item.netGap > 0 ? item.netGap * Math.pow(boundedCoverage, 1.08) : 0;
      const projectedNet = round2(
        clamp(item.currentNet + projectedGain, item.currentNet, item.targetNet)
      );

      return {
        ...item,
        projectedNet,
        weeklyHoursAllocated: round1(weeklyEffectiveHours * share),
      };
    })
    .sort(
      (a, b) =>
        b.priorityScore - a.priorityScore || b.marginalPointsPerNet - a.marginalPointsPerNet
    );
}

/**
 * Generates a balanced 7-day weekly study schedule using distributed and interleaved practice principles.
 */
export function generateWeeklySchedule(
  priorities: SubjectPriority[],
  studyDaysPerWeek: number,
  dailyRawHours: number,
  studyMethod: StudyMethod,
  breakPolicy: BreakPolicy
): WeeklyDayPlan[] {
  const activeDays = Math.round(clamp(studyDaysPerWeek, 3, 7));
  const methodMeta = STUDY_METHODS[studyMethod];
  const dailyMinutes = Math.round(clamp(dailyRawHours, 1, 14) * 60);

  const restIndices = new Set<number>();
  const restOrder = [6, 2, 4, 1];
  for (let i = 0; i < 7 - activeDays; i++) {
    restIndices.add(restOrder[i]);
  }

  const totalPriorityHours = priorities.reduce((s, p) => s + p.weeklyHoursAllocated, 0);
  const minutePool = priorities.map((p) => {
    const proportion =
      totalPriorityHours > 0 ? p.weeklyHoursAllocated / totalPriorityHours : 1 / priorities.length;
    return {
      priority: p,
      remainingMinutes: Math.max(30, Math.round(proportion * dailyMinutes * activeDays)),
    };
  });

  const schedule: WeeklyDayPlan[] = [];
  let cursor = 0;

  for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
    const dayName = TURKISH_WEEKDAYS[dayIndex];
    if (restIndices.has(dayIndex)) {
      schedule.push({
        dayIndex,
        dayName,
        isRestDay: true,
        totalMinutes: 0,
        blocks: [],
      });
      continue;
    }

    const targetBlocks = dailyMinutes >= 360 ? 3 : dailyMinutes >= 150 ? 2 : 1;
    const baseBlockMinutes = Math.floor(dailyMinutes / targetBlocks);
    let remainder = dailyMinutes - baseBlockMinutes * targetBlocks;

    const blocks: WeeklyBlock[] = [];
    const usedToday = new Set<SubjectKey>();

    for (let b = 0; b < targetBlocks; b++) {
      const sortedCandidates = [...minutePool]
        .filter((item) => !usedToday.has(item.priority.key))
        .sort((a, bItem) => bItem.remainingMinutes - a.remainingMinutes);

      const chosen = sortedCandidates[0] ?? minutePool[cursor % minutePool.length];
      cursor++;

      usedToday.add(chosen.priority.key);
      const minutes = baseBlockMinutes + (remainder > 0 ? 1 : 0);
      if (remainder > 0) remainder--;
      chosen.remainingMinutes -= minutes;

      const learningMinutes = Math.round(minutes * methodMeta.split.learning);
      const activeTestMinutes = Math.round(minutes * methodMeta.split.activeTest);
      const interleavedMinutes = Math.round(minutes * methodMeta.split.interleaved);
      const spacedReviewMinutes = Math.max(
        0,
        minutes - learningMinutes - activeTestMinutes - interleavedMinutes
      );

      const isHighLoad = chosen.priority.cognitiveLoad === 'high';
      blocks.push({
        subjectKey: chosen.priority.key,
        label: chosen.priority.shortLabel,
        cognitiveLoad: chosen.priority.cognitiveLoad,
        minutes,
        breakdown: {
          learningMinutes,
          activeTestMinutes,
          interleavedMinutes,
          spacedReviewMinutes,
        },
        breakHint: isHighLoad
          ? `${breakPolicy.blockMinutes} dk odak + ${breakPolicy.microBreakMinutes} dk mola`
          : `${breakPolicy.blockMinutes} dk odak + ${Math.max(5, breakPolicy.microBreakMinutes - 2)} dk mola`,
      });
    }

    schedule.push({
      dayIndex,
      dayName,
      isRestDay: false,
      totalMinutes: blocks.reduce((s, blk) => s + blk.minutes, 0),
      blocks,
    });
  }

  return schedule;
}

/**
 * Generates the strict, zero-optimism-bias YKS calculation report.
 */
export function buildSimulationReport(input: SimulationInput): SimulationReport {
  const daysUntilExam = Math.round(clamp(input.daysUntilExam, 3, 540));
  const studyDaysPerWeek = Math.round(clamp(input.studyDaysPerWeek, 3, 7));
  const dailyRawHours = clamp(input.dailyRawHours, 1, 14);
  const sleepHours = clamp(input.sleepHours, 3, 11);
  const frictionRate = round2(clamp(input.frictionRate ?? 0.22, 0.1, 0.35));

  const currentScore = calculateYKSScore(
    input.track,
    input.currentNets,
    input.diplomaGrade,
    input.isBrokenOBP
  );
  const targetScore = calculateYKSScore(
    input.track,
    input.targetNets,
    input.diplomaGrade,
    input.isBrokenOBP
  );

  const effectiveDailyHours = calculateEffectiveDailyHours(dailyRawHours);
  const dailyEfficiencyRatio =
    dailyRawHours > 0 ? round2(effectiveDailyHours / dailyRawHours) : 0;
  const sleepFactor = calculateSleepFactor(sleepHours);
  const strategyMultiplier = calculateStrategyMultiplier(input.studyMethod);
  const restDayPenaltyFactor = studyDaysPerWeek === 7 ? 0.88 : 1.0;

  const totalActiveDaysRemaining = Math.max(
    1,
    Math.round((daysUntilExam / 7) * studyDaysPerWeek)
  );
  const rawHoursRemaining = round1(totalActiveDaysRemaining * dailyRawHours);
  const afterFocusCurveHours = round1(totalActiveDaysRemaining * effectiveDailyHours);
  const afterSleepHours = round1(afterFocusCurveHours * sleepFactor);
  const afterMethodHours = round1(afterSleepHours * strategyMultiplier);
  const afterRestPenaltyHours = round1(afterMethodHours * restDayPenaltyFactor);
  const afterFrictionHours = round1(afterRestPenaltyHours * (1 - frictionRate));
  const mockExamReservedHours = round1(afterFrictionHours * MOCK_EXAM_OVERHEAD_RATIO);
  const afterMockExamReserveHours = round1(afterFrictionHours - mockExamReservedHours);

  const netEffectiveDailyHours = round2(afterMockExamReserveHours / totalActiveDaysRemaining);
  const weeklyEffectiveHours = round1(netEffectiveDailyHours * studyDaysPerWeek);

  // First pass to compute total asymptotic hours needed
  const basePriorities = calculateSubjectPriorities(
    input.track,
    input.currentNets,
    input.targetNets,
    weeklyEffectiveHours,
    1
  );
  const totalEffectiveHoursNeeded = round1(
    basePriorities.reduce((s, p) => s + p.estimatedEffectiveHoursNeeded, 0)
  );

  const coverageRatio =
    totalEffectiveHoursNeeded > 0
      ? round2(afterMockExamReserveHours / totalEffectiveHoursNeeded)
      : 1.5;

  // Second pass to compute realistic projected nets under actual budget
  const priorities = calculateSubjectPriorities(
    input.track,
    input.currentNets,
    input.targetNets,
    weeklyEffectiveHours,
    coverageRatio
  );

  const projectedNets: Record<SubjectKey, number> = { ...input.currentNets };
  for (const p of priorities) {
    projectedNets[p.key] = p.projectedNet;
  }
  const projectedScore = calculateYKSScore(
    input.track,
    projectedNets,
    input.diplomaGrade,
    input.isBrokenOBP
  );

  const scoreShortfall =
    targetScore.meetsThreshold && projectedScore.meetsThreshold
      ? round1(Math.max(0, targetScore.placementScore - projectedScore.placementScore))
      : 0;

  const warnings: string[] = [];
  if (coverageRatio < 0.85) {
    const gapHours = Math.round(totalEffectiveHoursNeeded - afterMockExamReserveHours);
    warnings.push(
      `Süre açığı kritik: Mevcut plan, deneme ve %${Math.round(
        frictionRate * 100
      )} fire payı düşüldükten sonra hedefin yaklaşık ${gapHours} net etkin saat gerisinde kalıyor.`
    );
  } else if (coverageRatio < 1.15) {
    warnings.push(
      'Emniyet payı yok (%15 tampon altı): Tek bir hastalık, okul sınav haftası veya motivasyon kaybı hedefi doğrudan kaçırmanıza neden olur.'
    );
  }
  if (studyDaysPerWeek === 7) {
    warnings.push(
      'Haftada 7 gün aralıksız çalışma: Dinlenme günü olmadan birikimli yorgunluk nedeniyle toplam verim %12 düşürüldü.'
    );
  }
  if (sleepHours < 7.0) {
    warnings.push(
      `Uyku süresi ${sleepHours.toFixed(1).replace('.', ',')} saat: Hafıza pekiştirme verimi %${Math.round(
        sleepFactor * 100
      )} düzeyine geriliyor (Rasch & Born, 2013). 7,5 saat altı kronik kayıp üretir.`
    );
  }
  if (dailyRawHours > 6.5) {
    warnings.push(
      `Günlük ${dailyRawHours.toFixed(1).replace('.', ',')} ham saat sürdürülebilir derin odak eşiğinin üzerinde; 6,5 saatten sonra eklenen her saat yaklaşık 5 dakika etkin verim üretir (Plant & Ericsson, 2005).`
    );
  }
  if (input.studyMethod === 'passive') {
    warnings.push(
      'Pasif okuma/özet yöntemiyle çalışılan sürenin yaklaşık %48’i uzun vadeli sınav belleğine aktarılamıyor (Dunlosky et al., 2013).'
    );
  }
  if (input.isBrokenOBP) {
    warnings.push(
      'Kırık OBP devrede: Diploma puanı katsayısı 0,12 yerine 0,06 olarak uygulandı (sıralamada ciddi dezavantaj).'
    );
  }

  let feasibility: FeasibilityStatus = 'realistic';
  let feasibilityLabel = 'Gerçekçi';
  let verdictSummary =
    'Mevcut tempo, uyku ve yöntemle hedefiniz en az %15 emniyet payıyla ulaşılabilir görünüyor.';

  if (
    dailyRawHours > 8.5 ||
    sleepHours < 6.0 ||
    (studyDaysPerWeek === 7 && dailyRawHours >= 6)
  ) {
    feasibility = 'burnout';
    feasibilityLabel = 'Tükenmişlik Riski';
    verdictSummary =
      'Bu program fiziksel ve bilişsel sınırları aşıyor. Kağıt üzerinde iyi görünse de birkaç hafta içinde kopma veya ciddi performans düşüşü beklenir.';
  } else if (coverageRatio < 0.85) {
    feasibility = 'unrealistic';
    feasibilityLabel = 'Gerçekçi Değil';
    verdictSummary =
      scoreShortfall > 0
        ? `Bu tempoyla hedef yerine yaklaşık ${projectedScore.placementScore
            .toFixed(1)
            .replace('.', ',')} puan (−${scoreShortfall
            .toFixed(1)
            .replace('.', ',')} açık) daha gerçekçi. Ya hedef netleri düşürün ya da süreyi/yöntemi düzeltin.`
        : 'Mevcut etkin süre hedef net açığını kapatmak için yetersiz.';
  } else if (
    coverageRatio < 1.15 ||
    dailyRawHours > 6.5 ||
    sleepHours < 7.0 ||
    input.studyMethod === 'passive'
  ) {
    feasibility = 'borderline';
    feasibilityLabel = 'Sınırda / Riskli';
    verdictSummary =
      'Hedef teknik olarak mümkün ama hata payı bırakmıyor. Planlama yanılgısına (Buehler et al., 1994) karşı fire ve uyku disiplinini sıkı tutmalısınız.';
  }

  const spacing = calculateOptimalSpacing(daysUntilExam);
  const breakPolicy = calculateBreakPolicy(dailyRawHours);
  const weeklyPlan = generateWeeklySchedule(
    priorities,
    studyDaysPerWeek,
    dailyRawHours,
    input.studyMethod,
    breakPolicy
  );

  return {
    currentScore,
    targetScore,
    projectedScore,
    scoreShortfall,
    effectiveDailyHours,
    dailyEfficiencyRatio,
    sleepFactor,
    strategyMultiplier,
    restDayPenaltyFactor,
    frictionRate,
    netEffectiveDailyHours,
    totalRawHoursRemaining: rawHoursRemaining,
    totalEffectiveHoursRemaining: afterMockExamReserveHours,
    totalEffectiveHoursNeeded,
    coverageRatio,
    feasibility,
    feasibilityLabel,
    verdictSummary,
    deductions: {
      rawHoursRemaining,
      afterFocusCurveHours,
      afterSleepHours,
      afterMethodHours,
      afterRestPenaltyHours,
      afterFrictionHours,
      afterMockExamReserveHours,
      mockExamReservedHours,
      frictionRate,
      restDayPenaltyFactor,
    },
    warnings,
    spacing,
    breakPolicy,
    priorities,
    weeklyPlan,
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportScheduleToCSV(report: SimulationReport): string {
  const header = [
    'Gun',
    'Durum',
    'Ders',
    'Toplam_Dakika',
    'Konu_Dk',
    'Aktif_Test_Dk',
    'Karma_Soru_Dk',
    'Aralikli_Tekrar_Dk',
    'Mola_Onerisi',
  ].join(',');

  const rows: string[] = [];
  for (const day of report.weeklyPlan) {
    if (day.isRestDay) {
      rows.push(
        [day.dayName, 'Dinlenme', '-', 0, 0, 0, 0, 0, 'Tam gun toparlanma']
          .map(escapeCsvCell)
          .join(',')
      );
      continue;
    }
    for (const block of day.blocks) {
      rows.push(
        [
          day.dayName,
          'Calisma',
          block.label,
          block.minutes,
          block.breakdown.learningMinutes,
          block.breakdown.activeTestMinutes,
          block.breakdown.interleavedMinutes,
          block.breakdown.spacedReviewMinutes,
          block.breakHint,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  }
  return [header, ...rows].join('\n');
}

export function exportReportToJSON(
  input: SimulationInput,
  report: SimulationReport
): string {
  return JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      disclaimer:
        'Tahmini YKS puanı ÖSYM standart sapma normalizasyonu, planlama fire payı ve deneme rezervi nedeniyle muhafazakar bir aralık sunar.',
      input,
      summary: {
        currentPlacementScore: report.currentScore.placementScore,
        projectedPlacementScore: report.projectedScore.placementScore,
        targetPlacementScore: report.targetScore.placementScore,
        scoreShortfall: report.scoreShortfall,
        coveragePercent: Math.round(report.coverageRatio * 100),
        optimalReviewIntervalDays: report.spacing.optimalIntervalDays,
        feasibility: report.feasibilityLabel,
      },
      deductions: report.deductions,
      weeklyPlan: report.weeklyPlan,
    },
    null,
    2
  );
}
