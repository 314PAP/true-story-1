import test from 'node:test';
import assert from 'node:assert/strict';
import { getPokornyChoiceEffect, getNextCallIntervalMs, MAX_POKORNY_CALLS_PER_FLOOR, canPokornyCallAgain } from './pokornyCalls';
import { TOWER_FLOOR_COUNT, buildTowerFloorLevel, getAllTowerFloors } from './towerFloors';
import { calculateBeerNightScore, createBeerNightState, drinkWater, refuseBeer, steerBalance, stepBeerNight } from './beerNight';
import { computeCrewPressure, getCrewStressLevel, pickCrewStressQuote } from './crewStress';

test('Pokorny call offers 3 distinct choices with different consequences', () => {
  const calm = getPokornyChoiceEffect('calm');
  const funny = getPokornyChoiceEffect('funny');
  const firm = getPokornyChoiceEffect('firm');

  assert.ok(funny.comboDelta > calm.comboDelta);
  assert.ok(funny.nextCallDeltaSec > 0);
  assert.ok(firm.evidenceDelta > calm.evidenceDelta);
  assert.ok(firm.slowdownSec > 0);
  assert.ok(firm.nextCallDeltaSec < 0);
  assert.ok(getNextCallIntervalMs(18, 16) < getNextCallIntervalMs(18, 1));
  assert.equal(MAX_POKORNY_CALLS_PER_FLOOR, 2);
  assert.equal(canPokornyCallAgain(0), true);
  assert.equal(canPokornyCallAgain(1), true);
  assert.equal(canPokornyCallAgain(2), false);
});

test('tower has 16 escalating floors ending with Pokorny boss finale', () => {
  const floors = getAllTowerFloors();
  assert.equal(floors.length, TOWER_FLOOR_COUNT);
  assert.equal(floors.length, 16);
  const f1 = buildTowerFloorLevel(1);
  const f16 = buildTowerFloorLevel(16);
  assert.equal(f1.isBoss, false);
  assert.equal(f16.isBoss, true);
  assert.ok((f16.callIntervalSec ?? 99) < (f1.callIntervalSec ?? 0));
  assert.ok(f16.rewardCoins > f1.rewardCoins);
});

test('Beer Night keeps Pipap standing, lets player refuse rounds and win cleanly', () => {
  let st = createBeerNightState();
  st = steerBalance(st, 1);
  assert.ok(st.balance > 0);
  st = drinkWater(st);
  assert.equal(st.waterCharges, 2);

  for (let i = 0; i < 6; i++) {
    for (let t = 0; t < 16 && !st.beerOfferActive && st.status === 'playing'; t++) {
      st = stepBeerNight(st, 0.1);
    }
    st = refuseBeer(st);
  }
  assert.equal(st.status, 'won');
  assert.ok(st.buzz <= 92);
  assert.ok(calculateBeerNightScore(st) > 500);
});

test('Crew stress escalates with tower floor and Pokorny calls', () => {
  assert.equal(getCrewStressLevel(1, 0, false, false), 'calm');
  assert.equal(getCrewStressLevel(5, 1, false, false), 'worried');
  assert.equal(getCrewStressLevel(10, 2, false, false), 'stressed');
  assert.equal(getCrewStressLevel(16, 2, true, true), 'panicked');
  assert.ok(computeCrewPressure(16, 2, true, false) > computeCrewPressure(1, 0, false, false));
  const panicCs = pickCrewStressQuote('panicked', 'cs', 0).toLowerCase();
  assert.ok(panicCs.includes('nezaplatí') || panicCs.includes('zadarmo') || panicCs.includes('nepokorný'));
});
