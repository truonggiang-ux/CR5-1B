import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  HardHat,
  Home,
  Layers,
  MapPin,
  Maximize2,
  Ruler,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
  X,
  Compass,
  FileText,
  FlaskConical,
  Briefcase,
} from 'lucide-react';
import {
  PortalData,
  PortalViewId,
  HERO_IMAGE_URI,
  CONFIG,
  PMImprovementProposal,
} from '../utils/cr5PortalData';
import { Cr5IsometricFloorAllocation } from './Cr5IsometricFloorAllocation';
import { type AppLanguage } from '../utils/projectAiAssistantLogic';
import { tr } from '../utils/cr5I18nZh';

import restoredPerspectiveImg from '../assets/images/cr5_1b_restored_clean.png';

interface PortalGeneralInfoViewProps {
  data: PortalData;
  lang: AppLanguage;
  onApplyProposal?: (proposal: PMImprovementProposal) => void;
  onSwitchView?: (view: PortalViewId) => void;
}

function parseVnDate(raw?: string): Date | null {
  if (!raw) return null;
  const match = raw.trim().match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  return Number.isNaN(d.getTime()) ? null : d;
}

const CONTRACT_START = new Date(Date.UTC(2026, 1, 25)); // 25/02/2026
const CONTRACT_TOTAL_DAYS = 483;

interface RadialGaugeProps {
  percent: number;
  label: string;
}

const GlowingRadialGauge: React.FC<RadialGaugeProps> = ({ percent, label }) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div className="relative w-40 h-40 mx-auto">
      <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id="cr5HeroGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F97316" />
            <stop offset="35%" stopColor="#EC4899" />
            <stop offset="68%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
          <filter id="cr5GaugeGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle
          cx="75"
          cy="75"
          r={radius}
          fill="none"
          stroke="rgba(148,163,184,0.18)"
          strokeWidth="12"
        />
        <circle
          cx="75"
          cy="75"
          r={radius}
          fill="none"
          stroke="url(#cr5HeroGaugeGrad)"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          filter="url(#cr5GaugeGlow)"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
        <span className="text-3xl font-extrabold tracking-tight text-white tabular-nums leading-none">
          {clamped.toFixed(1)}%
        </span>
        <span className="text-[10px] font-semibold tracking-wider uppercase text-slate-300 mt-1.5 leading-tight">
          {label}
        </span>
      </div>
    </div>
  );
};

interface SCurveChartProps {
  actualPct: number;
  plannedPct: number;
  elapsedRatio: number;
  reportDate: string;
  lang: AppLanguage;
}

const SCurveChart: React.FC<SCurveChartProps> = ({
  actualPct,
  plannedPct,
  elapsedRatio,
  reportDate,
  lang,
}) => {
  const width = 420;
  const height = 225;
  const pad = { top: 24, right: 20, bottom: 32, left: 36 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const toX = (t: number) => pad.left + Math.max(0, Math.min(1, t)) * plotW;
  const toY = (pct: number) =>
    pad.top + plotH - (Math.max(0, Math.min(100, pct)) / 100) * plotH;

  // Classic logistic S-curve representing planned cumulative progress
  const logistic = (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 100;
    const raw = (x: number) => 1 / (1 + Math.exp(-8.2 * (x - 0.5)));
    const min = raw(0);
    const max = raw(1);
    return ((raw(t) - min) / (max - min)) * 100;
  };

  const plannedSamples = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    return { t, pct: logistic(t) };
  });

  const plannedPath = plannedSamples
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(p.t).toFixed(1)} ${toY(p.pct).toFixed(1)}`)
    .join(' ');

  const currentT = Math.max(0.08, Math.min(0.95, elapsedRatio));
  const actualCount = 14;
  const actualSamples = Array.from({ length: actualCount }, (_, i) => {
    const u = i / (actualCount - 1);
    const t = u * currentT;
    const base = logistic(t);
    const endTarget = Math.max(0, Math.min(100, actualPct));
    const currentBase = Math.max(1, logistic(currentT));
    const scaled = Math.min(100, base * (endTarget / currentBase));
    return { t, pct: i === actualCount - 1 ? endTarget : scaled };
  });

  const actualPath = actualSamples
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(p.t).toFixed(1)} ${toY(p.pct).toFixed(1)}`)
    .join(' ');

  const actualAreaPath = `${actualPath} L ${toX(currentT).toFixed(1)} ${toY(0).toFixed(1)} L ${toX(0).toFixed(1)} ${toY(0).toFixed(1)} Z`;

  const currentX = toX(currentT);
  const currentY = toY(actualPct);
  const plannedAtNowY = toY(plannedPct);
  const calloutX = Math.min(Math.max(currentX - 42, pad.left + 4), width - pad.right - 96);
  const calloutY = Math.max(currentY - 40, pad.top);

  const xTicks = [
    { t: 0, label: '02/26' },
    { t: 0.25, label: '06/26' },
    { t: 0.5, label: '10/26' },
    { t: 0.75, label: '03/27' },
    { t: 1, label: '09/27' },
  ];

  const yTicks = [0, 25, 50, 75, 100];

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-[11px] text-[#64748B]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#334155]">
            <span className="w-4 h-0.5 border-t-2 border-dashed border-[#94A3B8] inline-block" />
            {tr(lang, 'Kế hoạch', 'Planned', '计划')}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[#0F172A]">
            <span className="w-4 h-0.5 bg-[#0D9488] rounded inline-block" />
            {tr(lang, 'Thực tế', 'Actual', '实际')}
          </span>
        </div>
        <span className="font-mono text-[10.5px] text-[#64748B] tabular-nums">
          {tr(lang, 'Mốc:', 'As of:', '截止:')} {reportDate}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="S-Curve planned vs actual progress chart"
      >
        <defs>
          <linearGradient id="cr5SCurveFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines */}
        {yTicks.map((val) => (
          <g key={val}>
            <line
              x1={pad.left}
              y1={toY(val)}
              x2={width - pad.right}
              y2={toY(val)}
              stroke="#E2E8F0"
              strokeWidth="1"
              strokeDasharray={val === 0 ? undefined : '3 3'}
            />
            <text
              x={pad.left - 8}
              y={toY(val) + 3.5}
              textAnchor="end"
              fontSize="10"
              fill="#64748B"
              className="font-mono"
            >
              {val}%
            </text>
          </g>
        ))}

        {/* X axis ticks */}
        {xTicks.map((tk) => (
          <text
            key={tk.label}
            x={toX(tk.t)}
            y={height - 10}
            textAnchor={tk.t === 0 ? 'start' : tk.t === 1 ? 'end' : 'middle'}
            fontSize="10"
            fill="#64748B"
            className="font-mono"
          >
            {tk.label}
          </text>
        ))}

        {/* Vertical marker at current report date */}
        <line
          x1={currentX}
          y1={pad.top}
          x2={currentX}
          y2={toY(0)}
          stroke="#CBD5E1"
          strokeWidth="1"
          strokeDasharray="3 3"
        />

        {/* Planned dashed line */}
        <path
          d={plannedPath}
          fill="none"
          stroke="#94A3B8"
          strokeWidth="2"
          strokeDasharray="5 4"
        />

        {/* Actual area fill + curve */}
        <path d={actualAreaPath} fill="url(#cr5SCurveFill)" />
        <path
          d={actualPath}
          fill="none"
          stroke="#0D9488"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Planned dot at current date */}
        <circle cx={currentX} cy={plannedAtNowY} r="3.5" fill="#94A3B8" stroke="#FFFFFF" strokeWidth="1.5" />

        {/* Actual highlight dot */}
        <circle cx={currentX} cy={currentY} r="8" fill="#14B8A6" fillOpacity="0.22" />
        <circle cx={currentX} cy={currentY} r="4.5" fill="#0D9488" stroke="#FFFFFF" strokeWidth="2" />

        {/* Highlight callout badge */}
        <g transform={`translate(${calloutX}, ${calloutY})`}>
          <rect width="92" height="28" rx="6" fill="#0F172A" />
          <text
            x="46"
            y="12.5"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fill="#2DD4BF"
            className="font-mono"
          >
            {actualPct.toFixed(1)}%
          </text>
          <text
            x="46"
            y="23"
            textAnchor="middle"
            fontSize="8.5"
            fill="#CBD5E1"
            className="font-mono"
          >
            {reportDate}
          </text>
        </g>
      </svg>
    </div>
  );
};

export const PortalGeneralInfoView: React.FC<PortalGeneralInfoViewProps> = ({
  data,
  lang,
  onSwitchView,
}) => {
  const [heroSrc, setHeroSrc] = useState<string>(restoredPerspectiveImg);
  const [isLightboxOpen, setIsLightboxOpen] = useState<boolean>(false);
  const [infoCategoryFilter, setInfoCategoryFilter] = useState<string>('ALL');
  const [isLegalExpanded, setIsLegalExpanded] = useState<boolean>(false);

  const infoList = data.tables.info || [];
  const st = data.stats;

  // Dynamic project schedule & progress computations from live PortalData
  const metrics = useMemo(() => {
    const actualPct = Number.isFinite(parseFloat(st.overallProgress))
      ? parseFloat(st.overallProgress)
      : 0;
    const rawPlanned = parseFloat(st.overallPlanned);
    const reportDateObj = parseVnDate(st.overallVerifiedDate) ?? new Date(Date.UTC(2026, 9, 31));
    const diffMs = reportDateObj.getTime() - CONTRACT_START.getTime();
    const elapsedDays = Math.max(
      1,
      Math.min(CONTRACT_TOTAL_DAYS, Math.round(diffMs / (1000 * 60 * 60 * 24)))
    );
    const elapsedRatio = elapsedDays / CONTRACT_TOTAL_DAYS;
    const plannedPct = Number.isFinite(rawPlanned) && rawPlanned > 0
      ? rawPlanned
      : Math.min(100, elapsedRatio * 100);
    const deltaPct = actualPct - plannedPct;
    const isOnTrack = deltaPct >= -5;

    // Derive category progress dynamically from elevationFloors (if present) or areaProgress
    const floors = data.elevationFloors || [];
    const hasFloors = floors.length > 0;
    const structurePct = hasFloors
      ? floors.reduce((sum, f) => sum + (f.structurePct || 0), 0) / floors.length
      : Math.min(100, data.areaProgress[0]?.actual ?? actualPct);
    const finishingPct = hasFloors
      ? floors.reduce((sum, f) => sum + (f.finishesPct || 0), 0) / floors.length
      : Math.min(100, data.areaProgress[1]?.actual ?? actualPct * 0.45);
    const mepPct = hasFloors
      ? floors.reduce((sum, f) => sum + (f.mepPct || 0), 0) / floors.length
      : Math.min(100, actualPct * 0.55);
    const docsPct = Number.isFinite(parseFloat(st.approvalRate))
      ? parseFloat(st.approvalRate)
      : 0;

    // Compute MS-02 progress (BF1 .. L11 structure completion average)
    const lowerFloors = floors.filter((f) => {
      if (f.code === 'BF1') return true;
      const m = f.code.match(/^L(\d+)$/);
      return m ? Number(m[1]) <= 11 : false;
    });
    const ms02Pct = lowerFloors.length > 0
      ? Math.round(
          lowerFloors.reduce((s, f) => s + (f.structurePct || 0), 0) / lowerFloors.length
        )
      : Math.round(structurePct);

    // Find highest active floor for label
    const activeFloorCodes = floors
      .filter((f) => (f.structurePct || 0) > 0)
      .map((f) => {
        if (f.code === 'BF1') return 0;
        const m = f.code.match(/^L(\d+)$/);
        return m ? Number(m[1]) : -1;
      })
      .filter((n) => n >= 0);
    const highestFloorNum = activeFloorCodes.length > 0 ? Math.max(...activeFloorCodes) : 11;

    return {
      actualPct,
      plannedPct,
      deltaPct,
      isOnTrack,
      elapsedDays,
      elapsedRatio,
      structurePct,
      finishingPct,
      mepPct,
      docsPct,
      ms02Pct,
      highestFloorNum,
    };
  }, [data.areaProgress, data.elevationFloors, st.approvalRate, st.overallPlanned, st.overallProgress, st.overallVerifiedDate]);

  const categoryBars = [
    {
      label: tr(lang, 'Kết cấu (Structure)', 'Structure', '主体结构'),
      pct: metrics.structurePct,
      status:
        metrics.structurePct >= 50
          ? tr(lang, 'Tiến độ tốt', 'Strong pace', '进展良好')
          : tr(lang, 'Đang triển khai', 'In progress', '施工中'),
      gradient: 'from-[#2563EB] to-[#06B6D4]',
      textColor: 'text-[#0284C7]',
    },
    {
      label: tr(lang, 'Hoàn thiện (Finishing)', 'Finishing', '装饰装修'),
      pct: metrics.finishingPct,
      status:
        metrics.finishingPct >= 25
          ? tr(lang, 'Đạt kế hoạch', 'On plan', '符合计划')
          : tr(lang, 'Giai đoạn đầu', 'Early stage', '初期阶段'),
      gradient: 'from-[#10B981] to-[#34D399]',
      textColor: 'text-[#059669]',
    },
    {
      label: tr(lang, 'Cơ điện (MEPF)', 'MEP Systems', '机电安装'),
      pct: metrics.mepPct,
      status: tr(lang, 'Đang triển khai', 'Active', '同步推进'),
      gradient: 'from-[#F59E0B] to-[#FBBF24]',
      textColor: 'text-[#D97706]',
    },
    {
      label: tr(lang, 'Hồ sơ & Pháp lý', 'Submittals & Legal', '报审与法务'),
      pct: metrics.docsPct,
      status:
        metrics.docsPct >= 75
          ? tr(lang, 'Đạt yêu cầu', 'Compliant', '达标')
          : tr(lang, 'Đang xử lý', 'Reviewing', '审核中'),
      gradient: 'from-[#7C3AED] to-[#A855F7]',
      textColor: 'text-[#7C3AED]',
    },
  ];

  const timelineMilestones = [
    {
      code: 'MS-01',
      date: '25/02/2026',
      title: tr(lang, 'Khởi công', 'Commencement', '项目开工'),
      desc: tr(
        lang,
        'Bàn giao mặt bằng & khởi công HĐ VICONS',
        'Site handover & VICONS mobilization',
        '场地移交与VICONS开工'
      ),
      status: tr(lang, 'Hoàn thành 100%', 'Completed 100%', '已完成 100%'),
      dotBg: 'bg-[#10B981] ring-[#D1FAE5]',
      cardBg: 'bg-[#ECFDF5] border-[#A7F3D0]',
      codeText: 'text-[#047857]',
      statusText: 'text-[#065F46]',
    },
    {
      code: 'MS-02',
      date: st.overallVerifiedDate,
      title: tr(
        lang,
        `Kết cấu BF–${metrics.highestFloorNum}F`,
        `Structure BF–${metrics.highestFloorNum}F`,
        `主体结构 BF–${metrics.highestFloorNum}F`
      ),
      desc: tr(
        lang,
        `Hoàn tất BTCT đến tầng ${metrics.highestFloorNum}F · ${st.manpowerTotal} nhân lực`,
        `RC active up to ${metrics.highestFloorNum}F · ${st.manpowerTotal} staff`,
        `施工至 ${metrics.highestFloorNum}F · 人力 ${st.manpowerTotal} 人`
      ),
      status: tr(
        lang,
        `Đang triển khai ${metrics.ms02Pct}%`,
        `In progress ${metrics.ms02Pct}%`,
        `施工中 ${metrics.ms02Pct}%`
      ),
      dotBg: 'bg-[#2563EB] ring-[#DBEAFE]',
      cardBg: 'bg-[#EFF6FF] border-[#BFDBFE]',
      codeText: 'text-[#1D4ED8]',
      statusText: 'text-[#1E40AF]',
    },
    {
      code: 'MS-03',
      date: '12/01/2027',
      title: tr(lang, 'Cất nóc 24F & Tum', 'Top-out 24F & Roof', '24F与屋面封顶'),
      desc: tr(
        lang,
        'Hoàn thiện toàn bộ khung kết cấu thân (+92,4m)',
        'Complete superstructure RC frame (+92.4m)',
        '完成全部主体结构 (+92.4m)'
      ),
      status: tr(lang, 'Sắp tới', 'Upcoming', '即将到来'),
      dotBg: 'bg-[#F59E0B] ring-[#FEF3C7]',
      cardBg: 'bg-[#FFFBEB] border-[#FDE68A]',
      codeText: 'text-[#B45309]',
      statusText: 'text-[#92400E]',
    },
    {
      code: 'MS-04',
      date: '30/09/2027',
      title: tr(lang, 'Bàn giao dự án', 'Handover', '竣工移交'),
      desc: tr(
        lang,
        'Nghiệm thu & bàn giao 114 căn hộ CR5-1B',
        'Inspection & handover of 114 residences',
        '114套公寓验收与移交'
      ),
      status: tr(lang, 'Tương lai', 'Planned', '计划中'),
      dotBg: 'bg-[#7C3AED] ring-[#EDE9FE]',
      cardBg: 'bg-[#F5F3FF] border-[#DDD6FE]',
      codeText: 'text-[#6D28D9]',
      statusText: 'text-[#5B21B6]',
    },
  ];


  const filteredInfoList = infoList.filter((row) => {
    if (infoCategoryFilter === 'ALL') return true;
    const idNum = parseInt(row.ID.replace(/\D/g, ''), 10) || 0;
    if (infoCategoryFilter === 'LEGAL') return [1, 2, 5, 6].includes(idNum);
    if (infoCategoryFilter === 'SCALE') return [3, 4, 9].includes(idNum);
    if (infoCategoryFilter === 'CONTRACT') return [7, 8, 10, 11].includes(idNum);
    if (infoCategoryFilter === 'CDE') return [12].includes(idNum);
    return true;
  });

  const getInfoCategoryMeta = (idStr: string) => {
    const idNum = parseInt(idStr.replace(/\D/g, ''), 10) || 0;
    if ([1, 2, 5, 6].includes(idNum)) {
      return {
        label: tr(lang, 'Pháp lý', 'Legal', '法务'),
        cls: 'bg-[#EFF6FF] text-[#1D4ED8]',
      };
    }
    if ([3, 4, 9].includes(idNum)) {
      return {
        label: tr(lang, 'Quy mô', 'Scale', '规模'),
        cls: 'bg-[#ECFDF5] text-[#047857]',
      };
    }
    if ([7, 8, 10, 11].includes(idNum)) {
      return {
        label: tr(lang, 'Hợp đồng', 'Contract', '合同'),
        cls: 'bg-[#FFFBEB] text-[#B45309]',
      };
    }
    return {
      label: tr(lang, 'CDE', 'CDE', 'CDE'),
      cls: 'bg-[#F5F3FF] text-[#6D28D9]',
    };
  };

  const handleSelectFilter = (tabId: string) => {
    setInfoCategoryFilter(tabId);
    if (!isLegalExpanded) setIsLegalExpanded(true);
  };

  return (
    <div className="space-y-5">
      {/* 1. Executive Hero Banner (3 Visual Parts) */}
      <section
        id="hero"
        className="rounded-2xl overflow-hidden bg-linear-to-br from-[#0F172A] via-[#152238] to-[#1E293B] border border-[#334155]/70 shadow-lg grid grid-cols-1 xl:grid-cols-12 items-stretch"
      >
        {/* Part 1: Left — Compact Project Overview & 2x2 Vibrant Metric Icons */}
        <div className="xl:col-span-5 p-6 sm:p-7 flex flex-col justify-between gap-5 text-white">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold tracking-wider uppercase text-[#38BDF8]">
                {tr(
                  lang,
                  'Hồ sơ Tổng quan Dự án · Lô CR5-1B',
                  'Executive Project Profile · Lot CR5-1B',
                  '项目执行总览档案 · CR5-1B 地块'
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white leading-snug">
                {tr(
                  lang,
                  'KHU THƯƠNG MẠI & NHÀ Ở HỖN HỢP CR5-1B',
                  'CR5-1B MIXED-USE COMMERCIAL & RESIDENTIAL',
                  'CR5-1B 商业与住宅综合体项目'
                )}
              </h2>
              <p className="text-xs text-slate-300 flex items-start gap-1.5 leading-relaxed">
                <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" strokeWidth={2} />
                <span>
                  {tr(
                    lang,
                    'Khu Hồ Bán Nguyệt (The Crescent), Phú Mỹ Hưng, Quận 7, TP.HCM',
                    'The Crescent Lakefront, Phu My Hung, District 7, HCMC',
                    '胡志明市第七郡富美兴半月湖区 (The Crescent)'
                  )}
                </span>
              </p>
            </div>

            {/* 2x2 Core Parameters with Vibrant Icon Boxes */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-white/[0.06] border border-white/10 flex items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-orange-500/20 border border-orange-400/30 text-orange-400 flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <div className="text-[10.5px] text-slate-400 font-medium">
                    {tr(lang, 'Quy mô', 'Scale', '规模')}
                  </div>
                  <div className="text-xs font-bold text-white truncate">
                    {tr(lang, '1B + 24F + Tum', '1B + 24F + RF', '1B+24F+屋顶')}
                  </div>
                  <div className="text-[10px] text-slate-300 tabular-nums">92,4 m</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white/[0.06] border border-white/10 flex items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-sky-500/20 border border-sky-400/30 text-sky-400 flex items-center justify-center shrink-0">
                  <Home className="w-4 h-4" strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <div className="text-[10.5px] text-slate-400 font-medium">
                    {tr(lang, 'Căn hộ', 'Apartments', '公寓数量')}
                  </div>
                  <div className="text-xs font-bold text-white tabular-nums">
                    114 {tr(lang, 'căn', 'units', '套')}
                  </div>
                  <div className="text-[10px] text-slate-300 tabular-nums">
                    324 {tr(lang, 'cư dân', 'residents', '居民')}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white/[0.06] border border-white/10 flex items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-emerald-500/20 border border-emerald-400/30 text-emerald-400 flex items-center justify-center shrink-0">
                  <Ruler className="w-4 h-4" strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <div className="text-[10.5px] text-slate-400 font-medium">
                    {tr(lang, 'Đất & MĐXD', 'Site & Coverage', '用地与密度')}
                  </div>
                  <div className="text-xs font-bold text-white tabular-nums truncate">
                    2.451,58 m²
                  </div>
                  <div className="text-[10px] text-emerald-300 tabular-nums">
                    {tr(lang, 'MĐXD 65,73%', 'FAR 9.18', '密度 65.73%')}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white/[0.06] border border-white/10 flex items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-violet-500/20 border border-violet-400/30 text-violet-400 flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <div className="text-[10.5px] text-slate-400 font-medium">
                    {tr(lang, 'Tổng sàn CFA', 'Total CFA', '总建筑面积')}
                  </div>
                  <div className="text-xs font-bold text-white tabular-nums truncate">
                    25.218,32 m²
                  </div>
                  <div className="text-[10px] text-slate-300 tabular-nums truncate">
                    GFA 22.513,46
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom strip: 3 Key Stakeholders & Contract Value */}
          <div className="pt-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-300">
              <span>
                <span className="text-slate-400">{tr(lang, 'CĐT:', 'Dev:', '业主:')}</span>{' '}
                <strong className="text-amber-300">Phú Mỹ Hưng</strong>
              </span>
              <span className="text-white/25">·</span>
              <span>
                <span className="text-slate-400">{tr(lang, 'TVGS:', 'CS:', '监理:')}</span>{' '}
                <strong className="text-sky-300">FQM</strong>
              </span>
              <span className="text-white/25">·</span>
              <span>
                <span className="text-slate-400">{tr(lang, 'NTC:', 'MC:', '总包:')}</span>{' '}
                <strong className="text-emerald-300">VICONS</strong>
              </span>
            </div>
            <span className="font-mono font-bold text-amber-300 tabular-nums">
              {tr(lang, '430,44 tỷ VND', '430.44B VND', '4,304.4亿 VND')}
            </span>
          </div>
        </div>

        {/* Part 2: Center — Daytime Architectural Perspective */}
        <div className="xl:col-span-4 relative min-h-[280px] xl:min-h-full bg-[#0B1220] group overflow-hidden">
          <img
            id="perspective"
            src={heroSrc}
            onError={() => {
              if (heroSrc !== HERO_IMAGE_URI) setHeroSrc(HERO_IMAGE_URI);
            }}
            onClick={() => setIsLightboxOpen(true)}
            alt="Phối cảnh kiến trúc ban ngày dự án CR5-1B Phú Mỹ Hưng"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[68%_center] absolute inset-0 cursor-zoom-in transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 via-transparent to-[#0F172A]/20 pointer-events-none" />

          {/* Enlarge button */}
          <div className="absolute top-3 right-3 z-10">
            <button
              type="button"
              onClick={() => setIsLightboxOpen(true)}
              aria-label="Enlarge perspective"
              className="p-1.5 rounded-lg bg-[#0F172A]/75 hover:bg-[#0F172A] text-white border border-white/15 cursor-pointer transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Bottom small caption */}
          <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2 text-white">
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate">
                {tr(
                  lang,
                  'Phối cảnh CR5-1B · Hồ Bán Nguyệt',
                  'CR5-1B · Crescent Lake View',
                  'CR5-1B 半月湖建筑透视图'
                )}
              </div>
              <div className="text-[10.5px] text-slate-300 font-mono">
                Block D · 01B + 24F
              </div>
            </div>
            <a
              href={CONFIG.PERSPECTIVE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/15 hover:bg-white/25 backdrop-blur-xs text-[10.5px] font-medium text-white shrink-0 transition-colors"
            >
              Drive
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Part 3: Right — Glowing Radial Gauge & On-Track Evaluation */}
        <div className="xl:col-span-3 p-6 flex flex-col justify-between gap-4 bg-[#0F172A]/60 xl:border-l border-t xl:border-t-0 border-white/10 text-white">
          <div className="space-y-3">
            <GlowingRadialGauge
              percent={metrics.actualPct}
              label={tr(lang, 'TIẾN ĐỘ TỔNG THỂ', 'OVERALL PROGRESS', '总体工程进度')}
            />

            <div className="text-center space-y-1.5">
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${
                  metrics.isOnTrack
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-400/35'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                <span>
                  {metrics.isOnTrack
                    ? tr(lang, 'ĐÁNH GIÁ: ĐẠT TIẾN ĐỘ (ON TRACK)', 'STATUS: ON TRACK', '评估：进度正常')
                    : tr(lang, 'CẦN THEO DÕI TIẾN ĐỘ', 'MONITOR SCHEDULE', '需加快进度')}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 tabular-nums">
                {tr(lang, 'Thực tế', 'Actual', '实际')}{' '}
                <strong className="text-white">{metrics.actualPct.toFixed(1)}%</strong> /{' '}
                {tr(lang, 'Kế hoạch', 'Plan', '计划')}{' '}
                <strong className="text-slate-200">{metrics.plannedPct.toFixed(1)}%</strong>{' '}
                <span className={metrics.deltaPct >= 0 ? 'text-emerald-300' : 'text-amber-300'}>
                  ({metrics.deltaPct >= 0 ? '+' : ''}
                  {metrics.deltaPct.toFixed(1)}%)
                </span>
              </p>
            </div>
          </div>

          {/* 3 Horizontal Sub-Metrics at Column Foot */}
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10 text-center">
            <div>
              <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                <CalendarClock className="w-3 h-3 text-sky-400" />
                {tr(lang, 'Thời gian', 'Duration', '工期')}
              </div>
              <div className="text-xs font-bold text-white font-mono mt-0.5 tabular-nums">
                {metrics.elapsedDays}/483
              </div>
              <div className="text-[9.5px] text-slate-400">{tr(lang, 'ngày', 'days', '天')}</div>
            </div>
            <div className="border-x border-white/10 px-1">
              <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                <Wallet className="w-3 h-3 text-amber-400" />
                {tr(lang, 'Hợp đồng', 'Contract', '合同额')}
              </div>
              <div className="text-xs font-bold text-white font-mono mt-0.5 tabular-nums">
                430,44
              </div>
              <div className="text-[9.5px] text-slate-400">{tr(lang, 'tỷ VND', 'B VND', '亿盾')}</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                <Users className="w-3 h-3 text-emerald-400" />
                {tr(lang, 'Nhân lực', 'Staff', '人力')}
              </div>
              <div className="text-xs font-bold text-white font-mono mt-0.5 tabular-nums">
                {st.manpowerTotal}
              </div>
              <div className="text-[9.5px] text-slate-400">{tr(lang, 'người', 'workers', '人')}</div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Middle Row (2 Columns: S-Curve & Progress Breakdown | Horizontal Timeline) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left (~58%): S-Curve + 4 Gradient Horizontal Category Bars */}
        <section className="xl:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" strokeWidth={2} />
              </span>
              <div>
                <h3 className="text-[15px] font-bold text-[#0F172A] leading-tight">
                  {tr(
                    lang,
                    'Biểu đồ Tiến độ Dự án (S-Curve & Phân tích hạng mục)',
                    'Project Progress S-Curve & Category Breakdown',
                    '项目进度 S 曲线与分项进度分析'
                  )}
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  {tr(
                    lang,
                    'So sánh đường cong kế hoạch gốc với tiến độ thực tế công trường',
                    'Planned baseline vs live field cumulative progress',
                    '对比基准计划曲线与现场实际累计进度'
                  )}
                </p>
              </div>
            </div>
            {onSwitchView && (
              <button
                type="button"
                onClick={() => onSwitchView('wbs_plan')}
                className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] inline-flex items-center gap-0.5 cursor-pointer"
              >
                {tr(lang, 'Mặt cắt KT-MC01', 'KT-MC01 Elevation', '剖面进度')}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center flex-1">
            {/* S-Curve */}
            <div className="lg:col-span-7">
              <SCurveChart
                actualPct={metrics.actualPct}
                plannedPct={metrics.plannedPct}
                elapsedRatio={metrics.elapsedRatio}
                reportDate={st.overallVerifiedDate}
                lang={lang}
              />
            </div>

            {/* 4 Gradient Horizontal Progress Bars */}
            <div className="lg:col-span-5 space-y-3.5">
              {categoryBars.map((bar) => (
                <div key={bar.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#0F172A] truncate">
                      {bar.label}
                    </span>
                    <span className={`font-mono font-bold tabular-nums shrink-0 ${bar.textColor}`}>
                      {bar.pct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#F1F5F9] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-linear-to-r ${bar.gradient} transition-all duration-500`}
                      style={{ width: `${Math.max(0, Math.min(100, bar.pct))}%` }}
                    />
                  </div>
                  <div className="text-[10.5px] text-[#64748B] font-medium">
                    {bar.status}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right (~42%): 1.2 Horizontal Contract Timeline */}
        <section className="xl:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-bold text-[#0F172A] leading-tight">
                {tr(
                  lang,
                  '1.2 Các Mốc Tiến độ Hợp đồng Chính',
                  '1.2 Main Contract Milestones',
                  '1.2 主体施工合同关键里程碑'
                )}
              </h3>
              <p className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">
                VICONS · 483 {tr(lang, 'Ngày', 'Days', '日历天')} (25/02/2026 – 30/09/2027)
              </p>
            </div>
          </div>

          {/* Horizontal Timeline Track + 4 Pastel Cards */}
          <div className="flex-1 flex flex-col justify-center">
            <div className="relative hidden sm:grid grid-cols-4 items-center mb-4 px-4">
              <div className="absolute left-8 right-8 top-1/2 -translate-y-1/2 h-1 rounded-full bg-linear-to-r from-[#10B981] via-[#2563EB] via-60% to-[#7C3AED] opacity-35" />
              {timelineMilestones.map((m) => (
                <div key={m.code} className="relative flex flex-col items-center">
                  <span
                    className={`w-5 h-5 rounded-full ring-4 ${m.dotBg} z-10 shadow-xs`}
                  />
                  <span className="mt-1.5 text-[10px] font-mono font-semibold text-[#64748B] tabular-nums">
                    {m.date}
                  </span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {timelineMilestones.map((m) => (
                <div
                  key={m.code}
                  className={`p-3.5 rounded-xl border ${m.cardBg} flex flex-col justify-between gap-2`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5">
                      <span className={`font-mono text-[10.5px] font-bold ${m.codeText}`}>
                        {m.code}
                      </span>
                      <span className="sm:hidden font-mono text-[10px] text-[#64748B] tabular-nums">
                        {m.date}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-[#0F172A] mt-0.5 leading-snug">
                      {m.title}
                    </h4>
                    <p className="text-[11px] text-[#475569] mt-1 leading-relaxed">
                      {m.desc}
                    </p>
                  </div>
                  <div className={`text-[10.5px] font-bold ${m.statusText}`}>
                    {m.status}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* 3. Bottom Row (2 Columns: 3D Isometric Floor Stack | Visual Org Chart) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left: 1.3 GFA & CFA Floor Allocation with Slender 3D Isometric Tower */}
        <Cr5IsometricFloorAllocation lang={lang} />

        {/* Right: 1.4 Hierarchical Visual Org Chart */}
        <section className="xl:col-span-6 bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-[15px] font-bold text-[#0F172A]">
              {tr(
                lang,
                '1.4 Sơ đồ Tổ chức & Đơn vị Tham gia Dự án',
                '1.4 Project Organization & Key Stakeholders',
                '1.4 项目参建单位组织架构图'
              )}
            </h3>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              {tr(
                lang,
                'Cơ cấu điều hành & phối hợp giữa Chủ đầu tư, TVGS và các nhà thầu/tư vấn',
                'Reporting and coordination structure across Developer, PM & Consultants',
                '业主、项目管理监理与总包及各专业顾问协作关系'
              )}
            </p>
          </div>

          <div className="flex-1 flex flex-col justify-center">
            {/* Top Row: Developer (Amber) & PM/CS (Blue) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative">
              <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] flex items-start gap-3 shadow-2xs">
                <span className="w-9 h-9 rounded-lg bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
                  <Briefcase className="w-4 h-4" strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#B45309]">
                    {tr(lang, 'Chủ đầu tư', 'Developer', '业主单位')}
                  </div>
                  <div className="text-sm font-bold text-[#0F172A] mt-0.5">
                    Phú Mỹ Hưng Corp.
                  </div>
                  <div className="text-[11px] text-[#78350F] mt-0.5">
                    {tr(lang, 'Phát triển & đầu tư Lô CR5-1B', 'Lot CR5-1B Project Owner', 'CR5-1B 地块开发业主')}
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] flex items-start gap-3 shadow-2xs">
                <span className="w-9 h-9 rounded-lg bg-[#DBEAFE] text-[#1D4ED8] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                    {tr(lang, 'Tư vấn Giám sát (TVGS)', 'Supervision Consultant (CS)', '监理顾问')}
                  </div>
                  <div className="text-sm font-bold text-[#0F172A] mt-0.5">
                    FQM Corporation
                  </div>
                  <div className="text-[11px] text-[#1E3A8A] mt-0.5">
                    {tr(lang, 'Giám sát thi công & ITP 3 bên', 'Site Supervision & 3-Party ITP', '施工监理与三方验收')}
                  </div>
                </div>
              </div>
            </div>

            {/* SVG Orthogonal Connector Lines */}
            <div className="hidden sm:block h-10 w-full relative" aria-hidden="true">
              <svg viewBox="0 0 600 40" className="w-full h-full" preserveAspectRatio="none">
                {/* Drop lines from Developer & PM/CS */}
                <path d="M 150 0 L 150 18 M 450 0 L 450 18" stroke="#CBD5E1" strokeWidth="2" fill="none" />
                {/* Top connecting bridge */}
                <path d="M 150 18 L 450 18" stroke="#94A3B8" strokeWidth="2" fill="none" />
                {/* Center stem down */}
                <path d="M 300 18 L 300 24" stroke="#94A3B8" strokeWidth="2" fill="none" />
                {/* Lower horizontal distribution bar to 3 columns */}
                <path d="M 100 24 L 500 24" stroke="#CBD5E1" strokeWidth="2" fill="none" />
                <path d="M 100 24 L 100 40 M 300 24 L 300 40 M 500 24 L 500 40" stroke="#CBD5E1" strokeWidth="2" fill="none" />
              </svg>
            </div>
            <div className="sm:hidden h-4" />

            {/* Bottom Row: Main Contractor (Green), Design (Purple), Testing/Monitoring (Orange) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] space-y-1.5 shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-md bg-[#D1FAE5] text-[#047857] flex items-center justify-center shrink-0">
                    <HardHat className="w-3.5 h-3.5" strokeWidth={2} />
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#047857]">
                    {tr(lang, 'Nhà thầu chính', 'Main Contractor', '施工总包')}
                  </span>
                </div>
                <div className="text-sm font-bold text-[#0F172A]">VICONS</div>
                <p className="text-[10.5px] text-[#065F46] leading-relaxed">
                  {tr(
                    lang,
                    'HĐ 26-CC-0141-CT · Kết cấu, Hoàn thiện & MEP',
                    'Structure, Finishes & MEPF Package',
                    '主体结构、精装与机电工程'
                  )}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] space-y-1.5 shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-md bg-[#EDE9FE] text-[#6D28D9] flex items-center justify-center shrink-0">
                    <Compass className="w-3.5 h-3.5" strokeWidth={2} />
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#6D28D9]">
                    {tr(lang, 'Tư vấn Thiết kế', 'Design', '设计顾问')}
                  </span>
                </div>
                <div className="text-xs font-bold text-[#0F172A]">
                  SWA · TW-Asia · ASP
                </div>
                <p className="text-[10.5px] text-[#5B21B6] leading-relaxed">
                  {tr(
                    lang,
                    'Kiến trúc, Kết cấu, MEPF & Cảnh quan WTD',
                    'Architecture, Structure, MEP & WTD Landscape',
                    '建筑、结构、机电与景观设计'
                  )}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] space-y-1.5 shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-md bg-[#FFEDD5] text-[#C2410C] flex items-center justify-center shrink-0">
                    <FlaskConical className="w-3.5 h-3.5" strokeWidth={2} />
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#C2410C]">
                    {tr(lang, 'Kiểm định & QT', 'Testing', '检测与监测')}
                  </span>
                </div>
                <div className="text-xs font-bold text-[#0F172A]">
                  Bách Khoa · Thịnh Phát
                </div>
                <p className="text-[10.5px] text-[#9A3412] leading-relaxed">
                  {tr(
                    lang,
                    'Địa chất, Thẩm tra Trí Việt & Quan trắc',
                    'Geotech, Tri Viet Verification & Monitoring',
                    '勘察、审图智越与沉降监测'
                  )}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 1.5 — Collapsible Compact Legal & Dossier Register */}
      <section className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#334155] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <h3 className="text-[15px] font-bold text-[#0F172A] truncate">
                {tr(
                  lang,
                  `1.5 Hồ sơ Pháp lý, Quy mô & Thông số Gói thầu (${infoList.length} mục)`,
                  `1.5 Legal Dossier & Project Register (${infoList.length} items)`,
                  `1.5 项目法律文件与合同台账 (${infoList.length} 项)`
                )}
              </h3>
              <p className="text-[11px] text-[#64748B]">
                {tr(
                  lang,
                  'Danh mục tra cứu nhanh hồ sơ pháp lý gốc, quy hoạch & hợp đồng VICONS',
                  'Quick reference register for legal permits, planning & contract records',
                  '快速查阅法务批文、规划文件及 VICONS 主合同原件'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Filter project information categories"
              className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg"
            >
              {[
                { id: 'ALL', vi: `Tất cả (${infoList.length})`, en: `All (${infoList.length})`, zh: `全部` },
                { id: 'LEGAL', vi: 'Pháp lý (4)', en: 'Legal (4)', zh: '法务 (4)' },
                { id: 'SCALE', vi: 'Quy mô (3)', en: 'Scale (3)', zh: '规模 (3)' },
                { id: 'CONTRACT', vi: 'Hợp đồng (4)', en: 'Contract (4)', zh: '合同 (4)' },
                { id: 'CDE', vi: 'CDE (1)', en: 'CDE (1)', zh: 'CDE (1)' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    infoCategoryFilter === tab.id
                      ? 'bg-white text-[#0F172A] shadow-2xs'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {tr(lang, tab.vi, tab.en, tab.zh)}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsLegalExpanded((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              {isLegalExpanded
                ? tr(lang, 'Thu gọn', 'Collapse', '收起')
                : tr(lang, 'Mở rộng', 'Expand', '展开')}
              {isLegalExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {isLegalExpanded && (
          <div className="border-t border-[#E2E8F0] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px] text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] text-[10.5px] uppercase tracking-wider">
                  <th className="py-2.5 px-4 font-semibold w-28">{tr(lang, 'Mã', 'ID', '编号')}</th>
                  <th className="py-2.5 px-3 font-semibold w-24">{tr(lang, 'Nhóm', 'Category', '分类')}</th>
                  <th className="py-2.5 px-3 font-semibold">{tr(lang, 'Hạng mục & Nội dung', 'Title & Details', '名称与内容')}</th>
                  <th className="py-2.5 px-3 font-semibold w-36">{tr(lang, 'Đơn vị', 'Owner', '负责单位')}</th>
                  <th className="py-2.5 px-3 font-semibold w-28">{tr(lang, 'Ngày hồ sơ', 'Date', '日期')}</th>
                  <th className="py-2.5 px-4 font-semibold text-right w-24">{tr(lang, 'Tài liệu', 'Link', '原件')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filteredInfoList.map((row) => {
                  const cat = getInfoCategoryMeta(row.ID);
                  const ownerText = tr(lang, row.Owner, row.OwnerEn);
                  return (
                    <tr key={row.ID} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-[#0F172A] whitespace-nowrap">
                        {row.ID}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${cat.cls}`}>
                          {cat.label}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-[#0F172A] leading-snug">
                          {tr(lang, row.Title, row.TitleEn)}
                        </div>
                        <div className="text-[11px] text-[#64748B] mt-0.5 line-clamp-2">
                          {tr(lang, row.Detail, row.DetailEn)}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[11.5px] font-medium text-[#334155]">
                        {ownerText}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-[#64748B] tabular-nums whitespace-nowrap">
                        {row.Due || '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <a
                          href={row.SourceRef}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-[11.5px] font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline"
                        >
                          {tr(lang, 'Mở', 'Open', '打开')}
                          <ArrowUpRight className="w-3 h-3" />
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Full-Screen Perspective Lightbox Modal */}
      {isLightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Phối cảnh kiến trúc dự án CR5-1B"
          className="fixed inset-0 z-50 bg-[#0F172A]/90 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
          onClick={() => setIsLightboxOpen(false)}
        >
          <div
            className="bg-[#0F172A] border border-white/15 rounded-2xl max-w-5xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 text-white">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                  PHÚ MỸ HƯNG · KHU HỒ BÁN NGUYỆT · LÔ CR5-1B
                </div>
                <h3 className="text-sm font-bold mt-0.5">
                  {tr(
                    lang,
                    'Phối cảnh Kiến trúc Chính thức Dự án Lô CR5-1B (01 Hầm + 24 Tầng + Tum)',
                    'Official Architectural Perspective — Lot CR5-1B (01B + 24F + Roof)',
                    'CR5-1B 项目官方建筑透视图（地下1层 + 地上24层 + 屋面）'
                  )}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={CONFIG.PERSPECTIVE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-amber-400 text-[#0F172A] text-xs font-bold hover:bg-amber-300"
                >
                  Drive ↗
                </a>
                <button
                  type="button"
                  onClick={() => setIsLightboxOpen(false)}
                  aria-label="Close"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="bg-[#020617] flex items-center justify-center max-h-[75vh] overflow-hidden p-2">
              <img
                src={heroSrc}
                alt="CR5-1B Official Architectural Perspective"
                className="w-full h-auto max-h-[75vh] object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
