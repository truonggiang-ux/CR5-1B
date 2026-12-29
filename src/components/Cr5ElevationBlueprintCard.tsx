import React, { useMemo, useRef, useState } from 'react';
import {
  type ElevationFilterGroup,
  type ElevationFloorSpec,
  type ElevationViewMode,
} from '../utils/cr5WbsAndZonesData';
import { type AppLanguage } from '../utils/projectAiAssistantLogic';
import { tr } from '../utils/cr5I18nZh';

interface Cr5ElevationBlueprintCardProps {
  lang: AppLanguage;
  floors: ElevationFloorSpec[];
  filterGroup: ElevationFilterGroup;
  elevationMode: ElevationViewMode;
  selectedFloorCode: string;
  verifiedDate?: string;
  onSelectFloor: (floorCode: string, optionalWing?: ElevationFilterGroup) => void;
}

interface TooltipState {
  floor: ElevationFloorSpec;
  xPct: number;
  yPct: number;
}

type FloorVisualTier = 'completed' | 'in_progress_blue' | 'active_amber' | 'pending';

function formatDecimalVi(value: number): string {
  return value.toFixed(1).replace('.', ',');
}

export const Cr5ElevationBlueprintCard: React.FC<Cr5ElevationBlueprintCardProps> = ({
  lang,
  floors,
  filterGroup,
  elevationMode,
  selectedFloorCode,
  verifiedDate,
  onSelectFloor,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const isCADBlueprint = elevationMode === 'cad_blueprint';
  const showAxesOverlay =
    elevationMode === 'cad_axes' || elevationMode === 'cad_blueprint';

  // Live aggregate KPIs computed directly from the active floors dataset
  const kpiStats = useMemo(() => {
    const count = floors.length || 1;
    const sumKc = floors.reduce((acc, f) => acc + (f.structurePct || 0), 0);
    const sumHt = floors.reduce((acc, f) => acc + (f.finishesPct || 0), 0);
    const sumMep = floors.reduce((acc, f) => acc + (f.mepPct || 0), 0);
    const kc = sumKc / count;
    const ht = sumHt / count;
    const mep = sumMep / count;
    const overall = (kc + ht + mep) / 3;
    return {
      overall: overall.toFixed(1),
      kc: kc.toFixed(1),
      ht: Math.round(ht),
      mep: Math.round(mep),
    };
  }, [floors]);

  // Identify the highest floor currently executing primary structural work (0 < KC < 100)
  const activeConstructionFloorCode = useMemo(() => {
    const candidates = floors
      .filter((f) => f.structurePct > 0 && f.structurePct < 100 && f.code !== 'BF1')
      .sort((a, b) => b.order - a.order);
    return candidates[0]?.code ?? null;
  }, [floors]);

  const activeFloorOrder = useMemo(() => {
    if (!activeConstructionFloorCode) return -1;
    return floors.find((f) => f.code === activeConstructionFloorCode)?.order ?? -1;
  }, [floors, activeConstructionFloorCode]);

  const getFloorTier = (fl: ElevationFloorSpec): FloorVisualTier => {
    if (fl.code === activeConstructionFloorCode) {
      return 'active_amber';
    }
    if (fl.structurePct >= 95 && fl.finishesPct >= 75) {
      return 'completed';
    }
    if (fl.structurePct > 0 || fl.finishesPct > 0 || fl.mepPct > 0) {
      if (activeFloorOrder > 0 && fl.order > activeFloorOrder) {
        return 'in_progress_blue';
      }
      return 'in_progress_blue';
    }
    return 'pending';
  };

  const handleFloorPointerMove = (
    e: React.MouseEvent<SVGGElement>,
    fl: ElevationFloorSpec
  ) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    setHoveredCode(fl.code);
    setTooltip({
      floor: fl,
      xPct: Math.max(8, Math.min(92, xPct)),
      yPct: Math.max(10, Math.min(90, yPct)),
    });
  };

  const handleFloorPointerLeave = () => {
    setHoveredCode(null);
    setTooltip(null);
  };

  // Layout geometry constants inside viewBox="0 0 820 820"
  const ROW_STEP = 22.5;
  const ROW_H = 20;
  const TOP_FLOOR_Y = 122;
  const BASEMENT_BOTTOM_Y = TOP_FLOOR_Y + floors.length * ROW_STEP; // ~707
  const RULER_X = 104;
  const AXIS_LIST = [
    { num: '1', label: '①', x: 186 },
    { num: '2', label: '②', x: 248 },
    { num: '3', label: '③', x: 312 },
    { num: '4', label: '④', x: 376 },
    { num: '5', label: '⑤', x: 444 },
    { num: '6', label: '⑥', x: 508 },
    { num: '7', label: '⑦', x: 572 },
    { num: '8', label: '⑧', x: 634 },
  ];

  // Minor tick positions along elevation ruler
  const minorTicks: number[] = [];
  for (let y = TOP_FLOOR_Y; y <= BASEMENT_BOTTOM_Y - 2; y += 5.625) {
    minorTicks.push(y);
  }

  const getFloorGeometry = (fl: ElevationFloorSpec) => {
    const isPodium =
      fl.code === 'L1' || fl.code === 'L2' || fl.code === 'L3' || fl.code === 'L4';
    const isBasement = fl.code === 'BF1';
    const isRoof = fl.code === 'RF';

    if (isBasement) return { x: 150, w: 520, isPodium, isBasement, isRoof };
    if (isPodium) return { x: 162, w: 496, isPodium, isBasement, isRoof };
    if (isRoof) return { x: 288, w: 244, isPodium, isBasement, isRoof };
    return { x: 192, w: 436, isPodium, isBasement, isRoof };
  };

  // Precompute floor index for basement embankment transition
  const l1RowY = TOP_FLOOR_Y + Math.max(0, floors.findIndex((f) => f.code === 'L1')) * ROW_STEP;
  const bf1RowY = TOP_FLOOR_Y + Math.max(0, floors.findIndex((f) => f.code === 'BF1')) * ROW_STEP;
  const l5RowY = TOP_FLOOR_Y + Math.max(0, floors.findIndex((f) => f.code === 'L5')) * ROW_STEP;
  const l4RowY = TOP_FLOOR_Y + Math.max(0, floors.findIndex((f) => f.code === 'L4')) * ROW_STEP;
  const pileTopY = bf1RowY + ROW_H + 1;
  const pileBottomY = pileTopY + 74;

  const foundationMatches =
    filterGroup === 'ALL' || filterGroup === 'FOUNDATION' || filterGroup === 'BASEMENT';

  const renderInnerWireframe = (
    x: number,
    y: number,
    w: number,
    h: number,
    isRoof: boolean,
    isBasement: boolean,
    strokeColor: string,
    opacity: number
  ) => {
    if (isRoof) {
      // Penthouse core doors & side service vents
      const coreX = x + w * 0.34;
      const coreW = w * 0.32;
      return (
        <g opacity={opacity} stroke={strokeColor} fill="none" pointerEvents="none">
          <rect x={coreX} y={y + 2} width={coreW} height={h - 4} strokeWidth="0.6" />
          <line x1={x + w * 0.16} y1={y + 2} x2={x + w * 0.16} y2={y + h - 2} strokeWidth="0.6" />
          <line x1={x + w * 0.84} y1={y + 2} x2={x + w * 0.84} y2={y + h - 2} strokeWidth="0.6" />
          <rect x={coreX + 10} y={y + 6} width={14} height={h - 8} strokeWidth="0.55" />
          <rect x={coreX + coreW - 24} y={y + 6} width={14} height={h - 8} strokeWidth="0.55" />
        </g>
      );
    }

    const coreX = x + w * 0.4;
    const coreW = w * 0.2;
    const leftCols = isBasement
      ? [x + w * 0.12, x + w * 0.26]
      : [x + w * 0.18, x + w * 0.3];
    const rightCols = isBasement
      ? [x + w * 0.74, x + w * 0.88]
      : [x + w * 0.7, x + w * 0.82];

    return (
      <g opacity={opacity} pointerEvents="none">
        {/* Central elevator & stair core shear walls */}
        <rect
          x={coreX}
          y={y + 1.5}
          width={coreW}
          height={h - 3}
          fill={strokeColor}
          fillOpacity="0.1"
          stroke={strokeColor}
          strokeWidth="0.7"
        />
        {/* Twin elevator doors inside core */}
        <rect
          x={coreX + coreW * 0.18}
          y={y + 5.5}
          width={coreW * 0.26}
          height={h - 7}
          fill="none"
          stroke={strokeColor}
          strokeWidth="0.55"
        />
        <rect
          x={coreX + coreW * 0.56}
          y={y + 5.5}
          width={coreW * 0.26}
          height={h - 7}
          fill="none"
          stroke={strokeColor}
          strokeWidth="0.55"
        />
        {/* Structural columns */}
        {[...leftCols, ...rightCols].map((cx, i) => (
          <g key={i}>
            <rect
              x={cx - 1.5}
              y={y + 1}
              width="3"
              height={h - 2}
              fill={strokeColor}
              fillOpacity="0.28"
            />
            <line
              x1={cx}
              y1={y + 1}
              x2={cx}
              y2={y + h - 1}
              stroke={strokeColor}
              strokeWidth="0.6"
            />
          </g>
        ))}
        {/* Interior door/window mullions & room dividers */}
        <line
          x1={x + w * 0.24}
          y1={y + h * 0.34}
          x2={coreX - 4}
          y2={y + h * 0.34}
          stroke={strokeColor}
          strokeWidth="0.45"
          strokeOpacity="0.55"
        />
        <line
          x1={coreX + coreW + 4}
          y1={y + h * 0.34}
          x2={x + w * 0.76}
          y2={y + h * 0.34}
          stroke={strokeColor}
          strokeWidth="0.45"
          strokeOpacity="0.55"
        />
        {/* Vertical interior partition lines */}
        <line
          x1={x + w * 0.35}
          y1={y + 5}
          x2={x + w * 0.35}
          y2={y + h - 1.5}
          stroke={strokeColor}
          strokeWidth="0.45"
        />
        <line
          x1={x + w * 0.65}
          y1={y + 5}
          x2={x + w * 0.65}
          y2={y + h - 1.5}
          stroke={strokeColor}
          strokeWidth="0.45"
        />
        {/* Subtle floor door arches/openings */}
        <rect
          x={coreX - 18}
          y={y + 6.5}
          width="9"
          height={h - 8}
          fill="none"
          stroke={strokeColor}
          strokeWidth="0.45"
          strokeOpacity="0.65"
        />
        <rect
          x={coreX + coreW + 9}
          y={y + 6.5}
          width="9"
          height={h - 8}
          fill="none"
          stroke={strokeColor}
          strokeWidth="0.45"
          strokeOpacity="0.65"
        />
      </g>
    );
  };

  return (
    <div
      ref={containerRef}
      className="relative rounded-2xl overflow-hidden border border-[#22d3ee]/45 bg-[#071324] shadow-[0_0_28px_rgba(34,211,238,0.16),inset_0_0_52px_rgba(14,165,233,0.10)]"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(34,211,238,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.06) 1px, transparent 1px)',
        backgroundSize: '22px 22px',
      }}
    >
      {/* Top Blueprint HUD Header (Badge + Glass KPIs + Centered Glowing Bezel Title) */}
      <div className="relative z-10 px-3 pt-2.5 pb-1.5 sm:px-3.5 grid grid-cols-1 sm:grid-cols-[auto_1fr_auto] items-start gap-2">
        {/* Left Glass KPI Cluster */}
        <div className="flex flex-col gap-1 min-w-0">
          <div className="inline-flex items-center px-2 py-0.5 rounded-full border border-[#38bdf8]/50 bg-[#0b2340]/80 backdrop-blur-md text-[9.5px] font-bold tracking-wide text-[#bae6fd] w-fit whitespace-nowrap shadow-[0_0_12px_rgba(56,189,248,0.22)]">
            {tr(
              lang,
              'TIẾN ĐỘ THI CÔNG (REAL-TIME BIM)',
              'LIVE PROGRESS (REAL-TIME BIM)',
              '施工进度（实时 BIM）'
            )}
          </div>
          <div className="px-2.5 py-1 rounded-lg border border-[#38bdf8]/30 bg-[#091c33]/75 backdrop-blur-md shadow-[0_4px_16px_rgba(0,0,0,0.32)] space-y-0.5 tabular-nums w-fit">
            <div className="flex items-center justify-between gap-2.5 text-[10.5px] font-bold">
              <span className="text-[#cbd5e1] whitespace-nowrap">
                {tr(lang, 'TỔNG TIẾN ĐỘ:', 'OVERALL:', '总进度：')}
              </span>
              <span className="font-mono text-[#67e8f9]">{kpiStats.overall}%</span>
            </div>
            <div className="flex items-center justify-between gap-2.5 text-[10.5px] font-bold">
              <span className="text-[#cbd5e1] whitespace-nowrap">
                {tr(lang, 'KẾT CẤU:', 'STRUCTURE:', '结构工程：')}
              </span>
              <span className="font-mono text-[#34d399]">{kpiStats.kc}%</span>
            </div>
          </div>
        </div>

        {/* Center Curved Glowing Title Bezel */}
        <div className="order-first sm:order-none min-w-0 text-center px-3 py-1.5 rounded-b-2xl sm:rounded-t-lg border border-[#38bdf8]/55 bg-linear-to-b from-[#12345c]/95 to-[#07192f]/95 shadow-[0_4px_20px_rgba(14,165,233,0.24)] backdrop-blur-md">
          <div className="text-[11px] xl:text-[12.5px] font-extrabold leading-snug tracking-wide text-[#f8fafc] text-balance">
            {tr(
              lang,
              'BẢN VẼ MẶT CẮT ĐỨNG KT-MC01 • LÔ CR5-1B PHÚ MỸ HƯNG',
              'ELEVATION KT-MC01 • LOT CR5-1B PHU MY HUNG',
              '建筑立面剖面图 KT-MC01 • 富美兴 CR5-1B'
            )}
          </div>
          <div className="text-[9.5px] font-mono text-[#93c5fd] tracking-wider mt-0.5 tabular-nums">
            {`(01B + 24F + TUM • ${tr(lang, 'MỐC', 'DATE', '基准')} ${verifiedDate || '31/10/2026'})`}
          </div>
        </div>

        {/* Right Glass KPI Cluster */}
        <div className="flex sm:justify-end min-w-0">
          <div className="px-2.5 py-1 rounded-lg border border-[#38bdf8]/30 bg-[#091c33]/75 backdrop-blur-md shadow-[0_4px_16px_rgba(0,0,0,0.32)] space-y-0.5 tabular-nums w-fit">
            <div className="flex items-center justify-between gap-2.5 text-[10.5px] font-bold">
              <span className="text-[#cbd5e1] whitespace-nowrap">
                {tr(lang, 'HOÀN THIỆN:', 'FINISHES:', '装饰装修：')}
              </span>
              <span className="font-mono text-[#fcd34d]">{kpiStats.ht}%</span>
            </div>
            <div className="flex items-center justify-between gap-2.5 text-[10.5px] font-bold">
              <span className="text-[#cbd5e1] whitespace-nowrap">
                {tr(lang, 'THIẾT BỊ:', 'MEPF:', '机电设备：')}
              </span>
              <span className="font-mono text-[#38bdf8]">{kpiStats.mep}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Blueprint SVG */}
      <svg
        id="cr5-1b-kt-mc01-svg"
        viewBox="0 0 820 756"
        className="w-full h-auto block select-none"
        role="img"
        aria-label="Mặt cắt Đứng Công trình CR5-1B (KT-MC01)"
      >
        <defs>
          {/* Minor & Major Technical Blueprint Grids */}
          <pattern id="bimGridMinor" width="22" height="22" patternUnits="userSpaceOnUse">
            <path
              d="M 22 0 L 0 0 0 22"
              fill="none"
              stroke={isCADBlueprint ? '#1b4070' : '#0f2847'}
              strokeWidth="0.65"
            />
          </pattern>
          <pattern id="bimGridMajor" width="110" height="110" patternUnits="userSpaceOnUse">
            <rect width="110" height="110" fill="url(#bimGridMinor)" />
            <path
              d="M 110 0 L 0 0 0 110"
              fill="none"
              stroke={isCADBlueprint ? '#2b5f9e' : '#183d66'}
              strokeWidth="1"
            />
          </pattern>

          {/* Atmospheric Radial Glow behind Tower */}
          <radialGradient id="bimTowerAura" cx="50%" cy="54%" r="48%">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.24" />
            <stop offset="52%" stopColor="#0369a1" stopOpacity="0.10" />
            <stop offset="100%" stopColor="#071324" stopOpacity="0" />
          </radialGradient>

          {/* Status Floor Gradients (2.5D volumetric glowing finishes) */}
          <linearGradient id="floorGradCompleted" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0f5138" stopOpacity="0.92" />
            <stop offset="45%" stopColor="#198754" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.96" />
          </linearGradient>

          <linearGradient id="floorGradCompletedInner" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.06" />
            <stop offset="50%" stopColor="#6ee7b7" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.06" />
          </linearGradient>

          <linearGradient id="floorGradBlue" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0a2d52" stopOpacity="0.92" />
            <stop offset="50%" stopColor="#0d5b8c" stopOpacity="0.86" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.88" />
          </linearGradient>

          <linearGradient id="floorGradBlueInner" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.05" />
            <stop offset="50%" stopColor="#67e8f9" stopOpacity="0.36" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.05" />
          </linearGradient>

          <linearGradient id="floorGradAmber" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#7c3e08" stopOpacity="0.95" />
            <stop offset="40%" stopColor="#d97706" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.96" />
          </linearGradient>

          <linearGradient id="floorGradAmberInner" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.14" />
            <stop offset="50%" stopColor="#fef08a" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.14" />
          </linearGradient>

          <linearGradient id="floorGradPending" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0d2038" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#081629" stopOpacity="0.62" />
          </linearGradient>

          <linearGradient id="floorGradBlueprint" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#062246" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#041936" stopOpacity="0.82" />
          </linearGradient>

          {/* Soil Cross-Section Strata Gradients */}
          <linearGradient id="soilLayerTop" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#5c4938" />
            <stop offset="100%" stopColor="#3f3126" />
          </linearGradient>
          <linearGradient id="soilLayerMid" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#7a5b3e" />
            <stop offset="100%" stopColor="#503a27" />
          </linearGradient>
          <linearGradient id="soilLayerDeep" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3b322b" />
            <stop offset="65%" stopColor="#1b1b20" />
            <stop offset="100%" stopColor="#071324" />
          </linearGradient>

          {/* Soil Texture Grain Pattern */}
          <pattern id="soilGrain" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="5" r="0.9" fill="#000000" fillOpacity="0.22" />
            <circle cx="15" cy="9" r="1.2" fill="#d6b898" fillOpacity="0.14" />
            <circle cx="9" cy="18" r="0.8" fill="#000000" fillOpacity="0.25" />
            <circle cx="20" cy="20" r="1" fill="#8f7254" fillOpacity="0.18" />
          </pattern>

          {/* 3D Cylindrical Concrete Pile & Diaphragm Wall Gradients */}
          <linearGradient id="concretePile3D" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3d4957" />
            <stop offset="28%" stopColor="#8fa0b5" />
            <stop offset="52%" stopColor="#cbd5e1" />
            <stop offset="78%" stopColor="#64748b" />
            <stop offset="100%" stopColor="#2a3542" />
          </linearGradient>

          <linearGradient id="diaphragmWall3D" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#2b3847" />
            <stop offset="35%" stopColor="#6c7f96" />
            <stop offset="65%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#24303e" />
          </linearGradient>

          <linearGradient id="embankmentSlope" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#64748b" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#1e293b" stopOpacity="0.88" />
          </linearGradient>

          {/* Glowing SVG Filters */}
          <filter id="glowAmber" x="-15%" y="-60%" width="130%" height="220%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="glowCyan" x="-10%" y="-25%" width="120%" height="150%">
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Bottom Fade Scrim for Legend Text */}
          <linearGradient id="bottomFadeScrim" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#071324" stopOpacity="0" />
            <stop offset="100%" stopColor="#071324" stopOpacity="0.92" />
          </linearGradient>
        </defs>

        {/* Deep Navy Blueprint Canvas */}
        <rect x="0" y="0" width="820" height="756" fill={isCADBlueprint ? '#04142b' : '#071324'} />
        <rect x="0" y="0" width="820" height="756" fill="url(#bimGridMajor)" />
        <rect x="0" y="0" width="820" height="756" fill="url(#bimTowerAura)" />

        {/* Subtle Inner Blueprint Framing Border */}
        <rect
          x="10"
          y="4"
          width="800"
          height="744"
          rx="12"
          fill="none"
          stroke="#22d3ee"
          strokeOpacity="0.24"
          strokeWidth="1"
        />

        {/* Standalone Export Title (tiny technical stamp inside SVG export) */}
        <text
          x="22"
          y="20"
          fill="#64748b"
          fontSize="8.5"
          fontFamily="monospace"
          letterSpacing="0.4"
        >
          {`KT-MC01 • CR5-1B • ${verifiedDate || '31/10/2026'}`}
        </text>

        {/* Vertical Structural Grid Axes ① – ⑧ */}
        {AXIS_LIST.map((ax) => (
          <g key={ax.num}>
            <line
              x1={ax.x}
              y1="34"
              x2={ax.x}
              y2={pileBottomY - 6}
              stroke={showAxesOverlay ? '#38bdf8' : '#1e4e79'}
              strokeOpacity={showAxesOverlay ? 0.65 : 0.42}
              strokeWidth={showAxesOverlay ? '1.05' : '0.65'}
              strokeDasharray="3 4"
            />
            <circle
              cx={ax.x}
              cy="20"
              r="10.5"
              fill="#0a213d"
              stroke="#38bdf8"
              strokeOpacity="0.85"
              strokeWidth="1.2"
            />
            <text
              x={ax.x}
              y="24"
              textAnchor="middle"
              fill="#e0f2fe"
              fontSize="11"
              fontWeight="bold"
            >
              {ax.label}
            </text>
          </g>
        ))}

        {/* Architectural Roof Crown Space-Frame Truss (+92,40m to +97,40m) */}
        <g pointerEvents="none">
          <text
            x="410"
            y="41"
            textAnchor="middle"
            fill="#bae6fd"
            fontSize="9.2"
            fontFamily="monospace"
            fontWeight="bold"
            letterSpacing="0.5"
          >
            {tr(
              lang,
              'KHUNG TRANG TRÍ ĐỈNH MÁI (+97,40m)',
              'ROOF ARCHITECTURAL CROWN TRUSS (+97.40m)',
              '屋顶装饰钢桁架结构 (+97.40m)'
            )}
          </text>
          {/* Outer steel truss frame */}
          <rect
            x="288"
            y="46"
            width="244"
            height="16"
            fill="#0d2542"
            fillOpacity="0.72"
            stroke="#7dd3fc"
            strokeWidth="1.2"
          />
          <line
            x1="288"
            y1="49"
            x2="532"
            y2="49"
            stroke="#bae6fd"
            strokeWidth="0.7"
          />
          {/* Diagonal truss bays */}
          {Array.from({ length: 10 }).map((_, idx) => {
            const bayW = 244 / 10;
            const bx = 288 + idx * bayW;
            return (
              <g key={idx} stroke="#7dd3fc" strokeWidth="0.7" strokeOpacity="0.85">
                <line x1={bx} y1="46" x2={bx} y2="62" />
                <line x1={bx} y1="62" x2={bx + bayW} y2="46" />
                <line x1={bx} y1="46" x2={bx + bayW} y2="62" strokeOpacity="0.5" />
              </g>
            );
          })}
        </g>

        {/* Left Vertical Elevation Ruler with Major & Minor Ticks */}
        <g pointerEvents="none">
          <line
            x1={RULER_X}
            y1={TOP_FLOOR_Y}
            x2={RULER_X}
            y2={BASEMENT_BOTTOM_Y - 2}
            stroke="#38bdf8"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          {minorTicks.map((ty, i) => (
            <line
              key={i}
              x1={RULER_X}
              y1={ty}
              x2={RULER_X + (i % 2 === 0 ? 5 : 3)}
              y2={ty}
              stroke="#64748b"
              strokeOpacity="0.55"
              strokeWidth="0.7"
            />
          ))}
        </g>

        {/* Geological Soil Cross-Section & Podium Side Embankment */}
        <g
          onClick={() => onSelectFloor('BF1', 'FOUNDATION')}
          className="cursor-pointer transition-opacity duration-150"
          style={{ opacity: foundationMatches ? 1 : 0.3 }}
        >
          {/* Left & Right Sloped Concrete Approach / Retaining Shoulders flanking BF1 */}
          <polygon
            points={`106,${bf1RowY + 1} 150,${bf1RowY + 1} 162,${l1RowY + 2} 150,${bf1RowY - 12}`}
            fill="url(#embankmentSlope)"
            stroke="#64748b"
            strokeWidth="0.8"
          />
          <polygon
            points={`670,${bf1RowY + 1} 714,${bf1RowY + 1} 670,${bf1RowY - 12} 658,${l1RowY + 2}`}
            fill="url(#embankmentSlope)"
            stroke="#64748b"
            strokeWidth="0.8"
          />

          {/* Top Ground Surface Line */}
          <line
            x1="106"
            y1={pileTopY}
            x2="714"
            y2={pileTopY}
            stroke="#94a3b8"
            strokeWidth="1.2"
          />

          {/* Geological Soil Stratum 1 (Fill / Topsoil) */}
          <path
            d={`M 106 ${pileTopY} L 714 ${pileTopY} L 714 ${pileTopY + 26} Q 640 ${pileTopY + 34}, 540 ${pileTopY + 24} T 320 ${pileTopY + 30} T 106 ${pileTopY + 25} Z`}
            fill="url(#soilLayerTop)"
          />
          {/* Geological Soil Stratum 2 (Sandy Clay) */}
          <path
            d={`M 106 ${pileTopY + 25} Q 210 ${pileTopY + 36}, 320 ${pileTopY + 30} T 540 ${pileTopY + 24} Q 640 ${pileTopY + 34}, 714 ${pileTopY + 26} L 714 ${pileTopY + 56} Q 610 ${pileTopY + 64}, 470 ${pileTopY + 52} T 240 ${pileTopY + 60} T 106 ${pileTopY + 55} Z`}
            fill="url(#soilLayerMid)"
          />
          {/* Geological Soil Stratum 3 (Deep Stiff Clay / Bedrock transition) */}
          <path
            d={`M 106 ${pileTopY + 55} Q 180 ${pileTopY + 66}, 240 ${pileTopY + 60} T 470 ${pileTopY + 52} Q 610 ${pileTopY + 64}, 714 ${pileTopY + 56} L 714 ${pileBottomY + 20} L 106 ${pileBottomY + 20} Z`}
            fill="url(#soilLayerDeep)"
          />
          {/* Soil Grain Overlay */}
          <rect
            x="106"
            y={pileTopY}
            width="608"
            height={pileBottomY - pileTopY + 20}
            fill="url(#soilGrain)"
          />

          {/* Foundation Mat / Pile Cap Strip directly under BF1 */}
          <rect
            x="150"
            y={pileTopY}
            width="520"
            height="6"
            fill="#475569"
            stroke="#94a3b8"
            strokeWidth="0.8"
          />

          {/* 3D Left & Right Diaphragm Walls (DW) */}
          <rect
            x="150"
            y={pileTopY}
            width="15"
            height={pileBottomY - pileTopY + 2}
            fill="url(#diaphragmWall3D)"
            stroke="#94a3b8"
            strokeOpacity="0.8"
            strokeWidth="0.9"
          />
          <rect
            x="655"
            y={pileTopY}
            width="15"
            height={pileBottomY - pileTopY + 2}
            fill="url(#diaphragmWall3D)"
            stroke="#94a3b8"
            strokeOpacity="0.8"
            strokeWidth="0.9"
          />

          {/* 7 3D Bored Piles (MP) with Cylindrical Concrete Shading & Soft Ground Shadow */}
          {[206, 274, 342, 410, 478, 546, 614].map((px) => (
            <g key={px}>
              <rect
                x={px - 11}
                y={pileTopY + 4}
                width="22"
                height={pileBottomY - pileTopY - 4}
                fill="#000000"
                fillOpacity="0.32"
                transform="translate(3, 2)"
              />
              <rect
                x={px - 9.5}
                y={pileTopY + 5}
                width="19"
                height={pileBottomY - pileTopY - 6}
                fill="url(#concretePile3D)"
                stroke="#cbd5e1"
                strokeOpacity="0.45"
                strokeWidth="0.7"
              />
              {/* Pile top collar */}
              <rect
                x={px - 11}
                y={pileTopY + 4}
                width="22"
                height="4"
                fill="#64748b"
              />
              {/* Pile toe bevel */}
              <ellipse
                cx={px}
                cy={pileBottomY - 1}
                rx="9.5"
                ry="2.2"
                fill="#1e293b"
                stroke="#94a3b8"
                strokeOpacity="0.4"
                strokeWidth="0.6"
              />
            </g>
          ))}

          {/* Bottom Fade Scrim + Foundation Caption with Green Checkmark */}
          <rect
            x="106"
            y={pileBottomY - 12}
            width="608"
            height="36"
            fill="url(#bottomFadeScrim)"
          />
          <text
            x="400"
            y={pileBottomY + 14}
            textAnchor="middle"
            fill="#e2e8f0"
            fontSize="10"
            fontFamily="monospace"
            fontWeight="bold"
            letterSpacing="0.35"
          >
            {tr(
              lang,
              'HỆ TƯỜNG VÂY (DW) & CỌC KHOAN NHỒI ĐẠI TRÀ (MP · MŨI CỌC -42,00m) — ĐÃ HOÀN THÀNH 100%',
              'DIAPHRAGM WALL (DW) & BORED PILES (MP · TOE -42.00m) — 100% COMPLETED',
              '地下连续墙 (DW) 与钻孔灌注桩 (MP · 桩端 -42.00m) — 已完成 100%'
            )}
          </text>
          {/* Green Completion Checkmark Icon */}
          <g transform={`translate(662, ${pileBottomY + 4})`}>
            <circle
              cx="6"
              cy="6"
              r="6.2"
              fill="#064e3b"
              stroke="#34d399"
              strokeWidth="1.3"
            />
            <path
              d="M 3.2 6.2 L 5.1 8.1 L 8.9 4.2"
              fill="none"
              stroke="#34d399"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* Podium / Tower Setback Shoulder Trim between L5 & L4 */}
        <polygon
          points={`162,${l4RowY} 192,${l5RowY + ROW_H} 628,${l5RowY + ROW_H} 658,${l4RowY}`}
          fill="#102d4f"
          fillOpacity="0.6"
          stroke="#38bdf8"
          strokeOpacity="0.4"
          strokeWidth="0.7"
          pointerEvents="none"
        />

        {/* Render All 26 Floors (RF, L24..L1, BF1) with Architectural Wireframe & Glowing Gradients */}
        {floors.map((fl, idx) => {
          const isSelected = fl.code === selectedFloorCode;
          const isHovered = fl.code === hoveredCode;
          const matchesFilter =
            filterGroup === 'ALL' || fl.groups.includes(filterGroup);
          const rowY = TOP_FLOOR_Y + idx * ROW_STEP;
          const { x: barX, w: barW, isBasement, isRoof } = getFloorGeometry(fl);
          const tier = getFloorTier(fl);
          const avgProgress = Math.round(
            (fl.structurePct + fl.finishesPct + fl.mepPct) / 3
          );

          let fillUrl = 'url(#floorGradPending)';
          let innerGlowUrl = '';
          let strokeColor = '#3b648f';
          let wireframeColor = '#7dd3fc';
          let wireframeOpacity = 0.42;
          let metricColor = '#94a3b8';
          let titleColor = '#cbd5e1';
          let bottomBarColor = '#38bdf8';

          if (isCADBlueprint) {
            fillUrl = 'url(#floorGradBlueprint)';
            strokeColor = isSelected ? '#fde047' : '#38bdf8';
            wireframeColor = '#60a5fa';
            wireframeOpacity = 0.52;
            metricColor = '#bae6fd';
            titleColor = '#f8fafc';
          } else if (tier === 'completed') {
            fillUrl = 'url(#floorGradCompleted)';
            innerGlowUrl = 'url(#floorGradCompletedInner)';
            strokeColor = isSelected ? '#fde047' : '#34d399';
            wireframeColor = '#a7f3d0';
            wireframeOpacity = 0.48;
            metricColor = '#ecfdf5';
            titleColor = '#ffffff';
            bottomBarColor = '#6ee7b7';
          } else if (tier === 'active_amber') {
            fillUrl = 'url(#floorGradAmber)';
            innerGlowUrl = 'url(#floorGradAmberInner)';
            strokeColor = '#fde68a';
            wireframeColor = '#fef3c7';
            wireframeOpacity = 0.55;
            metricColor = '#fffbeb';
            titleColor = '#ffffff';
            bottomBarColor = '#fef08a';
          } else if (tier === 'in_progress_blue') {
            fillUrl = 'url(#floorGradBlue)';
            innerGlowUrl = 'url(#floorGradBlueInner)';
            strokeColor = isSelected ? '#fde047' : '#38bdf8';
            wireframeColor = '#bae6fd';
            wireframeOpacity = 0.46;
            metricColor = '#e0f2fe';
            titleColor = '#f8fafc';
            bottomBarColor = '#67e8f9';
          }

          if (isSelected) {
            strokeColor = '#fde047';
          }

          const elevShort = fl.elevationM.split(' ')[0];
          const isAmber = !isCADBlueprint && tier === 'active_amber';

          return (
            <g
              key={fl.code}
              onClick={() => onSelectFloor(fl.code)}
              onMouseMove={(e) => handleFloorPointerMove(e, fl)}
              onMouseLeave={handleFloorPointerLeave}
              className="cursor-pointer bim-floor-row"
              style={{ opacity: matchesFilter ? 1 : 0.24 }}
            >
              {/* Ruler Major Tick Mark */}
              <line
                x1={RULER_X}
                y1={rowY + ROW_H / 2}
                x2={RULER_X + 9}
                y2={rowY + ROW_H / 2}
                stroke={
                  isAmber
                    ? '#fbbf24'
                    : isSelected
                    ? '#fde047'
                    : '#64748b'
                }
                strokeWidth={isAmber || isSelected ? '1.8' : '1'}
              />

              {/* Left Elevation Label */}
              <text
                x={RULER_X - 8}
                y={rowY + 13.5}
                textAnchor="end"
                fill={
                  isAmber
                    ? '#fcd34d'
                    : isSelected
                    ? '#fde047'
                    : '#9ab3d1'
                }
                fontSize="9.6"
                fontFamily="monospace"
                fontWeight={isSelected || isAmber ? 'bold' : 'normal'}
              >
                {`${fl.code} ${elevShort}`}
              </text>

              {/* Soft outer bloom on Active Structural Floor (pulse) */}
              {isAmber && (
                <rect
                  x={barX - 3}
                  y={rowY - 2}
                  width={barW + 6}
                  height={ROW_H + 4}
                  rx="3"
                  fill="#f59e0b"
                  fillOpacity="0.34"
                  filter="url(#glowAmber)"
                  className="bim-active-pulse"
                  pointerEvents="none"
                />
              )}

              {/* Subtle Hover / Selected Halo */}
              {(isHovered || isSelected) && !isAmber && (
                <rect
                  x={barX - 1.5}
                  y={rowY - 1}
                  width={barW + 3}
                  height={ROW_H + 2}
                  rx="2.5"
                  fill="none"
                  stroke={isSelected ? '#fde047' : '#38bdf8'}
                  strokeOpacity="0.65"
                  strokeWidth="1.2"
                  filter="url(#glowCyan)"
                  pointerEvents="none"
                />
              )}

              {/* Main Volumetric Floor Slab */}
              <rect
                x={barX}
                y={rowY}
                width={barW}
                height={ROW_H}
                rx="1.8"
                fill={fillUrl}
                stroke={strokeColor}
                strokeWidth={isSelected || isAmber ? '1.8' : '0.95'}
              />

              {/* Volumetric Inner Center Glow */}
              {innerGlowUrl && (
                <rect
                  x={barX + 1}
                  y={rowY + 1}
                  width={barW - 2}
                  height={ROW_H - 2}
                  rx="1"
                  fill={innerGlowUrl}
                  pointerEvents="none"
                />
              )}

              {/* Top 2.5D Structural Slab Highlight Bevel */}
              <line
                x1={barX + 1}
                y1={rowY + 0.8}
                x2={barX + barW - 1}
                y2={rowY + 0.8}
                stroke="#ffffff"
                strokeOpacity={tier === 'pending' ? 0.14 : 0.34}
                strokeWidth="0.7"
                pointerEvents="none"
              />

              {/* Architectural Interior Wireframe Details (Columns, Core, Doors) */}
              {renderInnerWireframe(
                barX,
                rowY,
                barW,
                ROW_H,
                isRoof,
                isBasement,
                wireframeColor,
                wireframeOpacity
              )}

              {/* Progress Strip along Slab Soffit */}
              {!isCADBlueprint && fl.structurePct > 0 && (
                <rect
                  x={barX + 1}
                  y={rowY + ROW_H - 2.6}
                  width={Math.max(4, ((barW - 2) * fl.structurePct) / 100)}
                  height="2"
                  fill={bottomBarColor}
                  fillOpacity="0.92"
                  pointerEvents="none"
                />
              )}

              {/* Subtle Contrast Backing behind Text for Crisp Legibility */}
              <rect
                x={barX + 4}
                y={rowY + 3.5}
                width={isRoof ? 112 : 122}
                height={13}
                rx="2"
                fill="#071324"
                fillOpacity={tier === 'pending' ? 0.38 : 0.42}
                pointerEvents="none"
              />
              <rect
                x={barX + barW - (isRoof ? 128 : 160)}
                y={rowY + 3.5}
                width={isRoof ? 124 : 156}
                height={13}
                rx="2"
                fill="#071324"
                fillOpacity={tier === 'pending' ? 0.38 : 0.44}
                pointerEvents="none"
              />

              {/* Left Floor Title & GFA */}
              <text
                x={barX + 9}
                y={rowY + 13}
                fill={titleColor}
                fontSize={isRoof ? '9.1' : '9.6'}
                fontWeight="bold"
                pointerEvents="none"
              >
                {`${fl.code} • ${fl.gfaM2.toLocaleString('vi-VN')} m²`}
              </text>

              {/* Right Metrics: KC | HT | TB */}
              <text
                x={barX + barW - 8}
                y={rowY + 13}
                textAnchor="end"
                fill={metricColor}
                fontSize={isRoof ? '8.5' : '9.1'}
                fontFamily="monospace"
                fontWeight="bold"
                pointerEvents="none"
              >
                {`KC:${fl.structurePct}% | HT:${fl.finishesPct}% | TB:${avgProgress}%`}
              </text>

              {/* Right Floor Height Dimension */}
              <text
                x="686"
                y={rowY + 13.5}
                fill={
                  isAmber
                    ? '#fcd34d'
                    : isSelected
                    ? '#fde047'
                    : '#89a5c7'
                }
                fontSize="9.2"
                fontFamily="monospace"
                fontWeight={isAmber || isSelected ? 'bold' : 'normal'}
                pointerEvents="none"
              >
                {`H=${fl.floorHeightM.split(' ')[0]}`}
              </text>

              {/* Active Structural Floor Glowing Status Badge */}
              {isAmber && (
                <g
                  transform={`translate(734, ${rowY + 2})`}
                  className="bim-active-pulse"
                  pointerEvents="none"
                >
                  <rect
                    x="0"
                    y="0"
                    width="74"
                    height="16"
                    rx="3"
                    fill="#78350f"
                    fillOpacity="0.92"
                    stroke="#fbbf24"
                    strokeWidth="1"
                  />
                  <text
                    x="37"
                    y="11"
                    textAnchor="middle"
                    fill="#fef3c7"
                    fontSize="7.4"
                    fontWeight="bold"
                    letterSpacing="0.2"
                  >
                    {tr(lang, 'ĐANG THI CÔNG', 'ACTIVE WORK', '施工中')}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>

      {/* Subtle Status Color Legend Strip */}
      <div className="px-4 py-2 border-t border-[#22d3ee]/20 bg-[#050f1d]/85 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[10.5px] text-[#cbd5e1]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-2.5 rounded-[2px] bg-linear-to-b from-[#0f5138] to-[#10b981] border border-[#34d399]/70" />
          {tr(lang, 'Đã xong / Gần xong (HT ≥ 75%)', 'Completed / High finishes', '已完成 / 高装修进度')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-2.5 rounded-[2px] bg-linear-to-b from-[#0a2d52] to-[#0ea5e9] border border-[#38bdf8]/70" />
          {tr(lang, 'Hoàn thiện & Thiết bị', 'Finishes & MEP active', '装修与机电施工中')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-2.5 rounded-[2px] bg-linear-to-b from-[#92400e] to-[#fbbf24] border border-[#fde68a]/80" />
          {tr(lang, 'Đang thi công kết cấu chính', 'Active primary structure', '主体结构施工中')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-2.5 rounded-[2px] bg-[#0d2038] border border-[#3b648f]" />
          {tr(lang, 'Chưa thi công', 'Not started', '未开始')}
        </span>
      </div>

      {/* Interactive Floating Hover Tooltip */}
      {tooltip && (
        <div
          className="pointer-events-none absolute z-20 w-56 rounded-xl border border-[#38bdf8]/55 bg-[#061529]/95 backdrop-blur-md p-3 text-[11px] text-white shadow-[0_8px_28px_rgba(0,0,0,0.55),0_0_16px_rgba(56,189,248,0.2)]"
          style={{
            left: `${tooltip.xPct}%`,
            top: `${tooltip.yPct}%`,
            transform:
              tooltip.xPct > 64
                ? 'translate(calc(-100% - 14px), -50%)'
                : 'translate(14px, -50%)',
          }}
        >
          <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-white/15">
            <strong className="text-xs font-extrabold text-[#f8fafc] truncate">
              {tooltip.floor.code} · {tooltip.floor.elevationM.split(' ')[0]}
            </strong>
            <span className="font-mono text-[10px] text-[#7dd3fc] shrink-0">
              {tooltip.floor.gfaM2.toLocaleString('vi-VN')} m²
            </span>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 tabular-nums">
            <div className="flex items-center justify-between">
              <span className="text-[#94a3b8]">KC:</span>
              <span className="font-mono font-bold text-[#34d399]">
                {tooltip.floor.structurePct}%
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#94a3b8]">HT:</span>
              <span className="font-mono font-bold text-[#fcd34d]">
                {tooltip.floor.finishesPct}%
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#94a3b8]">TB:</span>
              <span className="font-mono font-bold text-[#38bdf8]">
                {Math.round(
                  (tooltip.floor.structurePct +
                    tooltip.floor.finishesPct +
                    tooltip.floor.mepPct) /
                    3
                )}
                %
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#94a3b8]">MEP:</span>
              <span className="font-mono font-bold text-[#a5b4fc]">
                {tooltip.floor.mepPct}%
              </span>
            </div>
          </div>
          <div className="mt-1.5 pt-1.5 border-t border-white/10 text-[10px] text-[#bae6fd] truncate">
            {lang === 'en'
              ? tooltip.floor.statusTagEn
              : tooltip.floor.statusTagVi}
          </div>
          <div className="mt-1 text-[9.5px] text-[#64748b] tabular-nums">
            {tr(
              lang,
              `FQM ITP: ${tooltip.floor.fqmAcceptancePct}% · Nhấp để đồng bộ Zone 2D`,
              `FQM ITP: ${tooltip.floor.fqmAcceptancePct}% · Click to sync 2D Zone`,
              `FQM 验收：${tooltip.floor.fqmAcceptancePct}% · 点击联动 2D 分区`
            )}
          </div>
        </div>
      )}

      {/* Subtle screen-reader friendly legend note */}
      <span className="sr-only">
        {`Overall progress ${formatDecimalVi(Number(kpiStats.overall))}%, Structure ${kpiStats.kc}%, Finishes ${kpiStats.ht}%, MEP ${kpiStats.mep}%`}
      </span>
    </div>
  );
};
