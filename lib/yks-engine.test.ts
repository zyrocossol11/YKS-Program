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
  projectNetForAllocatedHours,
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

test('calculateEffectiveDailyHours tapers smoothly without crushing 4-6h study days', () => {
  const h4 = calculateEffectiveDailyHours(4);
  const h6 = calculateEffectiveDailyHours(6);
  const h10 = calculateEffectiveDailyHours(10);
  assert.ok(h4 >= 3.5 && h4 < 4, '4 raw hours should remain >87% effective');
  assert.ok(h6 > 4.9 && h6 < 5.5, '6 raw hours should yield ~5.1 effective hours');
  assert.ok(h10 - h6 < h6 - h4, 'diminishing returns must increase beyond 6h');
});

test('calculateSleepFactor is 1.0 in 7-9h healthy range and declines smoothly below 7h', () => {
  assert.equal(calculateSleepFactor(7), 1.0);
  assert.equal(calculateSleepFactor(8), 1.0);
  assert.ok(calculateSleepFactor(6) >= 0.85 && calculateSleepFactor(6) <= 0.88);
  assert.ok(calculateSleepFactor(5) >= 0.7 && calculateSleepFactor(5) <= 0.75);
});

test('calculateStrategyMultiplier uses neutral peer-reviewed ratios capped at 1.00', () => {
  assert.equal(calculateStrategyMultiplier('active_spaced'), 1.0);
  assert.equal(calculateStrategyMultiplier('interleaved'), 0.85);
  assert.equal(calculateStrategyMultiplier('passive'), 0.65);
});

test('estimateHoursForNetGap and projectNetForAllocatedHours round-trip accurately', () => {
  const needed = estimateHoursForNetGap(11, 14, 30, 40, 1.0);
  const reached = projectNetForAllocatedHours(11, 14, 30, 40, needed, 1.0);
  assert.ok(Math.abs(reached - 30) <= 0.15, `expected ~30, got ${reached}`);

  const lowJump = estimateHoursForNetGap(10, 5, 15, 40);
  const highJump = estimateHoursForNetGap(10, 29, 39, 40);
  assert.ok(highJump > lowJump * 1.8 && highJump < lowJump * 3.0);
});

test('calculateOptimalSpacing follows Cepeda 2008 temporal ridgeline scaling', () => {
  const shortPlan = calculateOptimalSpacing(7);
  const midPlan = calculateOptimalSpacing(90);
  const longPlan = calculateOptimalSpacing(365);

  assert.ok(shortPlan.optimalGapRatio > midPlan.optimalGapRatio);
  assert.ok(midPlan.optimalGapRatio > longPlan.optimalGapRatio);
  assert.ok(longPlan.optimalIntervalDays > shortPlan.optimalIntervalDays);
});

test('default SAY 180-day 5h/day scenario lands objectively balanced without extreme bias', () => {
  const report = buildSimulationReport({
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
    currentNets: DEFAULT_CURRENT_NETS,
    targetNets: DEFAULT_TARGET_NETS,
  });

  assert.ok(report.coverageRatio >= 0.85 && report.coverageRatio <= 1.15);
  assert.equal(report.feasibility, 'tight');
  assert.ok(report.sensitivity.slowerScore <= report.sensitivity.centralScore);
  assert.ok(report.sensitivity.centralScore <= report.sensitivity.fasterScore);
});

test('0% slippage and strong prior foundation clear target with sufficient buffer', () => {
  const report = buildSimulationReport({
    track: 'SAY',
    daysUntilExam: 180,
    studyDaysPerWeek: 6,
    dailyRawHours: 5,
    sleepHours: 7.5,
    frictionRate: 0,
    baselinePace: 'review',
    diplomaGrade: 85,
    isBrokenOBP: false,
    studyMethod: 'active_spaced',
    currentNets: DEFAULT_CURRENT_NETS,
    targetNets: DEFAULT_TARGET_NETS,
  });

  assert.equal(report.feasibility, 'sufficient');
  assert.ok(report.coverageRatio >= 1.15);
  assert.equal(report.frictionRate, 0);
});

test('short timeline or passive method produces measurable insufficient status', () => {
  const passiveReport = buildSimulationReport({
    track: 'SAY',
    daysUntilExam: 180,
    studyDaysPerWeek: 6,
    dailyRawHours: 5,
    sleepHours: 7.5,
    frictionRate: 0.15,
    baselinePace: 'standard',
    diplomaGrade: 85,
    isBrokenOBP: false,
    studyMethod: 'passive',
    currentNets: DEFAULT_CURRENT_NETS,
    targetNets: DEFAULT_TARGET_NETS,
  });

  assert.equal(passiveReport.feasibility, 'insufficient');
  assert.ok(passiveReport.scoreShortfall > 20);
});

test('extreme 7 days/week at 8h/day triggers overload with modest 0.94 rest adjustment', () => {
  const overloadReport = buildSimulationReport({
    track: 'EA',
    daysUntilExam: 180,
    studyDaysPerWeek: 7,
    dailyRawHours: 8,
    sleepHours: 6.5,
    frictionRate: 0.15,
    diplomaGrade: 82,
    isBrokenOBP: false,
    studyMethod: 'passive',
    currentNets: DEFAULT_CURRENT_NETS,
    targetNets: DEFAULT_TARGET_NETS,
  });

  assert.equal(overloadReport.feasibility, 'overload');
  assert.equal(overloadReport.restDayPenaltyFactor, 0.94);
  assert.ok(overloadReport.warnings.length >= 3);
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
