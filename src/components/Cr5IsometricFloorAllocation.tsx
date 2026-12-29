import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { GFA_FLOOR_ALLOCATION_TABLE } from '../utils/cr5WbsAndZonesData';
import { type AppLanguage } from '../utils/projectAiAssistantLogic';
import { tr } from '../utils/cr5I18nZh';

interface Cr5IsometricFloorAllocationProps {
  lang: AppLanguage;
}

type FloorGroupId = 'RF' | '5F-24F' | '2F-4F' | '1F' | 'BF1';

interface FloorGroupSpec {
  id: FloorGroupId;
  labelVi: string;
  labelEn: string;
  labelZh: string;
  subVi: string;
  subEn: string;
  subZh: string;
  cfa: string;
  sharePct: number;
  dotBg: string;
  pillBg: string;
  pillText: string;
  barColor?: string;
  accentHex: string;
  leaderY: number;
}

const FLOOR_GROUPS: FloorGroupSpec[] = [
  {
    id: 'RF',
    labelVi: 'Tum mái (RF)',
    labelEn: 'Rooftop (RF)',
    labelZh: '屋顶机房 (RF)',
    subVi: '+88,9m → +92,4m',
    subEn: '+88.9m → +92.4m',
    subZh: '+88.9m → +92.4m',
    cfa: '265,78 m²',
    sharePct: 1.1,
    dotBg: 'bg-[#7C3AED]',
    pillBg: 'bg-[#F5F3FF]',
    pillText: 'text-[#6D28D9]',
    accentHex: '#7C3AED',
    leaderY: 54,
  },
  {
    id: '5F-24F',
    labelVi: '5F – 24F (Tháp căn hộ)',
    labelEn: '5F – 24F (Residential Tower)',
    labelZh: '5F – 24F (住宅塔楼)',
    subVi: '20 tầng · 114 căn hộ',
    subEn: '20 floors · 114 apartments',
    subZh: '20层 · 114套公寓',
    cfa: '18.702,60 m²',
    sharePct: 74.2,
    dotBg: 'bg-[#2563EB]',
    pillBg: 'bg-[#EFF6FF]',
    pillText: 'text-[#1D4ED8]',
    barColor: 'bg-[#2563EB]',
    accentHex: '#2563EB',
    leaderY: 162,
  },
  {
    id: '2F-4F',
    labelVi: '2F – 4F (Khối đế & Shophouse)',
    labelEn: '2F – 4F (Podium & Shophouse)',
    labelZh: '2F – 4F (裙楼与商业)',
    subVi: 'Hồ bơi, Gym, Chuyển tiếp',
    subEn: 'Pool deck, Gym & Transfer',
    subZh: '泳池、健身房与转换层',
    cfa: '2.199,21 m²',
    sharePct: 8.7,
    dotBg: 'bg-[#10B981]',
    pillBg: 'bg-[#ECFDF5]',
    pillText: 'text-[#047857]',
    accentHex: '#10B981',
    leaderY: 256,
  },
  {
    id: '1F',
    labelVi: '1F (Tầng trệt GF)',
    labelEn: '1F (Ground Floor GF)',
    labelZh: '1F (首层 GF)',
    subVi: 'Sảnh đón & Shophouse',
    subEn: 'Main Lobby & Shophouse',
    subZh: '主大堂与沿街商业',
    cfa: '1.611,65 m²',
    sharePct: 6.4,
    dotBg: 'bg-[#F59E0B]',
    pillBg: 'bg-[#FFFBEB]',
    pillText: 'text-[#B45309]',
    accentHex: '#F59E0B',
    leaderY: 294,
  },
  {
    id: 'BF1',
    labelVi: 'BF1 (Tầng hầm)',
    labelEn: 'BF1 (Basement)',
    labelZh: 'BF1 (地下室)',
    subVi: 'Đậu xe, Bể nước, MEPF',
    subEn: 'Parking, Water Tanks & MEPF',
    subZh: '车库、水池与机电房',
    cfa: '2.439,08 m²',
    sharePct: 9.7,
    dotBg: 'bg-[#64748B]',
    pillBg: 'bg-[#F1F5F9]',
    pillText: 'text-[#334155]',
    accentHex: '#64748B',
    leaderY: 334,
  },
];

// Architectural 3D isometric projection (2:1-like crisp dimetric angles)
// u: axis going down-right, v: axis going down-left, z: vertical UP
const OX = 126;
const OY = 304;

function pt(u: number, v: number, z: number): { x: number; y: number } {
  return {
    x: OX + (u - v) * 0.866,
    y: OY + (u + v) * 0.42 - z,
  };
}

function pStr(points: Array<{ x: number; y: number }>): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

interface IsoBoxFaces {
  top: string;
  left: string; // v = vMax (front-left facing viewer)
  right: string; // u = uMax (front-right facing viewer)
}

function isoBox(
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  z0: number,
  z1: number
): IsoBoxFaces {
  return {
    top: pStr([pt(u0, v0, z1), pt(u1, v0, z1), pt(u1, v1, z1), pt(u0, v1, z1)]),
    left: pStr([pt(u0, v1, z0), pt(u1, v1, z0), pt(u1, v1, z1), pt(u0, v1, z1)]),
    right: pStr([pt(u1, v0, z0), pt(u1, v1, z0), pt(u1, v1, z1), pt(u1, v0, z1)]),
  };
}

const SlenderIsometricTowerSvg: React.FC<{
  activeId: FloorGroupId | null;
  onHover: (id: FloorGroupId | null) => void;
}> = ({ activeId, onHover }) => {
  const isDim = (id: FloorGroupId) => activeId !== null && activeId !== id;
  const isHi = (id: FloorGroupId) => activeId === id;

  // Dimensions (slender architectural high-rise proportions)
  const plaza = isoBox(-60, 62, -52, 54, -4, 0);
  const soil = isoBox(-52, 52, -46, 46, -42, -4);
  const bfBase = isoBox(-48, 48, -42, 42, -45, -40);
  const bfBox = isoBox(-46, 46, -40, 40, -40, -2);
  const gfBox = isoBox(-44, 44, -36, 36, 0, 26);
  const canopy = isoBox(44, 55, -18, 22, 16, 19.5);
  const podiumBox = isoBox(-46, 46, -38, 38, 26, 72);
  const towerBox = isoBox(-25, 25, -24, 24, 72, 268);
  const roofCore = isoBox(-18, 18, -16, 16, 268, 286);

  // Pool located on front-right & front-left podium roof terrace (z = 72.8)
  const poolOuter = pStr([
    pt(28, -28, 72.8),
    pt(43, -28, 72.8),
    pt(43, 24, 72.8),
    pt(28, 24, 72.8),
  ]);
  const poolWater = pStr([
    pt(29.8, -26, 73.1),
    pt(41.2, -26, 73.1),
    pt(41.2, 22, 73.1),
    pt(29.8, 22, 73.1),
  ]);

  // Helper line between two 3D points
  const line3 = (u1: number, v1: number, z1: number, u2: number, v2: number, z2: number) => {
    const a = pt(u1, v1, z1);
    const b = pt(u2, v2, z2);
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
  };

  // 20 tower floor slab levels (5F..24F)
  const towerFloorZs = Array.from({ length: 20 }, (_, i) => 72 + (i + 1) * (196 / 20));
  // Podium floor slab levels (2F..4F)
  const podiumFloorZs = [41, 56.5];

  // Leader line anchor points on the right edge of each zone
  const anchors: Record<FloorGroupId, { x: number; y: number }> = {
    RF: pt(18, -16, 288),
    '5F-24F': pt(25, -24, 174),
    '2F-4F': pt(46, -24, 49),
    '1F': pt(54, -12, 13),
    BF1: pt(46, -26, -22),
  };

  // Steel truss crown diagonals (+97.4m decorative open frame)
  const trussZ0 = 286;
  const trussZ1 = 304;
  const trussU0 = -23;
  const trussU1 = 23;
  const trussV0 = -21;
  const trussV1 = 21;

  const trussSegments: Array<{ u1: number; v1: number; z1: number; u2: number; v2: number; z2: number }> = [];
  // Vertical corner posts & top rim
  const corners = [
    [trussU0, trussV0],
    [trussU1, trussV0],
    [trussU1, trussV1],
    [trussU0, trussV1],
  ];
  corners.forEach(([u, v]) => {
    trussSegments.push({ u1: u, v1: v, z1: trussZ0, u2: u, v2: v, z2: trussZ1 });
  });
  for (let i = 0; i < 4; i++) {
    const [au, av] = corners[i];
    const [bu, bv] = corners[(i + 1) % 4];
    trussSegments.push({ u1: au, v1: av, z1: trussZ0, u2: bu, v2: bv, z2: trussZ0 });
    trussSegments.push({ u1: au, v1: av, z1: trussZ1, u2: bu, v2: bv, z2: trussZ1 });
  }
  // X-truss bays on front-left (v = trussV1) & front-right (u = trussU1)
  const bays = 4;
  for (let i = 0; i < bays; i++) {
    const ua = trussU0 + ((trussU1 - trussU0) * i) / bays;
    const ub = trussU0 + ((trussU1 - trussU0) * (i + 1)) / bays;
    trussSegments.push({ u1: ua, v1: trussV1, z1: trussZ0, u2: ua, v2: trussV1, z2: trussZ1 });
    trussSegments.push({ u1: ua, v1: trussV1, z1: trussZ0, u2: ub, v2: trussV1, z2: trussZ1 });
    trussSegments.push({ u1: ub, v1: trussV1, z1: trussZ0, u2: ua, v2: trussV1, z2: trussZ1 });

    const va = trussV0 + ((trussV1 - trussV0) * i) / bays;
    const vb = trussV0 + ((trussV1 - trussV0) * (i + 1)) / bays;
    trussSegments.push({ u1: trussU1, v1: va, z1: trussZ0, u2: trussU1, v2: va, z2: trussZ1 });
    trussSegments.push({ u1: trussU1, v1: va, z1: trussZ0, u2: trussU1, v2: vb, z2: trussZ1 });
    trussSegments.push({ u1: trussU1, v1: vb, z1: trussZ0, u2: trussU1, v2: va, z2: trussZ1 });
  }
  // Light roof cross-ribs
  for (let i = 1; i < 4; i++) {
    const u = trussU0 + ((trussU1 - trussU0) * i) / 4;
    trussSegments.push({ u1: u, v1: trussV0, z1: trussZ1, u2: u, v2: trussV1, z2: trussZ1 });
  }

  return (
    <svg
      viewBox="0 0 326 396"
      className="w-full max-w-[330px] h-auto mx-auto select-none overflow-visible"
      role="img"
      aria-label="Mô hình kiến trúc 3D Isometric phân bổ diện tích sàn CR5-1B"
    >
      <defs>
        {/* Translucent architectural glass gradients */}
        <linearGradient id="isoTowerLeft" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.92" />
          <stop offset="50%" stopColor="#3B82F6" stopOpacity="0.86" />
          <stop offset="100%" stopColor="#2563EB" stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id="isoTowerRight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2563EB" stopOpacity="0.92" />
          <stop offset="55%" stopColor="#1D4ED8" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#1E40AF" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="isoPodiumLeft" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#34D399" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id="isoPodiumRight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#10B981" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#047857" stopOpacity="0.94" />
        </linearGradient>
        <linearGradient id="isoGfLeft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id="isoGfRight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.94" />
          <stop offset="100%" stopColor="#D97706" stopOpacity="0.94" />
        </linearGradient>
        <linearGradient id="isoGfGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id="isoBfLeft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#64748B" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#475569" stopOpacity="0.96" />
        </linearGradient>
        <linearGradient id="isoBfRight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#475569" stopOpacity="0.94" />
          <stop offset="100%" stopColor="#334155" stopOpacity="0.98" />
        </linearGradient>
        <linearGradient id="isoGlassSheen" x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.32" />
          <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <filter id="isoSoftGlow" x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="3" stdDeviation="3.5" floodColor="#0F172A" floodOpacity="0.22" />
        </filter>
        <filter id="isoAmberGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Subtle architectural elevation grid backdrop */}
      <g opacity="0.45" stroke="#CBD5E1" strokeWidth="0.6" strokeDasharray="2 3">
        {[58, 128, 198, 268, 304].map((y) => (
          <line key={y} x1="14" y1={y} x2="236" y2={y} />
        ))}
      </g>

      {/* Left architectural elevation ticks */}
      <g fontSize="7.5" fill="#94A3B8" className="font-mono">
        <text x="12" y="21">+97.4m</text>
        <text x="12" y="62">+88.9m</text>
        <text x="12" y="236">+14.5m</text>
        <text x="12" y="302">±0.0m</text>
        <text x="12" y="346">-4.5m</text>
      </g>

      {/* ─── LAYER 1: SUBSURFACE CUTAWAY & BASEMENT BF1 ─── */}
      <g
        onMouseEnter={() => onHover('BF1')}
        onMouseLeave={() => onHover(null)}
        className="cursor-pointer transition-opacity duration-200"
        style={{
          opacity: isDim('BF1') ? 0.52 : 1,
          filter: isHi('BF1') ? 'url(#isoSoftGlow)' : undefined,
        }}
      >
        {/* Ground cast shadow beneath cutaway */}
        <polygon
          points={pStr([pt(-58, 56, -45), pt(58, 56, -45), pt(58, -50, -45), pt(-58, -50, -45)])}
          fill="#94A3B8"
          fillOpacity="0.22"
        />

        {/* Deep earth soil slice behind diaphragm wall */}
        <polygon points={soil.left} fill="#A8A29E" fillOpacity="0.18" stroke="#94A3B8" strokeWidth="0.6" />
        <polygon points={soil.right} fill="#78716C" fillOpacity="0.2" stroke="#94A3B8" strokeWidth="0.6" />

        {/* Concrete mat foundation slab */}
        <polygon points={bfBase.top} fill="#475569" />
        <polygon points={bfBase.left} fill="#334155" />
        <polygon points={bfBase.right} fill="#1E293B" />

        {/* Basement BF1 outer shell (translucent slate cutaway) */}
        <polygon points={bfBox.top} fill="#94A3B8" fillOpacity="0.6" />
        <polygon points={bfBox.left} fill="url(#isoBfLeft)" stroke="#CBD5E1" strokeWidth="0.7" />
        <polygon points={bfBox.right} fill="url(#isoBfRight)" stroke="#94A3B8" strokeWidth="0.7" />

        {/* Diaphragm wall vertical panel joints */}
        {[-34, -22, -10, 2, 14, 26, 38].map((u) => {
          const l = line3(u, 40, -40, u, 40, -2);
          return (
            <line
              key={`dwl-${u}`}
              {...l}
              stroke="#E2E8F0"
              strokeWidth="0.55"
              strokeOpacity="0.32"
            />
          );
        })}
        {[-28, -16, -4, 8, 20, 32].map((v) => {
          const l = line3(46, v, -40, 46, v, -2);
          return (
            <line
              key={`dwr-${v}`}
              {...l}
              stroke="#CBD5E1"
              strokeWidth="0.55"
              strokeOpacity="0.26"
            />
          );
        })}

        {/* Interior concrete columns & parking lane markings (cutaway effect) */}
        {[-28, -8, 12, 32].map((u) => {
          const col = isoBox(u - 2.5, u + 2.5, 32, 36, -39, -5);
          return (
            <g key={`bfcol-${u}`} opacity="0.65">
              <polygon points={col.left} fill="#CBD5E1" />
              <polygon points={col.right} fill="#94A3B8" />
            </g>
          );
        })}
        {/* Parking bays dashed stripes */}
        {[-32, -18, -4, 10, 24].map((u) => {
          const stripe = line3(u, 39.8, -32, u + 9, 39.8, -32);
          return (
            <line
              key={`park-${u}`}
              {...stripe}
              stroke="#FDE047"
              strokeWidth="0.8"
              strokeOpacity="0.55"
              strokeDasharray="2 1.5"
            />
          );
        })}
        {/* Subtle parked car silhouettes on left cutaway */}
        {[-26, -12, 16].map((u) => {
          const car = isoBox(u, u + 8, 36, 39.2, -37, -30);
          return (
            <g key={`car-${u}`} opacity="0.72">
              <polygon points={car.left} fill="#E2E8F0" />
              <polygon points={car.top} fill="#F8FAFC" />
            </g>
          );
        })}
        {/* Underground MEP water tank outline on right cutaway */}
        <polygon
          points={pStr([pt(46.2, -34, -36), pt(46.2, -8, -36), pt(46.2, -8, -14), pt(46.2, -34, -14)])}
          fill="#38BDF8"
          fillOpacity="0.22"
          stroke="#7DD3FC"
          strokeWidth="0.75"
        />
        {/* Internal slab line separating BF level */}
        <line {...line3(-46, 40, -21, 46, 40, -21)} stroke="#E2E8F0" strokeWidth="0.6" strokeOpacity="0.35" />
      </g>

      {/* ─── GROUND PLAZA & LANDSCAPING (z = 0) ─── */}
      <g pointerEvents="none">
        <polygon points={plaza.top} fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="0.6" />
        <polygon points={plaza.left} fill="#CBD5E1" />
        <polygon points={plaza.right} fill="#94A3B8" />
        {/* Landscaped sidewalk green strips */}
        <polygon
          points={pStr([pt(-58, 42, 0.3), pt(58, 42, 0.3), pt(58, 51, 0.3), pt(-58, 51, 0.3)])}
          fill="#86EFAC"
          fillOpacity="0.55"
        />
        <polygon
          points={pStr([pt(49, -46, 0.3), pt(59, -46, 0.3), pt(59, 44, 0.3), pt(49, 44, 0.3)])}
          fill="#86EFAC"
          fillOpacity="0.45"
        />
        {/* Subtle stylized sidewalk trees */}
        {[
          [-46, 46],
          [-20, 46],
          [16, 46],
          [42, 46],
          [54, -22],
          [54, 18],
        ].map(([u, v], i) => {
          const c = pt(u, v, 5);
          return (
            <g key={`tree-${i}`}>
              <circle cx={c.x} cy={c.y + 3} r="3.6" fill="#0F172A" fillOpacity="0.12" />
              <circle cx={c.x} cy={c.y} r="4.2" fill="#22C55E" fillOpacity="0.72" />
              <circle cx={c.x - 1.2} cy={c.y - 1.2} r="1.8" fill="#86EFAC" fillOpacity="0.85" />
            </g>
          );
        })}
      </g>

      {/* ─── LAYER 2: GROUND FLOOR 1F GF (Glowing Amber) ─── */}
      <g
        onMouseEnter={() => onHover('1F')}
        onMouseLeave={() => onHover(null)}
        className="cursor-pointer transition-opacity duration-200"
        style={{
          opacity: isDim('1F') ? 0.52 : 1,
          filter: isHi('1F') ? 'url(#isoAmberGlow)' : undefined,
        }}
      >
        <polygon points={gfBox.top} fill="#FCD34D" fillOpacity="0.88" />
        <polygon points={gfBox.left} fill="url(#isoGfLeft)" stroke="#FEF3C7" strokeWidth="0.7" />
        <polygon points={gfBox.right} fill="url(#isoGfRight)" stroke="#FDE68A" strokeWidth="0.7" />

        {/* Glowing warm glass lobby bays */}
        {[-38, -24, -10, 4, 18, 32].map((u) => (
          <polygon
            key={`gfl-${u}`}
            points={pStr([pt(u, 36.2, 2), pt(u + 10, 36.2, 2), pt(u + 10, 36.2, 22), pt(u, 36.2, 22)])}
            fill="url(#isoGfGlow)"
            stroke="#FFFBEB"
            strokeWidth="0.55"
            strokeOpacity="0.65"
          />
        ))}
        {[-30, -16, -2, 12, 26].map((v) => (
          <polygon
            key={`gfr-${v}`}
            points={pStr([pt(44.2, v, 2), pt(44.2, v + 10, 2), pt(44.2, v + 10, 22), pt(44.2, v, 22)])}
            fill="url(#isoGfGlow)"
            stroke="#FFFBEB"
            strokeWidth="0.55"
            strokeOpacity="0.6"
          />
        ))}

        {/* Architectural entrance canopy overhang (mái hiên đón) */}
        <polygon points={canopy.top} fill="#FEF3C7" stroke="#F59E0B" strokeWidth="0.6" />
        <polygon points={canopy.left} fill="#F59E0B" />
        <polygon points={canopy.right} fill="#D97706" />
        {/* Canopy support columns */}
        <line {...line3(52, 18, 0, 52, 18, 16)} stroke="#92400E" strokeWidth="1.2" />
        <line {...line3(52, -14, 0, 52, -14, 16)} stroke="#92400E" strokeWidth="1.2" />

        {/* Mezzanine glass horizontal divider */}
        <line {...line3(-44, 36.2, 16, 44, 36.2, 16)} stroke="#FFFFFF" strokeWidth="0.65" strokeOpacity="0.6" />
        <line {...line3(44.2, -36, 16, 44.2, 36, 16)} stroke="#FFFFFF" strokeWidth="0.65" strokeOpacity="0.55" />
      </g>

      {/* ─── LAYER 3: PODIUM 2F–4F (Emerald Green + Rooftop Pool) ─── */}
      <g
        onMouseEnter={() => onHover('2F-4F')}
        onMouseLeave={() => onHover(null)}
        className="cursor-pointer transition-opacity duration-200"
        style={{
          opacity: isDim('2F-4F') ? 0.52 : 1,
          filter: isHi('2F-4F') ? 'url(#isoSoftGlow)' : undefined,
        }}
      >
        {/* Podium volume */}
        <polygon points={podiumBox.top} fill="#6EE7B7" stroke="#D1FAE5" strokeWidth="0.8" />
        <polygon points={podiumBox.left} fill="url(#isoPodiumLeft)" stroke="#D1FAE5" strokeWidth="0.7" />
        <polygon points={podiumBox.right} fill="url(#isoPodiumRight)" stroke="#A7F3D0" strokeWidth="0.7" />

        {/* Podium horizontal floor slab ledges (2F, 3F, 4F) */}
        {podiumFloorZs.map((z) => (
          <g key={`podz-${z}`}>
            <line {...line3(-46, 38.2, z, 46, 38.2, z)} stroke="#ECFDF5" strokeWidth="1.15" strokeOpacity="0.85" />
            <line {...line3(46.2, -38, z, 46.2, 38, z)} stroke="#ECFDF5" strokeWidth="1.15" strokeOpacity="0.75" />
          </g>
        ))}

        {/* Vertical brise-soleil louvers (hệ lam che) */}
        {[-38, -28, -18, -8, 2, 12, 22, 32, 42].map((u) => (
          <line
            key={`lvr-l-${u}`}
            {...line3(u, 38.2, 26, u, 38.2, 72)}
            stroke="#064E3B"
            strokeWidth="0.6"
            strokeOpacity="0.4"
          />
        ))}
        {[-30, -20, -10, 0, 10, 20, 30].map((v) => (
          <line
            key={`lvr-r-${v}`}
            {...line3(46.2, v, 26, 46.2, v, 72)}
            stroke="#064E3B"
            strokeWidth="0.6"
            strokeOpacity="0.35"
          />
        ))}

        {/* Podium glass sheen */}
        <polygon points={podiumBox.left} fill="url(#isoGlassSheen)" />

        {/* Signature Infinity Swimming Pool on Podium Roof Deck (z = 72.8) */}
        <polygon points={poolOuter} fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.5" />
        <polygon points={poolWater} fill="#0EA5E9" fillOpacity="0.88" />
        {/* Pool water ripple highlights */}
        <line {...line3(33, -20, 73.2, 33, -4, 73.2)} stroke="#BAE6FD" strokeWidth="0.7" strokeOpacity="0.8" />
        <line {...line3(36.5, -10, 73.2, 36.5, 14, 73.2)} stroke="#E0F2FE" strokeWidth="0.65" strokeOpacity="0.75" />

        {/* Rooftop terrace landscaped greenery strips */}
        <polygon
          points={pStr([pt(-42, -32, 72.8), pt(-29, -32, 72.8), pt(-29, 30, 72.8), pt(-42, 30, 72.8)])}
          fill="#22C55E"
          fillOpacity="0.45"
        />
        <polygon
          points={pStr([pt(-22, 26, 72.8), pt(22, 26, 72.8), pt(22, 34, 72.8), pt(-22, 34, 72.8)])}
          fill="#22C55E"
          fillOpacity="0.52"
        />
      </g>

      {/* ─── LAYER 4: SLENDER RESIDENTIAL TOWER 5F–24F (Royal Blue, 20 floors) ─── */}
      <g
        onMouseEnter={() => onHover('5F-24F')}
        onMouseLeave={() => onHover(null)}
        className="cursor-pointer transition-opacity duration-200"
        style={{
          opacity: isDim('5F-24F') ? 0.52 : 1,
          filter: isHi('5F-24F') ? 'url(#isoSoftGlow)' : undefined,
        }}
      >
        {/* Tower cast shadow on podium deck */}
        <polygon
          points={pStr([pt(-25, -24, 72.4), pt(25, -24, 72.4), pt(29, -20, 72.4), pt(29, 27, 72.4), pt(-25, 24, 72.4)])}
          fill="#0F172A"
          fillOpacity="0.12"
        />

        {/* Tower shell */}
        <polygon points={towerBox.top} fill="#93C5FD" stroke="#DBEAFE" strokeWidth="0.8" />
        <polygon points={towerBox.left} fill="url(#isoTowerLeft)" stroke="#BFDBFE" strokeWidth="0.7" />
        <polygon points={towerBox.right} fill="url(#isoTowerRight)" stroke="#93C5FD" strokeWidth="0.7" />

        {/* Subtle inner elevator core silhouette (translucent glass effect) */}
        <polygon
          points={pStr([pt(-8, 24, 74), pt(8, 24, 74), pt(8, 24, 266), pt(-8, 24, 266)])}
          fill="#1E3A8A"
          fillOpacity="0.18"
        />

        {/* 20 crisp horizontal slab lines & balcony shadow bands */}
        {towerFloorZs.map((z, idx) => (
          <g key={`twf-${idx}`}>
            <line
              {...line3(-25, 24.2, z, 25, 24.2, z)}
              stroke="#EFF6FF"
              strokeWidth={idx % 5 === 4 ? 1.1 : 0.65}
              strokeOpacity={idx % 5 === 4 ? 0.9 : 0.58}
            />
            <line
              {...line3(25.2, -24, z, 25.2, 24, z)}
              stroke="#DBEAFE"
              strokeWidth={idx % 5 === 4 ? 1.0 : 0.6}
              strokeOpacity={idx % 5 === 4 ? 0.85 : 0.5}
            />
            {/* Slender recessed balcony strips on front-left */}
            <line
              {...line3(-19, 24.3, z - 2.6, -7, 24.3, z - 2.6)}
              stroke="#1E3A8A"
              strokeWidth="1.2"
              strokeOpacity="0.28"
            />
            <line
              {...line3(7, 24.3, z - 2.6, 19, 24.3, z - 2.6)}
              stroke="#1E3A8A"
              strokeWidth="1.2"
              strokeOpacity="0.28"
            />
          </g>
        ))}

        {/* Vertical curtain-wall mullions */}
        {[-16, -8, 0, 8, 16].map((u) => (
          <line
            key={`tm-l-${u}`}
            {...line3(u, 24.2, 72, u, 24.2, 268)}
            stroke="#DBEAFE"
            strokeWidth="0.55"
            strokeOpacity={u === 0 ? 0.72 : 0.35}
          />
        ))}
        {[-16, -8, 0, 8, 16].map((v) => (
          <line
            key={`tm-r-${v}`}
            {...line3(25.2, v, 72, 25.2, v, 268)}
            stroke="#BFDBFE"
            strokeWidth="0.5"
            strokeOpacity={v === 0 ? 0.65 : 0.3}
          />
        ))}

        {/* Architectural diagonal glass sheen */}
        <polygon points={towerBox.left} fill="url(#isoGlassSheen)" />
      </g>

      {/* ─── LAYER 5: ROOFTOP ENCLOSURE RF & OPEN STEEL TRUSS CROWN (+97.4m) ─── */}
      <g
        onMouseEnter={() => onHover('RF')}
        onMouseLeave={() => onHover(null)}
        className="cursor-pointer transition-opacity duration-200"
        style={{
          opacity: isDim('RF') ? 0.52 : 1,
          filter: isHi('RF') ? 'url(#isoSoftGlow)' : undefined,
        }}
      >
        {/* Penthouse machine room core */}
        <polygon points={roofCore.top} fill="#C4B5FD" stroke="#EDE9FE" strokeWidth="0.7" />
        <polygon points={roofCore.left} fill="#8B5CF6" fillOpacity="0.92" stroke="#DDD6FE" strokeWidth="0.65" />
        <polygon points={roofCore.right} fill="#6D28D9" fillOpacity="0.95" stroke="#C4B5FD" strokeWidth="0.65" />

        {/* Delicate open steel space-frame crown truss (+97.4m) */}
        {trussSegments.map((seg, i) => {
          const l = line3(seg.u1, seg.v1, seg.z1, seg.u2, seg.v2, seg.z2);
          return (
            <line
              key={`tr-${i}`}
              {...l}
              stroke="#7C3AED"
              strokeWidth={i < 12 ? 1.05 : 0.65}
              strokeOpacity={i < 12 ? 0.92 : 0.72}
              strokeLinecap="round"
            />
          );
        })}
      </g>

      {/* ─── RIGHT LEADER LINES & PERCENTAGE MARKERS ─── */}
      <g>
        {FLOOR_GROUPS.map((g) => {
          const anchor = anchors[g.id];
          const active = isHi(g.id);
          const midX = 248;
          const endX = 266;
          return (
            <g
              key={`leader-${g.id}`}
              onMouseEnter={() => onHover(g.id)}
              onMouseLeave={() => onHover(null)}
              className="cursor-pointer transition-opacity duration-200"
              style={{ opacity: isDim(g.id) ? 0.35 : 1 }}
            >
              <path
                d={`M ${anchor.x.toFixed(1)} ${anchor.y.toFixed(1)} L ${midX} ${g.leaderY} L ${endX} ${g.leaderY}`}
                fill="none"
                stroke={g.accentHex}
                strokeWidth={active ? 1.6 : 1}
                strokeDasharray={active ? undefined : '2.5 2'}
              />
              <circle
                cx={anchor.x}
                cy={anchor.y}
                r={active ? 3.8 : 2.8}
                fill={g.accentHex}
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />
              <circle cx={endX} cy={g.leaderY} r="2" fill={g.accentHex} />
              <rect
                x={endX + 6}
                y={g.leaderY - 9}
                width="44"
                height="18"
                rx="9"
                fill={active ? g.accentHex : '#FFFFFF'}
                stroke={g.accentHex}
                strokeWidth="1"
              />
              <text
                x={endX + 28}
                y={g.leaderY + 3.2}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill={active ? '#FFFFFF' : g.accentHex}
                className="font-mono"
              >
                {g.sharePct.toFixed(1)}%
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
};

export const Cr5IsometricFloorAllocation: React.FC<Cr5IsometricFloorAllocationProps> = ({
  lang,
}) => {
  const [hoveredId, setHoveredId] = useState<FloorGroupId | null>(null);
  const [showDetailedTable, setShowDetailedTable] = useState(false);

  return (
    <section className="xl:col-span-6 bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[15px] font-bold text-[#0F172A]">
            {tr(
              lang,
              '1.3 Phân bổ Diện tích Sàn GFA & CFA theo Tầng',
              '1.3 Floor Area Allocation (GFA & CFA)',
              '1.3 各楼层建筑面积 GFA & CFA 分配'
            )}
          </h3>
          <p className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">
            CFA 25.218,32 m² · GFA 22.513,46 m² · 01B + 24F + Tum
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowDetailedTable((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#E2E8F0] text-xs font-medium text-[#334155] hover:text-[#2563EB] transition-colors cursor-pointer whitespace-nowrap"
        >
          {showDetailedTable
            ? tr(lang, 'Thu gọn bảng', 'Compact view', '收起明细')
            : tr(lang, 'Bảng chi tiết', 'Full table', '展开明细')}
          {showDetailedTable ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Main Split: Slender 3D Isometric Architectural Tower | Right Data Cards */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center flex-1">
        <div className="md:col-span-6 flex items-center justify-center rounded-xl bg-linear-to-b from-[#F8FAFC] via-[#F8FAFC] to-[#F1F5F9]/70 border border-[#E2E8F0]/70 p-2 sm:p-3">
          <SlenderIsometricTowerSvg activeId={hoveredId} onHover={setHoveredId} />
        </div>

        <div className="md:col-span-6 flex flex-col gap-2.5">
          {FLOOR_GROUPS.map((row) => {
            const isActive = hoveredId === row.id;
            const showBar = row.id === '5F-24F' && row.barColor;
            return (
              <div
                key={row.id}
                onMouseEnter={() => setHoveredId(row.id)}
                onMouseLeave={() => setHoveredId(null)}
                className={`rounded-xl border px-3.5 py-2.5 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#F8FAFC] border-[#94A3B8] shadow-xs'
                    : 'bg-white border-[#E2E8F0] hover:border-[#CBD5E1]'
                }`}
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${row.dotBg}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0F172A] truncate">
                        {tr(lang, row.labelVi, row.labelEn, row.labelZh)}
                      </div>
                      <div className="text-[10.5px] text-[#64748B] truncate">
                        {tr(lang, row.subVi, row.subEn, row.subZh)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="text-xs font-bold text-[#0F172A] font-mono whitespace-nowrap">
                      {row.cfa}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-mono text-[10.5px] font-bold ${row.pillBg} ${row.pillText}`}
                    >
                      {row.sharePct.toFixed(1)}%
                    </span>
                  </div>
                </div>
                {showBar && (
                  <div className="mt-2 h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                    <div
                      className={`h-full ${row.barColor} rounded-full transition-all duration-300`}
                      style={{ width: `${row.sharePct}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Expandable full 8-level GFA/CFA breakdown table */}
      {showDetailedTable && (
        <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl mt-1">
          <table className="w-full text-left border-collapse min-w-[640px] text-xs">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] text-[10.5px] uppercase">
                <th className="py-2 px-3 font-semibold">{tr(lang, 'Tầng', 'Level', '楼层')}</th>
                <th className="py-2 px-3 font-semibold">{tr(lang, 'Cao độ', 'Elevation', '标高')}</th>
                <th className="py-2 px-3 font-semibold text-right">GFA</th>
                <th className="py-2 px-3 font-semibold text-right">CFA</th>
                <th className="py-2 px-3 font-semibold">{tr(lang, 'Công năng', 'Function', '功能')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {GFA_FLOOR_ALLOCATION_TABLE.map((row) => (
                <tr key={row.levelCode} className="hover:bg-[#F8FAFC]">
                  <td className="py-2 px-3 font-mono font-bold text-[#2563EB] whitespace-nowrap">
                    {row.levelCode}
                  </td>
                  <td className="py-2 px-3 font-mono text-[#475569] whitespace-nowrap">
                    {row.elevationRange}
                  </td>
                  <td className="py-2 px-3 font-mono text-right text-[#059669] tabular-nums whitespace-nowrap">
                    {row.gfaM2}
                  </td>
                  <td className="py-2 px-3 font-mono text-right font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                    {row.cfaM2}
                  </td>
                  <td className="py-2 px-3 text-[#475569]">
                    {tr(lang, row.functionVi, row.functionEn)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
