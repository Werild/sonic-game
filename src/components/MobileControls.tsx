import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Crosshair, Disc, Shield, Sparkles, Zap } from 'lucide-react';
import { HudSnapshot } from '../game/types';
import { getCharacterAbilityMeta } from '../game/characters';

interface MobileControlsProps {
  hud: HudSnapshot;
  onAnalogMove: (x: number, y: number) => void;
  onButtonState: (
    action: 'jump' | 'boost' | 'attack' | 'cyloop' | 'stomp' | 'interact' | 'super' | 'ability',
    pressed: boolean
  ) => void;
  onCameraSwipe: (dx: number, dy: number) => void;
}

export function MobileControls({
  hud,
  onAnalogMove,
  onButtonState,
  onCameraSwipe,
}: MobileControlsProps) {
  const joystickRef = useRef<HTMLDivElement | null>(null);
  const joyTouchId = useRef<number | null>(null);
  const camTouchId = useRef<number | null>(null);
  const camLastPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [activeBtns, setActiveBtns] = useState<Record<string, boolean>>({});

  const MAX_RADIUS = 44;

  const updateJoystickFromTouch = (touch: React.Touch) => {
    const el = joystickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = touch.clientX - cx;
    let dy = touch.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnobOffset({ x: dx, y: dy });
    // Screen Y up is negative clientY, forward is +1
    onAnalogMove(dx / MAX_RADIUS, -dy / MAX_RADIUS);
  };

  const handleJoyStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (joyTouchId.current !== null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    joyTouchId.current = touch.identifier;
    updateJoystickFromTouch(touch);
  };

  const handleJoyMove = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (joyTouchId.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchId.current) {
        updateJoystickFromTouch(t);
        break;
      }
    }
  };

  const handleJoyEnd = (e: React.TouchEvent) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyTouchId.current) {
        joyTouchId.current = null;
        setKnobOffset({ x: 0, y: 0 });
        onAnalogMove(0, 0);
        break;
      }
    }
  };

  // Camera touch swipe on open background
  const handleCamStart = (e: React.TouchEvent) => {
    if (camTouchId.current !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    camTouchId.current = t.identifier;
    camLastPos.current = { x: t.clientX, y: t.clientY };
  };

  const handleCamMove = (e: React.TouchEvent) => {
    if (camTouchId.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === camTouchId.current) {
        const dx = t.clientX - camLastPos.current.x;
        const dy = t.clientY - camLastPos.current.y;
        camLastPos.current = { x: t.clientX, y: t.clientY };
        onCameraSwipe(dx, dy);
        break;
      }
    }
  };

  const handleCamEnd = (e: React.TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === camTouchId.current) {
        camTouchId.current = null;
        break;
      }
    }
  };

  const abilityMeta = getCharacterAbilityMeta(hud.characterId);

  const bindActionTouch = (
    action: 'jump' | 'boost' | 'attack' | 'cyloop' | 'stomp' | 'interact' | 'super' | 'ability'
  ) => ({
    onTouchStart: (e: React.TouchEvent) => {
      e.stopPropagation();
      setActiveBtns((s) => ({ ...s, [action]: true }));
      onButtonState(action, true);
    },
    onTouchEnd: (e: React.TouchEvent) => {
      e.stopPropagation();
      setActiveBtns((s) => ({ ...s, [action]: false }));
      onButtonState(action, false);
    },
    onTouchCancel: (e: React.TouchEvent) => {
      e.stopPropagation();
      setActiveBtns((s) => ({ ...s, [action]: false }));
      onButtonState(action, false);
    },
  });

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none touch-none-canvas">
      {/* Full-viewport swipe surface for 3D Camera Rotation */}
      <div
        className="absolute inset-0 pointer-events-auto touch-none-canvas"
        onTouchStart={handleCamStart}
        onTouchMove={handleCamMove}
        onTouchEnd={handleCamEnd}
        onTouchCancel={handleCamEnd}
      />

      {/* Left Thumb Zone: 360° Analog Virtual Joystick */}
      <div
        className="absolute bottom-6 left-5 md:bottom-8 md:left-8 pointer-events-auto touch-none-canvas"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div
          ref={joystickRef}
          onTouchStart={handleJoyStart}
          onTouchMove={handleJoyMove}
          onTouchEnd={handleJoyEnd}
          onTouchCancel={handleJoyEnd}
          className="relative w-32 h-32 rounded-full bg-gradient-to-b from-slate-900/90 to-slate-950/95 border border-cyan-400/35 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85),0_8px_24px_rgba(0,0,0,0.6)] flex items-center justify-center touch-none-canvas"
        >
          {/* Inner precision ring & cardinal guides */}
          <div className="absolute w-18 h-18 rounded-full border border-cyan-400/20 pointer-events-none" />
          <div className="absolute top-2 w-1.5 h-1.5 rounded-full bg-cyan-400/45 pointer-events-none" />
          <div className="absolute bottom-2 w-1.5 h-1.5 rounded-full bg-cyan-400/45 pointer-events-none" />
          <div className="absolute left-2 w-1.5 h-1.5 rounded-full bg-cyan-400/45 pointer-events-none" />
          <div className="absolute right-2 w-1.5 h-1.5 rounded-full bg-cyan-400/45 pointer-events-none" />
          {/* Ergonomic Luminous Thumb Knob */}
          <div
            className="w-13 h-13 rounded-full bg-gradient-to-b from-cyan-300 via-cyan-400 to-sky-500 border-2 border-white/90 shadow-[inset_0_2px_3px_rgba(255,255,255,0.7),0_4px_16px_rgba(34,211,238,0.55)] pointer-events-none"
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          />
        </div>
      </div>

      {/* Right Thumb Zone: Multi-Touch Action Cluster */}
      <div
        className="absolute bottom-6 right-5 md:bottom-8 md:right-8 pointer-events-auto flex flex-col items-end gap-3 touch-none-canvas"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {/* Contextual Interact / Super Form Buttons */}
        {hud.interactPrompt && (
          <button
            type="button"
            {...bindActionTouch('interact')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 font-bold text-xs border border-amber-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_6px_18px_rgba(245,158,11,0.4)] active:scale-95 transition-transform"
          >
            {hud.interactPrompt.replace('[G] ', '')}
          </button>
        )}

        {hud.canTransformSuper && (
          <button
            type="button"
            {...bindActionTouch('super')}
            className="min-h-[46px] px-4 py-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 border border-amber-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_6px_18px_rgba(245,158,11,0.45)] active:scale-95 transition-transform"
          >
            <Sparkles className="w-4 h-4" />
            <span>Супер-Форма</span>
          </button>
        )}

        {/* Arc Layout of Core Cyber-Medallion Action Buttons (>= 48px hitboxes) */}
        <div className="relative w-56 h-48">
          {/* Cyloop (Top-Center-Right) */}
          <button
            type="button"
            {...bindActionTouch('cyloop')}
            aria-label="Циклоп"
            className={`absolute top-0 right-16 w-13 h-13 rounded-full border flex flex-col items-center justify-center transition-all ${
              activeBtns.cyloop
                ? 'bg-gradient-to-b from-cyan-300 to-cyan-500 text-slate-950 border-white scale-90 shadow-[0_0_20px_rgba(34,211,238,0.75)]'
                : 'bg-gradient-to-b from-slate-800/95 to-slate-950/95 text-cyan-300 border-cyan-400/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_6px_16px_rgba(0,0,0,0.6)]'
            }`}
          >
            <Disc className="w-4 h-4" />
            <span className="text-[8px] font-bold tracking-wider mt-0.5">ЦИКЛОП</span>
          </button>

          {/* Attack / Homing Strike (Middle-Left) */}
          <button
            type="button"
            {...bindActionTouch('attack')}
            aria-label="Атака"
            className={`absolute top-9 left-2 w-14 h-14 rounded-full border flex flex-col items-center justify-center transition-all ${
              hud.hasHomingTarget
                ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_0_20px_rgba(251,191,36,0.75)] scale-105'
                : activeBtns.attack
                ? 'bg-gradient-to-b from-rose-400 to-rose-600 text-white border-white scale-90'
                : 'bg-gradient-to-b from-slate-800/95 to-slate-950/95 text-rose-300 border-rose-400/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_6px_16px_rgba(0,0,0,0.6)]'
            }`}
          >
            <Crosshair className="w-4 h-4" />
            <span className="text-[8px] font-bold tracking-wider mt-0.5">УДАР</span>
          </button>

          {/* Unique Character Skill / Parry [Q] (Bottom-Left of cluster) */}
          <button
            type="button"
            {...bindActionTouch('ability')}
            aria-label={hud.abilityLabel}
            className={`absolute bottom-2 left-2 w-13 h-13 rounded-full border flex flex-col items-center justify-center transition-all ${
              hud.parryActive || hud.abilityActive
                ? 'bg-gradient-to-b from-rose-400 to-rose-600 text-white border-white scale-95 shadow-[0_0_22px_rgba(244,63,94,0.8)]'
                : hud.abilityCooldown > 0.05
                ? 'bg-slate-900/90 text-slate-400 border-white/20 opacity-80'
                : activeBtns.ability
                ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-white scale-90'
                : 'bg-gradient-to-b from-slate-800/95 to-slate-950/95 text-amber-200 border-amber-400/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_16px_rgba(0,0,0,0.6)]'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span className="text-[8px] font-bold tracking-wider mt-0.5">
              {hud.abilityCooldown > 0.05 ? `${hud.abilityCooldown.toFixed(1)}с` : abilityMeta.shortLabel}
            </span>
          </button>

          {/* Stomp (shown in air) */}
          {hud.movementState === 'air' || hud.movementState === 'air_boost' ? (
            <button
              type="button"
              {...bindActionTouch('stomp')}
              aria-label="Пике вниз"
              className="absolute top-0 right-0 w-12 h-12 rounded-full border bg-gradient-to-b from-slate-800/95 to-slate-950/95 text-slate-200 border-white/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_6px_14px_rgba(0,0,0,0.6)] flex flex-col items-center justify-center active:scale-90 transition-transform"
            >
              <ArrowDown className="w-4 h-4" />
              <span className="text-[8px] font-bold tracking-wider">ПИКЕ</span>
            </button>
          ) : null}

          {/* Boost / Air Boost (Bottom-Center) */}
          <button
            type="button"
            {...bindActionTouch('boost')}
            aria-label="Рывок"
            className={`absolute bottom-1 right-18 w-15 h-15 rounded-full border flex flex-col items-center justify-center transition-all ${
              activeBtns.boost || hud.isBoosting
                ? 'bg-gradient-to-b from-cyan-300 to-sky-500 text-slate-950 border-white scale-90 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_0_22px_rgba(34,211,238,0.8)]'
                : 'bg-gradient-to-b from-slate-800/95 to-slate-950/95 text-cyan-300 border-cyan-400/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_18px_rgba(0,0,0,0.65)]'
            }`}
          >
            <Zap className="w-5 h-5" />
            <span className="text-[9px] font-bold tracking-wider mt-0.5">РЫВОК</span>
          </button>

          {/* Jump (Primary Bottom-Right thumb rest) */}
          <button
            type="button"
            {...bindActionTouch('jump')}
            aria-label="Прыжок"
            className={`absolute bottom-0 right-0 w-16 h-16 rounded-full border flex flex-col items-center justify-center transition-all ${
              activeBtns.jump
                ? 'bg-gradient-to-b from-emerald-300 to-emerald-500 text-slate-950 border-white scale-90 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_0_22px_rgba(52,211,153,0.75)]'
                : 'bg-gradient-to-b from-slate-800/95 to-slate-950/95 text-emerald-300 border-emerald-400/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_8px_20px_rgba(0,0,0,0.65)]'
            }`}
          >
            <ArrowUp className="w-5 h-5" />
            <span className="text-[10px] font-bold tracking-wider mt-0.5">ПРЫЖОК</span>
          </button>
        </div>
      </div>
    </div>
  );
}
