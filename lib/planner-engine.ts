import { BASELINE_PACES, TURKISH_WEEKDAYS, type TrackId } from './yks-data';
import {
  calculateEffectiveDailyHours,
  calculateMarginalScoreGain,
  calculateOptimalSpacing,
  calculateSleepFactor,
  calculateStrategyMultiplier,
  estimateHoursForNetGap,
  getDefaultTau,
  projectNetForAllocatedHours,
} from './yks-engine';
import {
  EXAM_DATES_2027,
  PLANNER_SUBJECT_ROWS,
  PLANNER_TRACK_SUBJECTS,
  TOPICS,
  TOPICS_BY_ID,
  getRowQuestionCount,
  getTopicWeight,
  getTopicsForSubject,
  type PlannerSubjectKey,
  type TopicDefinition,
} from './yks-topics';
import {
  MISTAKE_CAUSE_LABELS,
  type BlockStatus,
  type MistakeCause,
  type MistakeEntry,
  type MockExamRecord,
  type PlannerBlock,
  type PlannerDayPlan,
  type PlannerProfile,
  type PlannerState,
  type PlannerSubjectAllocation,
  type PlannerWeekPlan,
  type SelfRating,
  type TopicProgress,
  type WeeklyReviewSummary,
} from './planner-types';

const SOLID_MASTERY_THRESHOLD = 0.72;

export function formatISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDaysISO(iso: string, days: number): string {
  const dt = parseISODate(iso);
  dt.setDate(dt.getDate() + days);
  return formatISODate(dt);
}

export function diffDaysISO(fromISO: string, toISO: string): number {
  const a = parseISODate(fromISO).getTime();
  const b = parseISODate(toISO).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

/** Returns Monday ISO date (YYYY-MM-DD) for the week containing `dateISO`. */
export function getMondayISO(dateISO: string): string {
  const dt = parseISODate(dateISO);
  const jsDay = dt.getDay(); // 0=Sun..6=Sat
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  dt.setDate(dt.getDate() + mondayOffset);
  return formatISODate(dt);
}

export function getTodayISO(): string {
  return formatISODate(new Date());
}

export function selfRatingToInitialMastery(rating: SelfRating): number {
  if (rating === 'solid') return 0.85;
  if (rating === 'shaky') return 0.45;
  return 0.12;
}

export function createDefaultTopicProgress(): Record<string, TopicProgress> {
  const map: Record<string, TopicProgress> = {};
  for (const t of TOPICS) {
    map[t.id] = {
      topicId: t.id,
      selfRating: 'not_started',
      masteryScore: 0.12,
      attempts: 0,
      correct: 0,
      wrong: 0,
      blank: 0,
      totalMinutes: 0,
      lastStudiedDate: null,
      nextReviewDate: null,
      reviewStage: 0,
    };
  }
  return map;
}

export function buildDefaultNetsForTrack(track: TrackId): {
  currentNets: Partial<Record<PlannerSubjectKey, number>>;
  targetNets: Partial<Record<PlannerSubjectKey, number>>;
} {
  const currentNets: Partial<Record<PlannerSubjectKey, number>> = {};
  const targetNets: Partial<Record<PlannerSubjectKey, number>> = {};
  for (const sk of PLANNER_TRACK_SUBJECTS[track]) {
    const row = PLANNER_SUBJECT_ROWS[sk];
    const c = getRowQuestionCount(sk, track);
    currentNets[sk] = Math.round(c * row.defaultCurrentRatio * 2) / 2;
    targetNets[sk] = Math.min(c - 1, Math.round(c * row.defaultTargetRatio * 2) / 2);
  }
  return { currentNets, targetNets };
}

export function createDefaultPlannerProfile(track: TrackId = 'SAY'): PlannerProfile {
  const { currentNets, targetNets } = buildDefaultNetsForTrack(track);
  return {
    onboardingCompleted: false,
    track,
    tytExamDate: EXAM_DATES_2027.tyt,
    branchExamDate: track === 'DIL' ? EXAM_DATES_2027.ydt : EXAM_DATES_2027.ayt,
    freeHoursByWeekday: [3, 3, 3, 3, 3, 5, 0],
    schoolNotesByWeekday: ['', '', '', '', '', '', ''],
    sleepHours: 7.5,
    restDayIndex: 6, // Pazar
    studyMethod: 'active_spaced',
    baselinePace: 'standard',
    frictionRate: 0.15,
    currentNets,
    targetNets,
  };
}

export function createInitialPlannerState(track: TrackId = 'SAY'): PlannerState {
  return {
    version: 1,
    profile: createDefaultPlannerProfile(track),
    topicProgress: createDefaultTopicProgress(),
    currentPlan: null,
    mistakes: [],
    mocks: [],
    pastWeeks: [],
    carryoverMinutes: 0,
  };
}

export function isTopicSolid(progress: TopicProgress | undefined): boolean {
  if (!progress) return false;
  return progress.selfRating === 'solid' || progress.masteryScore >= SOLID_MASTERY_THRESHOLD;
}

export function arePrerequisitesMet(
  topic: TopicDefinition,
  topicProgress: Record<string, TopicProgress>
): boolean {
  return topic.prerequisites.every((pid) => isTopicSolid(topicProgress[pid]));
}

/**
 * Walks the prerequisite DAG safely to locate the earliest unsolid root prerequisite
 * whose own prerequisites are already satisfied (prevents scheduling blocked topics).
 */
export function findUnlockedPrerequisite(
  topicId: string,
  topicProgress: Record<string, TopicProgress>,
  allowedSubjects: Set<PlannerSubjectKey>,
  visited = new Set<string>()
): TopicDefinition | null {
  if (visited.has(topicId)) return null;
  visited.add(topicId);
  const topic = TOPICS_BY_ID[topicId];
  if (!topic) return null;

  for (const pid of topic.prerequisites) {
    const pTopic = TOPICS_BY_ID[pid];
    if (!pTopic) continue;
    if (!isTopicSolid(topicProgress[pid])) {
      const deeper = findUnlockedPrerequisite(pid, topicProgress, allowedSubjects, visited);
      if (deeper) return deeper;
      if (allowedSubjects.has(pTopic.subjectKey)) return pTopic;
    }
  }
  return allowedSubjects.has(topic.subjectKey) ? topic : null;
}

function apportionExactMinutes(weights: number[], totalMinutes: number): number[] {
  if (weights.length === 0 || totalMinutes <= 0) {
    return weights.map(() => 0);
  }
  const safe = weights.map((w) => Math.max(0, w));
  const sum = safe.reduce((s, w) => s + w, 0);
  const normalized = sum > 0 ? safe : weights.map(() => 1);
  const normSum = normalized.reduce((s, w) => s + w, 0);

  const exact = normalized.map((w) => (w / normSum) * totalMinutes);
  const floored = exact.map((v) => Math.floor(v));
  let rem = totalMinutes - floored.reduce((s, v) => s + v, 0);

  const ranked = exact
    .map((v, idx) => ({ idx, frac: v - floored[idx] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < ranked.length && rem > 0; i++) {
    floored[ranked[i].idx] += 1;
    rem -= 1;
  }
  return floored;
}

function estimateQuestionCount(
  minutes: number,
  subjectKey: PlannerSubjectKey,
  isVocabDaily: boolean,
  isMockExam: boolean
): number {
  if (isMockExam) return 80;
  if (isVocabDaily) return Math.max(10, Math.round(minutes * 1.2));
  const row = PLANNER_SUBJECT_ROWS[subjectKey];
  const minsPerQuestion = row.isMath ? 2.8 : row.cognitiveLoad === 'high' ? 2.2 : 1.4;
  return Math.max(5, Math.round((minutes * 0.65) / minsPerQuestion));
}

function buildBlockActivity(
  subjectKey: PlannerSubjectKey,
  topic: TopicDefinition,
  isSpacedReview: boolean,
  isMockExam: boolean,
  mastery: number
): { activity: string; isInterleaved: boolean; isVocabDaily: boolean } {
  if (isMockExam) {
    return {
      activity: 'Süreli 80 soruluk YDT denemesi',
      isInterleaved: false,
      isVocabDaily: false,
    };
  }
  if (topic.isVocabulary) {
    // Brunmair & Richter (2019): never interleave vocabulary lists
    return {
      activity: 'Kelime tekrarı (aralıklı, karma değil)',
      isInterleaved: false,
      isVocabDaily: true,
    };
  }
  const row = PLANNER_SUBJECT_ROWS[subjectKey];
  if (row.isMath && mastery >= 0.35) {
    return {
      activity: isSpacedReview
        ? 'Aralıklı karma soru tekrarı'
        : 'Karma problem çözümü + hata kontrolü',
      isInterleaved: true,
      isVocabDaily: false,
    };
  }
  if (isSpacedReview) {
    return {
      activity: 'Aralıklı tekrar + aktif test',
      isInterleaved: false,
      isVocabDaily: false,
    };
  }
  if (mastery < 0.3) {
    return {
      activity: 'Kısa konu öğrenme + temel test',
      isInterleaved: false,
      isVocabDaily: false,
    };
  }
  return {
    activity: 'Aktif soru çözümü + analiz',
    isInterleaved: false,
    isVocabDaily: false,
  };
}

function pickTopicReason(
  topic: TopicDefinition,
  subjectKey: PlannerSubjectKey,
  isSpacedReview: boolean,
  isMockExam: boolean,
  isEqualWeight: boolean,
  isYdtDefault: boolean,
  mastery: number,
  expectedGainPerHour: number
): string {
  if (isMockExam) {
    return 'Sınav yaklaştığı için 120 dk süreli 80 soru temposu çalışılıyor.';
  }
  if (topic.isVocabulary) {
    return 'Kelime listeleri karma çalışmada verim kaybeder; kısa günlük aralıklı tekrar seçildi.';
  }
  if (isSpacedReview) {
    return `Tekrar zamanı geldi (hakimiyet %${Math.round(mastery * 100)}).`;
  }
  const weightText = isYdtDefault
    ? 'varsayılan YDT soru ağırlığı'
    : isEqualWeight
    ? 'eşit konu ağırlığı'
    : 'geçmiş sınav ağırlığı';
  const prereqText = topic.prerequisites.length > 0 ? ', önkoşulları sağlam' : '';
  return `Yüksek beklenen getiri (${expectedGainPerHour.toFixed(2).replace('.', ',')} puan/sa; ${weightText}, hakimiyet %${Math.round(
    mastery * 100
  )}${prereqText}).`;
}

/**
 * Computes effective weekly study hours from the student's weekday free hours,
 * strictly skipping the designated rest day and never cutting sleep.
 */
export function computeWeeklyBudget(profile: PlannerProfile): {
  activeDayIndices: number[];
  maxMinutesByDay: number[];
  totalWeeklyRawMinutes: number;
  weeklyEffectiveHours: number;
} {
  const sleepFactor = calculateSleepFactor(profile.sleepHours);
  const strategyMultiplier = calculateStrategyMultiplier(profile.studyMethod);
  const frictionFactor = 1 - Math.min(0.4, Math.max(0, profile.frictionRate));

  const maxMinutesByDay = profile.freeHoursByWeekday.map((rawH, idx) => {
    if (idx === profile.restDayIndex) return 0;
    return Math.max(0, Math.round(Math.min(12, Math.max(0, rawH)) * 60));
  });

  const activeDayIndices: number[] = [];
  let totalWeeklyRawMinutes = 0;
  let weeklyEffectiveHours = 0;

  for (let d = 0; d < 7; d++) {
    const mins = maxMinutesByDay[d];
    if (mins <= 0) continue;
    activeDayIndices.push(d);
    totalWeeklyRawMinutes += mins;
    const rawH = mins / 60;
    const effDaily = calculateEffectiveDailyHours(rawH);
    weeklyEffectiveHours += effDaily * sleepFactor * strategyMultiplier * frictionFactor;
  }

  return {
    activeDayIndices,
    maxMinutesByDay,
    totalWeeklyRawMinutes,
    weeklyEffectiveHours: Math.round(weeklyEffectiveHours * 10) / 10,
  };
}

function getTargetNet(profile: PlannerProfile, sk: PlannerSubjectKey): number {
  const c = getRowQuestionCount(sk, profile.track);
  const fallback = Math.min(c - 1, Math.round(c * PLANNER_SUBJECT_ROWS[sk].defaultTargetRatio * 2) / 2);
  const raw = profile.targetNets[sk];
  return typeof raw === 'number' && Number.isFinite(raw) ? Math.min(c, Math.max(0, raw)) : fallback;
}

function getCurrentNet(profile: PlannerProfile, sk: PlannerSubjectKey): number {
  const c = getRowQuestionCount(sk, profile.track);
  const fallback = Math.round(c * PLANNER_SUBJECT_ROWS[sk].defaultCurrentRatio * 2) / 2;
  const raw = profile.currentNets[sk];
  return typeof raw === 'number' && Number.isFinite(raw) ? Math.min(c, Math.max(0, raw)) : fallback;
}

/**
 * Generates a complete, deterministic 7-day personal study plan starting on `weekStartISO` (Monday).
 *
 * Guaranteed invariants:
 *  - No day exceeds profile.freeHoursByWeekday[dayIndex] * 60.
 *  - profile.restDayIndex always has 0 minutes (never cut to catch up).
 *  - Every block's topic has all prerequisites marked solid (selfRating === 'solid' or mastery >= 0.72).
 *  - Every subject with weeklyRawMinutes > 0 appears in the calendar and sums to weeklyRawMinutes exactly.
 *  - DİL students receive ONLY TYT + YDT blocks (never AYT).
 */
export function generateWeeklyPlannerPlan(
  state: PlannerState,
  weekStartISO?: string
): PlannerWeekPlan {
  const { profile, topicProgress } = state;
  const startISO = getMondayISO(weekStartISO ?? getTodayISO());
  const examDateISO = profile.track === 'DIL' ? profile.branchExamDate : profile.tytExamDate;
  const daysUntilExam = Math.max(7, diffDaysISO(startISO, examDateISO));
  const weeksRemaining = Math.max(1, daysUntilExam / 7);
  const spacing = calculateOptimalSpacing(daysUntilExam);
  const paceMultiplier = BASELINE_PACES[profile.baselinePace].multiplier;

  const budget = computeWeeklyBudget(profile);
  const totalEffectiveHoursRemaining = Math.round(budget.weeklyEffectiveHours * weeksRemaining * 10) / 10;

  const trackSubjects = PLANNER_TRACK_SUBJECTS[profile.track];
  const allowedSubjectSet = new Set<PlannerSubjectKey>(trackSubjects);

  const maxTrackWeight = trackSubjects.reduce(
    (s, sk) => s + (PLANNER_SUBJECT_ROWS[sk].weightShare[profile.track] ?? 0),
    0
  );
  const scoreScale = maxTrackWeight > 0 ? 400 / maxTrackWeight : 400;

  // 1. Per-subject-row exponential net-gain model (never on TYT/AYT total)
  const working = trackSubjects.map((sk) => {
    const row = PLANNER_SUBJECT_ROWS[sk];
    const C = getRowQuestionCount(sk, profile.track);
    const currentNet = getCurrentNet(profile, sk);
    const targetNet = getTargetNet(profile, sk);
    const ceilingCap = C - 1;
    const cappedAtCeiling = targetNet > ceilingCap;
    const effectiveTargetNet = Math.min(targetNet, ceilingCap);
    const tau = getDefaultTau(row.baseHoursPerNet, C, paceMultiplier);
    const weightShare = row.weightShare[profile.track] ?? 0;
    const marginalPointsPerNet = (weightShare / C) * scoreScale;
    const hoursNeeded = estimateHoursForNetGap(tau, currentNet, targetNet, C);
    const subjectTopics = getTopicsForSubject(sk);
    const sampleWeight = subjectTopics[0]
      ? getTopicWeight(subjectTopics[0], C, subjectTopics.length)
      : { isEqualFallback: true, isYdtDefault: false };

    return {
      subjectKey: sk,
      label: row.label,
      shortLabel: row.shortLabel,
      exam: row.exam,
      questionCount: C,
      currentNet,
      targetNet,
      effectiveTargetNet,
      cappedAtCeiling,
      tau,
      kAssumption: row.baseHoursPerNet,
      marginalPointsPerNet,
      hoursNeeded,
      allocatedTotalHours: 0,
      simNet: currentNet,
      usesEqualTopicWeights: sampleWeight.isEqualFallback,
      usesYdtDefaultWeights: sampleWeight.isYdtDefault,
    };
  });

  const totalEffectiveHoursNeeded = Math.round(
    working.reduce((s, item) => s + item.hoursNeeded, 0) * 10
  ) / 10;

  const isTargetReachable = totalEffectiveHoursRemaining >= totalEffectiveHoursNeeded;
  const unreachableGapHours = isTargetReachable
    ? 0
    : Math.round((totalEffectiveHoursNeeded - totalEffectiveHoursRemaining) * 10) / 10;

  // Greedy marginal allocation across the remaining time budget
  let remainingBudget = Math.max(0, totalEffectiveHoursRemaining);
  const sliceStep = 0.5;
  while (remainingBudget > 1e-6) {
    let bestIdx = -1;
    let bestGain = -1;
    for (let i = 0; i < working.length; i++) {
      const item = working[i];
      if (item.simNet >= item.effectiveTargetNet - 1e-6) continue;
      const gain = calculateMarginalScoreGain(
        item.marginalPointsPerNet,
        item.simNet,
        item.questionCount,
        item.tau
      );
      if (gain > bestGain) {
        bestGain = gain;
        bestIdx = i;
      }
    }
    if (bestIdx === -1) break;
    const chosen = working[bestIdx];
    const needToCap = estimateHoursForNetGap(
      chosen.tau,
      chosen.simNet,
      chosen.effectiveTargetNet,
      chosen.questionCount
    );
    const slice = Math.min(sliceStep, remainingBudget, needToCap);
    if (slice <= 1e-9) {
      chosen.simNet = chosen.effectiveTargetNet;
      continue;
    }
    chosen.allocatedTotalHours += slice;
    chosen.simNet = projectNetForAllocatedHours(
      chosen.tau,
      chosen.simNet,
      chosen.effectiveTargetNet,
      chosen.questionCount,
      slice
    );
    remainingBudget -= slice;
  }

  const closestRealisticNets: Partial<Record<PlannerSubjectKey, number>> = {};
  for (const item of working) {
    closestRealisticNets[item.subjectKey] = Math.round(item.simNet * 10) / 10;
  }

  const totalAllocated = working.reduce((s, item) => s + item.allocatedTotalHours, 0);
  const rawWeights = working.map((item) => {
    if (totalAllocated > 0) return item.allocatedTotalHours;
    return PLANNER_SUBJECT_ROWS[item.subjectKey].weightShare[profile.track] ?? 1;
  });

  // Ensure every active subject with positive need gets usable allocation when weekly minutes allow
  const rawMinutesBySubject = apportionExactMinutes(rawWeights, budget.totalWeeklyRawMinutes);
  const minuteMap = new Map<PlannerSubjectKey, number>();
  working.forEach((item, idx) => minuteMap.set(item.subjectKey, rawMinutesBySubject[idx]));

  const adaptationNotes: string[] = [];
  if (state.carryoverMinutes > 0) {
    adaptationNotes.push(
      `Geçen haftadan kalan ${state.carryoverMinutes} dk, tek güne yığılmadan ve uyku/dinlenme günü kesilmeden gelecek haftalara yayıldı.`
    );
  }
  if (!isTargetReachable) {
    adaptationNotes.push(
      `Mevcut hedef kalan sürede tam yetişmiyor (${unreachableGapHours.toFixed(0)} etkin saat açık). En yakın gerçekçi hedef aşağıda gösterildi.`
    );
  }

  // 2. Prerequisite gate: if a subject has ZERO unlocked unsolid topics (and no solid topic for review),
  // redirect its minutes cleanly to the unlocked root prerequisite's subject.
  const transferredSubjects = new Set<PlannerSubjectKey>();
  for (const item of working) {
    const mins = minuteMap.get(item.subjectKey) ?? 0;
    if (mins <= 0) continue;
    const topics = getTopicsForSubject(item.subjectKey);
    const unlockedTopics = topics.filter((t) => arePrerequisitesMet(t, topicProgress));
    if (unlockedTopics.length > 0) continue;

    // Find deepest unlocked prerequisite in an allowed subject
    let targetPrereq: TopicDefinition | null = null;
    for (const t of topics) {
      const candidate = findUnlockedPrerequisite(t.id, topicProgress, allowedSubjectSet);
      if (candidate && candidate.subjectKey !== item.subjectKey && arePrerequisitesMet(candidate, topicProgress)) {
        targetPrereq = candidate;
        break;
      }
    }
    if (targetPrereq) {
      minuteMap.set(item.subjectKey, 0);
      minuteMap.set(targetPrereq.subjectKey, (minuteMap.get(targetPrereq.subjectKey) ?? 0) + mins);
      transferredSubjects.add(item.subjectKey);
      adaptationNotes.push(
        `${item.shortLabel} önkoşulları henüz sağlam olmadığı için bu haftaki ${mins} dk, ${PLANNER_SUBJECT_ROWS[targetPrereq.subjectKey].shortLabel} temel konularına aktarıldı.`
      );
    }
  }

  // Also ensure subjects with tiny non-zero minutes (< 15 dk) aren't impossible fragments if total allows
  // (keep exact sum!)
  const minUsableMinutes = 15;
  for (const item of working) {
    const mins = minuteMap.get(item.subjectKey) ?? 0;
    if (mins > 0 && mins < minUsableMinutes && budget.totalWeeklyRawMinutes >= minUsableMinutes * 2) {
      const donor = working
        .filter((w) => w.subjectKey !== item.subjectKey && (minuteMap.get(w.subjectKey) ?? 0) >= minUsableMinutes * 2)
        .sort((a, b) => (minuteMap.get(b.subjectKey) ?? 0) - (minuteMap.get(a.subjectKey) ?? 0))[0];
      if (donor) {
        const diff = minUsableMinutes - mins;
        minuteMap.set(item.subjectKey, minUsableMinutes);
        minuteMap.set(donor.subjectKey, (minuteMap.get(donor.subjectKey) ?? 0) - diff);
      }
    }
  }

  const subjectAllocations: PlannerSubjectAllocation[] = working
    .map((item) => {
      const weeklyRawMinutes = minuteMap.get(item.subjectKey) ?? 0;
      const share = budget.totalWeeklyRawMinutes > 0 ? weeklyRawMinutes / budget.totalWeeklyRawMinutes : 0;
      return {
        subjectKey: item.subjectKey,
        label: item.label,
        shortLabel: item.shortLabel,
        exam: item.exam,
        questionCount: item.questionCount,
        currentNet: item.currentNet,
        targetNet: item.targetNet,
        effectiveTargetNet: Math.round(item.effectiveTargetNet * 10) / 10,
        cappedAtCeiling: item.cappedAtCeiling,
        projectedNet: Math.round(item.simNet * 10) / 10,
        tau: Math.round(item.tau * 10) / 10,
        kAssumption: item.kAssumption,
        hoursNeeded: Math.round(item.hoursNeeded * 10) / 10,
        hoursNeededLow: Math.round(item.hoursNeeded * 0.8 * 10) / 10,
        hoursNeededHigh: Math.round(item.hoursNeeded * 1.2 * 10) / 10,
        weeklyEffectiveHours: Math.round(budget.weeklyEffectiveHours * share * 10) / 10,
        weeklyRawMinutes,
        marginalPointsPerHour:
          item.effectiveTargetNet > item.currentNet
            ? Math.round(
                calculateMarginalScoreGain(
                  item.marginalPointsPerNet,
                  item.currentNet,
                  item.questionCount,
                  item.tau
                ) * 100
              ) / 100
            : 0,
        usesEqualTopicWeights: item.usesEqualTopicWeights,
        usesYdtDefaultWeights: item.usesYdtDefaultWeights,
      };
    })
    .sort((a, b) => b.weeklyRawMinutes - a.weeklyRawMinutes || b.marginalPointsPerHour - a.marginalPointsPerHour);

  // 3. Build day containers strictly respecting freeHoursByWeekday and restDayIndex
  const days: PlannerDayPlan[] = [];
  const remainingDayCap: number[] = [];
  for (let d = 0; d < 7; d++) {
    const dateISO = addDaysISO(startISO, d);
    const isRestDay = d === profile.restDayIndex;
    const maxMinutes = budget.maxMinutesByDay[d];
    remainingDayCap.push(maxMinutes);
    days.push({
      date: dateISO,
      dayIndex: d,
      dayName: TURKISH_WEEKDAYS[d],
      isRestDay,
      maxMinutes,
      totalMinutes: 0,
      schoolNote: profile.schoolNotesByWeekday[d] ?? '',
      blocks: [],
    });
  }

  // Remaining minutes to schedule per subject (must reach EXACTLY 0 for every subject!)
  const remainingBySubject = new Map<PlannerSubjectKey, number>();
  for (const alloc of subjectAllocations) {
    if (alloc.weeklyRawMinutes > 0) {
      remainingBySubject.set(alloc.subjectKey, alloc.weeklyRawMinutes);
    }
  }

  // Helper: pick highest-priority unlocked topic for a subject
  const pickCounts = new Map<string, number>();
  const pickBestTopic = (
    sk: PlannerSubjectKey,
    alloc: PlannerSubjectAllocation,
    preferNotVocab = false
  ): { topic: TopicDefinition; isSpacedReview: boolean; reason: string; mastery: number } => {
    const allTopics = getTopicsForSubject(sk);
    let unlocked = allTopics.filter((t) => arePrerequisitesMet(t, topicProgress));
    if (preferNotVocab) {
      const nonVocab = unlocked.filter((t) => !t.isVocabulary);
      if (nonVocab.length > 0) unlocked = nonVocab;
    }
    if (unlocked.length === 0) {
      // Defensive fallback: root topic with fewest prerequisites (never happens unless graph edited with cycles)
      unlocked = [...allTopics].sort((a, b) => a.prerequisites.length - b.prerequisites.length).slice(0, 1);
    }

    const ranked = unlocked
      .map((t) => {
        const prog = topicProgress[t.id];
        const mastery = prog?.masteryScore ?? 0.12;
        const w = getTopicWeight(t, alloc.questionCount, allTopics.length);
        const dueForReview = Boolean(prog?.nextReviewDate && prog.nextReviewDate <= addDaysISO(startISO, 6));
        const timesPicked = pickCounts.get(t.id) ?? 0;
        // Expected gain score combines topic weight, weakness, review urgency, and variety
        const weakness = Math.max(0.15, 1.05 - mastery);
        const reviewBoost = dueForReview ? 1.55 : 1.0;
        const varietyPenalty = 1 / (1 + timesPicked * 0.85);
        const score = w.weight * weakness * reviewBoost * varietyPenalty;
        return { topic: t, mastery, dueForReview, w, score };
      })
      .sort((a, b) => b.score - a.score);

    const best = ranked[0];
    pickCounts.set(best.topic.id, (pickCounts.get(best.topic.id) ?? 0) + 1);
    const reason = pickTopicReason(
      best.topic,
      sk,
      best.dueForReview,
      false,
      best.w.isEqualFallback,
      best.w.isYdtDefault,
      best.mastery,
      alloc.marginalPointsPerHour
    );
    return {
      topic: best.topic,
      isSpacedReview: best.dueForReview,
      reason,
      mastery: best.mastery,
    };
  };

  let blockSeq = 1;
  const pushBlock = (
    dayIdx: number,
    sk: PlannerSubjectKey,
    minutes: number,
    topic: TopicDefinition,
    isSpacedReview: boolean,
    isMockExam: boolean,
    reason: string,
    mastery: number
  ) => {
    if (minutes <= 0) return;
    const act = buildBlockActivity(sk, topic, isSpacedReview, isMockExam, mastery);
    const block: PlannerBlock = {
      id: `blk-${startISO}-${dayIdx}-${blockSeq++}`,
      date: days[dayIdx].date,
      dayIndex: dayIdx,
      subjectKey: sk,
      subjectLabel: PLANNER_SUBJECT_ROWS[sk].shortLabel,
      topicId: topic.id,
      topicName: topic.name,
      activity: act.activity,
      questionCount: estimateQuestionCount(minutes, sk, act.isVocabDaily, isMockExam),
      minutes,
      reason,
      isSpacedReview,
      isInterleaved: act.isInterleaved,
      isVocabDaily: act.isVocabDaily,
      isMockExam,
      status: 'pending',
    };
    days[dayIdx].blocks.push(block);
    days[dayIdx].totalMinutes += minutes;
    remainingDayCap[dayIdx] -= minutes;
    remainingBySubject.set(sk, (remainingBySubject.get(sk) ?? 0) - minutes);
  };

  // 4. Special YDT rules for DİL students:
  //    a) Short daily spaced vocabulary review (never interleaved)
  //    b) Timed 80-question YDT mock closer to exam (daysUntilExam <= 120)
  if (profile.track === 'DIL') {
    const ydtAlloc = subjectAllocations.find((a) => a.subjectKey === 'ydt');
    const vocabTopic = TOPICS_BY_ID['ydt_vocab'];
    if (ydtAlloc && vocabTopic && (remainingBySubject.get('ydt') ?? 0) >= 30) {
      // Schedule short daily vocab (15-20 min) across active days without interleaving
      const activeForVocab = budget.activeDayIndices;
      for (const dIdx of activeForVocab) {
        const ydtLeft = remainingBySubject.get('ydt') ?? 0;
        if (ydtLeft < 15 || remainingDayCap[dIdx] < 15) continue;
        // Cap vocab share so other YDT question types still get solid time
        const perDayVocab = Math.min(20, Math.max(15, Math.floor((ydtAlloc.weeklyRawMinutes * 0.22) / Math.max(1, activeForVocab.length))));
        if (perDayVocab > remainingDayCap[dIdx] || perDayVocab > ydtLeft) continue;
        const mastery = topicProgress['ydt_vocab']?.masteryScore ?? 0.12;
        pushBlock(
          dIdx,
          'ydt',
          perDayVocab,
          vocabTopic,
          true,
          false,
          'Kelime listeleri karma çalışmada verim kaybeder; kısa günlük aralıklı tekrar seçildi.',
          mastery
        );
      }

      // Add a timed 80-question YDT mock when closer to the exam (<= 120 days)
      if (daysUntilExam <= 120) {
        const ydtLeft = remainingBySubject.get('ydt') ?? 0;
        const mockDuration = 120;
        const mockDay = [...budget.activeDayIndices]
          .sort((a, b) => remainingDayCap[b] - remainingDayCap[a])
          .find((dIdx) => remainingDayCap[dIdx] >= mockDuration && ydtLeft >= mockDuration);
        if (mockDay !== undefined) {
          const mockTopic = TOPICS_BY_ID['ydt_reading'] ?? vocabTopic;
          pushBlock(
            mockDay,
            'ydt',
            mockDuration,
            mockTopic,
            false,
            true,
            'Sınav yaklaştığı için 120 dk süreli 80 soru YDT denemesi eklendi.',
            topicProgress[mockTopic.id]?.masteryScore ?? 0.5
          );
        }
      }
    }
  }

  // 5. Pack remaining subject minutes strictly into available weekday free capacity
  const orderedSubjects = [...subjectAllocations]
    .filter((a) => (remainingBySubject.get(a.subjectKey) ?? 0) > 0)
    .sort((a, b) => (remainingBySubject.get(b.subjectKey) ?? 0) - (remainingBySubject.get(a.subjectKey) ?? 0));

  for (const alloc of orderedSubjects) {
    const sk = alloc.subjectKey;
    while ((remainingBySubject.get(sk) ?? 0) > 0) {
      const left = remainingBySubject.get(sk) ?? 0;
      const chunkTarget =
        left <= 95 ? left : Math.min(90, Math.max(45, Math.ceil(left / Math.max(1, Math.ceil(left / 75)))));

      // Prefer active day with most remaining capacity (and not already holding this subject if possible)
      let chosenDay = -1;
      let bestScore = -1;
      for (const dIdx of budget.activeDayIndices) {
        const cap = remainingDayCap[dIdx];
        if (cap <= 0) continue;
        const hasSubject = days[dIdx].blocks.some((b) => b.subjectKey === sk && !b.isVocabDaily);
        const fitsFull = cap >= left;
        const score =
          (fitsFull ? 10_000 : 0) +
          (hasSubject ? 0 : 1_000) +
          cap;
        if (score > bestScore) {
          bestScore = score;
          chosenDay = dIdx;
        }
      }

      if (chosenDay === -1) break;
      const cap = remainingDayCap[chosenDay];
      let take = Math.min(left, cap, chunkTarget);
      // Avoid tiny slivers (< 20 dk) when splitting a larger remaining chunk
      if (left > take && left - take < 20 && left >= 40) {
        take = Math.min(cap, left - 20);
      }
      if (take <= 0) take = Math.min(left, cap);

      const picked = pickBestTopic(sk, alloc, sk === 'ydt');
      pushBlock(
        chosenDay,
        sk,
        take,
        picked.topic,
        picked.isSpacedReview,
        false,
        picked.reason,
        picked.mastery
      );
    }
  }

  // Defensive check: keep blocks ordered neatly (non-vocab first, vocab at end or short start)
  for (const day of days) {
    day.blocks.sort((a, b) => {
      if (a.isMockExam !== b.isMockExam) return a.isMockExam ? -1 : 1;
      if (a.isVocabDaily !== b.isVocabDaily) return a.isVocabDaily ? 1 : -1;
      return b.minutes - a.minutes;
    });
  }

  const hasEqualWeightWarning = subjectAllocations.some((a) => a.usesEqualTopicWeights);
  const hasYdtDefaultWarning = subjectAllocations.some((a) => a.usesYdtDefaultWeights);
  const hasCeilingCapWarning = subjectAllocations.some((a) => a.cappedAtCeiling);

  return {
    weekStartDate: startISO,
    generatedAt: new Date().toISOString(),
    daysUntilExam,
    optimalReviewIntervalDays: spacing.optimalIntervalDays,
    weeklyEffectiveHours: budget.weeklyEffectiveHours,
    weeklyRawMinutes: budget.totalWeeklyRawMinutes,
    totalEffectiveHoursRemaining,
    totalEffectiveHoursNeeded,
    isTargetReachable,
    closestRealisticNets,
    unreachableGapHours,
    carryoverMinutes: state.carryoverMinutes,
    subjectAllocations,
    days,
    adaptationNotes,
    hasEqualWeightWarning,
    hasYdtDefaultWarning,
    hasCeilingCapWarning,
  };
}

/**
 * Records a completed/partial/skipped study block outcome, updating topic mastery
 * from actual accuracy (not self-rating alone), scheduling spaced reviews, logging
 * wrong/blank mistakes if applicable, and tracking missed minutes without stacking.
 */
export function recordBlockOutcome(
  state: PlannerState,
  blockId: string,
  status: BlockStatus,
  outcome: { correct: number; wrong: number; blank: number; elapsedMinutes?: number },
  todayISO: string = getTodayISO()
): PlannerState {
  if (!state.currentPlan) return state;

  let targetBlock: PlannerBlock | null = null;
  const nextDays = state.currentPlan.days.map((day) => ({
    ...day,
    blocks: day.blocks.map((blk) => {
      if (blk.id !== blockId) return blk;
      const elapsed = Math.max(
        0,
        outcome.elapsedMinutes ?? (status === 'done' ? blk.minutes : status === 'partial' ? Math.round(blk.minutes * 0.5) : 0)
      );
      const updated: PlannerBlock = {
        ...blk,
        status,
        outcome: {
          correct: Math.max(0, Math.floor(outcome.correct)),
          wrong: Math.max(0, Math.floor(outcome.wrong)),
          blank: Math.max(0, Math.floor(outcome.blank)),
          elapsedMinutes: elapsed,
          recordedAt: new Date().toISOString(),
        },
      };
      targetBlock = updated;
      return updated;
    }),
  }));

  if (!targetBlock) return state;
  const blk = targetBlock as PlannerBlock;

  const prevProg = state.topicProgress[blk.topicId] ?? {
    topicId: blk.topicId,
    selfRating: 'not_started' as SelfRating,
    masteryScore: 0.12,
    attempts: 0,
    correct: 0,
    wrong: 0,
    blank: 0,
    totalMinutes: 0,
    lastStudiedDate: null,
    nextReviewDate: null,
    reviewStage: 0,
  };

  const totalQs = outcome.correct + outcome.wrong + outcome.blank;
  const net = Math.max(0, outcome.correct - outcome.wrong / 4);
  const accuracy = totalQs > 0 ? net / totalQs : status === 'done' ? 0.65 : status === 'partial' ? 0.45 : prevProg.masteryScore;

  // Update mastery strictly from real outcome when attempted
  let nextMastery = prevProg.masteryScore;
  if (status === 'skipped') {
    nextMastery = Math.max(0.05, prevProg.masteryScore * 0.96);
  } else {
    const weight = totalQs >= 5 ? 0.45 : 0.25;
    nextMastery = Math.min(0.99, Math.max(0.05, prevProg.masteryScore * (1 - weight) + accuracy * weight));
  }

  const optimalGap = state.currentPlan.optimalReviewIntervalDays;
  const nextStage = status === 'done' && accuracy >= 0.65 ? prevProg.reviewStage + 1 : Math.max(0, prevProg.reviewStage);
  const intervalDays =
    status === 'skipped'
      ? 2
      : accuracy >= 0.8
      ? Math.max(optimalGap, 7 + nextStage * 4)
      : accuracy >= 0.55
      ? Math.max(3, Math.round(optimalGap * 0.5))
      : 2;

  const nextProg: TopicProgress = {
    ...prevProg,
    masteryScore: Math.round(nextMastery * 1000) / 1000,
    attempts: prevProg.attempts + (status === 'skipped' ? 0 : 1),
    correct: prevProg.correct + Math.max(0, Math.floor(outcome.correct)),
    wrong: prevProg.wrong + Math.max(0, Math.floor(outcome.wrong)),
    blank: prevProg.blank + Math.max(0, Math.floor(outcome.blank)),
    totalMinutes: prevProg.totalMinutes + (blk.outcome?.elapsedMinutes ?? 0),
    lastStudiedDate: status === 'skipped' ? prevProg.lastStudiedDate : todayISO,
    nextReviewDate: addDaysISO(todayISO, intervalDays),
    reviewStage: nextStage,
  };

  // Missed work is queued into carryoverMinutes — never stacked onto one day, never cuts sleep/rest day
  const prevMinutes = blk.status === 'skipped' ? blk.minutes : blk.status === 'partial' ? Math.round(blk.minutes * 0.5) : 0;
  const nextCarryover = Math.max(0, state.carryoverMinutes + prevMinutes);

  const nextMistakes = [...state.mistakes];
  if (outcome.wrong > 0) {
    nextMistakes.unshift({
      id: `mst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      topicId: blk.topicId,
      subjectKey: blk.subjectKey,
      topicName: blk.topicName,
      cause: accuracy < 0.45 ? 'unknown' : 'calculation',
      source: 'block',
      note: `${outcome.wrong} yanlış (${outcome.correct} D / ${outcome.wrong} Y / ${outcome.blank} B)`,
      createdAt: todayISO,
      nextRetryDate: addDaysISO(todayISO, 3),
      retryCount: 0,
      resolved: false,
    });
  }

  return {
    ...state,
    topicProgress: {
      ...state.topicProgress,
      [blk.topicId]: nextProg,
    },
    currentPlan: {
      ...state.currentPlan,
      days: nextDays,
      carryoverMinutes: nextCarryover,
    },
    mistakes: nextMistakes.slice(0, 200),
    carryoverMinutes: nextCarryover,
  };
}

/**
 * Records a mock exam (nets per subject + itemized mistakes with topic & cause),
 * updates profile currentNets and topic mastery scores, and schedules mistake retries.
 */
export function recordMockExam(
  state: PlannerState,
  mock: Omit<MockExamRecord, 'id'>
): PlannerState {
  const newMock: MockExamRecord = {
    ...mock,
    id: `mock-${Date.now()}`,
  };

  const nextCurrentNets = { ...state.profile.currentNets };
  for (const [k, val] of Object.entries(mock.nets)) {
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      const sk = k as PlannerSubjectKey;
      const c = getRowQuestionCount(sk, state.profile.track);
      nextCurrentNets[sk] = Math.min(c, Math.max(0, val));
    }
  }

  const nextProgress = { ...state.topicProgress };
  const nextMistakes = [...state.mistakes];

  const causeDrop: Record<MistakeCause, number> = {
    unknown: 0.16,
    misread: 0.06,
    calculation: 0.08,
    time: 0.04,
  };
  const causeRetryDays: Record<MistakeCause, number> = {
    unknown: 2,
    misread: 5,
    calculation: 4,
    time: 6,
  };

  for (const item of mock.mistakes) {
    const topic = TOPICS_BY_ID[item.topicId];
    if (!topic) continue;
    const prev = nextProgress[topic.id];
    if (prev) {
      nextProgress[topic.id] = {
        ...prev,
        masteryScore: Math.max(0.05, Math.round((prev.masteryScore - causeDrop[item.cause]) * 1000) / 1000),
        wrong: prev.wrong + 1,
        nextReviewDate: addDaysISO(mock.date, causeRetryDays[item.cause]),
      };
    }
    nextMistakes.unshift({
      id: `mst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      topicId: topic.id,
      subjectKey: topic.subjectKey,
      topicName: topic.name,
      cause: item.cause,
      source: 'mock',
      note: item.note?.trim() || `${mock.label} denemesi`,
      createdAt: mock.date,
      nextRetryDate: addDaysISO(mock.date, causeRetryDays[item.cause]),
      retryCount: 0,
      resolved: false,
    });
  }

  return {
    ...state,
    profile: {
      ...state.profile,
      currentNets: nextCurrentNets,
    },
    topicProgress: nextProgress,
    mocks: [...state.mocks, newMock].sort((a, b) => a.date.localeCompare(b.date)),
    mistakes: nextMistakes.slice(0, 200),
  };
}

/**
 * Handles a fully skipped week by archiving it and producing a brand-new feasible
 * plan for the next Monday without stacking missed hours onto one day or cutting
 * sleep/rest day.
 */
export function skipWeekAndReplan(state: PlannerState): PlannerState {
  const prevPlan = state.currentPlan;
  const pastWeeks = [...state.pastWeeks];
  let carryover = state.carryoverMinutes;
  let nextWeekStart = addDaysISO(getMondayISO(getTodayISO()), 7);

  if (prevPlan) {
    const plannedMinutes = prevPlan.days.reduce((s, d) => s + d.totalMinutes, 0);
    const completedMinutes = prevPlan.days.reduce(
      (s, d) =>
        s +
        d.blocks.reduce(
          (bs, b) => bs + (b.status === 'done' ? b.minutes : b.status === 'partial' ? Math.round(b.minutes * 0.5) : 0),
          0
        ),
      0
    );
    const completedBlocks = prevPlan.days.reduce(
      (s, d) => s + d.blocks.filter((b) => b.status === 'done').length,
      0
    );
    const skippedBlocks = prevPlan.days.reduce(
      (s, d) => s + d.blocks.filter((b) => b.status === 'skipped' || b.status === 'pending').length,
      0
    );
    pastWeeks.push({
      weekStartDate: prevPlan.weekStartDate,
      completedBlocks,
      skippedBlocks,
      completedMinutes,
      plannedMinutes,
    });
    carryover += Math.max(0, plannedMinutes - completedMinutes);
    nextWeekStart = addDaysISO(prevPlan.weekStartDate, 7);
  }

  const nextState: PlannerState = {
    ...state,
    pastWeeks,
    carryoverMinutes: carryover,
  };
  const nextPlan = generateWeeklyPlannerPlan(nextState, nextWeekStart);
  nextPlan.adaptationNotes.unshift(
    'Atlanan haftanın yükü tek güne yığılmadı; uyku ve dinlenme günü korunarak gelecek hafta için yeni uygun plan oluşturuldu.'
  );

  return {
    ...nextState,
    currentPlan: nextPlan,
  };
}

/**
 * Generates a plain Turkish weekly review explaining what improved, what slipped,
 * dominant mistake causes, and concrete changes for next week.
 */
export function buildWeeklyReview(state: PlannerState): WeeklyReviewSummary {
  const plan = state.currentPlan;
  const allBlocks = plan ? plan.days.flatMap((d) => d.blocks) : [];
  const completedBlocks = allBlocks.filter((b) => b.status === 'done').length;
  const partialBlocks = allBlocks.filter((b) => b.status === 'partial').length;
  const skippedBlocks = allBlocks.filter((b) => b.status === 'skipped').length;
  const plannedMinutes = allBlocks.reduce((s, b) => s + b.minutes, 0);
  const completedMinutes = allBlocks.reduce(
    (s, b) =>
      s +
      (b.outcome?.elapsedMinutes ??
        (b.status === 'done' ? b.minutes : b.status === 'partial' ? Math.round(b.minutes * 0.5) : 0)),
    0
  );

  const improvedTopics: WeeklyReviewSummary['improvedTopics'] = [];
  const slippedTopics: WeeklyReviewSummary['slippedTopics'] = [];

  for (const blk of allBlocks) {
    const topic = TOPICS_BY_ID[blk.topicId];
    if (!topic) continue;
    const prog = state.topicProgress[blk.topicId];
    const masteryPct = Math.round((prog?.masteryScore ?? 0.12) * 100);
    const subjectLabel = PLANNER_SUBJECT_ROWS[topic.subjectKey].shortLabel;

    if (blk.status === 'done' && masteryPct >= 55) {
      if (!improvedTopics.some((t) => t.topicId === topic.id)) {
        improvedTopics.push({ topicId: topic.id, name: topic.name, subjectLabel, masteryPct });
      }
    } else if (blk.status === 'skipped' || (blk.status === 'partial' && masteryPct < 50)) {
      if (!slippedTopics.some((t) => t.topicId === topic.id)) {
        slippedTopics.push({
          topicId: topic.id,
          name: topic.name,
          subjectLabel,
          masteryPct,
          reason: blk.status === 'skipped' ? 'Blok atlandı' : 'Kısmen tamamlandı',
        });
      }
    }
  }

  const causeCounts = new Map<MistakeCause, number>();
  for (const m of state.mistakes.filter((x) => !x.resolved)) {
    causeCounts.set(m.cause, (causeCounts.get(m.cause) ?? 0) + 1);
  }
  const topMistakeCauses = [...causeCounts.entries()]
    .map(([cause, count]) => ({ cause, label: MISTAKE_CAUSE_LABELS[cause], count }))
    .sort((a, b) => b.count - a.count);

  const nextWeekChanges: string[] = [];
  if (skippedBlocks > 0 || partialBlocks > 0) {
    nextWeekChanges.push(
      'Kaçırılan veya yarım kalan bloklar tek güne yığılmadan, gelecek haftaların serbest saatlerine dağıtılacak.'
    );
  }
  if (topMistakeCauses[0]?.cause === 'time') {
    nextWeekChanges.push(
      'En sık hata nedeni süre yetersizliği olduğu için süreli test ve tempo bloklarına ağırlık verilecek.'
    );
  } else if (topMistakeCauses[0]?.cause === 'unknown') {
    nextWeekChanges.push(
      'En sık hata nedeni konu eksiği olduğu için ilgili konuların kısa konu + temel test tekrarı öne alınacak.'
    );
  } else if (topMistakeCauses[0]?.cause === 'misread' || topMistakeCauses[0]?.cause === 'calculation') {
    nextWeekChanges.push(
      'Dikkat ve işlem hataları öne çıktığı için bloklarda hata kontrolü ve yavaş çözüm doğrulaması vurgulanacak.'
    );
  }
  if (plan && !plan.isTargetReachable) {
    nextWeekChanges.push(
      'Mevcut hedef kalan sürede yetişmiyor; öncelik en yüksek puan/saat getirisi olan derslere kaydırılacak.'
    );
  }
  if (nextWeekChanges.length === 0) {
    nextWeekChanges.push('Mevcut tempo dengeli; bir sonraki hafta aynı dağılımla aralıklı tekrarlar sürdürülecek.');
  }

  return {
    weekStartDate: plan?.weekStartDate ?? getMondayISO(getTodayISO()),
    completedBlocks,
    partialBlocks,
    skippedBlocks,
    totalBlocks: allBlocks.length,
    plannedMinutes,
    completedMinutes,
    improvedTopics: improvedTopics.slice(0, 5),
    slippedTopics: slippedTopics.slice(0, 5),
    topMistakeCauses,
    nextWeekChanges,
  };
}
