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

test('calculateEffectiveDailyHours reflects diminishing returns beyond ~4 hours', () => {
  const h3 = calculateEffectiveDailyHours(3);
  const h6 = calculateEffectiveDailyHours(6);
  const h10 = calculateEffectiveDailyHours(10);
  assert.ok(h3 > 2.5 && h3 <= 3);
  assert.ok(h6 < 6);
  assert.ok(h10 - h6 < h6 - h3, 'marginal gain from 6->10h must be lower than 3->6h');
});

test('calculateSleepFactor penalizes sleep deprivation below 6 hours', () => {
  assert.equal(calculateSleepFactor(8), 1.0);
  assert.ok(calculateSleepFactor(6.5) < 1.0);
  assert.ok(calculateSleepFactor(5) < calculateSleepFactor(6.5));
});

test('calculateStrategyMultiplier ranks active_spaced > interleaved > passive', () => {
  assert.ok(
    calculateStrategyMultiplier('active_spaced') >
      calculateStrategyMultiplier('interleaved')
  );
  assert.ok(
    calculateStrategyMultiplier('interleaved') > calculateStrategyMultiplier('passive')
  );
});

test('calculateOptimalSpacing follows Cepeda 2008 temporal ridgeline scaling', () => {
  const shortPlan = calculateOptimalSpacing(7);
  const midPlan = calculateOptimalSpacing(90);
  const longPlan = calculateOptimalSpacing(365);

  assert.ok(shortPlan.optimalGapRatio > midPlan.optimalGapRatio);
  assert.ok(midPlan.optimalGapRatio > longPlan.optimalGapRatio);
  assert.ok(longPlan.optimalIntervalDays > shortPlan.optimalIntervalDays);
});

test('buildSimulationReport flags burnout on extreme hours and low sleep', () => {
  const burnoutReport = buildSimulationReport({
    track: 'EA',
    daysUntilExam: 180,
    studyDaysPerWeek: 6,
    dailyRawHours: 10,
    sleepHours: 5,
    diplomaGrade: 82,
    isBrokenOBP: false,
    studyMethod: 'passive',
    currentNets: DEFAULT_CURRENT_NETS,
    targetNets: DEFAULT_TARGET_NETS,
  });

  assert.equal(burnoutReport.feasibility, 'burnout');
  assert.ok(burnoutReport.warnings.length >= 3);
  assert.equal(
    burnoutReport.weeklyPlan.filter((d) => !d.isRestDay).length,
    6
  );

  // Weekly plan for EA should contain AYT Ed-Sos1 and never AYT Fen
  const allSubjects = burnoutReport.weeklyPlan
    .flatMap((d) => d.blocks)
    .map((b) => b.subjectKey);
  assert.ok(allSubjects.includes('ayt_edsos1'));
  assert.ok(!allSubjects.includes('ayt_fen'));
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
