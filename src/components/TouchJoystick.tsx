import { useRef, useState } from 'react';
import { t } from '../game/i18n';
import type { Lang } from '../game/types';
import type { MoveInput } from '../three/jobController';

interface TouchJoystickProps {
  lang: Lang;
  moveInputRef: React.MutableRefObject<MoveInput>;
}

export function TouchJoystick({ lang, moveInputRef }: TouchJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxR && dist > 0 ? maxR / dist : 1;
    const kx = dx * scale;
    const ky = dy * scale;
    setKnob({ x: kx, y: ky });
    moveInputRef.current.x = maxR > 0 ? kx / maxR : 0;
    moveInputRef.current.z = maxR > 0 ? ky / maxR : 0;
  };

  const reset = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    moveInputRef.current.x = 0;
    moveInputRef.current.z = 0;
  };

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label={t(lang, 'joystickLabel')}
      data-testid="touch-joystick"
      onPointerDown={(e) => {
        pointerIdRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromPointer(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current === e.pointerId) {
          updateFromPointer(e.clientX, e.clientY);
        }
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current === e.pointerId) reset();
      }}
      onPointerCancel={reset}
      className="pointer-events-auto relative select-none touch-none rounded-full border-2 border-white/30 bg-[#171f28]/82 shadow-xl shrink-0"
      style={{
        width: 'clamp(92px, 16vmin, 118px)',
        height: 'clamp(92px, 16vmin, 118px)',
      }}
    >
      <div className="pointer-events-none absolute inset-[22%] rounded-full border border-white/15" />
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 rounded-full bg-[#f06d18] border-2 border-[#ffdfb8] shadow-md"
        style={{
          width: '40%',
          height: '40%',
          transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`,
        }}
      />
    </div>
  );
}
