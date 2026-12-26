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

type TouchAction = 'jump' | 'boost' | 'attack' | 'cyloop' | 'stomp' | 'interact' | 'super' | 'ability';

// Translucent sky-glass surface built from CSS gradients & specular hairlines —
// avoids expensive backdrop-blur over the active WebGL canvas on mobile GPUs.
const SKY_GLASS_REST =
  'bg-gradient-to-br from-white/24 via-sky-100/12 to-slate-900/20 border-white/38 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.48),inset_0_-1px_0_rgba(125,211,252,0.16),0_8px_20px_rgba(8,22,44,0.22)]';

const SKY_GLASS_ACTIVE =
  'bg-gradient-to-br from-white/92 via-sky-100/88 to-sky-200/80 border-white text-slate-900 scale-92 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_0_20px_rgba(186,230,253,0.62)]';

const PEARL_GOLD_ACTIVE =
  'bg-gradient-to-br from-amber-50/95 via-amber-100/90 to-amber-200/84 border-white text-slate-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_0_22px_rgba(253,230,138,0.65)]';

const LABEL_SHADOW = '[text-shadow:0_1px_3px_rgba(8,22,44,0.55)]';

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
  const peakCooldownRef = useRef<number>(1);

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);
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
    onAnalogMove(dx / MAX_RADIUS, -dy / MAX_RADIUS);
  };

  const handleJoyStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (joyTouchId.current !== null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    joyTouchId.current = touch.identifier;
    setJoyActive(true);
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
        setJoyActive(false);
        setKnobOffset({ x: 0, y: 0 });
        onAnalogMove(0, 0);
        break;
      }
    }
  };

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
  const onCooldown = hud.abilityCooldown > 0.05;
  if (onCooldown) {
    if (hud.abilityCooldown > peakCooldownRef.current) {
      peakCooldownRef.current = hud.abilityCooldown;
    }
  } else {
    peakCooldownRef.current = 1;
  }
  const cdRatio = onCooldown
    ? Math.max(0, Math.min(1, hud.abilityCooldown / Math.max(0.5, peakCooldownRef.current)))
    : 0;
  const cdCircumference = 2 * Math.PI * 24;
  const cdOffset = cdCircumference * (1 - cdRatio);

  const knobDist = Math.hypot(knobOffset.x, knobOffset.y);
  const knobAngleDeg = (Math.atan2(knobOffset.y, knobOffset.x) * 180) / Math.PI;
  const joyIntensity = Math.min(1, knobDist / MAX_RADIUS);
  const isAirborne = hud.movementState === 'air' || hud.movementState === 'air_boost';

  const bindActionTouch = (action: TouchAction) => ({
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
    <div className="fixed inset-0 z-10 pointer-events-none select-none touch-none">
      {/* Full-viewport swipe surface for 3D camera rotation */}
      <div
        className="absolute inset-0 pointer-events-auto touch-none"
        onTouchStart={handleCamStart}
        onTouchMove={handleCamMove}
        onTouchEnd={handleCamEnd}
        onTouchCancel={handleCamEnd}
      />

      {/* Left Thumb Zone: Airy Sky-Glass Compass Joystick */}
      <div
        className="absolute bottom-5 left-4 sm:bottom-7 sm:left-7 pointer-events-auto touch-none"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div
          ref={joystickRef}
          onTouchStart={handleJoyStart}
          onTouchMove={handleJoyMove}
          onTouchEnd={handleJoyEnd}
          onTouchCancel={handleJoyEnd}
          className={`relative w-34 h-34 rounded-full border flex items-center justify-center touch-none transition-transform duration-150 ${
            joyActive
              ? 'bg-gradient-to-br from-white/24 via-sky-100/14 to-slate-900/18 border-white/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_0_24px_rgba(186,230,253,0.28)]'
              : 'bg-gradient-to-br from-white/16 via-sky-100/8 to-slate-900/14 border-white/28 shadow-[inset_0_1px_0_rgba(255,255,255,0.34),0_8px_22px_rgba(8,22,44,0.18)]'
          }`}
        >
          {/* Outer delicate compass ring & cardinal hairline ticks */}
          <svg
            viewBox="0 0 136 136"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <circle
              cx="68"
              cy="68"
              r="58"
              fill="none"
              stroke="rgba(224,242,254,0.26)"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
            <circle
              cx="68"
              cy="68"
              r="36"
              fill="none"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="1"
            />
            <line x1="68" y1="6" x2="68" y2="14" stroke="rgba(255,255,255,0.62)" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="68" y1="122" x2="68" y2="130" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="6" y1="68" x2="14" y2="68" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="122" y1="68" x2="130" y2="68" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" strokeLinecap="round" />
          </svg>

          {/* Luminous directional vector line tracking thumb angle */}
          {joyIntensity > 0.08 && (
            <div
              className="absolute left-1/2 top-1/2 h-0.5 origin-left rounded-full bg-gradient-to-r from-sky-100/20 via-sky-200/75 to-white pointer-events-none"
              style={{
                width: `${Math.max(12, knobDist)}px`,
                transform: `translateY(-50%) rotate(${knobAngleDeg}deg)`,
                opacity: 0.45 + joyIntensity * 0.55,
              }}
            />
          )}

          {/* Frosted Sky-Glass Thumb Puck */}
          <div
            className="relative w-13 h-13 rounded-full border border-white/82 bg-gradient-to-br from-white/78 via-sky-50/50 to-sky-200/36 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),inset_0_-2px_6px_rgba(125,211,252,0.32),0_6px_16px_rgba(8,22,44,0.24)] flex items-center justify-center pointer-events-none"
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px) scale(${joyActive ? 0.94 : 1})`,
            }}
          >
            <div className="w-4 h-4 rounded-full border border-white/75 bg-white/45" />
          </div>
        </div>
      </div>

      {/* Right Thumb Zone: Airy Sky-Glass Action Arc */}
      <div
        className="absolute bottom-5 right-4 sm:bottom-7 sm:right-7 pointer-events-auto flex flex-col items-end gap-2.5 touch-none"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {/* Contextual Interact / Super Form pills */}
        {hud.interactPrompt && (
          <button
            type="button"
            {...bindActionTouch('interact')}
            className={`min-h-[44px] px-4 py-2 rounded-2xl border font-semibold text-xs active:scale-95 transition-transform touch-none ${PEARL_GOLD_ACTIVE}`}
          >
            {hud.interactPrompt.replace('[G] ', '')}
          </button>
        )}

        {hud.canTransformSuper && (
          <button
            type="button"
            {...bindActionTouch('super')}
            className={`min-h-[46px] px-4 py-2 rounded-2xl border font-semibold text-xs flex items-center gap-1.5 active:scale-95 transition-transform touch-none ${PEARL_GOLD_ACTIVE}`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Супер-форма</span>
          </button>
        )}

        {/* Balanced Arc of Frosted Medallions (>= 48px hit targets) */}
        <div className="relative w-58 h-50">
          {/* Cyloop (Top-Center-Right) */}
          <button
            type="button"
            {...bindActionTouch('cyloop')}
            aria-label="Циклоп"
            className={`absolute top-1 right-17 w-13 h-13 rounded-full border flex flex-col items-center justify-center transition-all touch-none ${
              activeBtns.cyloop ? SKY_GLASS_ACTIVE : SKY_GLASS_REST
            }`}
          >
            <Disc className="w-4 h-4" />
            <span className={`text-[9px] font-semibold mt-0.5 leading-none ${activeBtns.cyloop ? '' : LABEL_SHADOW}`}>
              Циклоп
            </span>
          </button>

          {/* Attack / Homing Strike (Middle-Left) */}
          <button
            type="button"
            {...bindActionTouch('attack')}
            aria-label="Удар"
            className={`absolute top-10 left-1 w-14 h-14 rounded-full border flex flex-col items-center justify-center transition-all touch-none ${
              hud.hasHomingTarget
                ? `${PEARL_GOLD_ACTIVE} scale-105`
                : activeBtns.attack
                ? SKY_GLASS_ACTIVE
                : SKY_GLASS_REST
            }`}
          >
            <Crosshair className="w-4 h-4" />
            <span
              className={`text-[9px] font-semibold mt-0.5 leading-none ${
                hud.hasHomingTarget || activeBtns.attack ? '' : LABEL_SHADOW
              }`}
            >
              Удар
            </span>
          </button>

          {/* Unique Ability [Q] with radial cooldown progress ring */}
          <button
            type="button"
            {...bindActionTouch('ability')}
            aria-label={hud.abilityLabel}
            className={`absolute bottom-2 left-2 w-14 h-14 rounded-full border flex flex-col items-center justify-center transition-all touch-none ${
              hud.parryActive || hud.abilityActive
                ? `${PEARL_GOLD_ACTIVE} scale-95`
                : onCooldown
                ? 'bg-gradient-to-br from-white/10 to-slate-900/24 border-white/22 text-white/70'
                : activeBtns.ability
                ? SKY_GLASS_ACTIVE
                : SKY_GLASS_REST
            }`}
          >
            {onCooldown && (
              <svg
                viewBox="0 0 56 56"
                className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                aria-hidden="true"
              >
                <circle
                  cx="28"
                  cy="28"
                  r="24"
                  fill="none"
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth="2.5"
                />
                <circle
                  cx="28"
                  cy="28"
                  r="24"
                  fill="none"
                  stroke="rgba(186,230,253,0.92)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray={cdCircumference}
                  strokeDashoffset={cdOffset}
                />
              </svg>
            )}
            <Shield className="w-4 h-4 relative z-10" />
            <span
              className={`text-[9px] font-semibold mt-0.5 leading-none relative z-10 tabular-nums ${
                hud.parryActive || hud.abilityActive || activeBtns.ability ? '' : LABEL_SHADOW
              }`}
            >
              {onCooldown ? `${hud.abilityCooldown.toFixed(1)}с` : abilityMeta.shortLabel}
            </span>
          </button>

          {/* Contextual Stomp button (airborne only) */}
          {isAirborne && (
            <button
              type="button"
              {...bindActionTouch('stomp')}
              aria-label="Пике вниз"
              className={`absolute top-1 right-0 w-12 h-12 rounded-full border flex flex-col items-center justify-center transition-all touch-none ${
                activeBtns.stomp ? SKY_GLASS_ACTIVE : SKY_GLASS_REST
              }`}
            >
              <ArrowDown className="w-4 h-4" />
              <span className={`text-[9px] font-semibold leading-none ${activeBtns.stomp ? '' : LABEL_SHADOW}`}>
                Пике
              </span>
            </button>
          )}

          {/* Boost / Air Boost (Bottom-Center) */}
          <button
            type="button"
            {...bindActionTouch('boost')}
            aria-label="Рывок"
            className={`absolute bottom-1 right-19 w-15 h-15 rounded-full border flex flex-col items-center justify-center transition-all touch-none ${
              activeBtns.boost || hud.isBoosting
                ? SKY_GLASS_ACTIVE
                : 'bg-gradient-to-br from-sky-100/28 via-sky-200/14 to-slate-900/18 border-sky-100/52 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.52),0_8px_22px_rgba(14,116,144,0.24)]'
            }`}
          >
            <Zap className="w-5 h-5" />
            <span
              className={`text-[9px] font-semibold mt-0.5 leading-none ${
                activeBtns.boost || hud.isBoosting ? '' : LABEL_SHADOW
              }`}
            >
              Рывок
            </span>
          </button>

          {/* Primary Jump Medallion (Bottom-Right thumb rest) */}
          <button
            type="button"
            {...bindActionTouch('jump')}
            aria-label="Прыжок"
            className={`absolute bottom-0 right-0 w-17 h-17 rounded-full border flex flex-col items-center justify-center transition-all touch-none ${
              activeBtns.jump
                ? SKY_GLASS_ACTIVE
                : 'bg-gradient-to-br from-white/36 via-sky-100/18 to-slate-900/18 border-white/58 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.62),0_10px_24px_rgba(8,22,44,0.24)]'
            }`}
          >
            <ArrowUp className="w-5 h-5" />
            <span className={`text-[10px] font-semibold mt-0.5 leading-none ${activeBtns.jump ? '' : LABEL_SHADOW}`}>
              Прыжок
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
