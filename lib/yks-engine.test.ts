import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSimulationReport,
  calculateEffectiveDailyHours,
  calculateNet,
  calculateOBP,
  calculateOptimalSpacing,
  calculateSleepFactor,
  calculateStrategyMultiplier,
  calculateYKSScore,
  estimateHoursForNetGap,
  exportScheduleToCSV,
} from './yks-engine';
import { DEFAULT_CURRENT_NETS, DEFAULT_TARGET_NETS } from './yks-data';

test('calculateNet applies ÖSYM 4-wrong-cancels-1-right rule and clamps bounds', () => {
  assert.equal(calculateNet(30, 8, 40), 28);
  assert.equal(calculateNet(32, 3, 40), 31.25);
  assert.equal(calculateNet(45, 0, 40), 40);
  assert.equal(calculateNet(25, 30, 40), 21.25);
});

test('calculateOBP computes exact ÖSYM 0.12 and broken 0.06 contributions', () => {
  assert.deepEqual(calculateOBP(100, false), {
    obpRaw: 500,
    coefficient: 0.12,
    contribution: 60,
  });
  assert.deepEqual(calculateOBP(50, false), {
    obpRaw: 250,
    coefficient: 0.12,
    contribution: 30,
  });
  assert.deepEqual(calculateOBP(80, true), {
    obpRaw: 400,
    coefficient: 0.06,
    contribution: 24,
  });
});

test('calculateYKSScore enforces 0.5 threshold rule and caps max placement near 560', () => {
  const zeroScore = calculateYKSScore(
    'SAY',
    { ...DEFAULT_CURRENT_NETS, tyt_tr: 0, tyt_mat: 0 },
    85,
    false
  );
  assert.equal(zeroScore.meetsThreshold, false);
  assert.equal(zeroScore.placementScore, 0);

  const perfectNets = {
    tyt_tr: 40,
    tyt_mat: 40,
    tyt_sos: 20,
    tyt_fen: 20,
    ayt_mat: 40,
    ayt_fen: 40,
    ayt_edsos1: 40,
    ayt_sos2: 40,
    ydt: 80,
  };
  const perfectSay = calculateYKSScore('SAY', perfectNets, 100, false);
  assert.equal(perfectSay.meetsThreshold, true);
  assert.equal(perfectSay.rawScore, 500);
  assert.equal(perfectSay.placementScore, 560);
});

test('calculateEffectiveDailyHours enforces strict diminishing returns', () => {
  const h3 = calculateEffectiveDailyHours(3);
  const h6 = calculateEffectiveDailyHours(6);
  const h10 = calculateEffectiveDailyHours(10);
  assert.ok(h3 < 3);
  assert.ok(h6 < 4.5, '6 raw hours should yield under 4.5 effective hours');
  assert.ok(h10 - h6 < h6 - h3);
  assert.ok(h10 - h6 < 0.7, 'marginal gain from 6->10h must be heavily compressed');
});

test('calculateSleepFactor penalizes anything below 7 hours sharply', () => {
  assert.equal(calculateSleepFactor(8), 1.0);
  assert.ok(calculateSleepFactor(6.5) < 0.9);
  assert.ok(calculateSleepFactor(5) <= 0.5);
});

test('calculateStrategyMultiplier caps best method at 1.00 (no phantom bonus hours)', () => {
  assert.equal(calculateStrategyMultiplier('active_spaced'), 1.0);
  assert.ok(calculateStrategyMultiplier('interleaved') < 1.0);
  assert.ok(calculateStrategyMultiplier('passive') < 0.6);
});

test('estimateHoursForNetGap charges asymptotic ceiling cost for final nets', () => {
  const lowJump = estimateHoursForNetGap(10, 5, 15, 40);
  const highJump = estimateHoursForNetGap(10, 29, 39, 40);
  assert.ok(highJump > lowJump * 2.5, 'chasing top ceiling nets must cost far more than base nets');
});

test('calculateOptimalSpacing follows Cepeda 2008 temporal ridgeline scaling', () => {
  const shortPlan = calculateOptimalSpacing(7);
  const midPlan = calculateOptimalSpacing(90);
  const longPlan = calculateOptimalSpacing(365);

  assert.ok(shortPlan.optimalGapRatio > midPlan.optimalGapRatio);
  assert.ok(midPlan.optimalGapRatio > longPlan.optimalGapRatio);
  assert.ok(longPlan.optimalIntervalDays > shortPlan.optimalIntervalDays);
});

test('ambitious +68 net jump in 180 days at 5h/day is flagged unrealistic with real shortfall', () => {
  const report = buildSimulationReport({
    track: 'SAY',
    daysUntilExam: 180,
    studyDaysPerWeek: 6,
    dailyRawHours: 5,
    sleepHours: 7.5,
    frictionRate: 0.22,
    diplomaGrade: 85,
    isBrokenOBP: false,
    studyMethod: 'active_spaced',
    currentNets: DEFAULT_CURRENT_NETS,
    targetNets: DEFAULT_TARGET_NETS,
  });

  assert.equal(report.feasibility, 'unrealistic');
  assert.ok(report.scoreShortfall > 40);
  assert.ok(report.projectedScore.placementScore < report.targetScore.placementScore);
  assert.ok(report.deductions.afterMockExamReserveHours < report.deductions.rawHoursRemaining * 0.6);
});

test('studying 7 days/week at high hours triggers burnout and fatigue penalty', () => {
  const burnoutReport = buildSimulationReport({
    track: 'EA',
    daysUntilExam: 180,
    studyDaysPerWeek: 7,
    dailyRawHours: 7,
    sleepHours: 6.5,
    frictionRate: 0.22,
    diplomaGrade: 82,
    isBrokenOBP: false,
    studyMethod: 'passive',
    currentNets: DEFAULT_CURRENT_NETS,
    targetNets: DEFAULT_TARGET_NETS,
  });

  assert.equal(burnoutReport.feasibility, 'burnout');
  assert.equal(burnoutReport.restDayPenaltyFactor, 0.88);
  assert.ok(burnoutReport.warnings.length >= 4);
});

test('exportScheduleToCSV produces properly formatted CSV output', () => {
  const report = buildSimulationReport({
    track: 'SAY',
    daysUntilExam: 180,
    studyDaysPerWeek: 5,
    dailyRawHours: 5,
    sleepHours: 8,
    diplomaGrade: 88,
    isBrokenOBP: false,
    studyMethod: 'active_spaced',
    currentNets: DEFAULT_CURRENT_NETS,
    targetNets: DEFAULT_TARGET_NETS,
  });

  const csv = exportScheduleToCSV(report);
  const lines = csv.split('\n');
  assert.ok(lines[0].startsWith('Gun,Durum,Ders'));
  assert.ok(lines.length > 7);
});
