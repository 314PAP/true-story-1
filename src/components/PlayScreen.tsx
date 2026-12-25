import { Pause, Volume2, VolumeX } from 'lucide-react';
import { t, type DictKey } from '../game/i18n';
import { JobMinigameDock } from './JobMinigameDock';
import { TouchJoystick } from './TouchJoystick';
import { RaceOverlay } from './RaceOverlay';
import { PauseModal } from './SubModals';
import { MishapBanner } from './MishapBanner';
import type { MoveInput } from '../three/jobController';
import type { PokornyChoiceId } from '../game/pokornyCalls';
import type { GameMode, JobHudState, Lang, LevelDef, SaveData, StepId, StepResult } from '../game/types';

interface PlayScreenProps {
  lang: Lang;
  mode: GameMode;
  level: LevelDef;
  runId: number;
  step: StepId;
  stepIdx: number;
  save: SaveData;
  paused: boolean;
  soundEnabled: boolean;
  evidenceCount: number;
  pokornyAlert: boolean;
  pokornyQuote: string;
  pokornySlowed?: boolean;
  jobHud: JobHudState;
  needRollOut: boolean;
  moveInputRef: React.MutableRefObject<MoveInput>;
  raceStateRef: React.MutableRefObject<{
    p1x: number;
    p1z: number;
    p2x: number;
    p2z: number;
    active: boolean;
  }>;
  onToggleSound: () => void;
  onTogglePause: () => void;
  onChoosePokorny: (choice: PokornyChoiceId) => void;
  onRollFloor: () => void;
  onWeldLockChange: (locked: boolean) => void;
  onStepProgress: (pct: number) => void;
  onStepComplete: (res: StepResult) => void;
  onMishapResolved: (quote: string, bonusCoins: number) => void;
  onBurst: () => void;
  onRaceFinish: (result: {
    score: number;
    timeSec: number;
    collisions: number;
    winner2P?: 1 | 2 | 0;
    p1Time: number;
    p2Time: number;
  }) => void;
  onRestart: () => void;
  onSelectModes: () => void;
  onMenu: () => void;
}

export function PlayScreen(props: PlayScreenProps) {
  const { lang, mode, level, paused, soundEnabled, stepIdx } = props;
  const isJobMode = mode === 'job' || mode === 'daily';

  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 p-[clamp(8px,2vmin,16px)]">
        <div className="rounded-xl border border-white/20 bg-[#171f28]/90 px-3 py-1.5 small-ui font-bold text-[#f4f6f8] tabular-nums">
          {isJobMode
            ? `${t(lang, level.titleKey as DictKey)}${level.towerFloor && !level.isBoss ? ` ${level.towerFloor}/16` : ''} · ${t(lang, 'stepLabel')} ${stepIdx + 1}/8`
            : t(lang, mode === 'stairs' ? 'stairsTitle' : mode === 'kacaky2p' ? 'kacaky2pTitle' : 'kacakyTitle')}
          {props.pokornySlowed && <span className="ml-2 text-[#ff9b8f]">· {t(lang, 'pokornySlowNotice')}</span>}
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            aria-label={t(lang, 'sound')}
            onClick={props.onToggleSound}
            className="touch-btn rounded-xl border border-white/20 bg-[#171f28]/90 text-white"
          >
            {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5 text-[#e25b4b]" />}
          </button>
          <button
            type="button"
            aria-label={t(lang, 'pause')}
            onClick={props.onTogglePause}
            className="touch-btn rounded-xl border border-white/20 bg-[#171f28]/90 text-[#f5a623]"
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>
      </div>

      {isJobMode && (
        <MishapBanner
          lang={lang}
          step={props.step}
          resetKey={`${level.id}-${props.runId}`}
          paused={paused}
          blockedByCall={props.pokornyAlert}
          onResolved={props.onMishapResolved}
        />
      )}

      {isJobMode ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-3 p-[clamp(8px,2vmin,16px)]">
          <TouchJoystick lang={lang} moveInputRef={props.moveInputRef} />
          <JobMinigameDock
            lang={lang}
            level={level}
            step={props.step}
            save={props.save}
            jobHud={props.jobHud}
            needRollOut={props.needRollOut}
            pokornyAlert={props.pokornyAlert}
            pokornyQuote={props.pokornyQuote}
            onChoosePokorny={props.onChoosePokorny}
            onRollFloor={props.onRollFloor}
            onWeldLockChange={props.onWeldLockChange}
            onProgress={props.onStepProgress}
            onStepComplete={props.onStepComplete}
            onBurst={props.onBurst}
          />
        </div>
      ) : (
        <RaceOverlay
          mode={mode as 'kacaky' | 'kacaky2p' | 'stairs'}
          lang={lang}
          save={props.save}
          paused={paused}
          raceStateRef={props.raceStateRef}
          onFinish={props.onRaceFinish}
        />
      )}

      {paused && (
        <PauseModal
          lang={lang}
          onResume={props.onTogglePause}
          onRestart={props.onRestart}
          onSelectModes={props.onSelectModes}
          onMenu={props.onMenu}
        />
      )}
    </>
  );
}
