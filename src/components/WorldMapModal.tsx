import { useEffect, useState } from 'react';
import { X, Compass, ZoomIn, ZoomOut } from 'lucide-react';
import { MinimapMarker } from '../game/types';

interface WorldMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  playerPos: { x: number; y: number; z: number };
  playerYaw: number;
  biomeName: string;
  markers: MinimapMarker[];
  isCombinedWorld: boolean;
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
  onTeleportZone,
  onTeleportArena,
  onTeleportCoords,
}: WorldMapModalProps) {
  const [zoom, setZoom] = useState<number>(1.0);
  const [pan, setPan] = useState<{ x: number; z: number }>({ x: 0, z: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    if (!isOpen) return;
    setPan({ x: playerPos.x, z: playerPos.z });
    setZoom(1.0);
  }, [isOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'KeyM' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const mapSize = 640;
  const halfSize = mapSize / 2;
  const worldSpan = 1800 / zoom;

  const worldToMap = (wx: number, wz: number) => {
    const dx = wx - pan.x;
    const dz = wz - pan.z;
    const nx = dx / worldSpan;
    const nz = dz / worldSpan;
    return {
      x: halfSize + nx * mapSize,
      y: halfSize + nz * mapSize,
    };
  };

  const mapToWorld = (mx: number, my: number) => {
    const nx = (mx - halfSize) / mapSize;
    const nz = (my - halfSize) / mapSize;
    return {
      x: pan.x + nx * worldSpan,
      z: pan.z + nz * worldSpan,
    };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    setDragStart({ x: e.clientX, y: e.clientY });
    const scale = worldSpan / mapSize;
    setPan((prev) => ({
      x: prev.x - dx * scale,
      z: prev.z - dy * scale,
    }));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const playerPt = worldToMap(playerPos.x, playerPos.z);
  const headingDeg = (Math.atan2(Math.sin(playerYaw), -Math.cos(playerYaw)) * 180) / Math.PI;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-4xl h-[90dvh] max-h-[820px] bg-slate-900 border border-cyan-400/45 rounded-2xl shadow-2xl flex flex-col overflow-hidden select-none">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#070b18] border-b border-white/12">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-cyan-300" />
            <div>
              <h2 className="font-display text-base font-bold text-white tracking-wide">
                Карта мира · {biomeName}
              </h2>
              <p className="text-[11px] text-slate-400">
                Полный обзор открытого мира острова Кронос, Гипер-Моста, Города Арес и Небесного Колизея
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1 bg-slate-950/90 p-1 rounded-lg border border-white/10 text-xs">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, z + 0.35))}
                className="w-8 h-8 rounded flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
                title="Приблизить"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <span className="px-2 font-mono font-bold text-cyan-300 tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.4, z - 0.35))}
                className="w-8 h-8 rounded flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
                title="Отдалить"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPan({ x: playerPos.x, z: playerPos.z })}
              className="px-3 py-2 rounded-xl bg-slate-950 hover:bg-cyan-500/20 border border-white/15 text-xs font-semibold text-cyan-200 transition-colors cursor-pointer"
            >
              Центр на игроке
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-950 hover:bg-rose-950/70 border border-white/15 hover:border-rose-400/50 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Закрыть [M или Esc]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Map Canvas Body */}
        <div
          className="relative flex-1 bg-[#040812] overflow-hidden cursor-grab active:cursor-grabbing"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = e.clientX - rect.left - rect.width / 2 + halfSize;
            const clickY = e.clientY - rect.top - rect.height / 2 + halfSize;
            const worldCoords = mapToWorld(clickX, clickY);
            onTeleportCoords?.(worldCoords.x, worldCoords.z);
          }}
        >
          <svg width="100%" height="100%" viewBox={`0 0 ${mapSize} ${mapSize}`} className="absolute inset-0 w-full h-full">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(34, 211, 238, 0.05)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />

            {(() => {
              const kronosCenter = worldToMap(0, 0);
              const bridgeStart = worldToMap(0, -550);
              const bridgeEnd = worldToMap(0, -2240);
              const aresCenter = worldToMap(0, -2750);
              const arenaCenter = worldToMap(0, -1395);
              const loop1Pt = worldToMap(-45, -95);
              const loop2Pt = worldToMap(45, -280);

              return (
                <>
                  <circle
                    cx={kronosCenter.x}
                    cy={kronosCenter.y}
                    r={Math.max(40, (360 / worldSpan) * mapSize)}
                    fill="rgba(16, 185, 129, 0.1)"
                    stroke="rgba(52, 211, 153, 0.35)"
                    strokeWidth="1.5"
                  />
                  <text
                    x={kronosCenter.x}
                    y={kronosCenter.y - 12}
                    fill="#34d399"
                    fontSize="11"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    Остров Кронос
                  </text>

                  <line
                    x1={bridgeStart.x}
                    y1={bridgeStart.y}
                    x2={bridgeEnd.x}
                    y2={bridgeEnd.y}
                    stroke="rgba(34, 232, 255, 0.55)"
                    strokeWidth="5"
                    strokeDasharray="6 3"
                  />
                  <text
                    x={(bridgeStart.x + bridgeEnd.x) / 2 + 18}
                    y={(bridgeStart.y + bridgeEnd.y) / 2}
                    fill="#22d3ee"
                    fontSize="10"
                    fontWeight="bold"
                  >
                    Гипер-Мост
                  </text>

                  <rect
                    x={aresCenter.x - 55}
                    y={aresCenter.y - 55}
                    width={110}
                    height={110}
                    rx={8}
                    fill="rgba(236, 72, 153, 0.1)"
                    stroke="rgba(244, 114, 182, 0.4)"
                    strokeWidth="1.5"
                  />
                  <text
                    x={aresCenter.x}
                    y={aresCenter.y - 15}
                    fill="#f472b6"
                    fontSize="11"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    Город Арес (4K)
                  </text>

                  <circle
                    cx={arenaCenter.x}
                    cy={arenaCenter.y}
                    r={Math.max(22, (36 / worldSpan) * mapSize)}
                    fill="rgba(244, 63, 94, 0.16)"
                    stroke="#f43f5e"
                    strokeWidth="2"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={arenaCenter.x}
                    y={arenaCenter.y - 28}
                    fill="#fda4af"
                    fontSize="10"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    Небесный Колизей (148м)
                  </text>

                  {[loop1Pt, loop2Pt].forEach((pt, idx) => (
                    <g key={`loop_${idx}`}>
                      <circle cx={pt.x} cy={pt.y} r={16} fill="none" stroke="#fbbf24" strokeWidth="2.5" />
                      <circle cx={pt.x} cy={pt.y} r={6} fill="rgba(251, 191, 36, 0.3)" />
                      <text x={pt.x} y={pt.y - 20} fill="#fde047" fontSize="9" fontWeight="bold" textAnchor="middle">
                        Петля Мёртвой Петли #{idx + 1}
                      </text>
                    </g>
                  ))}
                </>
              );
            })()}

            {markers.map((mk) => {
              const pt = worldToMap(mk.x, mk.z);
              if (pt.x < -40 || pt.x > mapSize + 40 || pt.y < -40 || pt.y > mapSize + 40) return null;

              return (
                <g key={mk.id} transform={`translate(${pt.x}, ${pt.y})`}>
                  {mk.kind === 'arena' ? (
                    <>
                      <circle r={10} fill="rgba(244,63,94,0.25)" stroke="#f43f5e" strokeWidth="2" />
                      <circle r={3} fill="#fda4af" />
                    </>
                  ) : mk.kind === 'emerald' || mk.kind === 'titan' ? (
                    <polygon
                      points="0,-6 6,0 0,6 -6,0"
                      fill={mk.color}
                      stroke="#020617"
                      strokeWidth="1.2"
                    />
                  ) : mk.kind === 'event' ? (
                    <>
                      <circle r={9} fill="rgba(250,204,21,0.25)" />
                      <circle r={4.5} fill="#facc15" stroke="#020617" strokeWidth="1" />
                    </>
                  ) : (
                    <circle r={4.5} fill={mk.color} stroke="#020617" strokeWidth="1" />
                  )}
                  <text x={10} y={3} fill="#ffffff" fontSize="10" fontWeight="600" filter="drop-shadow(0px 1px 2px rgba(0,0,0,0.9))">
                    {mk.label}
                  </text>
                </g>
              );
            })}

            <g transform={`translate(${playerPt.x}, ${playerPt.y}) rotate(${headingDeg})`}>
              <polygon points="0,-12 8,8 0,3 -8,8" fill="#22d3ee" stroke="#ffffff" strokeWidth="1.5" />
              <circle r={18} fill="none" stroke="#22d3ee" strokeWidth="1" strokeDasharray="3 3" className="animate-pulse" />
            </g>
          </svg>

          <div className="absolute top-4 left-4 z-10 flex flex-col gap-2 pointer-events-none">
            <div className="px-3 py-2 rounded-xl bg-slate-900/90 border border-white/15 text-xs text-slate-200 shadow-lg space-y-1">
              <div className="font-bold text-cyan-300">Координаты в мире</div>
              <div className="font-mono text-white">
                X: {Math.round(playerPos.x)} · Y: {Math.round(playerPos.y)}м · Z: {Math.round(playerPos.z)}
              </div>
              <div className="text-[10px] text-slate-400">Нажми на любое место на карте для телепортации</div>
            </div>
          </div>

          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex flex-wrap items-center justify-center gap-2 p-2 rounded-xl bg-slate-900/92 border border-white/15 shadow-xl pointer-events-auto">
            <span className="text-xs font-bold text-slate-300 px-2">Телепорт:</span>
            <button
              type="button"
              onClick={() => onTeleportZone?.('kronos')}
              className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-emerald-500/20 border border-white/12 text-xs font-semibold text-emerald-200 transition-colors cursor-pointer"
            >
              Кронос
            </button>
            <button
              type="button"
              onClick={() => onTeleportZone?.('bridge')}
              className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-cyan-500/20 border border-white/12 text-xs font-semibold text-cyan-200 transition-colors cursor-pointer"
            >
              Гипер-Мост
            </button>
            <button
              type="button"
              onClick={() => onTeleportZone?.('ares_city')}
              className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-pink-500/20 border border-white/12 text-xs font-semibold text-pink-200 transition-colors cursor-pointer"
            >
              Город Арес
            </button>
            <button
              type="button"
              onClick={() => onTeleportArena?.(false)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-rose-500/20 border border-white/12 text-xs font-semibold text-rose-200 transition-colors cursor-pointer"
            >
              Небесный Колизей
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
