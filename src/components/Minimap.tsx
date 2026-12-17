import { useEffect, useState } from 'react';
import { Compass, Info, Maximize2, Minimize2, Swords } from 'lucide-react';
import { MinimapMarker, MinimapMarkerKind } from '../game/types';

interface MinimapProps {
  playerPos: { x: number; y: number; z: number };
  playerYaw: number;
  biomeName: string;
  markers: MinimapMarker[];
  isCombinedWorld: boolean;
  inSkyArena: boolean;
  onTeleportArena?: () => void;
}

const LEGEND_ITEMS: Array<{ kind: MinimapMarkerKind | 'self'; label: string; color: string; shape: 'arrow' | 'diamond' | 'ring' | 'dot' | 'star' }> = [
  { kind: 'self', label: 'Вы (курс)', color: '#22d3ee', shape: 'arrow' },
  { kind: 'emerald', label: 'Изумруд Хаоса', color: '#10ff68', shape: 'diamond' },
  { kind: 'portal', label: 'Портал 1-1..1-6', color: '#38bdf8', shape: 'dot' },
  { kind: 'arena', label: 'Небесный Колизей', color: '#f43f5e', shape: 'ring' },
  { kind: 'event', label: 'Событие мира', color: '#facc15', shape: 'star' },
  { kind: 'titan', label: 'Колосс (Босс)', color: '#ef4444', shape: 'diamond' },
  { kind: 'npc', label: 'Тейлз / Сейдж', color: '#fbbf24', shape: 'dot' },
  { kind: 'player', label: 'Другие игроки', color: '#34d399', shape: 'dot' },
];

export function Minimap({
  playerPos,
  playerYaw,
  biomeName,
  markers,
  isCombinedWorld,
  inSkyArena,
  onTeleportArena,
}: MinimapProps) {
  const [expanded, setExpanded] = useState(false);
  const [showLegend, setShowLegend] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'KeyM') {
        setExpanded((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const mapPx = expanded ? 228 : 136;
  const halfPx = mapPx / 2;
  const radarRadius = expanded ? (isCombinedWorld ? 1650 : 420) : 260;

  // In expanded combined-world view, center vertically between Kronos and Ares so the entire bridge & islands fit nicely
  const centerX = expanded && isCombinedWorld ? 0 : playerPos.x;
  const centerZ = expanded && isCombinedWorld ? -1375 : playerPos.z;

  const toRadarXY = (wx: number, wz: number) => {
    const dx = wx - centerX;
    const dz = wz - centerZ;
    const normX = dx / radarRadius;
    const normY = dz / radarRadius;
    const dist = Math.hypot(normX, normY);
    const clamped = dist > 0.92 ? 0.92 / dist : 1;
    return {
      x: halfPx + normX * clamped * (halfPx - 8),
      y: halfPx + normY * clamped * (halfPx - 8),
      edgeClamped: dist > 0.92,
    };
  };

  const playerPoint = toRadarXY(playerPos.x, playerPos.z);
  const headingDeg = (Math.atan2(Math.sin(playerYaw), -Math.cos(playerYaw)) * 180) / Math.PI;

  const bridgeStart = toRadarXY(0, -550);
  const bridgeEnd = toRadarXY(0, -2240);
  const kronosCenter = toRadarXY(0, 0);
  const aresCenter = toRadarXY(0, -2750);

  return (
    <div className="pointer-events-auto flex flex-col items-end gap-1.5 select-none">
      <div className="rounded-xl bg-[#070b18]/92 border border-cyan-400/35 p-2 shadow-xl">
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-2 mb-1.5 px-0.5">
          <div className="flex items-center gap-1 min-w-0">
            <Compass className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span className="text-[10px] sm:text-[11px] font-bold text-cyan-100 truncate max-w-[105px]">
              {biomeName}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setShowLegend((v) => !v)}
              className={`w-6 h-6 rounded flex items-center justify-center border text-[10px] transition-colors cursor-pointer ${
                showLegend
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                  : 'bg-slate-900 border-white/15 text-slate-300 hover:text-white'
              }`}
              title="Обозначения карты"
            >
              <Info className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="w-6 h-6 rounded flex items-center justify-center bg-slate-900 border border-white/15 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Масштаб карты [M]"
            >
              {expanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            </button>
          </div>
        </div>

        {/* Radar Surface */}
        <div
          className="relative rounded-lg bg-[#040812] border border-cyan-500/25 overflow-hidden"
          style={{ width: mapPx, height: mapPx }}
        >
          <svg width={mapPx} height={mapPx} viewBox={`0 0 ${mapPx} ${mapPx}`} className="block">
            {/* Radar Rings & Crosshair */}
            <circle cx={halfPx} cy={halfPx} r={halfPx * 0.45} fill="none" stroke="rgba(56,189,248,0.12)" strokeWidth="1" />
            <circle cx={halfPx} cy={halfPx} r={halfPx * 0.88} fill="none" stroke="rgba(56,189,248,0.16)" strokeWidth="1" />
            <line x1={halfPx} y1={4} x2={halfPx} y2={mapPx - 4} stroke="rgba(56,189,248,0.1)" strokeWidth="1" />
            <line x1={4} y1={halfPx} x2={mapPx - 4} y2={halfPx} stroke="rgba(56,189,248,0.1)" strokeWidth="1" />

            {/* Combined World Landmarks: Kronos, Hyper-Bridge, Ares City */}
            {isCombinedWorld && expanded && (
              <>
                <circle
                  cx={kronosCenter.x}
                  cy={kronosCenter.y}
                  r={Math.max(12, (360 / radarRadius) * halfPx)}
                  fill="rgba(16, 185, 129, 0.12)"
                  stroke="rgba(52, 211, 153, 0.35)"
                  strokeWidth="1"
                />
                <line
                  x1={bridgeStart.x}
                  y1={bridgeStart.y}
                  x2={bridgeEnd.x}
                  y2={bridgeEnd.y}
                  stroke="rgba(34, 232, 255, 0.45)"
                  strokeWidth="3"
                  strokeDasharray="4 2"
                />
                <rect
                  x={aresCenter.x - 16}
                  y={aresCenter.y - 16}
                  width={32}
                  height={32}
                  rx={4}
                  fill="rgba(236, 72, 153, 0.12)"
                  stroke="rgba(244, 114, 182, 0.4)"
                  strokeWidth="1"
                />
              </>
            )}

            {/* Markers */}
            {markers.map((mk) => {
              const pt = toRadarXY(mk.x, mk.z);
              const opacity = pt.edgeClamped ? 0.65 : 1;
              if (mk.kind === 'arena') {
                return (
                  <g key={mk.id} opacity={opacity}>
                    <circle cx={pt.x} cy={pt.y} r={expanded ? 6.5 : 5} fill="rgba(244,63,94,0.22)" stroke="#f43f5e" strokeWidth="1.6" />
                    <circle cx={pt.x} cy={pt.y} r={1.8} fill="#fda4af" />
                  </g>
                );
              }
              if (mk.kind === 'emerald' || mk.kind === 'titan') {
                const sz = mk.kind === 'titan' ? 4.8 : 3.6;
                return (
                  <polygon
                    key={mk.id}
                    opacity={opacity}
                    points={`${pt.x},${pt.y - sz} ${pt.x + sz},${pt.y} ${pt.x},${pt.y + sz} ${pt.x - sz},${pt.y}`}
                    fill={mk.color}
                    stroke="#020617"
                    strokeWidth="0.9"
                  />
                );
              }
              if (mk.kind === 'event') {
                return (
                  <g key={mk.id} opacity={opacity}>
                    <circle cx={pt.x} cy={pt.y} r={6} fill="rgba(250,204,21,0.22)" />
                    <circle cx={pt.x} cy={pt.y} r={3.2} fill="#facc15" stroke="#020617" strokeWidth="0.9" />
                  </g>
                );
              }
              if (mk.kind === 'player') {
                return (
                  <circle
                    key={mk.id}
                    opacity={opacity}
                    cx={pt.x}
                    cy={pt.y}
                    r={3.8}
                    fill={mk.color}
                    stroke="#ffffff"
                    strokeWidth="1.1"
                  />
                );
              }
              return (
                <circle
                  key={mk.id}
                  opacity={opacity}
                  cx={pt.x}
                  cy={pt.y}
                  r={mk.kind === 'bridge' ? 3.5 : 2.8}
                  fill={mk.color}
                  stroke="#020617"
                  strokeWidth="0.7"
                />
              );
            })}

            {/* Player Facing Arrow */}
            <g transform={`translate(${playerPoint.x}, ${playerPoint.y}) rotate(${headingDeg})`}>
              <polygon points="0,-7.5 5,4.5 0,2 -5,4.5" fill="#22d3ee" stroke="#ffffff" strokeWidth="1" />
            </g>
          </svg>

          {/* Cardinals */}
          <span className="absolute top-0.5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-cyan-300/75">С</span>
          <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-slate-400/70">Ю</span>
          <span className="absolute left-1 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-400/70">З</span>
          <span className="absolute right-1 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-400/70">В</span>

          <span className="absolute bottom-0.5 right-1 text-[9px] font-mono text-slate-400 tabular-nums">
            Y:{Math.round(playerPos.y)}м
          </span>
        </div>

        {/* Footer Quick-Jump to Sky Arena & Scale Tag */}
        <div className="mt-1.5 flex items-center justify-between gap-1.5">
          {onTeleportArena && (
            <button
              type="button"
              onClick={onTeleportArena}
              className={`flex-1 min-h-[26px] flex items-center justify-center gap-1 px-2 py-0.5 rounded border text-[10px] font-bold transition-colors cursor-pointer ${
                inSkyArena
                  ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                  : 'bg-slate-900 hover:bg-rose-500/20 border-white/15 hover:border-rose-400/60 text-rose-200'
              }`}
              title="Телепорт на парящую арену высоко над миром"
            >
              <Swords className="w-3 h-3 shrink-0" />
              <span className="truncate">{inSkyArena ? 'На Арене' : 'Арена'}</span>
            </button>
          )}
          <span className="text-[9px] text-slate-400 font-semibold px-1 whitespace-nowrap">
            [M]
          </span>
        </div>
      </div>

      {/* Collapsible Legend */}
      {showLegend && (
        <div className="w-48 rounded-xl bg-[#070b18]/95 border border-cyan-400/35 p-2.5 shadow-xl space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 border-b border-white/10 pb-1">
            Обозначения карты
          </div>
          <div className="space-y-1">
            {LEGEND_ITEMS.map((item) => (
              <div key={item.kind} className="flex items-center gap-2 text-[10px] text-slate-200">
                <span className="w-3.5 flex items-center justify-center shrink-0">
                  {item.shape === 'arrow' ? (
                    <span className="w-0 h-0 border-l-[4px] border-r-[4px] border-b-[7px] border-l-transparent border-r-transparent border-b-cyan-400" />
                  ) : item.shape === 'diamond' ? (
                    <span className="w-2.5 h-2.5 rotate-45 inline-block" style={{ backgroundColor: item.color }} />
                  ) : item.shape === 'ring' ? (
                    <span className="w-3 h-3 rounded-full border-2 inline-block" style={{ borderColor: item.color }} />
                  ) : (
                    <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: item.color }} />
                  )}
                </span>
                <span className="truncate">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
