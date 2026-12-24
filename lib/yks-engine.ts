import {
  BASELINE_PACES,
  STUDY_METHODS,
  SUBJECT_DEFINITIONS,
  TRACK_DEFINITIONS,
  TURKISH_WEEKDAYS,
  type BaselinePace,
  type StudyMethod,
  type SubjectKey,
  type TrackId,
} from './yks-data';

export interface SimulationInput {
  track: TrackId;
  daysUntilExam: number;
  studyDaysPerWeek: number;
  dailyRawHours: number;
  sleepHours: number;
  /** Fraction of planned schedule lost to illness, school exams, or skipped days (0.00 - 0.40, default 0.15) */
  frictionRate?: number;
  /** Prior familiarity with the curriculum ('foundation' | 'standard' | 'review', default 'standard') */
  baselinePace?: BaselinePace;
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

export type FeasibilityStatus = 'sufficient' | 'tight' | 'insufficient' | 'overload';

export interface DeductionBreakdown {
  rawHoursRemaining: number;
  afterFocusCurveHours: number;
  afterSleepHours: number;
  afterMethodHours: number;
  afterRestPenaltyHours: number;
  afterFrictionHours: number;
  frictionRate: number;
  restDayPenaltyFactor: number;
}

export interface SensitivityRange {
  slowerScore: number;
  centralScore: number;
  fasterScore: number;
}

export interface SimulationReport {
  currentScore: ScoreBreakdown;
  targetScore: ScoreBreakdown;
  projectedScore: ScoreBreakdown;
  sensitivity: SensitivityRange;
  scoreShortfall: number;
  scoreSurplus: number;
  effectiveDailyHours: number;
  dailyEfficiencyRatio: number;
  sleepFactor: number;
  strategyMultiplier: number;
  baselinePaceMultiplier: number;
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
 * Valid approximate YKS placement score bounds for a given diploma grade and OBP status.
 * Raw exam contribution spans 0-400 above the 100 base (100-500), plus 15-60 OBP points.
 */
export function getPlacementScoreBounds(
  diplomaGrade: number,
  isBrokenOBP: boolean
): { min: number; max: number; obpContribution: number } {
  const obp = calculateOBP(diplomaGrade, isBrokenOBP);
  return {
    min: round1(100 + obp.contribution),
    max: round1(500 + obp.contribution),
    obpContribution: obp.contribution,
  };
}

const TYT_SUBJECT_KEYS: SubjectKey[] = ['tyt_tr', 'tyt_mat', 'tyt_sos', 'tyt_fen'];

function scaleSubjectGroupToWeightedRatio(
  keys: SubjectKey[],
  track: TrackId,
  targetWeightedRatio: number,
  referenceNets: Record<SubjectKey, number>
): Record<SubjectKey, number> {
  const safeRatio = clamp(targetWeightedRatio, 0, 1);
  const maxGroupWeight = keys.reduce(
    (sum, k) => sum + SUBJECT_DEFINITIONS[k].weightShare[track],
    0
  );
  const refWeightedRatio =
    maxGroupWeight > 0
      ? keys.reduce((sum, k) => {
          const def = SUBJECT_DEFINITIONS[k];
          const safeNet = clamp(referenceNets[k] ?? 0, 0, def.maxQuestions);
          return sum + (safeNet / def.maxQuestions) * def.weightShare[track];
        }, 0) / maxGroupWeight
      : 0;

  const next: Record<SubjectKey, number> = { ...referenceNets };
  for (const key of keys) {
    const def = SUBJECT_DEFINITIONS[key];
    const refNet = clamp(referenceNets[key] ?? 0, 0, def.maxQuestions);
    let scaledNet: number;

    if (safeRatio <= 0) {
      scaledNet = 0;
    } else if (safeRatio >= 1) {
      scaledNet = def.maxQuestions;
    } else if (refWeightedRatio <= 0.001 || refWeightedRatio >= 0.999) {
      scaledNet = def.maxQuestions * safeRatio;
    } else if (safeRatio <= refWeightedRatio) {
      scaledNet = refNet * (safeRatio / refWeightedRatio);
    } else {
      const progress = (safeRatio - refWeightedRatio) / (1 - refWeightedRatio);
      scaledNet = refNet + (def.maxQuestions - refNet) * progress;
    }

    next[key] = round2(clamp(scaledNet, 0, def.maxQuestions));
  }
  return next;
}

/**
 * Returns aggregated TYT (out of 120) and AYT/YDT (out of 80) session nets for a track.
 */
export function getSessionNetTotals(
  track: TrackId,
  nets: Record<SubjectKey, number>
): {
  tytNet: number;
  tytMax: number;
  branchNet: number;
  branchMax: number;
  branchLabel: 'AYT' | 'YDT';
} {
  const trackDef = TRACK_DEFINITIONS[track];
  const branchKeys = trackDef.subjects.filter((k) => !TYT_SUBJECT_KEYS.includes(k));
  const tytNet = round2(
    TYT_SUBJECT_KEYS.reduce((sum, k) => {
      const def = SUBJECT_DEFINITIONS[k];
      return sum + clamp(nets[k] ?? 0, 0, def.maxQuestions);
    }, 0)
  );
  const branchNet = round2(
    branchKeys.reduce((sum, k) => {
      const def = SUBJECT_DEFINITIONS[k];
      return sum + clamp(nets[k] ?? 0, 0, def.maxQuestions);
    }, 0)
  );
  return {
    tytNet,
    tytMax: 120,
    branchNet,
    branchMax: 80,
    branchLabel: track === 'DIL' ? 'YDT' : 'AYT',
  };
}

/**
 * Scales either TYT (out of 120) or AYT/YDT (out of 80) subjects monotonically to match
 * a manually entered session net total, preserving the relative shape of referenceNets
 * without modifying the other exam session.
 */
export function scaleSessionNets(
  track: TrackId,
  session: 'tyt' | 'branch',
  desiredTotal: number,
  referenceNets: Record<SubjectKey, number>
): Record<SubjectKey, number> {
  const trackDef = TRACK_DEFINITIONS[track];
  const keys =
    session === 'tyt'
      ? TYT_SUBJECT_KEYS
      : trackDef.subjects.filter((k) => !TYT_SUBJECT_KEYS.includes(k));
  const sessionMax = keys.reduce((s, k) => s + SUBJECT_DEFINITIONS[k].maxQuestions, 0);
  const safeDesired = clamp(desiredTotal, 0, sessionMax);

  const refSum = keys.reduce((s, k) => {
    const def = SUBJECT_DEFINITIONS[k];
    return s + clamp(referenceNets[k] ?? 0, 0, def.maxQuestions);
  }, 0);

  const next: Record<SubjectKey, number> = { ...referenceNets };
  for (const key of keys) {
    const def = SUBJECT_DEFINITIONS[key];
    const refNet = clamp(referenceNets[key] ?? 0, 0, def.maxQuestions);
    let scaledNet: number;

    if (safeDesired <= 0) {
      scaledNet = 0;
    } else if (safeDesired >= sessionMax) {
      scaledNet = def.maxQuestions;
    } else if (refSum <= 0.001 || refSum >= sessionMax - 0.001) {
      scaledNet = safeDesired * (def.maxQuestions / sessionMax);
    } else if (safeDesired <= refSum) {
      scaledNet = refNet * (safeDesired / refSum);
    } else {
      const progress = (safeDesired - refSum) / (sessionMax - refSum);
      scaledNet = refNet + (def.maxQuestions - refNet) * progress;
    }

    next[key] = round2(clamp(scaledNet, 0, def.maxQuestions));
  }

  // Eliminate tiny ±0.01 sum drift caused by rounding each subject independently
  const roundedSum = round2(keys.reduce((s, k) => s + next[k], 0));
  const residual = round2(safeDesired - roundedSum);
  if (residual !== 0) {
    const adjustableKey = keys.find((k) => {
      const candidate = round2(next[k] + residual);
      return candidate >= 0 && candidate <= SUBJECT_DEFINITIONS[k].maxQuestions;
    });
    if (adjustableKey) {
      next[adjustableKey] = round2(next[adjustableKey] + residual);
    }
  }

  return next;
}

/**
 * Maps a manually entered YKS placement score back to consistent subject nets for a track.
 * Preserves the relative shape of referenceNets via monotonic piecewise scaling toward 0 or maxQuestions
 * so round-tripping through calculateYKSScore matches the requested score accurately.
 */
export function scaleNetsToPlacementScore(
  track: TrackId,
  desiredPlacementScore: number,
  diplomaGrade: number,
  isBrokenOBP: boolean,
  referenceNets: Record<SubjectKey, number>
): Record<SubjectKey, number> {
  const trackDef = TRACK_DEFINITIONS[track];
  const bounds = getPlacementScoreBounds(diplomaGrade, isBrokenOBP);
  const clampedPlacement = clamp(desiredPlacementScore, bounds.min, bounds.max);
  const desiredRawTestPoints = clamp(clampedPlacement - bounds.obpContribution - 100, 0, 400);
  const targetRatio = desiredRawTestPoints / 400;

  return scaleSubjectGroupToWeightedRatio(
    trackDef.subjects,
    track,
    targetRatio,
    referenceNets
  );
}

/**
 * Neutral diminishing returns curve informed by Plant, Ericsson, Hill & Asberg (2005)
 * and Nonis & Hudson (2010). Exam prep mixes high-strain problem solving with moderate-load
 * review and timed tests, so efficiency stays high up to ~4h, tapers moderately between 4-6h,
 * and drops more steeply beyond 6-8h due to fatigue.
 */
export function calculateEffectiveDailyHours(rawHours: number): number {
  const h = clamp(rawHours, 0, 14);
  if (h <= 4.0) {
    return round2(h * 0.92);
  }
  if (h <= 6.0) {
    return round2(4.0 * 0.92 + (h - 4.0) * 0.72);
  }
  if (h <= 8.0) {
    return round2(4.0 * 0.92 + 2.0 * 0.72 + (h - 6.0) * 0.48);
  }
  return round2(4.0 * 0.92 + 2.0 * 0.72 + 2.0 * 0.48 + (h - 8.0) * 0.22);
}

/**
 * Calibrated sleep consolidation factor based on Rasch & Born (2013):
 * healthy 7-9h sleep preserves full consolidation; measurable impairment grows below 7h.
 */
export function calculateSleepFactor(sleepHours: number): number {
  const s = clamp(sleepHours, 3, 11);
  if (s >= 7.0 && s <= 9.0) return 1.0;
  if (s > 9.0) return round2(Math.max(0.94, 1.0 - (s - 9.0) * 0.03));
  if (s >= 6.5) return round2(0.94 + ((s - 6.5) / 0.5) * 0.06);
  if (s >= 6.0) return round2(0.86 + ((s - 6.0) / 0.5) * 0.08);
  if (s >= 5.0) return round2(0.72 + (s - 5.0) * 0.14);
  return round2(Math.max(0.5, 0.72 - (5.0 - s) * 0.14));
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

function marginalHoursPerNet(
  baseHoursPerNet: number,
  net: number,
  maxQuestions: number,
  paceMultiplier: number
): number {
  const ratio = clamp(net / maxQuestions, 0, 1);
  // Smooth quadratic difficulty curve without arbitrary cliffs: 0.60x near 0%, 0.90x at 50%, 1.80x near 100%
  const difficultyFactor = 0.6 + 1.2 * ratio * ratio;
  return (baseHoursPerNet * difficultyFactor) / Math.max(0.5, paceMultiplier);
}

/**
 * Smooth asymptotic net-ceiling difficulty model:
 * moving from 0->20 nets costs noticeably less per net than moving from 30->40 nets.
 */
export function estimateHoursForNetGap(
  baseHoursPerNet: number,
  currentNet: number,
  targetNet: number,
  maxQuestions: number,
  paceMultiplier: number = 1.0
): number {
  const gap = Math.max(0, targetNet - currentNet);
  if (gap <= 0) return 0;

  let total = 0;
  const steps = Math.max(1, Math.ceil(gap / 0.25));
  const stepSize = gap / steps;
  for (let i = 0; i < steps; i++) {
    const midNet = currentNet + (i + 0.5) * stepSize;
    total += stepSize * marginalHoursPerNet(baseHoursPerNet, midNet, maxQuestions, paceMultiplier);
  }
  return round1(total);
}

/**
 * Exact forward integration: given a subject's effective hour budget, computes the
 * net reached along the exact same marginal difficulty curve (zero double-counting).
 */
export function projectNetForAllocatedHours(
  baseHoursPerNet: number,
  currentNet: number,
  targetNet: number,
  maxQuestions: number,
  allocatedHours: number,
  paceMultiplier: number = 1.0
): number {
  if (allocatedHours <= 0 || targetNet <= currentNet) {
    return round2(clamp(currentNet, 0, maxQuestions));
  }

  let remainingHours = allocatedHours;
  let net = clamp(currentNet, 0, maxQuestions);
  const cap = clamp(targetNet, net, maxQuestions);
  const stepNet = 0.1;

  while (net < cap && remainingHours > 0) {
    const delta = Math.min(stepNet, cap - net);
    const midNet = net + delta / 2;
    const cost = delta * marginalHoursPerNet(baseHoursPerNet, midNet, maxQuestions, paceMultiplier);
    if (remainingHours >= cost) {
      remainingHours -= cost;
      net += delta;
    } else {
      net += delta * (remainingHours / cost);
      remainingHours = 0;
    }
  }
  return round2(clamp(net, currentNet, cap));
}

/**
 * Computes subject net gaps, marginal ÖSYM points per net, smooth hours needed,
 * and exact projected nets given the available effective budget.
 */
export function calculateSubjectPriorities(
  track: TrackId,
  currentNets: Record<SubjectKey, number>,
  targetNets: Record<SubjectKey, number>,
  weeklyEffectiveHours: number,
  totalEffectiveHoursBudget?: number,
  paceMultiplier: number = 1.0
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
      def.maxQuestions,
      paceMultiplier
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

  return rawItems
    .map((item) => {
      let share = 0;
      if (totalHoursNeeded > 0) {
        share = item.estimatedEffectiveHoursNeeded / totalHoursNeeded;
      } else {
        share = maxTrackWeight > 0 ? item.weightShare / maxTrackWeight : 1 / rawItems.length;
      }

      const allocatedTotal =
        totalEffectiveHoursBudget !== undefined
          ? totalEffectiveHoursBudget * share
          : item.estimatedEffectiveHoursNeeded;

      const projectedNet =
        item.netGap > 0
          ? projectNetForAllocatedHours(
              SUBJECT_DEFINITIONS[item.key].baseHoursPerNet,
              item.currentNet,
              item.targetNet,
              item.maxQuestions,
              allocatedTotal,
              paceMultiplier
            )
          : item.currentNet;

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
 * Generates an objective, non-biased YKS calculation report with ±20% pace sensitivity.
 * Timed mock exams and error analysis count directly as active retrieval practice within
 * the budget rather than being subtracted as lost time.
 */
export function buildSimulationReport(input: SimulationInput): SimulationReport {
  const daysUntilExam = Math.round(clamp(input.daysUntilExam, 3, 540));
  const studyDaysPerWeek = Math.round(clamp(input.studyDaysPerWeek, 3, 7));
  const dailyRawHours = clamp(input.dailyRawHours, 1, 14);
  const sleepHours = clamp(input.sleepHours, 3, 11);
  const frictionRate = round2(clamp(input.frictionRate ?? 0.15, 0.0, 0.4));
  const baselinePace: BaselinePace = input.baselinePace ?? 'standard';
  const baselinePaceMultiplier = BASELINE_PACES[baselinePace].multiplier;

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
  // Modest recovery discount when taking zero rest days per week
  const restDayPenaltyFactor = studyDaysPerWeek === 7 ? 0.94 : 1.0;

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

  const netEffectiveDailyHours = round2(afterFrictionHours / totalActiveDaysRemaining);
  const weeklyEffectiveHours = round1(netEffectiveDailyHours * studyDaysPerWeek);

  const priorities = calculateSubjectPriorities(
    input.track,
    input.currentNets,
    input.targetNets,
    weeklyEffectiveHours,
    afterFrictionHours,
    baselinePaceMultiplier
  );

  const totalEffectiveHoursNeeded = round1(
    priorities.reduce((s, p) => s + p.estimatedEffectiveHoursNeeded, 0)
  );

  const coverageRatio =
    totalEffectiveHoursNeeded > 0
      ? round2(afterFrictionHours / totalEffectiveHoursNeeded)
      : 1.5;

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

  // Neutral ±20% learning-pace sensitivity range
  const slowerPriorities = calculateSubjectPriorities(
    input.track,
    input.currentNets,
    input.targetNets,
    weeklyEffectiveHours,
    afterFrictionHours,
    baselinePaceMultiplier * 0.8
  );
  const fasterPriorities = calculateSubjectPriorities(
    input.track,
    input.currentNets,
    input.targetNets,
    weeklyEffectiveHours,
    afterFrictionHours,
    baselinePaceMultiplier * 1.2
  );
  const slowerNets: Record<SubjectKey, number> = { ...input.currentNets };
  const fasterNets: Record<SubjectKey, number> = { ...input.currentNets };
  for (const p of slowerPriorities) slowerNets[p.key] = p.projectedNet;
  for (const p of fasterPriorities) fasterNets[p.key] = p.projectedNet;
  const slowerScore = calculateYKSScore(
    input.track,
    slowerNets,
    input.diplomaGrade,
    input.isBrokenOBP
  ).placementScore;
  const fasterScore = calculateYKSScore(
    input.track,
    fasterNets,
    input.diplomaGrade,
    input.isBrokenOBP
  ).placementScore;

  const scoreShortfall =
    targetScore.meetsThreshold && projectedScore.meetsThreshold
      ? round1(Math.max(0, targetScore.placementScore - projectedScore.placementScore))
      : 0;
  const scoreSurplus =
    targetScore.meetsThreshold && projectedScore.meetsThreshold
      ? round1(Math.max(0, projectedScore.placementScore - targetScore.placementScore))
      : 0;

  const warnings: string[] = [];
  if (coverageRatio < 0.85) {
    const gapHours = Math.round(totalEffectiveHoursNeeded - afterFrictionHours);
    warnings.push(
      `Mevcut parametrelerle yaklaşık ${gapHours} etkin saatlik süre açığı var. Hedef netler, kalan gün veya günlük süre/yöntem yeniden dengelenebilir.`
    );
  } else if (coverageRatio < 1.15) {
    warnings.push(
      'Hedef ile mevcut kapasite birbirine çok yakın (%85–%115 bandı). Sapma payındaki küçük değişimler sonucu doğrudan etkiler.'
    );
  }
  if (studyDaysPerWeek === 7) {
    warnings.push(
      'Haftada 7 gün çalışma seçildi: Tam dinlenme günü olmadığı için birikimli yorgunluk kaynaklı %6 verim düzeltmesi uygulandı.'
    );
  }
  if (sleepHours < 7.0) {
    warnings.push(
      `Uyku süresi ${sleepHours.toFixed(1).replace('.', ',')} saat: 7 saat altında bellek pekiştirme katsayısı %${Math.round(
        sleepFactor * 100
      )} olarak hesaplandı (Rasch & Born, 2013).`
    );
  }
  if (dailyRawHours > 8.0) {
    warnings.push(
      `Günlük ${dailyRawHours.toFixed(1).replace('.', ',')} ham saatte 8 saat sonrası marjinal verim %22 düzeyine iner; süreyi artırmak yerine yöntem verimini yükseltmek daha yüksek getiri sağlar.`
    );
  }
  if (input.studyMethod === 'passive') {
    warnings.push(
      'Pasif okuma/özet yönteminde uzun vadeli kalıcılık aktif geri çağırmanın yaklaşık %65’i düzeyindedir (Dunlosky et al., 2013).'
    );
  }
  if (input.isBrokenOBP) {
    warnings.push(
      'Kırık OBP aktif: Diploma puanı katsayısı 0,12 yerine 0,06 olarak uygulandı.'
    );
  }

  let feasibility: FeasibilityStatus = 'sufficient';
  let feasibilityLabel = 'Yeterli Pay';
  let verdictSummary =
    'Mevcut plan hedef netleri en az %15 tampon payıyla karşılıyor; temel varsayımlardaki küçük sapmalara dayanıklı.';

  if (
    dailyRawHours > 9.5 ||
    sleepHours < 5.5 ||
    (studyDaysPerWeek === 7 && dailyRawHours >= 7.5)
  ) {
    feasibility = 'overload';
    feasibilityLabel = 'Aşırı Yük';
    verdictSummary =
      'Günlük süre veya uyku sınırı sürdürülebilir aralığın dışında. Uzun vadede tempo kaybı ve verim düşüşü olasılığı yüksektir.';
  } else if (coverageRatio < 0.85) {
    feasibility = 'insufficient';
    feasibilityLabel = 'Süre Açığı';
    verdictSummary =
      scoreShortfall > 0
        ? `Merkezi tahmin ${projectedScore.placementScore
            .toFixed(1)
            .replace('.', ',')} puan (hedeften −${scoreShortfall
            .toFixed(1)
            .replace('.', ',')} puan). Alt–üst hız aralığı ${slowerScore
            .toFixed(0)}–${fasterScore.toFixed(0)} bandındadır.`
        : 'Mevcut etkin süre hedef net açığını karşılamıyor.';
  } else if (
    coverageRatio < 1.15 ||
    sleepHours < 6.5 ||
    input.studyMethod === 'passive'
  ) {
    feasibility = 'tight';
    feasibilityLabel = 'Dengeli / Sınırda';
    verdictSummary =
      'Hesaplanan kapasite hedefle büyük ölçüde örtüşüyor; alt–üst hız bandındaki fark belirleyici olacak.';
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
    sensitivity: {
      slowerScore,
      centralScore: projectedScore.placementScore,
      fasterScore,
    },
    scoreShortfall,
    scoreSurplus,
    effectiveDailyHours,
    dailyEfficiencyRatio,
    sleepFactor,
    strategyMultiplier,
    baselinePaceMultiplier,
    restDayPenaltyFactor,
    frictionRate,
    netEffectiveDailyHours,
    totalRawHoursRemaining: rawHoursRemaining,
    totalEffectiveHoursRemaining: afterFrictionHours,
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
        'Tahmini YKS puanı ÖSYM yıllık standart sapma belirsizliği ve ±%20 öğrenme hızı duyarlılık bandıyla birlikte sunulur. Zamanlı denemeler aktif test payının içindedir, ayrıca düşülmez.',
      input,
      summary: {
        currentPlacementScore: report.currentScore.placementScore,
        projectedPlacementScore: report.projectedScore.placementScore,
        sensitivityRange: report.sensitivity,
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
