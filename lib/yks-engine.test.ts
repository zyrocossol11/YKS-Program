import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSimulationReport,
  calculateEffectiveDailyHours,
  calculateMarginalScoreGain,
  calculateNet,
  calculateOBP,
  calculateOptimalSpacing,
  calculateSleepFactor,
  calculateStrategyMultiplier,
  calculateSubjectPriorities,
  calculateYKSScore,
  calibrateTauFromMocks,
  estimateHoursForNetGap,
  exportScheduleToCSV,
  getDefaultTau,
  getPlacementScoreBounds,
  getSessionNetTotals,
  projectNetForAllocatedHours,
  scaleNetsToPlacementScore,
  scaleSessionNets,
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

test('exponential net-gain model matches required C=120 ratios, additivity, zero, and bounds', () => {
  const tau = getDefaultTau(10, 120, 1.0);
  assert.equal(tau, 600);

  const h60to80 = estimateHoursForNetGap(tau, 60, 80, 120);
  const h90to110 = estimateHoursForNetGap(tau, 90, 110, 120);
  const h100to119 = estimateHoursForNetGap(tau, 100, 119, 120);

  const ratio90to110 = h90to110 / h60to80;
  const ratio100to119 = h100to119 / h60to80;

  assert.ok(
    Math.abs(ratio90to110 - 2.7095) < 0.05,
    `expected 90→110 / 60→80 ≈ 2.7, got ${ratio90to110.toFixed(4)}`
  );
  assert.ok(
    Math.abs(ratio100to119 - 7.3884) < 0.05,
    `expected 100→119 / 60→80 ≈ 7.4, got ${ratio100to119.toFixed(4)}`
  );

  // Additivity: hours(n0→n2) === hours(n0→n1) + hours(n1→n2)
  const h10to25 = estimateHoursForNetGap(tau, 10, 25, 120);
  const h25to75 = estimateHoursForNetGap(tau, 25, 75, 120);
  const h10to75 = estimateHoursForNetGap(tau, 10, 75, 120);
  assert.ok(Math.abs(h10to75 - (h10to25 + h25to75)) < 1e-9);

  // Zero when n0 === n1 or n1 < n0
  assert.equal(estimateHoursForNetGap(tau, 25, 25, 120), 0);
  assert.equal(estimateHoursForNetGap(tau, 30, 20, 120), 0);

  // Ceiling cap: target = C equals target = C - 1
  const hToCap = estimateHoursForNetGap(tau, 100, 119, 120);
  const hToFull = estimateHoursForNetGap(tau, 100, 120, 120);
  assert.equal(hToFull, hToCap);

  // Reject targets or currents above C or negative
  assert.throws(() => estimateHoursForNetGap(tau, 60, 121, 120), RangeError);
  assert.throws(() => estimateHoursForNetGap(tau, 125, 120, 120), RangeError);
  assert.throws(() => estimateHoursForNetGap(tau, -1, 20, 120), RangeError);
});

test('projectNetForAllocatedHours is the exact inverse of estimateHoursForNetGap', () => {
  const tau = getDefaultTau(11, 40, 1.0);
  assert.equal(tau, 220);

  const needed = estimateHoursForNetGap(tau, 14, 30, 40);
  const reached = projectNetForAllocatedHours(tau, 14, 30, 40, needed);
  assert.ok(Math.abs(reached - 30) < 1e-9, `expected 30, got ${reached}`);

  // Ceiling cap enforced on inverse too
  const reachedAtCeiling = projectNetForAllocatedHours(tau, 20, 40, 40, 10_000);
  assert.equal(reachedAtCeiling, 39);

  // Reject target above C
  assert.throws(() => projectNetForAllocatedHours(tau, 10, 41, 40, 50), RangeError);
});

test('greedy allocation prioritizes subject with highest marginal score gain per hour', () => {
  const current = { ...DEFAULT_CURRENT_NETS, ayt_mat: 10, ayt_fen: 10, tyt_sos: 10 };
  const target = { ...DEFAULT_CURRENT_NETS, ayt_mat: 35, ayt_fen: 35, tyt_sos: 18 };
  const tinyBudget = 5;

  const priorities = calculateSubjectPriorities('SAY', current, target, 10, tinyBudget, 1.0);
  const gains = priorities
    .filter((p) => p.effectiveTargetNet > p.currentNet)
    .map((p) => ({
      key: p.key,
      gain: calculateMarginalScoreGain(p.marginalPointsPerNet, p.currentNet, p.maxQuestions, p.tau),
      projectedGain: p.projectedNet - p.currentNet,
    }))
    .sort((a, b) => b.gain - a.gain);

  // The single highest marginal gain subject must receive the allocation before lower-gain ones
  assert.ok(gains[0].projectedGain > 0);
  const lowestGain = gains[gains.length - 1];
  assert.equal(lowestGain.projectedGain, 0);
});

test('calibrateTauFromMocks estimates personal τ from clean increasing series and rejects noisy/non-increasing data', () => {
  const defaultTau = getDefaultTau(10, 40, 1.0); // 200
  const trueTau = 120;
  const n0 = 10;
  const h1 = 30;
  const h2 = 30;
  const n1 = 40 - (40 - n0) * Math.exp(-h1 / trueTau);
  const n2 = 40 - (40 - n0) * Math.exp(-(h1 + h2) / trueTau);

  const clean = calibrateTauFromMocks('ayt_mat', 40, defaultTau, [
    { id: '1', net: n0, hoursSincePrev: 0 },
    { id: '2', net: n1, hoursSincePrev: h1 },
    { id: '3', net: n2, hoursSincePrev: h2 },
  ]);
  assert.equal(clean.usedDefault, false);
  assert.ok(Math.abs(clean.tau - trueTau) <= 0.5, `expected ~${trueTau}, got ${clean.tau}`);
  assert.ok(clean.rSquared !== null && clean.rSquared >= 0.99);

  // Decreasing/flat series keeps default with Turkish reason
  const flat = calibrateTauFromMocks('ayt_mat', 40, defaultTau, [
    { id: '1', net: 20, hoursSincePrev: 0 },
    { id: '2', net: 19, hoursSincePrev: 25 },
  ]);
  assert.equal(flat.usedDefault, true);
  assert.equal(flat.tau, defaultTau);
  assert.ok(flat.reason.includes('artış yok') || flat.reason.includes('düşüş'));

  // At ceiling keeps default
  const atCeiling = calibrateTauFromMocks('ayt_mat', 40, defaultTau, [
    { id: '1', net: 20, hoursSincePrev: 0 },
    { id: '2', net: 40, hoursSincePrev: 50 },
  ]);
  assert.equal(atCeiling.usedDefault, true);
  assert.equal(atCeiling.tau, defaultTau);
  assert.ok(atCeiling.reason.includes('tavan'));

  // Too noisy (R² < 0.70) keeps default
  const noisy = calibrateTauFromMocks('ayt_mat', 40, defaultTau, [
    { id: '1', net: 5, hoursSincePrev: 0 },
    { id: '2', net: 25, hoursSincePrev: 10 },
    { id: '3', net: 25.5, hoursSincePrev: 80 },
  ]);
  assert.equal(noisy.usedDefault, true);
  assert.equal(noisy.tau, defaultTau);
});

test('ceiling-capped target sets cappedAtCeiling and emits warning in report', () => {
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
    targetNets: { ...DEFAULT_TARGET_NETS, ayt_mat: 40 },
  });

  assert.equal(report.hasCeilingCappedTarget, true);
  assert.ok(report.ceilingCappedSubjects.length >= 1);
  const aytMat = report.priorities.find((p) => p.key === 'ayt_mat');
  assert.ok(aytMat);
  assert.equal(aytMat.cappedAtCeiling, true);
  assert.equal(aytMat.effectiveTargetNet, 39);
});

test('calculateOptimalSpacing follows Cepeda 2008 temporal ridgeline scaling', () => {
  const shortPlan = calculateOptimalSpacing(7);
  const midPlan = calculateOptimalSpacing(90);
  const longPlan = calculateOptimalSpacing(365);

  assert.ok(shortPlan.optimalGapRatio > midPlan.optimalGapRatio);
  assert.ok(midPlan.optimalGapRatio > longPlan.optimalGapRatio);
  assert.ok(longPlan.optimalIntervalDays > shortPlan.optimalIntervalDays);
});

test('default SAY 180-day 5h/day scenario reflects honest exponential effort and range', () => {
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

  // Under the steeper exponential curve, default SAY requires more than 576 effective hours
  assert.ok(report.totalEffectiveHoursNeeded > 680);
  assert.ok(report.hoursNeededLow < report.totalEffectiveHoursNeeded);
  assert.ok(report.hoursNeededHigh > report.totalEffectiveHoursNeeded);
  assert.equal(report.feasibility, 'insufficient');
  assert.ok(report.sensitivity.slowerScore <= report.sensitivity.centralScore);
  assert.ok(report.sensitivity.centralScore <= report.sensitivity.fasterScore);
});

test('0% slippage and strong prior foundation clear central target and reach sufficient with 210 days', () => {
  const report180 = buildSimulationReport({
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

  assert.equal(report180.feasibility, 'tight');
  assert.ok(report180.coverageRatio > 1.0 && report180.coverageRatio < 1.15);
  assert.equal(report180.frictionRate, 0);

  const report210 = buildSimulationReport({
    track: 'SAY',
    daysUntilExam: 210,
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

  assert.equal(report210.feasibility, 'sufficient');
  assert.ok(report210.coverageRatio >= 1.15);
});

test('passive method produces larger shortfall than active spaced recall', () => {
  const activeReport = buildSimulationReport({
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
  assert.ok(passiveReport.scoreShortfall > activeReport.scoreShortfall + 10);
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

test('getPlacementScoreBounds reflects diploma grade and broken OBP accurately', () => {
  assert.deepEqual(getPlacementScoreBounds(85, false), {
    min: 151,
    max: 551,
    obpContribution: 51,
  });
  assert.deepEqual(getPlacementScoreBounds(80, true), {
    min: 124,
    max: 524,
    obpContribution: 24,
  });
});

test('scaleNetsToPlacementScore round-trips across all tracks and preserves profile shape', () => {
  const tracks = ['SAY', 'EA', 'SOZ', 'DIL'] as const;
  for (const track of tracks) {
    const scaledLow = scaleNetsToPlacementScore(track, 280, 85, false, DEFAULT_CURRENT_NETS);
    const scoreLow = calculateYKSScore(track, scaledLow, 85, false);
    assert.ok(
      Math.abs(scoreLow.placementScore - 280) <= 0.5,
      `${track} low expected ~280, got ${scoreLow.placementScore}`
    );

    const scaledHigh = scaleNetsToPlacementScore(track, 470, 85, false, DEFAULT_CURRENT_NETS);
    const scoreHigh = calculateYKSScore(track, scaledHigh, 85, false);
    assert.ok(
      Math.abs(scoreHigh.placementScore - 470) <= 0.5,
      `${track} high expected ~470, got ${scoreHigh.placementScore}`
    );
  }

  const scaled = scaleNetsToPlacementScore('SAY', 400, 85, false, DEFAULT_CURRENT_NETS);
  assert.ok(scaled.tyt_tr / 40 > scaled.tyt_mat / 40);

  const emptyNets = {
    tyt_tr: 0,
    tyt_mat: 0,
    tyt_sos: 0,
    tyt_fen: 0,
    ayt_mat: 0,
    ayt_fen: 0,
    ayt_edsos1: 0,
    ayt_sos2: 0,
    ydt: 0,
  };
  const fromEmpty = scaleNetsToPlacementScore('SAY', 351, 85, false, emptyNets);
  const scoreFromEmpty = calculateYKSScore('SAY', fromEmpty, 85, false);
  assert.ok(Math.abs(scoreFromEmpty.placementScore - 351) <= 0.5);

  const atMin = scaleNetsToPlacementScore('SAY', 100, 85, false, DEFAULT_CURRENT_NETS);
  assert.equal(atMin.tyt_tr, 0);
  assert.equal(atMin.ayt_mat, 0);

  const atMax = scaleNetsToPlacementScore('SAY', 560, 85, false, DEFAULT_CURRENT_NETS);
  assert.equal(atMax.tyt_tr, 40);
  assert.equal(atMax.ayt_mat, 40);
  assert.equal(atMax.ayt_fen, 40);
});

test('getSessionNetTotals and scaleSessionNets scale TYT (/120) and AYT/YDT (/80) independently', () => {
  const initialSay = getSessionNetTotals('SAY', DEFAULT_CURRENT_NETS);
  assert.equal(initialSay.tytNet, 60);
  assert.equal(initialSay.tytMax, 120);
  assert.equal(initialSay.branchNet, 29);
  assert.equal(initialSay.branchMax, 80);
  assert.equal(initialSay.branchLabel, 'AYT');

  const afterTyt = scaleSessionNets('SAY', 'tyt', 72.5, DEFAULT_CURRENT_NETS);
  const totalsAfterTyt = getSessionNetTotals('SAY', afterTyt);
  assert.equal(totalsAfterTyt.tytNet, 72.5);
  assert.equal(totalsAfterTyt.branchNet, 29);

  const afterAyt = scaleSessionNets('SAY', 'branch', 56, DEFAULT_CURRENT_NETS);
  const totalsAfterAyt = getSessionNetTotals('SAY', afterAyt);
  assert.equal(totalsAfterAyt.tytNet, 60);
  assert.equal(totalsAfterAyt.branchNet, 56);

  const dilUpdated = scaleSessionNets('DIL', 'branch', 65, DEFAULT_CURRENT_NETS);
  const dilTotals = getSessionNetTotals('DIL', dilUpdated);
  assert.equal(dilTotals.branchLabel, 'YDT');
  assert.equal(dilTotals.branchNet, 65);
  assert.equal(dilTotals.branchMax, 80);
});

test('weekly calendar totals match subject table weeklyRawMinutes to the exact minute (zero starvation)', () => {
  const configs: Array<[number, number]> = [
    [5, 5],
    [6, 5],
    [6, 4],
    [5, 4],
    [6, 3],
    [6, 6],
    [7, 4],
    [3, 6],
  ];

  for (const track of ['SAY', 'EA', 'SOZ', 'DIL'] as const) {
    for (const [studyDaysPerWeek, dailyRawHours] of configs) {
      const report = buildSimulationReport({
        track,
        daysUntilExam: 180,
        studyDaysPerWeek,
        dailyRawHours,
        sleepHours: 7.5,
        frictionRate: 0.15,
        baselinePace: 'standard',
        diplomaGrade: 85,
        isBrokenOBP: false,
        studyMethod: 'active_spaced',
        currentNets: DEFAULT_CURRENT_NETS,
        targetNets: DEFAULT_TARGET_NETS,
      });

      const calMinutes = new Map<string, number>();
      let activeDays = 0;
      for (const day of report.weeklyPlan) {
        if (day.isRestDay) {
          assert.equal(day.totalMinutes, 0);
          continue;
        }
        activeDays += 1;
        assert.equal(day.totalMinutes, Math.round(dailyRawHours * 60));
        for (const blk of day.blocks) {
          calMinutes.set(blk.subjectKey, (calMinutes.get(blk.subjectKey) ?? 0) + blk.minutes);
          const p = report.priorities.find((item) => item.key === blk.subjectKey);
          const minBlock = Math.min(25, Math.max(15, Math.floor((dailyRawHours * 60) / 4)));
          if (p && p.weeklyRawMinutes >= minBlock) {
            assert.ok(
              blk.minutes >= minBlock,
              `${track} ${studyDaysPerWeek}g/${dailyRawHours}s ${day.dayName} ${blk.label}: sliver ${blk.minutes} dk (< ${minBlock})`
            );
          }
        }
      }

      assert.equal(activeDays, studyDaysPerWeek);
      for (const p of report.priorities) {
        const scheduled = calMinutes.get(p.key) ?? 0;
        assert.equal(
          scheduled,
          p.weeklyRawMinutes,
          `${track} ${studyDaysPerWeek}g/${dailyRawHours}s ${p.shortLabel}: calendar=${scheduled}, table=${p.weeklyRawMinutes}`
        );
        if (p.weeklyHoursAllocated > 0) {
          assert.ok(
            scheduled > 0,
            `${track} ${studyDaysPerWeek}g/${dailyRawHours}s starved ${p.shortLabel}`
          );
        }
      }
    }
  }
});
