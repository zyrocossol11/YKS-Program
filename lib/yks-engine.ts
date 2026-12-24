import {
  STUDY_METHODS,
  SUBJECT_DEFINITIONS,
  TRACK_DEFINITIONS,
  TURKISH_WEEKDAYS,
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

export type FeasibilityStatus = 'realistic' | 'demanding' | 'burnout';

export interface SimulationReport {
  currentScore: ScoreBreakdown;
  targetScore: ScoreBreakdown;
  effectiveDailyHours: number;
  dailyEfficiencyRatio: number;
  sleepFactor: number;
  strategyMultiplier: number;
  netEffectiveDailyHours: number;
  totalRawHoursRemaining: number;
  totalEffectiveHoursRemaining: number;
  totalEffectiveHoursNeeded: number;
  coverageRatio: number;
  feasibility: FeasibilityStatus;
  feasibilityLabel: string;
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

  // Total weightShare across all active track tests sums to ~1.0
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
 * Diminishing returns of raw daily study hours based on Plant, Ericsson, Hill & Asberg (2005)
 * and Nonis & Hudson (2010). High-focus deliberate practice peaks around ~4 hours/day.
 */
export function calculateEffectiveDailyHours(rawHours: number): number {
  const h = clamp(rawHours, 0, 14);
  if (h <= 3.5) {
    return round2(h * 0.96);
  }
  if (h <= 6) {
    return round2(3.5 * 0.96 + (h - 3.5) * 0.62);
  }
  if (h <= 8.5) {
    return round2(3.5 * 0.96 + 2.5 * 0.62 + (h - 6) * 0.34);
  }
  // Beyond 8.5 hours/day, acute fatigue introduces marginal drag
  return round2(3.5 * 0.96 + 2.5 * 0.62 + 2.5 * 0.34 + (h - 8.5) * 0.12);
}

/**
 * Sleep consolidation factor based on Rasch & Born (2013):
 * SWS & REM sleep actively consolidate newly encoded declarative knowledge.
 */
export function calculateSleepFactor(sleepHours: number): number {
  const s = clamp(sleepHours, 3, 11);
  if (s >= 7.5 && s <= 9) return 1.0;
  if (s > 9) return round2(Math.max(0.92, 1.0 - (s - 9) * 0.04));
  if (s >= 6) return round2(0.84 + ((s - 6) / 1.5) * 0.16);
  // Below 6 hours: sharp decline in memory consolidation
  return round2(Math.max(0.48, 0.84 - (6 - s) * 0.12));
}

export function calculateStrategyMultiplier(method: StudyMethod): number {
  return STUDY_METHODS[method].retentionMultiplier;
}

/**
 * Temporal ridgeline spacing formula informed by Cepeda et al. (2008):
 * Optimal gap shrinks as a fraction of retention interval from ~25-30% at 7 days
 * toward ~6-10% at 365 days.
 */
export function calculateOptimalSpacing(daysUntilExam: number): SpacingPlan {
  const days = Math.round(clamp(daysUntilExam, 3, 540));
  // Smooth log-decreasing ratio anchored to Cepeda (2008): ~0.28 at 7d, ~0.075 at 365d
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
    'Sınava uzun süre var: İlk tekrarınızı çok sık değil, hafif unutma başladıktan sonra yapmak uzun vadeli kalıcılığı güçlendirir.';
  if (days <= 21) {
    retentionNote =
      'Sınava az süre kaldı: Sıklaştırılmış aktif deneme ve kısa aralıklı (1–3 gün) hata tekrarına odaklanın.';
  } else if (days <= 90) {
    retentionNote =
      'Orta vade: Konuları yaklaşık 1–2 haftalık aralıklarla karma soru setleri halinde yeniden çağırın.';
  }

  return {
    optimalGapRatio,
    optimalIntervalDays,
    reviewMilestonesDays,
    retentionNote,
  };
}

/**
 * Break policy informed by Albulescu et al. (2022):
 * Micro-breaks (<=10 min) restore vigor and lower fatigue; heavy cognitive tasks need longer recovery breaks.
 */
export function calculateBreakPolicy(dailyRawHours: number): BreakPolicy {
  if (dailyRawHours >= 7) {
    return {
      blockMinutes: 45,
      microBreakMinutes: 10,
      recoveryBreakMinutes: 30,
      summary:
        'Yüksek günlük yük nedeniyle her 45 dakikada 10 dk mikro mola ve iki bloktan sonra en az 30 dk ekransız uzun toparlanma molası planlayın.',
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
      '45 dk tek görev odaklı çalışma ardından 8 dk göz ve zihin dinlendirme molası yeterlidir.',
  };
}

/**
 * Computes subject net gaps, marginal ÖSYM points per net, and diminishing-difficulty hour estimates.
 */
export function calculateSubjectPriorities(
  track: TrackId,
  currentNets: Record<SubjectKey, number>,
  targetNets: Record<SubjectKey, number>,
  weeklyEffectiveHours: number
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

    // Moving from 30 -> 35 net takes more time per net than moving from 10 -> 15 net
    const averageCompletionRatio =
      netGap > 0 ? (currentNet + targetNet) / (2 * def.maxQuestions) : currentNet / def.maxQuestions;
    const difficultyMultiplier = 0.75 + averageCompletionRatio * 0.9;
    const estimatedEffectiveHoursNeeded = round1(
      netGap * def.baseHoursPerNet * difficultyMultiplier
    );

    // Prioritize by points gained per effective hour invested (ROI) + remaining gap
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
        // Maintenance mode when all targets are already met: weight by exam importance
        share = maxTrackWeight > 0 ? item.weightShare / maxTrackWeight : 1 / rawItems.length;
      }
      return {
        ...item,
        weeklyHoursAllocated: round1(weeklyEffectiveHours * share),
      };
    })
    .sort((a, b) => b.priorityScore - a.priorityScore || b.marginalPointsPerNet - a.marginalPointsPerNet);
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

  // Place rest days spaced cleanly (e.g., Sunday first, then Wednesday if 5 days)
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

  // Sort heavy subjects first so we interleave high/medium cognitive loads across each day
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
      // Pick the subject with highest remaining minutes not yet placed today
      const sortedCandidates = [...minutePool]
        .filter((item) => !usedToday.has(item.priority.key))
        .sort((a, bItem) => bItem.remainingMinutes - a.remainingMinutes);

      const chosen =
        sortedCandidates[0] ?? minutePool[cursor % minutePool.length];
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
 * Generates the complete evidence-based YKS calculation report.
 */
export function buildSimulationReport(input: SimulationInput): SimulationReport {
  const daysUntilExam = Math.round(clamp(input.daysUntilExam, 3, 540));
  const studyDaysPerWeek = Math.round(clamp(input.studyDaysPerWeek, 3, 7));
  const dailyRawHours = clamp(input.dailyRawHours, 1, 14);
  const sleepHours = clamp(input.sleepHours, 3, 11);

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

  const netEffectiveDailyHours = round2(
    effectiveDailyHours * sleepFactor * strategyMultiplier
  );

  const totalActiveDaysRemaining = Math.max(
    1,
    Math.round((daysUntilExam / 7) * studyDaysPerWeek)
  );
  const totalRawHoursRemaining = round1(totalActiveDaysRemaining * dailyRawHours);
  const totalEffectiveHoursRemaining = round1(
    totalActiveDaysRemaining * netEffectiveDailyHours
  );

  const weeklyEffectiveHours = round1(netEffectiveDailyHours * studyDaysPerWeek);
  const priorities = calculateSubjectPriorities(
    input.track,
    input.currentNets,
    input.targetNets,
    weeklyEffectiveHours
  );

  const totalEffectiveHoursNeeded = round1(
    priorities.reduce((s, p) => s + p.estimatedEffectiveHoursNeeded, 0)
  );

  const coverageRatio =
    totalEffectiveHoursNeeded > 0
      ? round2(totalEffectiveHoursRemaining / totalEffectiveHoursNeeded)
      : 1.5;

  const warnings: string[] = [];
  if (sleepHours < 6.5) {
    warnings.push(
      `Uyku süresi ${sleepHours.toFixed(1)} saat: Hafıza pekiştirme verimi yaklaşık %${Math.round(
        sleepFactor * 100
      )} düzeyine düşüyor (Rasch & Born, 2013). En az 7,5 saat hedefleyin.`
    );
  }
  if (dailyRawHours > 8) {
    warnings.push(
      `Günlük ${dailyRawHours.toFixed(1)} ham saat, 4 saat sonrası azalan verim ve tükenmişlik bölgesi yaratır. Verimli karşılık yaklaşık ${effectiveDailyHours.toFixed(
        1
      )} saattir (Plant & Ericsson, 2005).`
    );
  }
  if (input.studyMethod === 'passive') {
    warnings.push(
      'Pasif okuma ve özet yöntemi düşük kalıcılık sağlar. Aktif geri çağırma ve aralıklı tekrar ile aynı sürede yaklaşık %70’e kadar daha yüksek verim elde edilir (Dunlosky et al., 2013).'
    );
  }
  if (coverageRatio < 0.85) {
    warnings.push(
      'Mevcut planla hedef net açığı için gereken etkin sürenin gerisinde kalınıyor. Çalışma yöntemini güçlendirmek, süreyi artırmaktan daha sürdürülebilirdir.'
    );
  }
  if (input.isBrokenOBP) {
    warnings.push(
      'Kırık OBP devrede: Diploma puanı katsayısı 0,12 yerine 0,06 olarak uygulandı.'
    );
  }

  let feasibility: FeasibilityStatus = 'realistic';
  let feasibilityLabel = 'Gerçekçi Tempo';
  if (dailyRawHours > 9 || sleepHours < 6) {
    feasibility = 'burnout';
    feasibilityLabel = 'Tükenmişlik Riski';
  } else if (coverageRatio < 0.9 || dailyRawHours > 7.5 || sleepHours < 6.5) {
    feasibility = 'demanding';
    feasibilityLabel = 'Zorlayıcı Tempo';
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
    effectiveDailyHours,
    dailyEfficiencyRatio,
    sleepFactor,
    strategyMultiplier,
    netEffectiveDailyHours,
    totalRawHoursRemaining,
    totalEffectiveHoursRemaining,
    totalEffectiveHoursNeeded,
    coverageRatio,
    feasibility,
    feasibilityLabel,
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
        'Tahmini YKS puanı ÖSYM standart sapma ve ortalama normalizasyonundan dolayı ± belirsizlik bandı içerir.',
      input,
      summary: {
        currentPlacementScore: report.currentScore.placementScore,
        targetPlacementScore: report.targetScore.placementScore,
        netEffectiveDailyHours: report.netEffectiveDailyHours,
        optimalReviewIntervalDays: report.spacing.optimalIntervalDays,
        feasibility: report.feasibilityLabel,
      },
      weeklyPlan: report.weeklyPlan,
    },
    null,
    2
  );
}
