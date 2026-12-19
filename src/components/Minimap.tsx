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

const LEGEND_ITEMS: Array<{
  kind: MinimapMarkerKind | 'self';
  label: string;
  color: string;
  shape: 'arrow' | 'diamond' | 'ring' | 'dot' | 'star';
}> = [
  { kind: 'self', label: 'Вы (курс)', color: '#7dd3fc', shape: 'arrow' },
  { kind: 'emerald', label: 'Изумруд Хаоса', color: '#6ee7b7', shape: 'diamond' },
  { kind: 'portal', label: 'Портал 1-1..1-6', color: '#93c5fd', shape: 'dot' },
  { kind: 'arena', label: 'Небесный Колизей', color: '#fda4af', shape: 'ring' },
  { kind: 'event', label: 'Событие мира', color: '#fde68a', shape: 'star' },
  { kind: 'titan', label: 'Колосс (Босс)', color: '#fca5a5', shape: 'diamond' },
  { kind: 'npc', label: 'Тейлз / Сейдж', color: '#fcd34d', shape: 'dot' },
  { kind: 'player', label: 'Другие игроки', color: '#6ee7b7', shape: 'dot' },
];

const TEXT_SHADOW = '[text-shadow:0_1px_2px_rgba(0,0,0,0.45)]';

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

  const mapPx = expanded ? 220 : 128;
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
      <div className="rounded-2xl bg-slate-900/20 backdrop-blur-md border border-white/15 p-2">
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-2 mb-1.5 px-0.5">
          <div className="flex items-center gap-1 min-w-0">
            <Compass className="w-3 h-3 text-sky-200/85 shrink-0" />
            <span className={`text-[10px] font-medium text-white/85 truncate max-w-[96px] ${TEXT_SHADOW}`}>
              {biomeName}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setShowLegend((v) => !v)}
              className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                showLegend
                  ? 'bg-sky-200/25 text-sky-100 border border-sky-200/35'
                  : 'bg-white/8 text-white/70 hover:text-white hover:bg-white/16 border border-white/10'
              }`}
              title="Обозначения карты"
              aria-label="Обозначения карты"
            >
              <Info className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="w-6 h-6 rounded-lg flex items-center justify-center bg-white/8 border border-white/10 text-white/70 hover:text-white hover:bg-white/16 transition-colors cursor-pointer"
              title="Масштаб карты [M]"
              aria-label="Масштаб карты"
            >
              {expanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            </button>
          </div>
        </div>

        {/* Radar Surface */}
        <div
          className="relative rounded-xl bg-sky-950/18 border border-white/12 overflow-hidden"
          style={{ width: mapPx, height: mapPx }}
        >
          <svg width={mapPx} height={mapPx} viewBox={`0 0 ${mapPx} ${mapPx}`} className="block">
            {/* Soft Radar Rings & Crosshair */}
            <circle cx={halfPx} cy={halfPx} r={halfPx * 0.45} fill="none" stroke="rgba(224,242,254,0.14)" strokeWidth="1" />
            <circle cx={halfPx} cy={halfPx} r={halfPx * 0.88} fill="none" stroke="rgba(224,242,254,0.2)" strokeWidth="1" />
            <line x1={halfPx} y1={6} x2={halfPx} y2={mapPx - 6} stroke="rgba(224,242,254,0.1)" strokeWidth="1" />
            <line x1={6} y1={halfPx} x2={mapPx - 6} y2={halfPx} stroke="rgba(224,242,254,0.1)" strokeWidth="1" />

            {/* Combined World Landmarks: Kronos, Hyper-Bridge, Ares City */}
            {isCombinedWorld && expanded && (
              <>
                <circle
                  cx={kronosCenter.x}
                  cy={kronosCenter.y}
                  r={Math.max(12, (360 / radarRadius) * halfPx)}
                  fill="rgba(110, 231, 183, 0.14)"
                  stroke="rgba(167, 243, 208, 0.4)"
                  strokeWidth="1"
                />
                <line
                  x1={bridgeStart.x}
                  y1={bridgeStart.y}
                  x2={bridgeEnd.x}
                  y2={bridgeEnd.y}
                  stroke="rgba(186, 230, 253, 0.55)"
                  strokeWidth="2.5"
                  strokeDasharray="4 3"
                />
                <rect
                  x={aresCenter.x - 16}
                  y={aresCenter.y - 16}
                  width={32}
                  height={32}
                  rx={6}
                  fill="rgba(249, 168, 212, 0.14)"
                  stroke="rgba(251, 207, 232, 0.42)"
                  strokeWidth="1"
                />
              </>
            )}

            {/* Markers */}
            {markers.map((mk) => {
              const pt = toRadarXY(mk.x, mk.z);
              const opacity = pt.edgeClamped ? 0.6 : 0.95;
              if (mk.kind === 'arena') {
                return (
                  <g key={mk.id} opacity={opacity}>
                    <circle cx={pt.x} cy={pt.y} r={expanded ? 6.5 : 4.8} fill="rgba(253,164,175,0.22)" stroke="#fda4af" strokeWidth="1.4" />
                    <circle cx={pt.x} cy={pt.y} r={1.7} fill="#fff1f2" />
                  </g>
                );
              }
              if (mk.kind === 'emerald' || mk.kind === 'titan') {
                const sz = mk.kind === 'titan' ? 4.6 : 3.5;
                return (
                  <polygon
                    key={mk.id}
                    opacity={opacity}
                    points={`${pt.x},${pt.y - sz} ${pt.x + sz},${pt.y} ${pt.x},${pt.y + sz} ${pt.x - sz},${pt.y}`}
                    fill={mk.color}
                    stroke="rgba(15,23,42,0.55)"
                    strokeWidth="0.8"
                  />
                );
              }
              if (mk.kind === 'event') {
                return (
                  <g key={mk.id} opacity={opacity}>
                    <circle cx={pt.x} cy={pt.y} r={5.5} fill="rgba(253,230,138,0.24)" />
                    <circle cx={pt.x} cy={pt.y} r={3} fill="#fde68a" stroke="rgba(15,23,42,0.45)" strokeWidth="0.8" />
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
                    r={3.6}
                    fill={mk.color}
                    stroke="rgba(255,255,255,0.9)"
                    strokeWidth="1"
                  />
                );
              }
              return (
                <circle
                  key={mk.id}
                  opacity={opacity}
                  cx={pt.x}
                  cy={pt.y}
                  r={mk.kind === 'bridge' ? 3.3 : 2.6}
                  fill={mk.color}
                  stroke="rgba(15,23,42,0.45)"
                  strokeWidth="0.6"
                />
              );
            })}

            {/* Player Facing Arrow */}
            <g transform={`translate(${playerPoint.x}, ${playerPoint.y}) rotate(${headingDeg})`}>
              <polygon points="0,-7 4.6,4.2 0,1.8 -4.6,4.2" fill="#e0f2fe" stroke="rgba(14,165,233,0.65)" strokeWidth="0.9" />
            </g>
          </svg>

          {/* Cardinals */}
          <span className={`absolute top-0.5 left-1/2 -translate-x-1/2 text-[9px] font-medium text-sky-100/85 ${TEXT_SHADOW}`}>С</span>
          <span className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 text-[9px] font-medium text-white/55 ${TEXT_SHADOW}`}>Ю</span>
          <span className={`absolute left-1.5 top-1/2 -translate-y-1/2 text-[9px] font-medium text-white/55 ${TEXT_SHADOW}`}>З</span>
          <span className={`absolute right-1.5 top-1/2 -translate-y-1/2 text-[9px] font-medium text-white/55 ${TEXT_SHADOW}`}>В</span>

          <span className={`absolute bottom-0.5 right-1.5 text-[9px] font-mono text-white/65 tabular-nums ${TEXT_SHADOW}`}>
            {Math.round(playerPos.y)}м
          </span>
        </div>

        {/* Footer Quick-Jump to Sky Arena & Scale Tag */}
        <div className="mt-1.5 flex items-center justify-between gap-1.5">
          {onTeleportArena && (
            <button
              type="button"
              onClick={onTeleportArena}
              className={`flex-1 min-h-[26px] flex items-center justify-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                inSkyArena
                  ? 'bg-rose-300/22 border-rose-200/40 text-rose-100'
                  : 'bg-white/8 hover:bg-rose-300/18 border-white/10 hover:border-rose-200/35 text-white/85'
              } ${TEXT_SHADOW}`}
              title="Телепорт на парящую арену высоко над миром"
            >
              <Swords className="w-3 h-3 shrink-0" />
              <span>{inSkyArena ? 'На Арене' : 'Арена'}</span>
            </button>
          )}
          <span className={`text-[9px] text-white/55 font-medium px-1 whitespace-nowrap ${TEXT_SHADOW}`}>
            [M]
          </span>
        </div>
      </div>

      {/* Collapsible Legend */}
      {showLegend && (
        <div className="w-48 rounded-2xl bg-slate-950/38 backdrop-blur-lg border border-white/15 p-2.5 space-y-1.5">
          <div className={`text-[10px] font-semibold text-sky-100/90 border-b border-white/12 pb-1 ${TEXT_SHADOW}`}>
            Обозначения карты
          </div>
          <div className="space-y-1">
            {LEGEND_ITEMS.map((item) => (
              <div key={item.kind} className={`flex items-center gap-2 text-[10px] text-white/82 ${TEXT_SHADOW}`}>
                <span className="w-3.5 flex items-center justify-center shrink-0">
                  {item.shape === 'arrow' ? (
                    <span className="w-0 h-0 border-l-[4px] border-r-[4px] border-b-[7px] border-l-transparent border-r-transparent border-b-sky-200" />
                  ) : item.shape === 'diamond' ? (
                    <span className="w-2.5 h-2.5 rotate-45 inline-block opacity-90" style={{ backgroundColor: item.color }} />
                  ) : item.shape === 'ring' ? (
                    <span className="w-3 h-3 rounded-full border-2 inline-block opacity-90" style={{ borderColor: item.color }} />
                  ) : (
                    <span className="w-2.5 h-2.5 rounded-full inline-block opacity-90" style={{ backgroundColor: item.color }} />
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
