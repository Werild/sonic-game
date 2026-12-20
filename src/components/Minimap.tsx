import { useEffect, useRef, useState } from 'react';
import { Compass, Info, Maximize2, Minimize2, Swords } from 'lucide-react';
import { MinimapMarker, MinimapMarkerKind } from '../game/types';
import { drawWorldSurfaceViewport } from '../game/worldMapRenderer';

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
  { kind: 'portal', label: 'Портал 1-1..1-8', color: '#93c5fd', shape: 'dot' },
  { kind: 'arena', label: 'Небесный Колизей', color: '#fda4af', shape: 'ring' },
  { kind: 'event', label: 'Событие мира', color: '#fde68a', shape: 'star' },
  { kind: 'world_boss', label: 'Мировой босс (награда)', color: '#fb7185', shape: 'diamond' },
  { kind: 'titan', label: 'Колосс (Босс)', color: '#fca5a5', shape: 'diamond' },
  { kind: 'npc', label: 'Тейлз / Сейдж', color: '#fcd34d', shape: 'dot' },
  { kind: 'player', label: 'Другие игроки', color: '#6ee7b7', shape: 'dot' },
];

const TEXT_SHADOW = '[text-shadow:0_1px_2px_rgba(0,0,0,0.65)]';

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
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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

  // Real-scale satellite window: close-up terrain when compact, full archipelago/island overview when expanded
  const viewSpan = expanded ? (isCombinedWorld ? 5200 : 2450) : 640;
  const centerX = expanded && isCombinedWorld ? 0 : playerPos.x;
  const centerZ = expanded && isCombinedWorld ? -1380 : playerPos.z;

  // Draw real baked surface texture synchronized to current center & zoom
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.round(mapPx * dpr);
    const targetH = Math.round(mapPx * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawWorldSurfaceViewport(
      ctx,
      mapPx,
      mapPx,
      centerX,
      centerZ,
      viewSpan,
      viewSpan,
      isCombinedWorld
    );
  }, [mapPx, centerX, centerZ, viewSpan, isCombinedWorld]);

  const toRadarXY = (wx: number, wz: number) => {
    const dx = wx - centerX;
    const dz = wz - centerZ;
    const halfSpan = viewSpan * 0.5;
    const normX = dx / halfSpan;
    const normY = dz / halfSpan;
    const maxNorm = Math.max(Math.abs(normX), Math.abs(normY));
    const clampScale = maxNorm > 0.9 ? 0.9 / maxNorm : 1;
    return {
      x: halfPx + normX * clampScale * halfPx,
      y: halfPx + normY * clampScale * halfPx,
      edgeClamped: maxNorm > 0.9,
    };
  };

  const playerPoint = toRadarXY(playerPos.x, playerPos.z);
  const headingDeg = (Math.atan2(Math.sin(playerYaw), -Math.cos(playerYaw)) * 180) / Math.PI;

  // Scale bar representing a clean round distance in meters
  const scaleMeters = expanded ? (isCombinedWorld ? 1000 : 500) : 150;
  const scaleBarPx = (scaleMeters / viewSpan) * mapPx;

  return (
    <div className="pointer-events-auto flex flex-col items-end gap-1.5 select-none">
      <div className="rounded-2xl bg-slate-900/22 backdrop-blur-md border border-white/15 p-2 shadow-lg">
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-2 mb-1.5 px-0.5">
          <div className="flex items-center gap-1 min-w-0">
            <Compass className="w-3 h-3 text-sky-200/90 shrink-0" />
            <span className={`text-[10px] font-medium text-white/90 truncate max-w-[100px] ${TEXT_SHADOW}`}>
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
                  : 'bg-white/8 text-white/75 hover:text-white hover:bg-white/18 border border-white/10'
              }`}
              title="Обозначения карты"
              aria-label="Обозначения карты"
            >
              <Info className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="w-6 h-6 rounded-lg flex items-center justify-center bg-white/8 border border-white/10 text-white/75 hover:text-white hover:bg-white/18 transition-colors cursor-pointer"
              title="Масштаб карты [M]"
              aria-label="Масштаб карты"
            >
              {expanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            </button>
          </div>
        </div>

        {/* Real Topographic Surface Viewport */}
        <div
          className="relative rounded-xl border border-white/20 overflow-hidden shadow-inner bg-[#0b3a70]"
          style={{ width: mapPx, height: mapPx }}
        >
          <canvas
            ref={canvasRef}
            className="block w-full h-full"
            style={{ width: mapPx, height: mapPx }}
          />

          {/* Subtle glass vignette */}
          <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/15 shadow-[inset_0_0_16px_rgba(2,12,27,0.35)]" />

          {/* Markers Overlay */}
          <svg
            width={mapPx}
            height={mapPx}
            viewBox={`0 0 ${mapPx} ${mapPx}`}
            className="pointer-events-none absolute inset-0 block"
          >
            {markers.map((mk) => {
              const pt = toRadarXY(mk.x, mk.z);
              const opacity = pt.edgeClamped ? 0.65 : 0.98;
              if (mk.kind === 'arena') {
                return (
                  <g key={mk.id} opacity={opacity}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={expanded ? 6.5 : 4.8}
                      fill="rgba(253,164,175,0.28)"
                      stroke="#fda4af"
                      strokeWidth="1.4"
                    />
                    <circle cx={pt.x} cy={pt.y} r={1.8} fill="#fff1f2" />
                  </g>
                );
              }
              if (mk.kind === 'world_boss') {
                const sz = expanded ? 7.5 : 5.8;
                return (
                  <g key={mk.id} opacity={1}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={expanded ? 11.5 : 8.5}
                      fill="rgba(244,63,94,0.28)"
                      stroke="#fb7185"
                      strokeWidth="1.5"
                    />
                    <polygon
                      points={`${pt.x},${pt.y - sz} ${pt.x + sz},${pt.y} ${pt.x},${pt.y + sz} ${pt.x - sz},${pt.y}`}
                      fill="#f43f5e"
                      stroke="#fef08a"
                      strokeWidth="1.3"
                    />
                  </g>
                );
              }
              if (mk.kind === 'emerald' || mk.kind === 'titan') {
                const sz = mk.kind === 'titan' ? 5.2 : 3.8;
                return (
                  <polygon
                    key={mk.id}
                    opacity={opacity}
                    points={`${pt.x},${pt.y - sz} ${pt.x + sz},${pt.y} ${pt.x},${pt.y + sz} ${pt.x - sz},${pt.y}`}
                    fill={mk.color}
                    stroke="rgba(15,23,42,0.85)"
                    strokeWidth="1"
                  />
                );
              }
              if (mk.kind === 'event') {
                return (
                  <g key={mk.id} opacity={opacity}>
                    <circle cx={pt.x} cy={pt.y} r={5.8} fill="rgba(253,230,138,0.28)" />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={3.2}
                      fill="#fde68a"
                      stroke="rgba(15,23,42,0.75)"
                      strokeWidth="0.9"
                    />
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
                    r={4}
                    fill={mk.color}
                    stroke="#ffffff"
                    strokeWidth="1.3"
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
                  stroke="rgba(15,23,42,0.72)"
                  strokeWidth="0.8"
                />
              );
            })}

            {/* Player View Cone + Facing Arrow */}
            <g transform={`translate(${playerPoint.x}, ${playerPoint.y}) rotate(${headingDeg})`}>
              <path d="M 0,0 L -9,-19 A 21,21 0 0,1 9,-19 Z" fill="rgba(224,242,254,0.26)" />
              <polygon
                points="0,-7.5 5,4.5 0,2 -5,4.5"
                fill="#ffffff"
                stroke="#0284c7"
                strokeWidth="1.1"
              />
            </g>
          </svg>

          {/* Cardinals */}
          <span className={`pointer-events-none absolute top-0.5 left-1/2 -translate-x-1/2 text-[9px] font-semibold text-white/90 ${TEXT_SHADOW}`}>
            С
          </span>
          <span className={`pointer-events-none absolute bottom-0.5 left-1/2 -translate-x-1/2 text-[9px] font-medium text-white/70 ${TEXT_SHADOW}`}>
            Ю
          </span>
          <span className={`pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2 text-[9px] font-medium text-white/70 ${TEXT_SHADOW}`}>
            З
          </span>
          <span className={`pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[9px] font-medium text-white/70 ${TEXT_SHADOW}`}>
            В
          </span>

          {/* Scale Bar & Elevation */}
          <div className="pointer-events-none absolute bottom-1 left-1.5 flex flex-col items-start gap-0.5">
            <span className={`text-[8px] font-mono text-white/85 leading-none ${TEXT_SHADOW}`}>
              {scaleMeters >= 1000 ? `${scaleMeters / 1000}км` : `${scaleMeters}м`}
            </span>
            <div
              className="h-[2px] bg-white/85 border-x border-slate-900/70 rounded-full"
              style={{ width: Math.max(18, Math.min(54, scaleBarPx)) }}
            />
          </div>
          <span className={`pointer-events-none absolute bottom-0.5 right-1.5 text-[9px] font-mono text-white/85 tabular-nums ${TEXT_SHADOW}`}>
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
                  ? 'bg-rose-300/24 border-rose-200/45 text-rose-100'
                  : 'bg-white/10 hover:bg-rose-300/20 border-white/12 hover:border-rose-200/40 text-white/90'
              } ${TEXT_SHADOW}`}
              title="Телепорт на парящую арену высоко над миром"
            >
              <Swords className="w-3 h-3 shrink-0" />
              <span>{inSkyArena ? 'На Арене' : 'Арена'}</span>
            </button>
          )}
          <span className={`text-[9px] text-white/65 font-medium px-1 whitespace-nowrap ${TEXT_SHADOW}`}>
            [M]
          </span>
        </div>
      </div>

      {/* Collapsible Legend */}
      {showLegend && (
        <div className="w-48 rounded-2xl bg-slate-950/45 backdrop-blur-lg border border-white/15 p-2.5 space-y-1.5">
          <div className={`text-[10px] font-semibold text-sky-100/95 border-b border-white/12 pb-1 ${TEXT_SHADOW}`}>
            Обозначения карты
          </div>
          <div className="space-y-1">
            {LEGEND_ITEMS.map((item) => (
              <div key={item.kind} className={`flex items-center gap-2 text-[10px] text-white/85 ${TEXT_SHADOW}`}>
                <span className="w-3.5 flex items-center justify-center shrink-0">
                  {item.shape === 'arrow' ? (
                    <span className="w-0 h-0 border-l-[4px] border-r-[4px] border-b-[7px] border-l-transparent border-r-transparent border-b-sky-100" />
                  ) : item.shape === 'diamond' ? (
                    <span className="w-2.5 h-2.5 rotate-45 inline-block opacity-95" style={{ backgroundColor: item.color }} />
                  ) : item.shape === 'ring' ? (
                    <span className="w-3 h-3 rounded-full border-2 inline-block opacity-95" style={{ borderColor: item.color }} />
                  ) : (
                    <span className="w-2.5 h-2.5 rounded-full inline-block opacity-95" style={{ backgroundColor: item.color }} />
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
