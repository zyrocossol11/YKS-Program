import type { BaselinePace, StudyMethod, TrackId } from './yks-data';
import type { PlannerSubjectKey } from './yks-topics';

export type SelfRating = 'not_started' | 'shaky' | 'solid';

export type BlockStatus = 'pending' | 'done' | 'partial' | 'skipped';

export type MistakeCause = 'unknown' | 'misread' | 'calculation' | 'time';

export const MISTAKE_CAUSE_LABELS: Record<MistakeCause, string> = {
  unknown: 'Bilmiyordum',
  misread: 'Yanlış okudum',
  calculation: 'İşlem hatası',
  time: 'Süre yetmedi',
};

export const SELF_RATING_LABELS: Record<SelfRating, string> = {
  not_started: 'Başlamadım',
  shaky: 'Karışık',
  solid: 'Sağlam',
};

export interface TopicProgress {
  topicId: string;
  selfRating: SelfRating;
  /** 0..1 mastery estimate updated from actual block/mock outcomes (never self-rating alone after activity begins) */
  masteryScore: number;
  attempts: number;
  correct: number;
  wrong: number;
  blank: number;
  totalMinutes: number;
  lastStudiedDate: string | null;
  nextReviewDate: string | null;
  reviewStage: number;
}

export interface PlannerProfile {
  onboardingCompleted: boolean;
  track: TrackId;
  /** ISO date strings (YYYY-MM-DD) */
  tytExamDate: string;
  branchExamDate: string;
  /** Free study hours available per weekday (0 = Pazartesi .. 6 = Pazar) */
  freeHoursByWeekday: [number, number, number, number, number, number, number];
  /** Optional school or course note per weekday */
  schoolNotesByWeekday: [string, string, string, string, string, string, string];
  sleepHours: number;
  /** 0 = Pazartesi .. 6 = Pazar — never cut to catch up */
  restDayIndex: number;
  studyMethod: StudyMethod;
  baselinePace: BaselinePace;
  frictionRate: number;
  currentNets: Partial<Record<PlannerSubjectKey, number>>;
  targetNets: Partial<Record<PlannerSubjectKey, number>>;
}

export interface PlannerBlock {
  id: string;
  date: string; // YYYY-MM-DD
  dayIndex: number; // 0..6 (Pzt..Paz)
  subjectKey: PlannerSubjectKey;
  subjectLabel: string;
  topicId: string;
  topicName: string;
  activity: string;
  questionCount: number;
  minutes: number;
  /** Plain Turkish "Neden bu?" rationale */
  reason: string;
  isSpacedReview: boolean;
  isInterleaved: boolean;
  isVocabDaily: boolean;
  isMockExam: boolean;
  status: BlockStatus;
  outcome?: {
    correct: number;
    wrong: number;
    blank: number;
    elapsedMinutes: number;
    recordedAt: string;
  };
}

export interface PlannerDayPlan {
  date: string;
  dayIndex: number;
  dayName: string;
  isRestDay: boolean;
  maxMinutes: number;
  totalMinutes: number;
  schoolNote: string;
  blocks: PlannerBlock[];
}

export interface PlannerSubjectAllocation {
  subjectKey: PlannerSubjectKey;
  label: string;
  shortLabel: string;
  exam: 'TYT' | 'AYT' | 'YDT';
  questionCount: number;
  currentNet: number;
  targetNet: number;
  effectiveTargetNet: number;
  cappedAtCeiling: boolean;
  projectedNet: number;
  tau: number;
  kAssumption: number;
  hoursNeeded: number;
  hoursNeededLow: number;
  hoursNeededHigh: number;
  weeklyEffectiveHours: number;
  weeklyRawMinutes: number;
  marginalPointsPerHour: number;
  usesEqualTopicWeights: boolean;
  usesYdtDefaultWeights: boolean;
}

export interface PlannerWeekPlan {
  weekStartDate: string; // YYYY-MM-DD (Monday)
  generatedAt: string;
  daysUntilExam: number;
  optimalReviewIntervalDays: number;
  weeklyEffectiveHours: number;
  weeklyRawMinutes: number;
  totalEffectiveHoursRemaining: number;
  totalEffectiveHoursNeeded: number;
  isTargetReachable: boolean;
  closestRealisticNets: Partial<Record<PlannerSubjectKey, number>>;
  unreachableGapHours: number;
  carryoverMinutes: number;
  subjectAllocations: PlannerSubjectAllocation[];
  days: PlannerDayPlan[];
  adaptationNotes: string[];
  hasEqualWeightWarning: boolean;
  hasYdtDefaultWarning: boolean;
  hasCeilingCapWarning: boolean;
}

export interface MistakeEntry {
  id: string;
  topicId: string;
  subjectKey: PlannerSubjectKey;
  topicName: string;
  cause: MistakeCause;
  source: 'block' | 'mock';
  note: string;
  createdAt: string;
  nextRetryDate: string;
  retryCount: number;
  resolved: boolean;
}

export interface MockExamRecord {
  id: string;
  date: string;
  label: string;
  nets: Partial<Record<PlannerSubjectKey, number>>;
  mistakes: Array<{
    topicId: string;
    cause: MistakeCause;
    note?: string;
  }>;
}

export interface WeeklyReviewSummary {
  weekStartDate: string;
  completedBlocks: number;
  partialBlocks: number;
  skippedBlocks: number;
  totalBlocks: number;
  plannedMinutes: number;
  completedMinutes: number;
  improvedTopics: Array<{ topicId: string; name: string; subjectLabel: string; masteryPct: number }>;
  slippedTopics: Array<{ topicId: string; name: string; subjectLabel: string; masteryPct: number; reason: string }>;
  topMistakeCauses: Array<{ cause: MistakeCause; label: string; count: number }>;
  nextWeekChanges: string[];
}

export interface PlannerState {
  version: 1;
  profile: PlannerProfile;
  topicProgress: Record<string, TopicProgress>;
  currentPlan: PlannerWeekPlan | null;
  mistakes: MistakeEntry[];
  mocks: MockExamRecord[];
  pastWeeks: Array<{
    weekStartDate: string;
    completedBlocks: number;
    skippedBlocks: number;
    completedMinutes: number;
    plannedMinutes: number;
  }>;
  carryoverMinutes: number;
}
