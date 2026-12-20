import { useCallback, useEffect, useRef, useState } from 'react';
import { Compass, Crosshair, X, ZoomIn, ZoomOut } from 'lucide-react';
import { MinimapMarker, WorldBossSnapshot } from '../game/types';
import {
  ARES_COMBINED_OFFSET_Z,
  HYPER_BRIDGE_END_Z,
  HYPER_BRIDGE_START_Z,
  MULTIPLAYER_FLANK_PLATFORMS,
  SKY_ARENA_COMBINED_Z,
  SKY_ARENA_KRONOS_Z,
} from '../game/world';
import { drawWorldSurfaceViewport } from '../game/worldMapRenderer';

interface WorldMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  playerPos: { x: number; y: number; z: number };
  playerYaw: number;
  biomeName: string;
  markers: MinimapMarker[];
  isCombinedWorld: boolean;
  worldBoss?: WorldBossSnapshot | null;
  onTeleportZone?: (zone: 'kronos' | 'bridge' | 'ares_city') => void;
  onTeleportArena?: (withBots?: boolean) => void;
  onTeleportCoords?: (x: number, z: number) => void;
}

export function WorldMapModal({
  isOpen,
  onClose,
  playerPos,
  playerYaw,
  biomeName,
  markers,
  isCombinedWorld,
  worldBoss = null,
  onTeleportZone,
  onTeleportArena,
  onTeleportCoords,
}: WorldMapModalProps) {
  const [zoom, setZoom] = useState<number>(1.0);
  const [pan, setPan] = useState<{ x: number; z: number }>({ x: 0, z: 0 });
  const [containerSize, setContainerSize] = useState<{ w: number; h: number }>({ w: 800, h: 560 });
  const [hoverWorld, setHoverWorld] = useState<{ x: number; z: number } | null>(null);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ active: boolean; moved: boolean; startX: number; startY: number; lastX: number; lastY: number }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    if (!isOpen) return;
    setPan({ x: playerPos.x, z: playerPos.z });
    setZoom(isCombinedWorld ? 0.72 : 1.0);
    setHoverWorld(null);
  }, [isOpen, isCombinedWorld]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'KeyM' || e.code === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const el = viewportRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setContainerSize({ w: Math.round(rect.width), h: Math.round(rect.height) });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isOpen]);

  // Consistent meters-per-pixel scale so islands & bridge never stretch
  const minDim = Math.max(240, Math.min(containerSize.w, containerSize.h));
  const baseMetersPerPx = (isCombinedWorld ? 2800 : 2100) / minDim;
  const metersPerPx = baseMetersPerPx / zoom;
  const viewSpanX = containerSize.w * metersPerPx;
  const viewSpanZ = containerSize.h * metersPerPx;

  const worldToScreen = useCallback(
    (wx: number, wz: number) => ({
      x: containerSize.w * 0.5 + (wx - pan.x) / metersPerPx,
      y: containerSize.h * 0.5 + (wz - pan.z) / metersPerPx,
    }),
    [containerSize.w, containerSize.h, pan.x, pan.z, metersPerPx]
  );

  const screenToWorld = useCallback(
    (sx: number, sy: number) => ({
      x: pan.x + (sx - containerSize.w * 0.5) * metersPerPx,
      z: pan.z + (sy - containerSize.h * 0.5) * metersPerPx,
    }),
    [containerSize.w, containerSize.h, pan.x, pan.z, metersPerPx]
  );

  // Render real topographic world surface canvas
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.round(containerSize.w * dpr);
    const targetH = Math.round(containerSize.h * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawWorldSurfaceViewport(
      ctx,
      containerSize.w,
      containerSize.h,
      pan.x,
      pan.z,
      viewSpanX,
      viewSpanZ,
      isCombinedWorld
    );
  }, [isOpen, containerSize, pan, viewSpanX, viewSpanZ, isCombinedWorld]);

  if (!isOpen) return null;

  const clampPan = (nx: number, nz: number) => ({
    x: Math.max(-1450, Math.min(1450, nx)),
    z: Math.max(isCombinedWorld ? -4150 : -1450, Math.min(1400, nz)),
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setHoverWorld(screenToWorld(e.clientX - rect.left, e.clientY - rect.top));

    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    if (Math.hypot(e.clientX - dragRef.current.startX, e.clientY - dragRef.current.startY) > 6) {
      dragRef.current.moved = true;
    }
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    setPan((prev) => clampPan(prev.x - dx * metersPerPx, prev.z - dy * metersPerPx));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const wasDrag = dragRef.current.moved;
    const wasActive = dragRef.current.active;
    dragRef.current.active = false;
    dragRef.current.moved = false;
    if (wasActive && !wasDrag && onTeleportCoords) {
      const rect = e.currentTarget.getBoundingClientRect();
      const target = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
      onTeleportCoords(target.x, target.z);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
    setZoom((z) => Math.max(0.45, Math.min(4.2, z * factor)));
  };

  const playerPt = worldToScreen(playerPos.x, playerPos.z);
  const headingDeg = (Math.atan2(Math.sin(playerYaw), -Math.cos(playerYaw)) * 180) / Math.PI;
  const arenaZ = isCombinedWorld ? SKY_ARENA_COMBINED_Z : SKY_ARENA_KRONOS_Z;

  // Dynamic round scale bar (meters)
  const rawMeters = metersPerPx * 96;
  const scaleMeters =
    rawMeters >= 900 ? 1000 : rawMeters >= 450 ? 500 : rawMeters >= 200 ? 250 : rawMeters >= 90 ? 100 : 50;
  const scaleBarPx = scaleMeters / metersPerPx;

  const regionLabels: Array<{ x: number; z: number; title: string; subtitle?: string; accent: string }> = [
    { x: 0, z: 48, title: 'Остров Кронос', subtitle: 'Лагуна и холмы', accent: '#bbf7d0' },
    { x: 0, z: -158, title: 'Цитадель Гиганто', accent: '#e2e8f0' },
    ...(isCombinedWorld
      ? [
          {
            x: 110,
            z: (HYPER_BRIDGE_START_Z + HYPER_BRIDGE_END_Z) * 0.5,
            title: 'Гипер-Мост',
            subtitle: '1078м',
            accent: '#bae6fd',
          },
          {
            x: -215,
            z: -1395 - 58,
            title: 'Аэро-Колизей',
            subtitle: 'Западный фланг',
            accent: '#6ee7b7',
          },
          {
            x: 225,
            z: -1395 - 58,
            title: 'Гипер-Петля',
            subtitle: 'Восточный фланг',
            accent: '#f9a8d4',
          },
          {
            x: 0,
            z: ARES_COMBINED_OFFSET_Z + 20,
            title: 'Город Арес',
            subtitle: 'Заросшие руины',
            accent: '#fbcfe8',
          },
          {
            x: 0,
            z: ARES_COMBINED_OFFSET_Z - 165,
            title: 'Цитадель Виверн',
            accent: '#fecdd3',
          },
        ]
      : []),
    { x: 0, z: arenaZ - 95, title: 'Небесный Колизей', subtitle: '148м', accent: '#fecdd3' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/38 backdrop-blur-md p-3 sm:p-4">
      <div className="relative w-full max-w-5xl h-[90dvh] max-h-[840px] bg-slate-900/38 backdrop-blur-2xl border border-white/22 rounded-3xl shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_28px_72px_rgba(8,22,44,0.45)] flex flex-col overflow-hidden select-none">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 bg-white/6 border-b border-white/14 gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Compass className="w-5 h-5 text-sky-200 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-white tracking-wide truncate">
                Спутниковая карта · {biomeName}
              </h2>
              <p className="text-[11px] text-sky-100/75 truncate">
                Реальный рельеф островов, берегов, руин и дорог · перетаскивай или нажми для телепорта
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1 bg-white/10 p-1 rounded-xl border border-white/15 text-xs">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(4.2, z * 1.3))}
                className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/8 hover:bg-white/16 text-white cursor-pointer"
                title="Приблизить"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <span className="px-2 font-mono font-semibold text-sky-200 tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.45, z / 1.3))}
                className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/8 hover:bg-white/16 text-white cursor-pointer"
                title="Отдалить"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setPan({ x: playerPos.x, z: playerPos.z });
                setZoom(1.4);
              }}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-sky-300/22 border border-white/15 text-xs font-medium text-sky-100 transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ко мне</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/8 hover:bg-rose-500/25 border border-white/15 hover:border-rose-300/45 flex items-center justify-center text-slate-200 hover:text-white transition-colors cursor-pointer"
              title="Закрыть [M или Esc]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Real Surface Map Viewport */}
        <div
          ref={viewportRef}
          className="relative flex-1 bg-[#0b3a70] overflow-hidden cursor-grab active:cursor-grabbing touch-none"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            dragRef.current.active = false;
          }}
          onPointerLeave={() => {
            setHoverWorld(null);
          }}
          onWheel={handleWheel}
        >
          <canvas ref={canvasRef} className="block w-full h-full" />

          {/* Crisp SVG Landmarks & Live Markers */}
          <svg
            width={containerSize.w}
            height={containerSize.h}
            viewBox={`0 0 ${containerSize.w} ${containerSize.h}`}
            className="pointer-events-none absolute inset-0 block"
          >
            {/* Flank Floating Islands, Coastal Docks & Launch Arc Routes (combined multiplayer world) */}
            {isCombinedWorld && (() => {
              const linkPairs: Array<[number, number, number, number, string]> = [
                [-112, -872, -118, -1180, '#34d399'],
                [112, -872, 115, -1180, '#f472b6'],
                [-112, -1918, -118, -1610, '#34d399'],
                [112, -1918, 115, -1610, '#f472b6'],
                [-118, -1180, -215, -1395, '#34d399'],
                [-215, -1395, -118, -1610, '#34d399'],
                [115, -1180, 225, -1395, '#f472b6'],
                [225, -1395, 115, -1610, '#f472b6'],
                [-215, -1395, 0, arenaZ, '#38bdf8'],
                [225, -1395, 0, arenaZ, '#38bdf8'],
                [0, -1090, -118, -1180, '#34d399'],
                [0, -1090, 115, -1180, '#f472b6'],
                [0, -1700, -118, -1610, '#34d399'],
                [0, -1700, 115, -1610, '#f472b6'],
              ];
              return (
                <g opacity="0.92">
                  {linkPairs.map(([x1, z1, x2, z2, col], idx) => {
                    const a = worldToScreen(x1, z1);
                    const b = worldToScreen(x2, z2);
                    return (
                      <line
                        key={`flank_arc_${idx}`}
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke={col}
                        strokeWidth={zoom >= 1 ? 2.2 : 1.4}
                        strokeDasharray="5 5"
                        opacity="0.72"
                      />
                    );
                  })}
                  {MULTIPLAYER_FLANK_PLATFORMS.map((p) => {
                    const pt = worldToScreen(p.x, p.z);
                    const r = Math.max(p.theme === 'dock' ? 4.2 : 6.5, p.radius / metersPerPx);
                    const fill =
                      p.theme === 'aero'
                        ? 'rgba(16,185,129,0.34)'
                        : p.theme === 'cyber'
                        ? 'rgba(244,63,94,0.34)'
                        : 'rgba(56,189,248,0.38)';
                    const stroke =
                      p.theme === 'aero' ? '#6ee7b7' : p.theme === 'cyber' ? '#f9a8d4' : '#7dd3fc';
                    return (
                      <g key={`plat_${p.id}`} transform={`translate(${pt.x}, ${pt.y})`}>
                        <circle r={r} fill={fill} stroke={stroke} strokeWidth={zoom >= 1.1 ? 2 : 1.3} />
                        {p.theme === 'dock' && (
                          <circle r={Math.max(1.8, r * 0.35)} fill="#fde047" />
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })()}

            {/* Region Title Labels */}
            {regionLabels.map((lbl) => {
              const pt = worldToScreen(lbl.x, lbl.z);
              if (pt.x < -120 || pt.x > containerSize.w + 120 || pt.y < -60 || pt.y > containerSize.h + 60) {
                return null;
              }
              return (
                <g key={lbl.title} transform={`translate(${pt.x}, ${pt.y})`}>
                  <text
                    textAnchor="middle"
                    fill={lbl.accent}
                    fontSize={zoom >= 1.1 ? '13' : '11'}
                    fontWeight="700"
                    style={{ textShadow: '0 1px 4px rgba(0,0,0,0.9), 0 0 8px rgba(0,0,0,0.65)' }}
                  >
                    {lbl.title}
                  </text>
                  {lbl.subtitle && (
                    <text
                      y="13"
                      textAnchor="middle"
                      fill="rgba(255,255,255,0.8)"
                      fontSize="10"
                      fontWeight="500"
                      style={{ textShadow: '0 1px 3px rgba(0,0,0,0.9)' }}
                    >
                      {lbl.subtitle}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Roaming Multiplayer World Boss Marker */}
            {worldBoss && worldBoss.alive && (() => {
              const bPt = worldToScreen(worldBoss.x, worldBoss.z);
              const hpPct = Math.round((worldBoss.hp / Math.max(1, worldBoss.maxHp)) * 100);
              return (
                <g transform={`translate(${bPt.x}, ${bPt.y})`}>
                  <circle r={24} fill="rgba(244,63,94,0.16)" stroke="#fb7185" strokeWidth="1.6" strokeDasharray="4 4" />
                  <circle r={15} fill="rgba(244,63,94,0.34)" stroke="#fef08a" strokeWidth="2.2" />
                  <polygon points="0,-10 9,0 0,10 -9,0" fill="#f43f5e" stroke="#fef08a" strokeWidth="1.8" />
                  <text
                    x={18}
                    y={-2}
                    fill="#fecdd3"
                    fontSize={12.5}
                    fontWeight="800"
                    paintOrder="stroke"
                    stroke="rgba(15,23,42,0.92)"
                    strokeWidth="3.4"
                  >
                    ⚔ {worldBoss.name} ({hpPct}%)
                  </text>
                  <text
                    x={18}
                    y={12}
                    fill="#fde68a"
                    fontSize={10}
                    fontWeight="600"
                    paintOrder="stroke"
                    stroke="rgba(15,23,42,0.92)"
                    strokeWidth="2.8"
                  >
                    Мировой босс · {worldBoss.spotLabel}
                  </text>
                </g>
              );
            })()}

            {/* Entity Markers */}
            {markers.map((mk) => {
              const pt = worldToScreen(mk.x, mk.z);
              if (pt.x < -40 || pt.x > containerSize.w + 40 || pt.y < -40 || pt.y > containerSize.h + 40) {
                return null;
              }
              const showLabel =
                zoom >= 0.95 ||
                mk.kind === 'activity' ||
                mk.kind === 'event' ||
                mk.kind === 'arena' ||
                mk.kind === 'bridge' ||
                mk.kind === 'titan' ||
                mk.kind === 'player';
              return (
                <g key={mk.id} transform={`translate(${pt.x}, ${pt.y})`}>
                  {mk.kind === 'arena' ? (
                    <>
                      <circle r={9} fill="rgba(244,63,94,0.28)" stroke="#fda4af" strokeWidth="2" />
                      <circle r={3} fill="#fff1f2" />
                    </>
                  ) : mk.kind === 'activity' ? (
                    <>
                      <circle r={11} fill={`${mk.color}33`} stroke={mk.color} strokeWidth="1.8" />
                      <polygon
                        points="0,-5.2 5.2,0 0,5.2 -5.2,0"
                        fill={mk.color}
                        stroke="#0f172a"
                        strokeWidth="1.1"
                      />
                    </>
                  ) : mk.kind === 'emerald' || mk.kind === 'titan' ? (
                    <polygon
                      points="0,-6.5 6.5,0 0,6.5 -6.5,0"
                      fill={mk.color}
                      stroke="#0f172a"
                      strokeWidth="1.4"
                    />
                  ) : mk.kind === 'event' ? (
                    <>
                      <circle r={9.5} fill="rgba(253,224,71,0.28)" />
                      <circle r={4.5} fill="#fde047" stroke="#0f172a" strokeWidth="1.2" />
                    </>
                  ) : mk.kind === 'player' ? (
                    <circle r={5.2} fill={mk.color} stroke="#ffffff" strokeWidth="1.8" />
                  ) : (
                    <circle r={4.5} fill={mk.color} stroke="#0f172a" strokeWidth="1.1" />
                  )}
                  {showLabel && (
                    <text
                      x={mk.kind === 'activity' ? 13 : 9}
                      y={3.5}
                      fill={mk.kind === 'activity' ? '#fef9c3' : '#ffffff'}
                      fontSize={mk.kind === 'activity' ? '11' : '10.5'}
                      fontWeight={mk.kind === 'activity' ? '700' : '600'}
                      style={{ textShadow: '0 1px 4px rgba(0,0,0,0.98)' }}
                    >
                      {mk.label}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Player Heading & Pulse */}
            <g transform={`translate(${playerPt.x}, ${playerPt.y}) rotate(${headingDeg})`}>
              <path d="M 0,0 L -14,-28 A 32,32 0 0,1 14,-28 Z" fill="rgba(186,230,253,0.28)" />
              <circle r={15} fill="none" stroke="#e0f2fe" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.85" />
              <polygon points="0,-11 7.5,7.5 0,2.8 -7.5,7.5" fill="#ffffff" stroke="#0284c7" strokeWidth="1.6" />
            </g>
          </svg>

          {/* Top-Left Live Coordinates */}
          <div className="pointer-events-none absolute top-3 left-3 z-10 px-3 py-2 rounded-xl bg-slate-900/32 backdrop-blur-md border border-white/18 text-xs text-white space-y-0.5">
            <div className="font-semibold text-sky-100">
              Вы: X {Math.round(playerPos.x)} · Y {Math.round(playerPos.y)}м · Z {Math.round(playerPos.z)}
            </div>
            {hoverWorld && (
              <div className="font-mono text-[10px] text-white/75">
                Курсор: X {Math.round(hoverWorld.x)} · Z {Math.round(hoverWorld.z)}
              </div>
            )}
          </div>

          {/* Top-Right Scale Bar */}
          <div className="pointer-events-none absolute top-3 right-3 z-10 px-2.5 py-1.5 rounded-xl bg-slate-900/32 backdrop-blur-md border border-white/18 flex flex-col items-center gap-1">
            <span className="text-[10px] font-mono text-white/90 leading-none">
              {scaleMeters >= 1000 ? `${scaleMeters / 1000} км` : `${scaleMeters} м`}
            </span>
            <div
              className="h-[3px] bg-white/90 border-x border-slate-900/70 rounded-full"
              style={{ width: Math.max(28, Math.min(140, scaleBarPx)) }}
            />
          </div>

          {/* Bottom Quick-Teleport Bar */}
          <div
            className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-2 rounded-2xl bg-slate-900/36 backdrop-blur-lg border border-white/20 shadow-xl"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <span className="text-[11px] font-medium text-white/70 px-1.5">Телепорт:</span>
            <button
              type="button"
              onClick={() => onTeleportZone?.('kronos')}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-emerald-400/25 border border-white/12 text-xs font-medium text-emerald-100 transition-colors cursor-pointer"
            >
              Кронос
            </button>
            {isCombinedWorld && (
              <>
                <button
                  type="button"
                  onClick={() => onTeleportZone?.('bridge')}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-sky-400/25 border border-white/12 text-xs font-medium text-sky-100 transition-colors cursor-pointer"
                >
                  Гипер-Мост
                </button>
                <button
                  type="button"
                  onClick={() => onTeleportZone?.('ares_city')}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-pink-400/25 border border-white/12 text-xs font-medium text-pink-100 transition-colors cursor-pointer"
                >
                  Город Арес
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => onTeleportArena?.(false)}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-rose-400/25 border border-white/12 text-xs font-medium text-rose-100 transition-colors cursor-pointer"
            >
              Небесный Колизей
            </button>
            {isCombinedWorld && (
              <button
                type="button"
                onClick={() => {
                  setPan({ x: 0, z: -1380 });
                  setZoom(0.5);
                }}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/12 text-xs font-medium text-white/90 transition-colors cursor-pointer"
              >
                Весь мир
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
