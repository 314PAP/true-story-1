export interface BeerNightState {
  round: number;
  maxRounds: number;
  balance: number; // -100..+100 (target zone: -40..+40)
  driftVel: number;
  buzz: number; // 0..92 (Pipap's legendary stamina prevents blackout!)
  waterCharges: number;
  refusedCount: number;
  pokornyAggro: number; // 0..100
  beerOfferActive: boolean;
  offerTimer: number; // seconds left to refuse
  elapsed: number;
  status: 'playing' | 'won';
}

export const BEER_ROUNDS = 6;
export const SAFE_BALANCE_LIMIT = 42;

export function createBeerNightState(): BeerNightState {
  return {
    round: 1,
    maxRounds: BEER_ROUNDS,
    balance: 0,
    driftVel: 14,
    buzz: 12,
    waterCharges: 3,
    refusedCount: 0,
    pokornyAggro: 22,
    beerOfferActive: true,
    offerTimer: 4.5,
    elapsed: 0,
    status: 'playing',
  };
}

export function steerBalance(state: BeerNightState, dir: -1 | 1): BeerNightState {
  if (state.status !== 'playing') return state;
  const next = Math.max(-100, Math.min(100, state.balance + dir * 24));
  return { ...state, balance: next };
}

export function refuseBeer(state: BeerNightState): BeerNightState {
  if (state.status !== 'playing' || !state.beerOfferActive) return state;
  const refusedCount = state.refusedCount + 1;
  const isCentered = Math.abs(state.balance) <= SAFE_BALANCE_LIMIT;
  const nextBuzz = Math.max(0, state.buzz - (isCentered ? 6 : 2));
  const nextAggro = Math.min(100, state.pokornyAggro + 13);
  if (refusedCount >= state.maxRounds) {
    return {
      ...state,
      refusedCount,
      buzz: nextBuzz,
      pokornyAggro: 100,
      beerOfferActive: false,
      status: 'won',
    };
  }
  return {
    ...state,
    round: state.round + 1,
    refusedCount,
    buzz: nextBuzz,
    pokornyAggro: nextAggro,
    beerOfferActive: false,
    offerTimer: 1.4,
    driftVel: (state.round % 2 === 0 ? -1 : 1) * (16 + state.round * 3.5),
  };
}

export function drinkWater(state: BeerNightState): BeerNightState {
  if (state.status !== 'playing' || state.waterCharges <= 0) return state;
  return {
    ...state,
    waterCharges: state.waterCharges - 1,
    buzz: Math.max(0, state.buzz - 18),
    balance: state.balance * 0.35,
  };
}

export function stepBeerNight(state: BeerNightState, dt: number): BeerNightState {
  if (state.status !== 'playing') return state;
  const safeDt = Math.min(0.1, Math.max(0, dt));
  const elapsed = state.elapsed + safeDt;
  const wobble = Math.sin(elapsed * (1.8 + state.round * 0.18)) * (12 + state.buzz * 0.28);
  let balance = state.balance + (state.driftVel * 0.45 + wobble) * safeDt;
  balance = Math.max(-100, Math.min(100, balance));

  let buzz = state.buzz;
  if (Math.abs(balance) > SAFE_BALANCE_LIMIT) {
    buzz = Math.min(92, buzz + safeDt * 4.2);
  }

  let beerOfferActive = state.beerOfferActive;
  let offerTimer = state.offerTimer - safeDt;
  let pokornyAggro = state.pokornyAggro;

  if (beerOfferActive && offerTimer <= 0) {
    // Player missed refusing in time: Pokorný pushes a sip, still Pipap holds stamina (capped at 92!)
    buzz = Math.min(92, buzz + 14);
    pokornyAggro = Math.min(100, pokornyAggro + 6);
    offerTimer = 4.2;
    balance = Math.max(-100, Math.min(100, balance + (state.round % 2 === 0 ? 22 : -22)));
  } else if (!beerOfferActive && offerTimer <= 0) {
    beerOfferActive = true;
    offerTimer = Math.max(3.2, 4.6 - state.round * 0.18);
  }

  return {
    ...state,
    balance,
    buzz,
    pokornyAggro,
    beerOfferActive,
    offerTimer,
    elapsed,
  };
}

export function calculateBeerNightScore(state: BeerNightState): number {
  const staminaBonus = Math.round((100 - state.buzz) * 14);
  const waterBonus = state.waterCharges * 110;
  return Math.max(400, state.refusedCount * 220 + staminaBonus + waterBonus);
}
