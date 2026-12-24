'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import {
  createInitialPlannerState,
  generateWeeklyPlannerPlan,
  recordBlockOutcome,
  recordMockExam,
  selfRatingToInitialMastery,
  skipWeekAndReplan,
} from '@/lib/planner-engine';
import { PLANNER_STORAGE_KEY, savePlannerState } from '@/lib/planner-storage';
import type {
  BlockStatus,
  MockExamRecord,
  PlannerProfile,
  PlannerState,
  SelfRating,
  TopicProgress,
} from '@/lib/planner-types';
import { PlannerOnboarding } from './PlannerOnboarding';
import { TodayView } from './TodayView';
import { PlannerWeekView } from './PlannerWeekView';
import { MistakeNotebookView } from './MistakeNotebookView';
import { WeeklyReviewView } from './WeeklyReviewView';

type PlannerTab = 'today' | 'week' | 'notebook' | 'review';

const PLANNER_EVENT = 'yks-planim-storage-change';

function subscribePlanner(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(PLANNER_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(PLANNER_EVENT, callback);
  };
}

function getPlannerSnapshot(): string | null {
  try {
    return window.localStorage.getItem(PLANNER_STORAGE_KEY);
  } catch {
    return null;
  }
}

function getServerSnapshot(): string | null {
  return '__SSR__';
}

function parsePlannerSnapshot(raw: string | null): PlannerState {
  if (!raw || raw === '__SSR__') return createInitialPlannerState('SAY');
  try {
    const parsed = JSON.parse(raw) as Partial<PlannerState>;
    if (!parsed || parsed.version !== 1 || !parsed.profile) {
      return createInitialPlannerState('SAY');
    }
    const base = createInitialPlannerState(parsed.profile.track ?? 'SAY');
    return {
      ...base,
      ...parsed,
      profile: { ...base.profile, ...parsed.profile },
      topicProgress: { ...base.topicProgress, ...(parsed.topicProgress ?? {}) },
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      mocks: Array.isArray(parsed.mocks) ? parsed.mocks : [],
      pastWeeks: Array.isArray(parsed.pastWeeks) ? parsed.pastWeeks : [],
      carryoverMinutes:
        typeof parsed.carryoverMinutes === 'number' && Number.isFinite(parsed.carryoverMinutes)
          ? Math.max(0, parsed.carryoverMinutes)
          : 0,
    };
  } catch {
    return createInitialPlannerState('SAY');
  }
}

export function PlannerApp() {
  const rawStored = useSyncExternalStore(
    subscribePlanner,
    getPlannerSnapshot,
    getServerSnapshot
  );
  const [activeTab, setActiveTab] = useState<PlannerTab>('today');
  const [editingOnboarding, setEditingOnboarding] = useState(false);

  const isHydrated = rawStored !== '__SSR__';
  const state = useMemo(() => parsePlannerSnapshot(rawStored), [rawStored]);

  const commitState = useCallback((next: PlannerState) => {
    savePlannerState(next);
    window.dispatchEvent(new Event(PLANNER_EVENT));
  }, []);

  const handleCompleteOnboarding = (
    nextProfile: PlannerProfile,
    nextTopicProgress: Record<string, TopicProgress>
  ) => {
    const draft: PlannerState = {
      ...state,
      profile: { ...nextProfile, onboardingCompleted: true },
      topicProgress: nextTopicProgress,
    };
    const plan = generateWeeklyPlannerPlan(draft);
    commitState({ ...draft, currentPlan: plan });
    setEditingOnboarding(false);
    setActiveTab('today');
  };

  const handleSkipOnboarding = () => {
    const draft: PlannerState = {
      ...state,
      profile: { ...state.profile, onboardingCompleted: true },
    };
    const plan = draft.currentPlan ?? generateWeeklyPlannerPlan(draft);
    commitState({ ...draft, currentPlan: plan });
    setEditingOnboarding(false);
    setActiveTab('today');
  };

  const handleRecordBlock = (
    blockId: string,
    status: BlockStatus,
    outcome: { correct: number; wrong: number; blank: number; elapsedMinutes?: number }
  ) => {
    const updated = recordBlockOutcome(state, blockId, status, outcome);
    commitState(updated);
  };

  const handleRegenerateWeek = () => {
    const startISO = state.currentPlan?.weekStartDate;
    const plan = generateWeeklyPlannerPlan(state, startISO);
    commitState({ ...state, currentPlan: plan });
  };

  const handleSkipWeek = () => {
    const updated = skipWeekAndReplan(state);
    commitState(updated);
    setActiveTab('today');
  };

  const handleAddMock = (mock: Omit<MockExamRecord, 'id'>) => {
    const withMock = recordMockExam(state, mock);
    const replanned = generateWeeklyPlannerPlan(withMock, withMock.currentPlan?.weekStartDate);
    commitState({ ...withMock, currentPlan: replanned });
  };

  const handleResolveMistake = (mistakeId: string) => {
    commitState({
      ...state,
      mistakes: state.mistakes.map((m) =>
        m.id === mistakeId ? { ...m, resolved: true, retryCount: m.retryCount + 1 } : m
      ),
    });
  };

  const handleUpdateTopicRating = (topicId: string, rating: SelfRating) => {
    const prev = state.topicProgress[topicId];
    if (!prev) return;
    commitState({
      ...state,
      topicProgress: {
        ...state.topicProgress,
        [topicId]: {
          ...prev,
          selfRating: rating,
          masteryScore: prev.attempts > 0 ? prev.masteryScore : selfRatingToInitialMastery(rating),
        },
      },
    });
  };

  const handleRestoreBackup = (next: PlannerState) => {
    commitState(next);
    setEditingOnboarding(false);
    setActiveTab('today');
  };

  const handleResetAll = () => {
    const fresh = createInitialPlannerState('SAY');
    commitState(fresh);
    setEditingOnboarding(false);
    setActiveTab('today');
  };

  const showOnboarding = !state.profile.onboardingCompleted || editingOnboarding || !state.currentPlan;
  const activePlan = state.currentPlan;

  const tabs: Array<{ id: PlannerTab; label: string }> = [
    { id: 'today', label: 'Bugün' },
    { id: 'week', label: 'Hafta' },
    { id: 'notebook', label: 'Defter' },
    { id: 'review', label: 'Değerlendirme' },
  ];

  return (
    <div className="min-h-screen bg-[#1e1e2e] text-[#cdd6f4]">
      <header className="sticky top-0 z-30 border-b border-[#313244] bg-[#181825] no-print">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="font-display text-base font-semibold tracking-tight text-[#cdd6f4] whitespace-nowrap shrink-0 min-h-[44px] flex items-center hover:text-[#f9e2af] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f9e2af]"
          >
            YKS Program
          </Link>

          <nav aria-label="Ana gezinme" className="flex items-center gap-5 text-sm font-medium">
            <Link
              href="/"
              className="min-h-[44px] inline-flex items-center border-b-2 border-transparent px-1 text-[#a6adc8] hover:text-[#cdd6f4] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f9e2af]"
            >
              Hesaplayıcı
            </Link>
            <span
              aria-current="page"
              className="min-h-[44px] inline-flex items-center border-b-2 border-[#f9e2af] px-1 text-[#cdd6f4] whitespace-nowrap shrink-0"
            >
              Planım
            </span>
          </nav>
        </div>
      </header>

      {!isHydrated ? (
        <main className="mx-auto max-w-6xl px-4 py-12 text-sm text-[#a6adc8]">
          Plan yükleniyor...
        </main>
      ) : showOnboarding ? (
        <main className="pb-16">
          <PlannerOnboarding
            profile={state.profile}
            topicProgress={state.topicProgress}
            onComplete={handleCompleteOnboarding}
            onSkipAll={handleSkipOnboarding}
          />
        </main>
      ) : (
        <>
          {/* One-tap tab strip right under header */}
          <div className="border-b border-[#313244] bg-[#1e1e2e] no-print">
            <div
              role="tablist"
              aria-label="Plan bölümleri"
              className="mx-auto flex max-w-6xl items-center gap-5 overflow-x-auto px-4 no-scrollbar sm:gap-7 sm:px-6 lg:px-8"
            >
              {tabs.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[48px] shrink-0 border-b-2 px-1 text-sm font-medium whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f9e2af] ${
                      selected
                        ? 'border-[#f9e2af] text-[#f9e2af]'
                        : 'border-transparent text-[#a6adc8] hover:text-[#cdd6f4]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <main className="mx-auto max-w-6xl px-4 py-8 pb-16 sm:px-6 lg:px-8">
            {activeTab === 'today' && activePlan && (
              <TodayView
                plan={activePlan}
                onRecordBlock={handleRecordBlock}
                onSkipWeek={handleSkipWeek}
                onOpenWeek={() => setActiveTab('week')}
              />
            )}
            {activeTab === 'week' && activePlan && (
              <PlannerWeekView
                state={state}
                plan={activePlan}
                onRegenerate={handleRegenerateWeek}
                onSkipWeek={handleSkipWeek}
              />
            )}
            {activeTab === 'notebook' && (
              <MistakeNotebookView
                state={state}
                onAddMock={handleAddMock}
                onResolveMistake={handleResolveMistake}
              />
            )}
            {activeTab === 'review' && (
              <WeeklyReviewView
                state={state}
                onUpdateTopicRating={handleUpdateTopicRating}
                onRestoreBackup={handleRestoreBackup}
                onReopenOnboarding={() => setEditingOnboarding(true)}
                onResetAll={handleResetAll}
              />
            )}
          </main>
        </>
      )}

      <footer className="border-t border-[#313244] bg-[#181825] no-print">
        <div className="mx-auto flex max-w-6xl flex-col gap-1.5 px-4 py-5 text-xs text-[#a6adc8] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>Veriler yalnızca tarayıcında saklanır; tarayıcı geçmişini temizlemek planı siler.</p>
          <p>Kural tabanlı planlayıcıdır; koçluk yerine geçmez, puan garanti etmez.</p>
        </div>
      </footer>
    </div>
  );
}
