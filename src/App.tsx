import { useCallback, useEffect, useRef, useState } from 'react';
import { ThreeViewport } from './three/ThreeViewport';
import { LoadingScreen } from './components/LoadingScreen';
import { MainMenu } from './components/MainMenu';
import { ModeSelectModal, type ModeSelectTab } from './components/ModeSelectModal';
import { PlayScreen } from './components/PlayScreen';
import { CaravanPanel } from './components/CaravanPanel';
import { HowToPlayModal, LeaderboardModal, SettingsModal } from './components/SubModals';
import { ResultModal } from './components/ResultModal';
import { FinaleCutscene } from './components/FinaleCutscene';
import { BeerNightModal } from './components/BeerNightModal';
import { UpdateBanner } from './components/UpdateBanner';
import { soundEngine } from './game/audio';
import { CAMPAIGN_LEVELS, TOWER_LEVEL, getNextSideLevel, getTodayKey, resolveAutostartLevel } from './game/levels';
import { buildTowerFloorLevel, TOWER_FLOOR_COUNT } from './game/towerFloors';
import { canPokornyCallAgain, getNextCallIntervalMs, getPokornyChoiceEffect, getPokornyEscalatedQuote, getPokornyFeedback, type PokornyChoiceId } from './game/pokornyCalls';
import { calculateJobScore, computeNextStreak, evaluateNewBadges, getUpgradeCost, parseChallengeParams } from './game/rules';
import { loadSave, loadSettings, persistSave, saveSettings } from './game/storage';
import { pickQuote, pickStepQuote } from './game/story';
import { getCrewStressLevel, pickCrewStressQuote } from './game/crewStress';
import {
  STEP_ORDER,
  type GameMode,
  type JobHudState,
  type JobRunResult,
  type LevelDef,
  type SaveData,
  type ScreenId,
  type Settings,
  type StepId,
  type StepResult,
  type UpgradeId,
} from './game/types';

const INITIAL_HUD: JobHudState = {
  playerX: 0,
  playerZ: 1.45,
  zonesDone: 0,
  zonesTotal: 5,
  inActiveZone: false,
  activeZonePct: 0,
  totalPct: 0,
  working: false,
  distToNext: 2.5,
};

export default function App() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [screen, setScreen] = useState<ScreenId>('loading');
  const [loadPct, setLoadPct] = useState(14);
  const [paused, setPaused] = useState(false);

  const [mode, setMode] = useState<GameMode>('job');
  const [modeTab, setModeTab] = useState<ModeSelectTab>('campaign');
  const [activeLevel, setActiveLevel] = useState<LevelDef>(TOWER_LEVEL);
  const [runId, setRunId] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [stepProgress, setStepProgress] = useState(0);
  const [stepResults, setStepResults] = useState<StepResult[]>([]);
  const [combo, setCombo] = useState(0);
  const [comboMax, setComboMax] = useState(0);
  const [runResult, setRunResult] = useState<JobRunResult | null>(null);
  const [showFinale, setShowFinale] = useState(false);
  const [toast, setToast] = useState('');
  const [pokornyAlert, setPokornyAlert] = useState(false);
  const [pokornyQuote, setPokornyQuote] = useState('');
  const [pokornySlowUntil, setPokornySlowUntil] = useState(0);
  const [evidenceCount, setEvidenceCount] = useState(0);
  const [jobHud, setJobHud] = useState<JobHudState>(INITIAL_HUD);
  const [needRollOut, setNeedRollOut] = useState(false);
  const [pokornyCallCount, setPokornyCallCount] = useState(0);
  const callDelayDeltaRef = useRef(0);
  const callCountRef = useRef(0);
  const stepResultsRef = useRef<StepResult[]>([]);
  const weldLockRef = useRef(false);
  const jobStartRef = useRef(performance.now());
  const stepStartRef = useRef(performance.now());
  const burstTriggerRef = useRef(0);
  const moveInputRef = useRef({ x: 0, z: 0 });
  const raceStateRef = useRef({ p1x: 0, p1z: 0, p2x: 1.1, p2z: 0, active: false });
  const challengeRef = useRef(parseChallengeParams(typeof window !== 'undefined' ? window.location.search : ''));

  const lang = settings.lang;
  const activeStep: StepId = STEP_ORDER[Math.min(stepIdx, STEP_ORDER.length - 1)];

  useEffect(() => {
    soundEngine.setEnabled(settings.soundEnabled);
    soundEngine.setVibration(settings.vibrationEnabled);
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    persistSave(save);
  }, [save]);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const autostart = sp.get('autostart') === '1';
    const levelParam = sp.get('level');
    const timer = window.setInterval(() => setLoadPct((p) => (p >= 100 ? 100 : p + 24)), 85);
    const done = window.setTimeout(() => {
      setLoadPct(100);
      if (autostart) {
        const reqStep = sp.get('step') as StepId | null;
        const startIdx = reqStep ? Math.max(0, STEP_ORDER.indexOf(reqStep)) : 0;
        const lvl = levelParam?.startsWith('floor_')
          ? buildTowerFloorLevel(Math.max(1, Math.min(TOWER_FLOOR_COUNT, Number(levelParam.slice(6)) || 1)))
          : resolveAutostartLevel(levelParam);
        setActiveLevel(lvl);
        setMode('job'); setRunId((r) => r + 1);
        setStepIdx(startIdx);
        setStepResults([]);
        stepResultsRef.current = []; callCountRef.current = 0; setPokornyCallCount(0);
        setNeedRollOut(false);
        setPaused(false);
        jobStartRef.current = performance.now();
        stepStartRef.current = performance.now();
        setScreen('playing');
      } else setScreen('menu');
    }, 450);
    return () => { window.clearInterval(timer); window.clearTimeout(done); };
  }, []);

  useEffect(() => {
    document.body.dataset.state =
      screen === 'loading' ? 'loading' : screen === 'playing' ? (paused ? 'paused' : 'playing') : screen === 'result' ? 'gameover' : 'title';
  }, [screen, paused]);

  const showToast = useCallback((msg: string) => setToast(msg), []);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(''), 3400);
    return () => window.clearTimeout(id);
  }, [toast]);

  const startJob = useCallback((level: LevelDef, nextMode: GameMode) => {
    soundEngine.playClick();
    moveInputRef.current = { x: 0, z: 0 };
    setActiveLevel(level);
    setMode(nextMode);
    setRunId((r) => r + 1);
    setStepIdx(0);
    setStepProgress(0);
    setStepResults([]);
    stepResultsRef.current = []; callCountRef.current = 0; setPokornyCallCount(0);
    callDelayDeltaRef.current = 0; setNeedRollOut(false);
    weldLockRef.current = false;
    setCombo(0); setComboMax(0); setEvidenceCount(0);
    setPokornyAlert(false); setShowFinale(false); setPaused(false); setRunResult(null);
    setJobHud(INITIAL_HUD);
    jobStartRef.current = performance.now();
    stepStartRef.current = performance.now();
    setScreen('playing');
    const key = level.customer === 'grandma' ? 'grandmaIntro' : level.customer === 'couple' ? 'coupleIntro' : level.isBoss ? 'bossIntro' : 'managerIntro';
    showToast(pickQuote(key, lang));
  }, [lang, showToast]);

  const startRace = useCallback((raceMode: 'kacaky' | 'kacaky2p' | 'stairs') => {
    soundEngine.playClick();
    raceStateRef.current = { p1x: raceMode === 'stairs' ? 0 : -1.0, p1z: 0, p2x: 1.0, p2z: 0, active: true };
    setMode(raceMode); setRunId((r) => r + 1);
    setPaused(false); setShowFinale(false); setRunResult(null);
    setScreen('playing');
    showToast(pickQuote('pepaTip', lang));
  }, [lang, showToast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'm' || e.key === 'M') setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }));
      else if (screen === 'playing' && (e.key === 'p' || e.key === 'P' || e.key === 'Escape')) {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (screen === 'menu' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        setScreen('modes');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen]);

  useEffect(() => {
    if (screen !== 'playing' || paused || (mode !== 'job' && mode !== 'daily')) return;
    if (!canPokornyCallAgain(callCountRef.current)) return;
    const baseSec = activeLevel.callIntervalSec ?? (activeLevel.isBoss ? 22 : 34);
    const delayMs = getNextCallIntervalMs(baseSec, activeLevel.towerFloor ?? 1, callDelayDeltaRef.current);
    const timer = window.setTimeout(() => {
      if (!pokornyAlert && canPokornyCallAgain(callCountRef.current)) {
        soundEngine.playPhone();
        callCountRef.current += 1;
        setPokornyCallCount(callCountRef.current);
        setPokornyQuote(getPokornyEscalatedQuote(activeLevel.towerFloor, lang, callCountRef.current));
        setPokornyAlert(true);
      }
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [screen, paused, mode, activeLevel.isBoss, activeLevel.callIntervalSec, activeLevel.towerFloor, pokornyAlert, lang]);

  useEffect(() => {
    if (screen !== 'playing' || paused || pokornyAlert || (mode !== 'job' && mode !== 'daily')) return;
    const id = window.setInterval(() => {
      const lvl = getCrewStressLevel(activeLevel.towerFloor ?? (activeLevel.isBoss ? 16 : 1), callCountRef.current, Boolean(activeLevel.isBoss), false);
      showToast(pickCrewStressQuote(lvl, lang));
    }, 18000);
    return () => window.clearInterval(id);
  }, [screen, paused, pokornyAlert, mode, activeLevel.towerFloor, activeLevel.isBoss, lang, showToast]);

  const handleStepComplete = useCallback((res: StepResult) => {
    const nextResults = [...stepResultsRef.current, res];
    stepResultsRef.current = nextResults;
    setStepResults(nextResults);
    const nextCombo = res.accuracy >= 80 ? combo + 1 : 0;
    setCombo(nextCombo);
    const bestCombo = Math.max(comboMax, nextCombo);
    setComboMax(bestCombo);
    if (res.accuracy >= 80) showToast(pickStepQuote(res.step, lang));
    else if (res.wastePct >= 10) showToast(pickQuote('wasteWarn', lang));

    if (stepIdx + 1 >= STEP_ORDER.length) {
      const totalTimeSec = Math.max(1, (performance.now() - jobStartRef.current) / 1000);
      const today = getTodayKey();
      const hasCrystal = save.crystalFoundDate === today;
      const pokornyDefeated = Boolean(activeLevel.isBoss);
      const calc = calculateJobScore(nextResults, activeLevel, totalTimeSec, bestCombo, hasCrystal, pokornyDefeated);
      const nextStreak = mode === 'daily' ? computeNextStreak(save, today) : save.dailyStreak;
      const newBadges = evaluateNewBadges({ existing: save.badges, seamAccuracy: calc.seamAccuracy, wastePct: calc.wastePct, timeSec: totalTimeSec, parTimeSec: activeLevel.parTimeSec, pokornyDefeated, dailyStreak: nextStreak, crystalFound: hasCrystal });
      const prevBest = save.bestScores[activeLevel.id] ?? 0;
      const lvlIdx = CAMPAIGN_LEVELS.findIndex((l) => l.id === activeLevel.id);
      const curFloor = activeLevel.towerFloor ?? (pokornyDefeated ? TOWER_FLOOR_COUNT : undefined);

      setSave((s) => ({
        ...s, coins: s.coins + calc.earnedCoins, totalJobs: s.totalJobs + 1,
        unlockedLevelIdx: lvlIdx >= 0 ? Math.max(s.unlockedLevelIdx, Math.min(CAMPAIGN_LEVELS.length - 1, lvlIdx + 1)) : s.unlockedLevelIdx,
        bestScores: { ...s.bestScores, [activeLevel.id]: Math.max(prevBest, calc.score) },
        badges: Array.from(new Set([...s.badges, ...newBadges])),
        dailyStreak: nextStreak, lastDailyComplete: mode === 'daily' ? today : s.lastDailyComplete,
        hasNepokornyFolder: s.hasNepokornyFolder || pokornyDefeated,
        towerProgressFloor: curFloor ? Math.max(s.towerProgressFloor, Math.min(TOWER_FLOOR_COUNT, curFloor + (curFloor < TOWER_FLOOR_COUNT ? 1 : 0))) : s.towerProgressFloor,
        towerCompleted: s.towerCompleted || pokornyDefeated,
      }));
      setRunResult({
        mode, levelId: activeLevel.id, score: calc.score, basePoints: calc.basePoints, wastePct: calc.wastePct, seamAccuracy: calc.seamAccuracy,
        timeSec: Number(totalTimeSec.toFixed(1)), comboMax: bestCombo, pokornyDefeated, earnedCoins: calc.earnedCoins, newBadges,
        isNewBest: calc.score > prevBest, evidenceCollected: evidenceCount, towerFloor: curFloor, towerCompleted: pokornyDefeated,
      });
      soundEngine.playVictory();
      if (pokornyDefeated) { showToast(pickQuote('bossWin', lang)); setShowFinale(true); }
      setScreen('result');
    } else {
      setStepIdx((i) => i + 1);
      setStepProgress(0);
      stepStartRef.current = performance.now();
    }
  }, [activeLevel, combo, comboMax, evidenceCount, lang, mode, save, showToast, stepIdx]);

  const handleAutoStepComplete = useCallback((completedStep: StepId) => {
    if (completedStep === 'glue2') { setNeedRollOut(true); showToast(pickQuote('afterGlue', lang)); return; }
    const elapsed = Math.max(0.5, (performance.now() - stepStartRef.current) / 1000);
    handleStepComplete({ step: completedStep, accuracy: activeLevel.difficulty === 'easy' ? 98 : 95, wastePct: 0, timeSec: elapsed });
  }, [activeLevel.difficulty, handleStepComplete, lang, showToast]);

  const handleRollFloor = useCallback(() => {
    setNeedRollOut(false);
    burstTriggerRef.current += 1;
    const elapsed = Math.max(0.5, (performance.now() - stepStartRef.current) / 1000);
    handleStepComplete({ step: 'glue2', accuracy: 98, wastePct: 0, timeSec: elapsed });
  }, [handleStepComplete]);

  const handleRaceFinish = (res: { score: number; timeSec: number; collisions: number; winner2P?: 1 | 2 | 0; p1Time: number; p2Time: number }) => {
    const newBadges = evaluateNewBadges({
      existing: save.badges, seamAccuracy: 100, wastePct: 0, timeSec: res.timeSec, parTimeSec: 25,
      pokornyDefeated: false, dailyStreak: save.dailyStreak, crystalFound: save.crystalFoundDate === getTodayKey(), kacakyWin: res.collisions === 0,
    });
    const earnedCoins = Math.round(60 + res.score / 40);
    const prevBest = save.bestScores[mode] ?? 0;
    setSave((s) => ({
      ...s, coins: s.coins + earnedCoins, bestScores: { ...s.bestScores, [mode]: Math.max(prevBest, res.score) },
      badges: Array.from(new Set([...s.badges, ...newBadges])),
    }));
    setRunResult({
      mode, levelId: mode, score: res.score, basePoints: res.score, wastePct: 0,
      seamAccuracy: Math.max(0, 100 - res.collisions * 12), timeSec: res.timeSec, comboMax: 0,
      pokornyDefeated: false, earnedCoins, newBadges, winner2P: res.winner2P, p1Time: res.p1Time, p2Time: res.p2Time, isNewBest: res.score > prevBest,
    });
    setScreen('result');
  };

  const handleFindCrystal = () => {
    const today = getTodayKey();
    if (save.crystalFoundDate === today) return;
    soundEngine.playCrystal();
    burstTriggerRef.current += 1;
    setSave((s) => ({
      ...s, crystalFoundDate: today, coins: s.coins + 80,
      badges: s.badges.includes('crystal_finder') ? s.badges : [...s.badges, 'crystal_finder'],
    }));
    showToast(pickQuote('crystalFound', lang));
  };

  const handleBuyUpgrade = (id: UpgradeId) => {
    const lvl = save.upgrades[id] ?? 0;
    const cost = getUpgradeCost(id, lvl);
    if (!cost || save.coins < cost) return;
    soundEngine.playStepDone();
    setSave((s) => ({ ...s, coins: s.coins - cost, upgrades: { ...s.upgrades, [id]: lvl + 1 } }));
  };

  const isJobMode = mode === 'job' || mode === 'daily';
  const sceneMode = screen === 'caravan' ? 'caravan' : screen === 'playing' ? mode : 'menu';
  const isSlowed = pokornySlowUntil > Date.now();
  const handleChoosePokorny = (choice: PokornyChoiceId) => {
    const eff = getPokornyChoiceEffect(choice);
    setPokornyAlert(false);
    callDelayDeltaRef.current = eff.nextCallDeltaSec;
    if (eff.slowdownSec > 0) setPokornySlowUntil(Date.now() + eff.slowdownSec * 1000);
    if (eff.evidenceDelta > 0) setEvidenceCount((c) => c + eff.evidenceDelta);
    if (eff.comboDelta > 0) {
      setCombo((c) => c + eff.comboDelta);
      setComboMax((m) => Math.max(m, combo + eff.comboDelta));
    }
    if (eff.coinBonus > 0) setSave((s) => ({ ...s, coins: s.coins + eff.coinBonus }));
    showToast(getPokornyFeedback(choice, lang));
  };

  const nextSide = mode === 'job' && !activeLevel.isTower ? getNextSideLevel(activeLevel.id) : null;

  return (
    <div className="game-viewport">
      <UpdateBanner lang={lang} />
      <div className="game-stage">
        <ThreeViewport
          sceneMode={sceneMode} level={activeLevel} runId={runId} activeStep={activeStep} stepProgress={stepProgress}
          paused={paused} upgrades={save.upgrades} quality={settings.quality}
          crystalVisible={save.crystalFoundDate !== getTodayKey()} pokornyAlert={pokornyAlert}
          pokornyCallCount={pokornyCallCount}
          moveMult={isSlowed ? 0.62 : 1.0} moveInputRef={moveInputRef} lockMoveKeysRef={weldLockRef}
          onJobHud={setJobHud} onAutoStepComplete={handleAutoStepComplete}
          raceStateRef={raceStateRef} burstTriggerRef={burstTriggerRef}
        />

        {toast && screen !== 'loading' && (
          <div role="status" className="pointer-events-none absolute left-1/2 top-[clamp(62px,10vmin,82px)] z-40 max-w-[90%] -translate-x-1/2 rounded-xl border border-[#f5a623]/60 bg-[#171f28]/94 px-4 py-2 text-center small-ui font-semibold text-[#f4f6f8] shadow-xl">
            {toast}
          </div>
        )}

        {screen === 'loading' && <LoadingScreen lang={lang} progress={loadPct} />}
        {screen === 'menu' && (
          <MainMenu
            lang={lang} save={save} challenge={challengeRef.current}
            onPlay={() => { soundEngine.playClick(); setScreen('modes'); }}
            onOpenCaravan={() => { soundEngine.playClick(); setScreen('caravan'); }}
            onOpenLeaderboard={() => { soundEngine.playClick(); setScreen('leaderboard'); }}
            onOpenHowTo={() => { soundEngine.playClick(); setScreen('howto'); }}
            onOpenSettings={() => { soundEngine.playClick(); setScreen('settings'); }}
            onToggleLang={() => { soundEngine.playClick(); setSettings((s) => ({ ...s, lang: s.lang === 'cs' ? 'en' : 'cs' })); }}
          />
        )}
        {screen === 'modes' && (
          <ModeSelectModal
            lang={lang} save={save} tab={modeTab} onChangeTab={setModeTab}
            onBack={() => setScreen('menu')} onStartJob={startJob} onStartRace={startRace}
            onStartBeerNight={() => { soundEngine.playClick(); setScreen('beernight'); }}
            onClaimDaily={() => {
              const today = getTodayKey();
              if (save.lastDailyClaim === today) return;
              soundEngine.playCrystal();
              setSave((s) => ({ ...s, coins: s.coins + 60, lastDailyClaim: today }));
            }}
          />
        )}
        {screen === 'beernight' && (
          <BeerNightModal
            lang={lang} onBack={() => setScreen('modes')}
            onComplete={(score, coins) => setSave((s) => ({ ...s, coins: s.coins + coins, bestScores: { ...s.bestScores, beernight: Math.max(s.bestScores.beernight ?? 0, score) } }))}
          />
        )}
        {screen === 'playing' && (
          <PlayScreen
            lang={lang} mode={mode} level={activeLevel} runId={runId} step={activeStep} stepIdx={stepIdx} save={save}
            paused={paused} soundEnabled={settings.soundEnabled} evidenceCount={evidenceCount}
            pokornyAlert={pokornyAlert} pokornyQuote={pokornyQuote} pokornySlowed={isSlowed}
            jobHud={jobHud} needRollOut={needRollOut} moveInputRef={moveInputRef} raceStateRef={raceStateRef}
            onToggleSound={() => setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }))}
            onTogglePause={() => setPaused((p) => !p)} onChoosePokorny={handleChoosePokorny}
            onRollFloor={handleRollFloor} onWeldLockChange={(v) => { weldLockRef.current = v; }}
            onStepProgress={setStepProgress} onStepComplete={handleStepComplete}
            onMishapResolved={(q, bonus) => { setSave((s) => ({ ...s, coins: s.coins + bonus })); showToast(`${q} (+${bonus})`); }}
            onBurst={() => { burstTriggerRef.current += 1; }} onRaceFinish={handleRaceFinish}
            onRestart={() => (isJobMode ? startJob(activeLevel, mode) : startRace(mode as 'kacaky' | 'kacaky2p' | 'stairs'))}
            onSelectModes={() => { setPaused(false); setScreen('modes'); }}
            onMenu={() => { setPaused(false); setScreen('menu'); }}
          />
        )}
        {screen === 'caravan' && (
          <CaravanPanel lang={lang} save={save} onBack={() => setScreen('menu')} onFindCrystal={handleFindCrystal} onBuyUpgrade={handleBuyUpgrade} />
        )}
        {screen === 'howto' && <HowToPlayModal lang={lang} onBack={() => setScreen('menu')} />}
        {screen === 'leaderboard' && <LeaderboardModal lang={lang} onBack={() => setScreen('menu')} />}
        {screen === 'settings' && <SettingsModal lang={lang} settings={settings} onChange={setSettings} onBack={() => setScreen('menu')} />}
        {screen === 'result' && showFinale && <FinaleCutscene lang={lang} onFinish={() => setShowFinale(false)} />}
        {screen === 'result' && runResult && !showFinale && (
          <ResultModal
            lang={lang} result={runResult} initialName={save.playerName}
            onNameSaved={(n) => setSave((s) => ({ ...s, playerName: n }))}
            onReplayFinale={runResult.pokornyDefeated ? () => setShowFinale(true) : undefined}
            onNextFloor={mode === 'job' && activeLevel.towerFloor && activeLevel.towerFloor < TOWER_FLOOR_COUNT ? () => startJob(buildTowerFloorLevel(activeLevel.towerFloor! + 1), 'job') : undefined}
            onNextLevel={nextSide ? () => startJob(nextSide, 'job') : undefined}
            onSelectModes={() => setScreen('modes')}
            onRestart={() => (isJobMode ? startJob(activeLevel, mode) : startRace(mode as 'kacaky' | 'kacaky2p' | 'stairs'))}
            onMenu={() => setScreen('menu')}
          />
        )}
      </div>
    </div>
  );
}
