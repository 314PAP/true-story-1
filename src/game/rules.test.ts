import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildChallengeUrl,
  calculateJobScore,
  calculateLayoutWaste,
  calculateRaceScore,
  calculateSeamScore,
  computeNextStreak,
  evaluateNewBadges,
  getUpgradeCost,
  isValidPlayerName,
  parseChallengeParams,
  sanitizePlayerName,
} from './rules';
import { buildDailyLevel, TOWER_LEVEL } from './levels';
import { DEFAULT_SAVE } from './storage';
import { pickStepQuote } from './story';

test('player name sanitization and validation', () => {
  assert.equal(sanitizePlayerName('  <Pipap>   Dredy  '), 'Pipap Dredy');
  assert.equal(isValidPlayerName('A'), false);
  assert.equal(isValidPlayerName('Pipap'), true);
});

test('layout waste math rewards zero overcut and correct orientation', () => {
  const perfect = calculateLayoutWaste([4.2, 4.2, 4.0], [4.2, 4.2, 4.0], true);
  assert.equal(perfect.wastePct, 0);
  assert.equal(perfect.gapPenalty, 0);
  assert.equal(perfect.score, 100);

  const shortCut = calculateLayoutWaste([4.2, 4.2], [3.5, 4.2], false);
  assert.ok(shortCut.gapPenalty > 0);
  assert.ok(shortCut.score < perfect.score);
});

test('seam precision and job scoring reward accuracy, crystal luck and boss victory', () => {
  assert.equal(calculateSeamScore([0, 0.01, 0]), 99);
  assert.ok(calculateSeamScore([0.3, 0.35]) < 50);

  const base = calculateJobScore(
    [
      { step: 'layout', accuracy: 96, wastePct: 2, timeSec: 15 },
      { step: 'weld', accuracy: 94, wastePct: 0, timeSec: 20 },
    ],
    TOWER_LEVEL,
    120,
    4,
    false,
    false
  );
  const boosted = calculateJobScore(
    [
      { step: 'layout', accuracy: 96, wastePct: 2, timeSec: 15 },
      { step: 'weld', accuracy: 94, wastePct: 0, timeSec: 20 },
    ],
    TOWER_LEVEL,
    120,
    4,
    true,
    true
  );
  assert.ok(boosted.score > base.score);
  assert.equal(base.wastePct, 2);
});

test('badges and daily streak unlock properly', () => {
  const badges = evaluateNewBadges({
    existing: [],
    seamAccuracy: 95,
    wastePct: 1,
    timeSec: 80,
    parTimeSec: 180,
    pokornyDefeated: true,
    dailyStreak: 3,
    crystalFound: true,
    kacakyWin: true,
  });
  assert.ok(badges.includes('clean_seam'));
  assert.ok(badges.includes('zero_waste'));
  assert.ok(badges.includes('beat_pokorny'));
  assert.ok(badges.includes('crystal_finder'));

  const s1 = computeNextStreak({ ...DEFAULT_SAVE, lastDailyComplete: '2026-12-24', dailyStreak: 2 }, '2026-12-25');
  assert.equal(s1, 3);
  const sReset = computeNextStreak({ ...DEFAULT_SAVE, lastDailyComplete: '2026-12-20', dailyStreak: 5 }, '2026-12-25');
  assert.equal(sReset, 1);
});

test('daily level is deterministic by date and tower dimensions match brief', () => {
  const d1 = buildDailyLevel('2026-12-25');
  const d2 = buildDailyLevel('2026-12-25');
  assert.equal(d1.material, d2.material);
  assert.equal(d1.targetAreaM2, d2.targetAreaM2);

  assert.equal(TOWER_LEVEL.rooms[0].w, 8.0);
  assert.equal(TOWER_LEVEL.rooms[0].d, 4.2);
  assert.equal(TOWER_LEVEL.rooms[1].w, 1.5);
  assert.equal(TOWER_LEVEL.rooms[1].d, 4.0);
  assert.equal(TOWER_LEVEL.requiredStrips, 8);
  for (let s = 0; s < 5; s++) {
    const vacQuote = pickStepQuote('vacuum', 'cs', s).toLowerCase();
    assert.ok(!vacQuote.includes('spoj'), `Unexpected seam quote on vacuum step: ${vacQuote}`);
  }
});

test('challenge URL roundtrip and upgrades and race score', () => {
  const url = buildChallengeUrl('https://example.com/game/', 5432, 'Pipap', 'daily');
  const parsed = parseChallengeParams(new URL(url).search);
  assert.ok(parsed);
  assert.equal(parsed?.targetScore, 5432);
  assert.equal(parsed?.challengerName, 'Pipap');
  assert.equal(parsed?.mode, 'daily');
  assert.ok(getUpgradeCost('kachna', 0) > 0);
  assert.equal(getUpgradeCost('kachna', 5), 0);
  assert.ok(calculateRaceScore(18, 0, false) > calculateRaceScore(26, 3, false));
});
