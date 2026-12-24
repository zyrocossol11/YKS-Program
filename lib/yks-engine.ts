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

export interface MockExamEntry {
  id: string;
  net: number;
  /** Effective study hours accumulated since the previous mock (ignored for index 0) */
  hoursSincePrev: number;
}

export interface TauCalibrationResult {
  subjectKey: SubjectKey;
  usedDefault: boolean;
  tau: number;
  defaultTau: number;
  rSquared: number | null;
  pairCount: number;
  reason: string;
}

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
  /** Optional per-subject mock exam entries used to estimate personal τ */
  subjectMocks?: Partial<Record<SubjectKey, MockExamEntry[]>>;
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
  effectiveTargetNet: number;
  cappedAtCeiling: boolean;
  projectedNet: number;
  maxQuestions: number;
  netGap: number;
  weightShare: number;
  tau: number;
  tauIsCalibrated: boolean;
  marginalPointsPerNet: number;
  marginalPointsPerHour: number;
  estimatedEffectiveHoursNeeded: number;
  hoursNeededLow: number;
  hoursNeededHigh: number;
  weeklyHoursAllocated: number;
  weeklyRawMinutes: number;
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
  hoursNeededLow: number;
  hoursNeededHigh: number;
  hasCeilingCappedTarget: boolean;
  ceilingCappedSubjects: string[];
  tauCalibrations: TauCalibrationResult[];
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

/**
 * Default exponential learning time constant per subject:
 * τ = (k · C / 2) / paceMultiplier, where k is the assumed hours per net at r = 0.5
 * (i.e. at n = C / 2, dh/dn = τ / (C − n) = k when paceMultiplier = 1).
 */
export function getDefaultTau(
  baseHoursPerNet: number,
  maxQuestions: number,
  paceMultiplier: number = 1.0
): number {
  if (!Number.isFinite(baseHoursPerNet) || baseHoursPerNet <= 0) {
    throw new RangeError('baseHoursPerNet pozitif olmalıdır.');
  }
  if (!Number.isFinite(maxQuestions) || maxQuestions <= 1) {
    throw new RangeError('Soru sayısı (C) 1’den büyük olmalıdır.');
  }
  return (baseHoursPerNet * maxQuestions) / 2 / Math.max(0.5, paceMultiplier);
}

/**
 * Exponential net-gain model (per subject only, never on TYT/AYT totals):
 *   hours(n0 → n1) = τ · ln((C − n0) / (C − n1))
 *
 * The ceiling C is never reached in this model, so targets above C − 1 are capped
 * at C − 1 for calculation. Targets above C throw RangeError.
 * Returned unrounded so additivity holds: hours(n0 → n2) = hours(n0 → n1) + hours(n1 → n2).
 */
export function estimateHoursForNetGap(
  tau: number,
  currentNet: number,
  targetNet: number,
  maxQuestions: number
): number {
  if (!Number.isFinite(tau) || tau <= 0) {
    throw new RangeError('τ değeri pozitif olmalıdır.');
  }
  if (!Number.isFinite(maxQuestions) || maxQuestions <= 1) {
    throw new RangeError('Soru sayısı (C) 1’den büyük olmalıdır.');
  }
  if (!Number.isFinite(currentNet) || !Number.isFinite(targetNet)) {
    throw new RangeError('Net değerleri geçerli sayılar olmalıdır.');
  }
  if (currentNet < 0 || targetNet < 0) {
    throw new RangeError('Net değeri negatif olamaz.');
  }
  if (currentNet > maxQuestions || targetNet > maxQuestions) {
    throw new RangeError(`Net değeri ders soru sayısını (${maxQuestions}) aşamaz.`);
  }
  if (targetNet <= currentNet) {
    return 0;
  }

  const ceilingCap = maxQuestions - 1;
  const effCurrent = Math.min(currentNet, ceilingCap);
  const effTarget = Math.min(targetNet, ceilingCap);
  if (effTarget <= effCurrent) {
    return 0;
  }

  return tau * Math.log((maxQuestions - effCurrent) / (maxQuestions - effTarget));
}

/**
 * Exact inverse of the exponential learning curve:
 *   n1 = C − (C − n0) · exp(−hours / τ)
 * Clamped to [currentNet, min(targetNet, C − 1)].
 */
export function projectNetForAllocatedHours(
  tau: number,
  currentNet: number,
  targetNet: number,
  maxQuestions: number,
  allocatedHours: number
): number {
  if (!Number.isFinite(tau) || tau <= 0) {
    throw new RangeError('τ değeri pozitif olmalıdır.');
  }
  if (!Number.isFinite(maxQuestions) || maxQuestions <= 1) {
    throw new RangeError('Soru sayısı (C) 1’den büyük olmalıdır.');
  }
  if (targetNet > maxQuestions || currentNet > maxQuestions) {
    throw new RangeError(`Net değeri ders soru sayısını (${maxQuestions}) aşamaz.`);
  }
  const safeCurrent = clamp(currentNet, 0, maxQuestions);
  const ceilingCap = maxQuestions - 1;
  const effectiveCap = Math.min(targetNet, ceilingCap);

  if (allocatedHours <= 0 || effectiveCap <= safeCurrent) {
    return safeCurrent;
  }

  const predicted = maxQuestions - (maxQuestions - safeCurrent) * Math.exp(-allocatedHours / tau);
  return clamp(predicted, safeCurrent, effectiveCap);
}

/**
 * Marginal ÖSYM placement points gained per additional effective hour at net n:
 *   d(Score)/d(h) = marginalPointsPerNet · (C − n) / τ
 */
export function calculateMarginalScoreGain(
  marginalPointsPerNet: number,
  currentNet: number,
  maxQuestions: number,
  tau: number
): number {
  if (!Number.isFinite(tau) || tau <= 0) return 0;
  const remaining = Math.max(0, maxQuestions - currentNet);
  return (marginalPointsPerNet * remaining) / tau;
}

/**
 * Optional personal τ estimation from 2 or more mock exam results for one subject.
 * Linearizes ln((C − n0)/(C − ni)) = (1/τ) · cumulativeHours_i via OLS through the origin.
 * Keeps default τ when mocks are missing, non-increasing, at ceiling, extreme, or noisy.
 */
export function calibrateTauFromMocks(
  subjectKey: SubjectKey,
  maxQuestions: number,
  defaultTau: number,
  mocks: MockExamEntry[] | undefined
): TauCalibrationResult {
  const fallback = (reason: string, pairCount = 0, rSquared: number | null = null): TauCalibrationResult => ({
    subjectKey,
    usedDefault: true,
    tau: defaultTau,
    defaultTau,
    rSquared,
    pairCount,
    reason,
  });

  if (!mocks || mocks.length < 2) {
    return fallback('Kişisel kalibrasyon için en az 2 deneme sonucu gerekir; varsayılan τ kullanılıyor.');
  }

  const valid = mocks.filter(
    (m) => m && Number.isFinite(m.net) && Number.isFinite(m.hoursSincePrev)
  );
  if (valid.length < 2) {
    return fallback('Geçerli en az 2 deneme satırı bulunamadı; varsayılan τ kullanılıyor.');
  }

  for (const m of valid) {
    if (m.net < 0 || m.net >= maxQuestions) {
      return fallback(
        `Deneme neti 0 ile ${maxQuestions - 0.25} arasında olmalıdır (tavan nete ulaşıldığında τ hesaplanamaz); varsayılan τ korundu.`
      );
    }
  }

  const points: Array<{ x: number; y: number }> = [];
  let cumulativeHours = 0;
  const n0 = valid[0].net;

  for (let i = 1; i < valid.length; i++) {
    const prev = valid[i - 1];
    const curr = valid[i];
    if (curr.hoursSincePrev <= 0) {
      return fallback('Denemeler arası çalışılan saat 0’dan büyük olmalıdır; varsayılan τ korundu.');
    }
    if (curr.net <= prev.net) {
      return fallback(
        'Deneme netlerinde artış yok veya düşüş var (gürültülü/artmayan seri); varsayılan τ korundu.'
      );
    }
    cumulativeHours += curr.hoursSincePrev;
    const y = Math.log((maxQuestions - n0) / (maxQuestions - curr.net));
    points.push({ x: cumulativeHours, y });
  }

  const sumXY = points.reduce((s, p) => s + p.x * p.y, 0);
  const sumXX = points.reduce((s, p) => s + p.x * p.x, 0);
  if (sumXX <= 0 || sumXY <= 0) {
    return fallback('Pozitif bir öğrenme eğimi elde edilemedi; varsayılan τ korundu.', points.length);
  }

  const beta = sumXY / sumXX;
  const tauEst = 1 / beta;

  let rSquared: number | null = null;
  if (points.length >= 2) {
    const yMean = points.reduce((s, p) => s + p.y, 0) / points.length;
    const ssTot = points.reduce((s, p) => s + (p.y - yMean) ** 2, 0);
    const ssRes = points.reduce((s, p) => s + (p.y - beta * p.x) ** 2, 0);
    rSquared = ssTot > 0 ? round2(clamp(1 - ssRes / ssTot, 0, 1)) : 1;
    if (rSquared < 0.7) {
      return fallback(
        `Deneme artış hızı tutarsız / gürültülü (R²=${rSquared.toFixed(2).replace('.', ',')}); varsayılan τ korundu.`,
        points.length,
        rSquared
      );
    }
  }

  if (tauEst < defaultTau * 0.25 || tauEst > defaultTau * 4.0) {
    return fallback(
      `Tahmini τ (${Math.round(tauEst)} sa) varsayılan aralığın (${Math.round(defaultTau * 0.25)}–${Math.round(
        defaultTau * 4.0
      )} sa) dışında; gürültülü veri olabileceği için varsayılan τ korundu.`,
      points.length,
      rSquared
    );
  }

  return {
    subjectKey,
    usedDefault: false,
    tau: round1(tauEst),
    defaultTau: round1(defaultTau),
    rSquared,
    pairCount: points.length,
    reason:
      rSquared !== null
        ? `${valid.length} deneme verisinden hesaplandı (R²=${rSquared.toFixed(2).replace('.', ',')}).`
        : `${valid.length} deneme verisinden hesaplandı.`,
  };
}

/**
 * Computes subject net gaps, exponential hours needed (as a ±20% range),
 * and allocates the effective hour budget greedily by highest marginal score gain:
 *   marginalPointsPerNet · (C − n) / τ
 */
export function calculateSubjectPriorities(
  track: TrackId,
  currentNets: Record<SubjectKey, number>,
  targetNets: Record<SubjectKey, number>,
  weeklyEffectiveHours: number,
  totalEffectiveHoursBudget?: number,
  paceMultiplier: number = 1.0,
  subjectMocks?: Partial<Record<SubjectKey, MockExamEntry[]>>
): SubjectPriority[] {
  const trackDef = TRACK_DEFINITIONS[track];
  const maxTrackWeight = trackDef.subjects.reduce(
    (sum, k) => sum + SUBJECT_DEFINITIONS[k].weightShare[track],
    0
  );
  const scale = maxTrackWeight > 0 ? 400 / maxTrackWeight : 400;

  const working = trackDef.subjects.map((key) => {
    const def = SUBJECT_DEFINITIONS[key];
    const currentNet = round2(clamp(currentNets[key] ?? 0, 0, def.maxQuestions));
    const targetNet = round2(clamp(targetNets[key] ?? 0, 0, def.maxQuestions));
    const ceilingCap = def.maxQuestions - 1;
    const cappedAtCeiling = targetNet > ceilingCap;
    const effectiveTargetNet = Math.min(targetNet, ceilingCap);
    const netGap = round2(Math.max(0, targetNet - currentNet));
    const weightShare = def.weightShare[track];
    const marginalPointsPerNet = (weightShare / def.maxQuestions) * scale;

    const defaultTau = getDefaultTau(def.baseHoursPerNet, def.maxQuestions, paceMultiplier);
    const mocks = subjectMocks?.[key];
    const calibration =
      mocks && mocks.length >= 2
        ? calibrateTauFromMocks(key, def.maxQuestions, defaultTau, mocks)
        : null;
    const tau = calibration && !calibration.usedDefault ? calibration.tau : defaultTau;
    const tauIsCalibrated = Boolean(calibration && !calibration.usedDefault);

    const exactHoursNeeded = estimateHoursForNetGap(
      tau,
      currentNet,
      targetNet,
      def.maxQuestions
    );

    const marginalPointsPerHour =
      effectiveTargetNet > currentNet
        ? calculateMarginalScoreGain(marginalPointsPerNet, currentNet, def.maxQuestions, tau)
        : 0;

    return {
      key,
      label: def.label,
      shortLabel: def.shortLabel,
      exam: def.exam,
      cognitiveLoad: def.cognitiveLoad,
      currentNet,
      targetNet,
      effectiveTargetNet,
      cappedAtCeiling,
      maxQuestions: def.maxQuestions,
      netGap,
      weightShare,
      tau,
      tauIsCalibrated,
      marginalPointsPerNet,
      marginalPointsPerHour,
      exactHoursNeeded,
      allocatedHours: 0,
      simNet: currentNet,
    };
  });

  const totalHoursNeeded = working.reduce((s, item) => s + item.exactHoursNeeded, 0);
  const budget =
    totalEffectiveHoursBudget !== undefined
      ? Math.max(0, totalEffectiveHoursBudget)
      : totalHoursNeeded;

  // Greedy marginal allocation: give each next hour slice to the eligible subject
  // with the highest marginal score gain = pointsPerNet * (C - n) / τ
  let remainingBudget = budget;
  const maxStep = 0.5;
  while (remainingBudget > 1e-6) {
    let bestIdx = -1;
    let bestGain = -1;

    for (let i = 0; i < working.length; i++) {
      const item = working[i];
      if (item.simNet >= item.effectiveTargetNet - 1e-6) continue;
      const gain = calculateMarginalScoreGain(
        item.marginalPointsPerNet,
        item.simNet,
        item.maxQuestions,
        item.tau
      );
      if (gain > bestGain) {
        bestGain = gain;
        bestIdx = i;
      }
    }

    if (bestIdx === -1) break;

    const chosen = working[bestIdx];
    const hoursToCap = estimateHoursForNetGap(
      chosen.tau,
      chosen.simNet,
      chosen.effectiveTargetNet,
      chosen.maxQuestions
    );
    const slice = Math.min(maxStep, remainingBudget, hoursToCap);
    if (slice <= 1e-9) {
      chosen.simNet = chosen.effectiveTargetNet;
      continue;
    }

    chosen.allocatedHours += slice;
    chosen.simNet = projectNetForAllocatedHours(
      chosen.tau,
      chosen.simNet,
      chosen.effectiveTargetNet,
      chosen.maxQuestions,
      slice
    );
    remainingBudget -= slice;
  }

  const totalAllocated = working.reduce((s, item) => s + item.allocatedHours, 0);

  return working
    .map((item) => {
      const share =
        totalAllocated > 0
          ? item.allocatedHours / totalAllocated
          : maxTrackWeight > 0
          ? item.weightShare / maxTrackWeight
          : 1 / working.length;

      return {
        key: item.key,
        label: item.label,
        shortLabel: item.shortLabel,
        exam: item.exam,
        cognitiveLoad: item.cognitiveLoad,
        currentNet: item.currentNet,
        targetNet: item.targetNet,
        effectiveTargetNet: round2(item.effectiveTargetNet),
        cappedAtCeiling: item.cappedAtCeiling,
        projectedNet: round2(item.simNet),
        maxQuestions: item.maxQuestions,
        netGap: item.netGap,
        weightShare: item.weightShare,
        tau: round1(item.tau),
        tauIsCalibrated: item.tauIsCalibrated,
        marginalPointsPerNet: round2(item.marginalPointsPerNet),
        marginalPointsPerHour: round2(item.marginalPointsPerHour),
        estimatedEffectiveHoursNeeded: round1(item.exactHoursNeeded),
        hoursNeededLow: round1(item.exactHoursNeeded * 0.8),
        hoursNeededHigh: round1(item.exactHoursNeeded * 1.2),
        weeklyHoursAllocated: round1(weeklyEffectiveHours * share),
        weeklyRawMinutes: 0,
        priorityScore: round2(item.marginalPointsPerHour * 100),
      };
    })
    .sort(
      (a, b) =>
        b.marginalPointsPerHour - a.marginalPointsPerHour ||
        b.marginalPointsPerNet - a.marginalPointsPerNet
    );
}

/**
 * Apportions exact integer raw minutes per subject summing strictly to totalRawMinutes
 * using largest-remainder rounding so table totals and calendar totals match to the minute.
 */
function apportionRawMinutes(
  priorities: SubjectPriority[],
  totalRawMinutes: number
): number[] {
  if (priorities.length === 0 || totalRawMinutes <= 0) {
    return priorities.map(() => 0);
  }
  const weights = priorities.map((p) => Math.max(0, p.weeklyHoursAllocated));
  const weightSum = weights.reduce((s, w) => s + w, 0);
  const safeWeights =
    weightSum > 0
      ? weights
      : priorities.map((p) => Math.max(0, p.weightShare));
  const safeSum = safeWeights.reduce((s, w) => s + w, 0) || priorities.length;

  const exact = safeWeights.map((w) => (w / safeSum) * totalRawMinutes);
  const floored = exact.map((v) => Math.floor(v));
  let remainder = totalRawMinutes - floored.reduce((s, v) => s + v, 0);

  const byFraction = exact
    .map((v, idx) => ({ idx, frac: v - floored[idx] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < byFraction.length && remainder > 0; i++) {
    floored[byFraction[i].idx] += 1;
    remainder -= 1;
  }

  return floored;
}

/**
 * Generates an exact 7-day weekly study schedule whose per-subject minute sums
 * match priorities[i].weeklyRawMinutes to the exact minute (zero starvation,
 * variable proportional block heights, every active day sums to dailyMinutes).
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
  const totalWeeklyRawMinutes = dailyMinutes * activeDays;

  const restIndices = new Set<number>();
  const restOrder = [6, 2, 4, 1];
  for (let i = 0; i < 7 - activeDays; i++) {
    restIndices.add(restOrder[i]);
  }

  const activeDayIndices: number[] = [];
  for (let d = 0; d < 7; d++) {
    if (!restIndices.has(d)) activeDayIndices.push(d);
  }

  // Ensure exact raw minutes are populated even when generateWeeklySchedule is called directly
  const rawSums = priorities.reduce((s, p) => s + (p.weeklyRawMinutes || 0), 0);
  const targetMinutesBySubject =
    rawSums === totalWeeklyRawMinutes
      ? priorities.map((p) => p.weeklyRawMinutes)
      : apportionRawMinutes(priorities, totalWeeklyRawMinutes);

  const dayCapacities = activeDayIndices.map(() => dailyMinutes);
  const dayBuckets: Array<Map<SubjectKey, { priority: SubjectPriority; minutes: number }>> =
    activeDayIndices.map(() => new Map());

  interface Chunk {
    priority: SubjectPriority;
    minutes: number;
  }

  // Split each subject into spaced session chunks summing strictly to targetMinutesBySubject[i]
  const chunks: Chunk[] = [];
  const minBlock = Math.min(25, Math.max(15, Math.floor(dailyMinutes / 4)));
  const idealChunk = Math.max(75, Math.min(130, Math.round(dailyMinutes * 0.45)));

  priorities.forEach((priority, idx) => {
    const total = targetMinutesBySubject[idx];
    if (total <= 0) return;

    const minChunkCount = total > dailyMinutes ? Math.ceil(total / dailyMinutes) : 1;
    const maxNonCrumbChunks = Math.max(1, Math.floor(total / Math.max(minBlock * 1.6, 40)));
    const spacedCount = Math.round(total / idealChunk);
    const desiredChunks = total >= idealChunk * 1.45 ? spacedCount : 1;
    const numChunks = Math.min(
      activeDays,
      Math.max(minChunkCount, Math.min(desiredChunks, maxNonCrumbChunks))
    );

    const base = Math.floor(total / numChunks);
    let rem = total - base * numChunks;
    for (let c = 0; c < numChunks; c++) {
      const m = base + (rem > 0 ? 1 : 0);
      if (rem > 0) rem -= 1;
      if (m > 0) chunks.push({ priority, minutes: m });
    }
  });

  // Largest chunks first for clean packing without leaving awkward leftovers
  chunks.sort((a, b) => b.minutes - a.minutes || b.priority.priorityScore - a.priority.priorityScore);

  for (const chunk of chunks) {
    let left = chunk.minutes;

    while (left > 0) {
      // 1. Prefer a day that can take the full remaining chunk AND does not already have this subject
      let chosenSlot = -1;
      let bestCap = -1;
      for (let s = 0; s < activeDayIndices.length; s++) {
        if (dayCapacities[s] >= left && !dayBuckets[s].has(chunk.priority.key)) {
          if (dayCapacities[s] > bestCap) {
            bestCap = dayCapacities[s];
            chosenSlot = s;
          }
        }
      }

      // 2. Fallback: any day that can fit the full chunk
      if (chosenSlot === -1) {
        for (let s = 0; s < activeDayIndices.length; s++) {
          if (dayCapacities[s] >= left && dayCapacities[s] > bestCap) {
            bestCap = dayCapacities[s];
            chosenSlot = s;
          }
        }
      }

      // 3. Fallback: day with the most remaining capacity (preferring one without this subject)
      if (chosenSlot === -1) {
        for (let s = 0; s < activeDayIndices.length; s++) {
          if (dayCapacities[s] > 0 && !dayBuckets[s].has(chunk.priority.key)) {
            if (dayCapacities[s] > bestCap) {
              bestCap = dayCapacities[s];
              chosenSlot = s;
            }
          }
        }
      }
      if (chosenSlot === -1) {
        for (let s = 0; s < activeDayIndices.length; s++) {
          if (dayCapacities[s] > bestCap) {
            bestCap = dayCapacities[s];
            chosenSlot = s;
          }
        }
      }

      if (chosenSlot === -1 || dayCapacities[chosenSlot] <= 0) break;

      const cap = dayCapacities[chosenSlot];
      let take = Math.min(left, cap);
      // Avoid leaving a tiny sliver when splitting a chunk that can keep both pieces >= minBlock
      if (left > cap && left - cap < minBlock && left >= minBlock * 2) {
        const balancedTake = left - minBlock;
        if (balancedTake >= minBlock && balancedTake <= cap) {
          take = balancedTake;
        }
      }

      const bucket = dayBuckets[chosenSlot];
      const existing = bucket.get(chunk.priority.key);
      if (existing) {
        existing.minutes += take;
      } else {
        bucket.set(chunk.priority.key, { priority: chunk.priority, minutes: take });
      }
      dayCapacities[chosenSlot] -= take;
      left -= take;
    }
  }

  // Zero-sum post-packing pass to absorb tiny block slivers (< minBlock) while keeping
  // every day === dailyMinutes and every subject === targetMinutesBySubject exactly.
  const totalBySubject = new Map<SubjectKey, number>();
  priorities.forEach((p, idx) => totalBySubject.set(p.key, targetMinutesBySubject[idx]));

  const addMinutes = (slot: number, priority: SubjectPriority, delta: number) => {
    const bucket = dayBuckets[slot];
    const existing = bucket.get(priority.key);
    const nextMinutes = (existing?.minutes ?? 0) + delta;
    if (nextMinutes <= 0) {
      bucket.delete(priority.key);
    } else if (existing) {
      existing.minutes = nextMinutes;
    } else {
      bucket.set(priority.key, { priority, minutes: nextMinutes });
    }
  };

  for (let iter = 0; iter < 120; iter++) {
    let tiny: { slot: number; key: SubjectKey; priority: SubjectPriority; minutes: number } | null = null;
    for (let s = 0; s < dayBuckets.length; s++) {
      for (const [key, entry] of dayBuckets[s].entries()) {
        if (entry.minutes > 0 && entry.minutes < minBlock && (totalBySubject.get(key) ?? 0) >= minBlock) {
          if (!tiny || entry.minutes < tiny.minutes) {
            tiny = { slot: s, key, priority: entry.priority, minutes: entry.minutes };
          }
        }
      }
    }
    if (!tiny) break;

    const { slot: s, key: xKey, priority: xPriority, minutes: m } = tiny;
    const needed = minBlock - m;
    let fixed = false;

    // Move 1: absorb all m minutes of X into day t that already has X,
    // trading m minutes of a shared subject Y (t -> s) so no new crumb is created.
    for (let t = 0; t < dayBuckets.length && !fixed; t++) {
      if (t === s || !dayBuckets[t].has(xKey)) continue;
      for (const [yKey, yEntry] of dayBuckets[t].entries()) {
        if (yKey === xKey || !dayBuckets[s].has(yKey)) continue;
        if (yEntry.minutes === m || yEntry.minutes >= m + minBlock) {
          addMinutes(s, xPriority, -m);
          addMinutes(t, xPriority, m);
          addMinutes(t, yEntry.priority, -m);
          addMinutes(s, yEntry.priority, m);
          fixed = true;
          break;
        }
      }
    }

    // Move 2: pull `needed` minutes of X from day t -> s, push `needed` of shared subject Z from s -> t.
    for (let t = 0; t < dayBuckets.length && !fixed; t++) {
      if (t === s) continue;
      const xOnT = dayBuckets[t].get(xKey);
      if (!xOnT || xOnT.minutes < needed + minBlock) continue;
      for (const [zKey, zEntry] of dayBuckets[s].entries()) {
        if (zKey === xKey || !dayBuckets[t].has(zKey)) continue;
        if (zEntry.minutes >= needed + minBlock) {
          addMinutes(s, xPriority, needed);
          addMinutes(t, xPriority, -needed);
          addMinutes(s, zEntry.priority, -needed);
          addMinutes(t, zEntry.priority, needed);
          fixed = true;
          break;
        }
      }
    }

    // Move 3: 3-day zero-sum cycle (s -> t via X, t -> u via Y, u -> s via Z)
    for (let t = 0; t < dayBuckets.length && !fixed; t++) {
      if (t === s || !dayBuckets[t].has(xKey)) continue;
      for (let u = 0; u < dayBuckets.length && !fixed; u++) {
        if (u === s || u === t) continue;
        for (const [yKey, yOnT] of dayBuckets[t].entries()) {
          if (yKey === xKey || !dayBuckets[u].has(yKey)) continue;
          if (yOnT.minutes !== m && yOnT.minutes < m + minBlock) continue;
          for (const [zKey, zOnU] of dayBuckets[u].entries()) {
            if (zKey === xKey || zKey === yKey || !dayBuckets[s].has(zKey)) continue;
            if (zOnU.minutes === m || zOnU.minutes >= m + minBlock) {
              addMinutes(s, xPriority, -m);
              addMinutes(t, xPriority, m);
              addMinutes(t, yOnT.priority, -m);
              addMinutes(u, yOnT.priority, m);
              addMinutes(u, zOnU.priority, -m);
              addMinutes(s, zOnU.priority, m);
              fixed = true;
              break;
            }
          }
          if (fixed) break;
        }
      }
    }

    // Move 4: swap an entire >= minBlock chunk of X (x_t) from day t -> s against x_t of a
    // large donor block Z on s (z_s >= x_t + minBlock) so every resulting piece stays >= minBlock.
    for (let t = 0; t < dayBuckets.length && !fixed; t++) {
      if (t === s) continue;
      const xOnT = dayBuckets[t].get(xKey);
      if (!xOnT || xOnT.minutes < minBlock) continue;
      const swapAmt = xOnT.minutes;
      for (const [zKey, zEntry] of dayBuckets[s].entries()) {
        if (zKey === xKey) continue;
        if (zEntry.minutes >= swapAmt + minBlock) {
          addMinutes(s, xPriority, swapAmt);
          addMinutes(t, xPriority, -swapAmt);
          addMinutes(s, zEntry.priority, -swapAmt);
          addMinutes(t, zEntry.priority, swapAmt);
          fixed = true;
          break;
        }
      }
    }

    if (!fixed) break;
  }

  const slotByDayIndex = new Map<number, number>();
  activeDayIndices.forEach((dIdx, slot) => slotByDayIndex.set(dIdx, slot));

  const schedule: WeeklyDayPlan[] = [];
  for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
    const dayName = TURKISH_WEEKDAYS[dayIndex];
    const slot = slotByDayIndex.get(dayIndex);
    if (slot === undefined) {
      schedule.push({
        dayIndex,
        dayName,
        isRestDay: true,
        totalMinutes: 0,
        blocks: [],
      });
      continue;
    }

    const entries = [...dayBuckets[slot].values()].sort((a, b) => b.minutes - a.minutes);
    const blocks: WeeklyBlock[] = entries.map(({ priority, minutes }) => {
      const learningMinutes = Math.round(minutes * methodMeta.split.learning);
      const activeTestMinutes = Math.round(minutes * methodMeta.split.activeTest);
      const interleavedMinutes = Math.round(minutes * methodMeta.split.interleaved);
      const spacedReviewMinutes = Math.max(
        0,
        minutes - learningMinutes - activeTestMinutes - interleavedMinutes
      );
      const isHighLoad = priority.cognitiveLoad === 'high';
      return {
        subjectKey: priority.key,
        label: priority.shortLabel,
        cognitiveLoad: priority.cognitiveLoad,
        minutes,
        breakdown: {
          learningMinutes,
          activeTestMinutes,
          interleavedMinutes,
          spacedReviewMinutes,
        },
        breakHint: isHighLoad
          ? `${breakPolicy.blockMinutes} dk odak, ${breakPolicy.microBreakMinutes} dk mola`
          : `${breakPolicy.blockMinutes} dk odak, ${Math.max(5, breakPolicy.microBreakMinutes - 2)} dk mola`,
      };
    });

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

  const tauCalibrations = TRACK_DEFINITIONS[input.track].subjects.map((key) => {
    const def = SUBJECT_DEFINITIONS[key];
    const defaultTau = getDefaultTau(def.baseHoursPerNet, def.maxQuestions, baselinePaceMultiplier);
    return calibrateTauFromMocks(key, def.maxQuestions, defaultTau, input.subjectMocks?.[key]);
  });

  const priorities = calculateSubjectPriorities(
    input.track,
    input.currentNets,
    input.targetNets,
    weeklyEffectiveHours,
    afterFrictionHours,
    baselinePaceMultiplier,
    input.subjectMocks
  );

  // Sync exact integer raw weekly minutes on each priority so subject table === calendar
  const totalWeeklyRawMinutes = studyDaysPerWeek * Math.round(dailyRawHours * 60);
  const exactRawMinutes = apportionRawMinutes(priorities, totalWeeklyRawMinutes);
  priorities.forEach((p, idx) => {
    p.weeklyRawMinutes = exactRawMinutes[idx];
  });

  const totalEffectiveHoursNeeded = round1(
    priorities.reduce((s, p) => s + p.estimatedEffectiveHoursNeeded, 0)
  );
  const hoursNeededLow = round1(totalEffectiveHoursNeeded * 0.8);
  const hoursNeededHigh = round1(totalEffectiveHoursNeeded * 1.2);
  const ceilingCappedSubjects = priorities
    .filter((p) => p.cappedAtCeiling)
    .map((p) => p.shortLabel);
  const hasCeilingCappedTarget = ceilingCappedSubjects.length > 0;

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

  // Neutral ±20% learning-pace sensitivity range (assumption around τ)
  const slowerPriorities = calculateSubjectPriorities(
    input.track,
    input.currentNets,
    input.targetNets,
    weeklyEffectiveHours,
    afterFrictionHours,
    baselinePaceMultiplier * 0.8,
    input.subjectMocks
  );
  const fasterPriorities = calculateSubjectPriorities(
    input.track,
    input.currentNets,
    input.targetNets,
    weeklyEffectiveHours,
    afterFrictionHours,
    baselinePaceMultiplier * 1.2,
    input.subjectMocks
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
  if (hasCeilingCappedTarget) {
    warnings.push(
      `Tam puan (${ceilingCappedSubjects.join(', ')}) bu üstel modelde güvenilir biçimde tahmin edilemez; hesaplama her ders için C−1 net üzerinden sınırlandırıldı.`
    );
  }
  if (coverageRatio < 0.85) {
    const gapLow = Math.max(0, Math.round(hoursNeededLow - afterFrictionHours));
    const gapHigh = Math.max(0, Math.round(hoursNeededHigh - afterFrictionHours));
    warnings.push(
      `Mevcut parametrelerle yaklaşık ${gapLow}–${gapHigh} etkin saatlik süre açığı var (merkezi: ${Math.round(
        totalEffectiveHoursNeeded - afterFrictionHours
      )} sa). Hedef netler, kalan gün veya günlük süre/yöntem yeniden dengelenebilir.`
    );
  } else if (coverageRatio < 1.15) {
    warnings.push(
      'Hedef ile mevcut kapasite birbirine çok yakın (%85–%115 bandı). Varsayımsal τ veya sapma payındaki küçük değişimler sonucu doğrudan etkiler.'
    );
  }
  if (studyDaysPerWeek === 7) {
    warnings.push(
      'Haftada 7 gün çalışma seçildi: Tam dinlenme günü olmadığı için birikimli yorgunluk kaynaklı %6 verim düzeltmesi uygulandı [Varsayım].'
    );
  }
  if (sleepHours < 7.0) {
    warnings.push(
      `Uyku süresi ${sleepHours.toFixed(1).replace('.', ',')} saat: 7 saat altında bellek pekiştirme katsayısı %${Math.round(
        sleepFactor * 100
      )} olarak hesaplandı [Varsayım; Rasch & Born, 2013 niteliksel dayanak].`
    );
  }
  if (dailyRawHours > 8.0) {
    warnings.push(
      `Günlük ${dailyRawHours.toFixed(1).replace('.', ',')} ham saatte 8 saat sonrası marjinal verim %22 düzeyine iner [Varsayım]; süreyi artırmak yerine yöntem verimini yükseltmek daha yüksek getiri sağlar.`
    );
  }
  if (input.studyMethod === 'passive') {
    warnings.push(
      'Pasif okuma/özet yönteminde uzun vadeli kalıcılık çarpanı ×0,65 olarak alındı [Varsayım; Dunlosky et al., 2013 niteliksel sıralama].'
    );
  }
  if (input.isBrokenOBP) {
    warnings.push(
      'Kırık OBP aktif: Diploma puanı katsayısı 0,12 yerine 0,06 olarak uygulandı (ÖSYM kuralı).'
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
    hoursNeededLow,
    hoursNeededHigh,
    hasCeilingCappedTarget,
    ceilingCappedSubjects,
    tauCalibrations,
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
        hoursNeededRange: [report.hoursNeededLow, report.hoursNeededHigh],
        hasCeilingCappedTarget: report.hasCeilingCappedTarget,
        coveragePercent: Math.round(report.coverageRatio * 100),
        optimalReviewIntervalDays: report.spacing.optimalIntervalDays,
        feasibility: report.feasibilityLabel,
      },
      deductions: report.deductions,
      tauCalibrations: report.tauCalibrations,
      weeklyPlan: report.weeklyPlan,
    },
    null,
    2
  );
}
