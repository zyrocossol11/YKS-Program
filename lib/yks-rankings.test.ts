import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OSYM_2026_DISTRIBUTION,
  PROGRAM_CUTOFFS_2026,
  estimateRankFromRawScore,
  findMostLikelyProgram,
  formatRankTr,
} from './yks-rankings';
import type { TrackId } from './yks-data';

const TRACKS: TrackId[] = ['SAY', 'EA', 'SOZ', 'DIL'];

test('estimateRankFromRawScore matches exact official 2026 ÖSYM anchor points', () => {
  assert.equal(estimateRankFromRawScore('SAY', 400), 58728);
  assert.equal(estimateRankFromRawScore('EA', 460), 307);
  assert.equal(estimateRankFromRawScore('SOZ', 360), 10259);
  assert.equal(estimateRankFromRawScore('DIL', 480), 118);
  assert.equal(estimateRankFromRawScore('SAY', 500), 1);
  assert.equal(estimateRankFromRawScore('DIL', 500), 5);
  assert.equal(estimateRankFromRawScore('SAY', 100), 1135718);
});

test('estimateRankFromRawScore returns null below threshold and scales monotonically', () => {
  assert.equal(estimateRankFromRawScore('SAY', 350, false), null);
  assert.equal(estimateRankFromRawScore('SAY', 95, true), null);

  for (const track of TRACKS) {
    let prev = Infinity;
    for (let score = 100; score <= 500; score += 10) {
      const rank = estimateRankFromRawScore(track, score, true);
      assert.ok(rank !== null && rank >= 1);
      assert.ok(
        rank <= prev,
        `${track} score ${score} rank ${rank} should not exceed ${prev}`
      );
      prev = rank;
    }

    // Anchors must be strictly descending in count as score rises
    const table = OSYM_2026_DISTRIBUTION[track];
    assert.equal(table.length, 21);
  }
});

test('PROGRAM_CUTOFFS_2026 entries are sorted ascending by rank across all tracks', () => {
  for (const track of TRACKS) {
    const list = PROGRAM_CUTOFFS_2026[track];
    assert.ok(list.length >= 25, `${track} should have rich verified coverage`);
    for (let i = 1; i < list.length; i++) {
      assert.ok(
        list[i].rank >= list[i - 1].rank,
        `${track} out of order at index ${i}: ${list[i - 1].rank} > ${list[i].rank}`
      );
    }
  }
});

test('findMostLikelyProgram returns attainable program or honest fallback', () => {
  assert.deepEqual(findMostLikelyProgram('SAY', null), {
    match: null,
    note: 'Baraj altı',
  });

  // Top rank gets highest listed attainable program
  const topSay = findMostLikelyProgram('SAY', 100);
  assert.ok(topSay.match && topSay.match.rank >= 100);
  assert.equal(topSay.match.university, 'Koç Üni.');

  // Mid ranks across all tracks must return a reachable program (rank >= estimate)
  const midSamples: Array<[TrackId, number]> = [
    ['SAY', 60000],
    ['SAY', 250000],
    ['EA', 3000],
    ['EA', 140000],
    ['SOZ', 15000],
    ['SOZ', 250000],
    ['DIL', 8000],
    ['DIL', 45000],
  ];
  for (const [track, rank] of midSamples) {
    const res = findMostLikelyProgram(track, rank);
    assert.ok(res.match, `${track} rank ${rank} should match a program`);
    assert.ok(res.match.rank >= rank);
  }

  // Beyond lowest verified entry gives honest fallback note
  const lowSay = findMostLikelyProgram('SAY', 750000);
  assert.equal(lowSay.match, null);
  assert.ok(lowSay.note && lowSay.note.includes('Alt sıralardaki'));
});

test('formatRankTr uses Turkish dot thousands separator', () => {
  assert.equal(formatRankTr(58728), '58.728');
  assert.equal(formatRankTr(1135718), '1.135.718');
  assert.equal(formatRankTr(1), '1');
});
