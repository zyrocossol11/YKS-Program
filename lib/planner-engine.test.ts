import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLANNER_TRACK_SUBJECTS,
  TOPICS_BY_ID,
  getRowQuestionCount,
  DEFAULT_YDT_QUESTION_COUNTS,
} from './yks-topics';
import {
  arePrerequisitesMet,
  buildWeeklyReview,
  createInitialPlannerState,
  generateWeeklyPlannerPlan,
  isTopicSolid,
  recordBlockOutcome,
  recordMockExam,
  skipWeekAndReplan,
} from './planner-engine';
import { exportBackupJSON, exportPlanToICS, importBackupJSON } from './planner-storage';

test('topic row question counts sum to 200 for every track and YDT counts sum to 80', () => {
  for (const track of ['SAY', 'EA', 'SOZ', 'DIL'] as const) {
    const total = PLANNER_TRACK_SUBJECTS[track].reduce(
      (sum, sk) => sum + getRowQuestionCount(sk, track),
      0
    );
    assert.equal(total, 200, `Expected ${track} total questions = 200, got ${total}`);
  }
  const ydtSum = Object.values(DEFAULT_YDT_QUESTION_COUNTS).reduce((s, n) => s + n, 0);
  assert.equal(ydtSum, 80);
});

test('no day exceeds free hours, rest day has 0 minutes, and every allocated subject appears in calendar with exact minute match', () => {
  for (const track of ['SAY', 'EA', 'SOZ', 'DIL'] as const) {
    const state = createInitialPlannerState(track);
    state.profile.freeHoursByWeekday = [2.5, 3, 2, 4, 3, 5, 0];
    state.profile.restDayIndex = 6;

    const plan = generateWeeklyPlannerPlan(state, '2027-01-04');

    const calendarMinutesBySubject = new Map<string, number>();
    for (const day of plan.days) {
      if (day.dayIndex === state.profile.restDayIndex) {
        assert.equal(day.totalMinutes, 0, `${track}: rest day must have 0 minutes`);
        assert.equal(day.blocks.length, 0);
      }
      assert.ok(
        day.totalMinutes <= day.maxMinutes,
        `${track} ${day.dayName}: total ${day.totalMinutes} exceeded free cap ${day.maxMinutes}`
      );
      const blockSum = day.blocks.reduce((s, b) => s + b.minutes, 0);
      assert.equal(blockSum, day.totalMinutes);
      for (const blk of day.blocks) {
        assert.ok(blk.reason.length > 0, 'Every block must include a Neden bu? reason');
        calendarMinutesBySubject.set(
          blk.subjectKey,
          (calendarMinutesBySubject.get(blk.subjectKey) ?? 0) + blk.minutes
        );
      }
    }

    for (const alloc of plan.subjectAllocations) {
      const scheduled = calendarMinutesBySubject.get(alloc.subjectKey) ?? 0;
      assert.equal(
        scheduled,
        alloc.weeklyRawMinutes,
        `${track} ${alloc.subjectKey}: calendar=${scheduled} != allocation=${alloc.weeklyRawMinutes}`
      );
      if (alloc.weeklyRawMinutes > 0) {
        assert.ok(scheduled > 0, `${track} ${alloc.subjectKey} allocated > 0 but missing from calendar`);
      }
    }
  }
});

test('no topic is scheduled before its prerequisites unless marked solid', () => {
  for (const track of ['SAY', 'EA', 'SOZ', 'DIL'] as const) {
    // All topics start as not_started (0% solid)
    const state = createInitialPlannerState(track);
    const plan = generateWeeklyPlannerPlan(state, '2027-01-04');

    for (const day of plan.days) {
      for (const blk of day.blocks) {
        if (blk.isMockExam) continue;
        const topic = TOPICS_BY_ID[blk.topicId];
        assert.ok(topic, `Unknown topic ${blk.topicId}`);
        assert.equal(
          arePrerequisitesMet(topic, state.topicProgress),
          true,
          `${track}: scheduled ${topic.id} (${topic.name}) before prerequisites were solid: ${topic.prerequisites
            .filter((p) => !isTopicSolid(state.topicProgress[p]))
            .join(', ')}`
        );
      }
    }
  }
});

test('DIL students receive only TYT + YDT blocks, non-interleaved daily vocabulary, and timed mock near exam', () => {
  const state = createInitialPlannerState('DIL');
  state.profile.freeHoursByWeekday = [3, 3, 3, 3, 3, 5, 0];
  state.profile.restDayIndex = 6;

  // Close to exam (2027-04-05 -> ~76 days left to 2027-06-20)
  const plan = generateWeeklyPlannerPlan(state, '2027-04-05');
  const allBlocks = plan.days.flatMap((d) => d.blocks);

  assert.equal(
    allBlocks.some((b) => b.subjectKey.startsWith('ayt_')),
    false,
    'DIL students must never receive AYT blocks'
  );
  const vocabBlocks = allBlocks.filter((b) => b.isVocabDaily);
  assert.ok(vocabBlocks.length >= 2, 'Expected daily vocabulary review blocks for DİL');
  for (const vb of vocabBlocks) {
    assert.equal(vb.isInterleaved, false, 'Vocabulary must never be interleaved');
  }
  assert.ok(
    allBlocks.some((b) => b.isMockExam && b.questionCount === 80),
    'Expected timed 80-question YDT mock when close to exam'
  );
});

test('a skipped week produces a feasible new plan without cutting sleep or rest day', () => {
  const state = createInitialPlannerState('SAY');
  state.profile.freeHoursByWeekday = [2, 2, 2, 2, 2, 4, 0];
  state.profile.sleepHours = 8;
  state.profile.restDayIndex = 6;
  state.currentPlan = generateWeeklyPlannerPlan(state, '2027-01-04');
  const origWeekStart = state.currentPlan.weekStartDate;

  const replanned = skipWeekAndReplan(state);
  assert.ok(replanned.currentPlan);
  assert.notEqual(replanned.currentPlan.weekStartDate, origWeekStart);
  assert.equal(replanned.profile.sleepHours, 8);
  assert.equal(replanned.profile.restDayIndex, 6);
  assert.ok(replanned.pastWeeks.length === 1);
  assert.ok(replanned.carryoverMinutes > 0);

  for (const day of replanned.currentPlan.days) {
    if (day.dayIndex === replanned.profile.restDayIndex) {
      assert.equal(day.totalMinutes, 0);
    }
    assert.ok(day.totalMinutes <= day.maxMinutes);
  }
});

test('unreachable target sets isTargetReachable=false and provides closestRealisticNets', () => {
  const state = createInitialPlannerState('SAY');
  state.profile.freeHoursByWeekday = [1, 1, 1, 1, 1, 1, 0];
  state.profile.currentNets = {
    tyt_tr: 12,
    tyt_mat: 8,
    tyt_tar: 1,
    tyt_cog: 1,
    tyt_fel: 1,
    tyt_din: 1,
    tyt_fiz: 1,
    tyt_kim: 1,
    tyt_biy: 1,
    ayt_mat: 5,
    ayt_fiz: 2,
    ayt_kim: 2,
    ayt_biy: 2,
  };
  state.profile.targetNets = {
    tyt_tr: 39,
    tyt_mat: 39,
    tyt_tar: 4.5,
    tyt_cog: 4.5,
    tyt_fel: 4.5,
    tyt_din: 4.5,
    tyt_fiz: 6.5,
    tyt_kim: 6.5,
    tyt_biy: 5.5,
    ayt_mat: 39,
    ayt_fiz: 13.5,
    ayt_kim: 12.5,
    ayt_biy: 12.5,
  };

  const plan = generateWeeklyPlannerPlan(state, '2027-05-03');
  assert.equal(plan.isTargetReachable, false);
  assert.ok(plan.unreachableGapHours > 0);
  assert.ok((plan.closestRealisticNets.ayt_mat ?? 0) < 39);
});

test('block outcome and mock exam update mastery, create mistake retries, and feed weekly review', () => {
  let state = createInitialPlannerState('SAY');
  state.currentPlan = generateWeeklyPlannerPlan(state, '2027-01-04');
  const firstBlock = state.currentPlan.days.flatMap((d) => d.blocks)[0];
  assert.ok(firstBlock);

  const prevMastery = state.topicProgress[firstBlock.topicId].masteryScore;
  state = recordBlockOutcome(
    state,
    firstBlock.id,
    'done',
    { correct: 18, wrong: 2, blank: 0, elapsedMinutes: firstBlock.minutes },
    '2027-01-04'
  );
  assert.ok(
    state.topicProgress[firstBlock.topicId].masteryScore > prevMastery,
    'High accuracy outcome should raise masteryScore'
  );
  assert.ok(state.mistakes.length >= 1, 'Wrong answers should add to mistake notebook');

  state = recordMockExam(state, {
    date: '2027-01-10',
    label: 'Deneme 1',
    nets: { tyt_mat: 22, ayt_mat: 18 },
    mistakes: [{ topicId: 'tyt_mat_temel', cause: 'unknown', note: 'Tek/çift' }],
  });
  assert.equal(state.mocks.length, 1);
  assert.equal(state.profile.currentNets.tyt_mat, 22);

  const review = buildWeeklyReview(state);
  assert.equal(review.completedBlocks, 1);
  assert.ok(review.nextWeekChanges.length >= 1);
});

test('.ics export and JSON backup/restore produce valid round-trip output', () => {
  const state = createInitialPlannerState('EA');
  state.currentPlan = generateWeeklyPlannerPlan(state, '2027-01-04');

  const ics = exportPlanToICS(state.currentPlan);
  assert.ok(ics.startsWith('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('BEGIN:VEVENT'));
  assert.ok(ics.includes('END:VCALENDAR'));

  const json = exportBackupJSON(state);
  const restored = importBackupJSON(json);
  assert.equal(restored.ok, true);
  if (restored.ok) {
    assert.equal(restored.state.profile.track, 'EA');
    assert.equal(restored.state.currentPlan?.weekStartDate, '2027-01-04');
  }
});
