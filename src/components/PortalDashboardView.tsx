import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Calendar,
  CalendarClock,
  ClipboardCheck,
  Clock,
  Download,
  FileCheck2,
  FolderKanban,
  HardHat,
  Layers,
  MessageSquareWarning,
  Package,
  ShieldAlert,
  Target,
  Users,
  X,
  Image as ImageIcon,
  Gauge,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import {
  PortalData,
  PortalViewId,
  CONFIG,
  getUnifiedRowsForView,
  dateKey,
  PMImprovementProposal,
  UnifiedRow,
} from '../utils/cr5PortalData';
import { type AppLanguage } from '../utils/projectAiAssistantLogic';
import {
  tr,
  rowTitle,
  rowType,
  rowOwner,
  rowDateLabel,
} from '../utils/cr5I18nZh';
import restoredPerspectiveImg from '../assets/images/cr5_1b_restored_clean.png';
import nightPerspectiveImg from '../assets/images/cr5_1b_official_perspective_1793433895802.jpg';

interface PortalDashboardViewProps {
  data: PortalData;
  lang: AppLanguage;
  onSwitchView: (view: PortalViewId) => void;
  onUpdateZoneProgress?: (
    areaIndex: number,
    actual: number,
    options?: { work?: string; reportDate?: string; manpowerTotal?: string }
  ) => void;
  onApplyProposal?: (proposal: PMImprovementProposal) => void;
  onPreviewRow?: (row: UnifiedRow, sourceView: PortalViewId) => void;
}

const MiniSparkline: React.FC<{ value: number }> = ({ value }) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  const points = [
    0.22,
    0.31,
    0.29,
    0.44,
    0.53,
    0.64,
    0.72,
    0.85,
    0.93,
    1,
  ].map((factor, idx) => {
    const x = (idx / 9) * 100;
    const yVal = clamped * factor;
    const y = 32 - (Math.max(2, yVal) / Math.max(clamped, 10)) * 24;
    return { x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L 100 36 L 0 36 Z`;
  const last = points[points.length - 1];

  return (
    <svg
      viewBox="0 0 100 36"
      className="w-full h-9 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cr5SparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2563EB" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#cr5SparkFill)" />
      <path
        d={linePath}
        fill="none"
        stroke="#2563EB"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r="3" fill="#2563EB" />
      <circle cx={last.x} cy={last.y} r="5.5" fill="#2563EB" fillOpacity="0.16" />
    </svg>
  );
};

const ApprovalDonut: React.FC<{
  percent: number;
  label: string;
}> = ({ percent, label }) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div className="relative w-28 h-28 shrink-0">
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="9"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#10B981"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-lg font-bold text-[#0F172A] tabular-nums leading-none">
          {clamped.toFixed(1)}%
        </span>
        <span className="text-[10px] font-medium text-[#64748B] mt-1">
          {label}
        </span>
      </div>
    </div>
  );
};

export const PortalDashboardView: React.FC<PortalDashboardViewProps> = ({
  data,
  lang,
  onSwitchView,
  onUpdateZoneProgress,
  onPreviewRow,
}) => {
  const st = data.stats;
  const actual = parseFloat(st.overallProgress);

  const [editingZoneIdx, setEditingZoneIdx] = useState<number | null>(null);
  const [editPercent, setEditPercent] = useState<number>(70);
  const [editWork, setEditWork] = useState<string>('');
  const [editDate, setEditDate] = useState<string>('');
  const [editManpower, setEditManpower] = useState<string>(
    String(st.manpowerTotal)
  );
  const [perspectiveMode, setPerspectiveMode] = useState<'original' | 'night'>('original');
  const [isPerspectiveZoomOpen, setIsPerspectiveZoomOpen] = useState(false);

  const activePerspectiveSrc =
    perspectiveMode === 'original' ? restoredPerspectiveImg : nightPerspectiveImg;

  const subs = getUnifiedRowsForView(data, 'submittals');
  const focus = getUnifiedRowsForView(data, 'focus');

  const priorities = focus
    .filter((r) => r.status !== 'approved')
    .sort((a, b) => dateKey(a.date).localeCompare(dateKey(b.date)))
    .slice(0, 6);

  const totalSubs = Math.max(subs.length, 1);
  const approvedCount = subs.filter((r) => r.status === 'approved').length;
  const reviewCount = subs.filter((r) => r.status !== 'approved').length;
  const approvalRatePct = (approvedCount * 100) / totalSubs;

  const categoryBreakdown = [
    {
      label: tr(
        lang,
        'Shopdrawing (SD)',
        'Shop drawings (SD)',
        '施工深化图 (SD)'
      ),
      count: st.typeBreakdown.shopdrawing,
      share: ((st.typeBreakdown.shopdrawing * 100) / totalSubs).toFixed(1),
      barColor: 'bg-[#2563EB]',
      dotColor: 'bg-[#2563EB]',
    },
    {
      label: tr(
        lang,
        'Vật tư (MAS)',
        'Materials (MAS)',
        '材料报审 (MAS)'
      ),
      count: st.typeBreakdown.material,
      share: ((st.typeBreakdown.material * 100) / totalSubs).toFixed(1),
      barColor: 'bg-[#10B981]',
      dotColor: 'bg-[#10B981]',
    },
    {
      label: tr(
        lang,
        'Biện pháp (MS/DS)',
        'Method statements (MS/DS)',
        '施工方案 (MS/DS)'
      ),
      count: st.typeBreakdown.methodStatement,
      share: ((st.typeBreakdown.methodStatement * 100) / totalSubs).toFixed(1),
      barColor: 'bg-[#F59E0B]',
      dotColor: 'bg-[#F59E0B]',
    },
  ];

  const handleStartEditZone = (idx: number) => {
    const z = data.areaProgress[idx];
    if (!z) return;
    setEditingZoneIdx(idx);
    setEditPercent(z.actual);
    setEditWork(tr(lang, z.work, z.workEn));
    setEditDate(z.reportDate);
    setEditManpower(String(st.manpowerTotal));
  };

  const handleSaveZoneEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingZoneIdx === null || !onUpdateZoneProgress) return;
    onUpdateZoneProgress(editingZoneIdx, editPercent, {
      work: editWork,
      reportDate: editDate,
      manpowerTotal: editManpower,
    });
    setEditingZoneIdx(null);
  };

  const quickLinks: Array<{
    id: string;
    code: string;
    title: string;
    subtitle: string;
    targetView: PortalViewId;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    iconWrap: string;
  }> = [
    {
      id: 'qa-ncr',
      code: '01',
      title: tr(lang, 'QA/QC', 'QA/QC', '质量控制'),
      subtitle: tr(lang, 'Defects & NCR', 'Defects & NCR', '缺陷与NCR'),
      targetView: 'issues',
      icon: ShieldAlert,
      iconWrap: 'bg-[#FEF2F2] text-[#DC2626]',
    },
    {
      id: 'qa-itp',
      code: '02',
      title: tr(lang, 'ITP 3 bên', '3-Party ITP', '三方验收'),
      subtitle: tr(lang, 'MIR · WIR · LAS', 'MIR · WIR · LAS', '验收与检测'),
      targetView: 'monitoring',
      icon: ClipboardCheck,
      iconWrap: 'bg-[#ECFDF5] text-[#059669]',
    },
    {
      id: 'qa-proc',
      code: '03',
      title: tr(lang, 'Mua hàng', 'Procurement', '物资采购'),
      subtitle: tr(lang, 'Vật tư Long-lead', 'Long-lead items', '长周期物资'),
      targetView: 'focus',
      icon: Package,
      iconWrap: 'bg-[#FFFBEB] text-[#D97706]',
    },
    {
      id: 'qa-hse',
      code: '04',
      title: tr(lang, 'HSE & PTW', 'HSE & PTW', '安全许可'),
      subtitle: tr(lang, '100% LTI-Free', '100% LTI-Free', '100% 零工伤'),
      targetView: 'daily',
      icon: HardHat,
      iconWrap: 'bg-[#F0FDFA] text-[#0D9488]',
    },
    {
      id: 'qa-sla',
      code: '05',
      title: tr(lang, 'SLA CDE', 'CDE SLA', '报审时效'),
      subtitle: tr(
        lang,
        `${subs.length} hồ sơ`,
        `${subs.length} submittals`,
        `${subs.length} 份报审`
      ),
      targetView: 'submittals',
      icon: Clock,
      iconWrap: 'bg-[#EFF6FF] text-[#2563EB]',
    },
  ];

  const zoneStyles = [
    {
      chip: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#DBEAFE]',
      bar: 'bg-[#2563EB]',
    },
    {
      chip: 'bg-[#ECFDF5] text-[#047857] border-[#D1FAE5]',
      bar: 'bg-[#10B981]',
    },
    {
      chip: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
      bar: 'bg-[#F59E0B]',
    },
    {
      chip: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]',
      bar: 'bg-[#7C3AED]',
    },
  ];

  const priorityCodeStyles = [
    'bg-[#EFF6FF] text-[#1D4ED8]',
    'bg-[#ECFDF5] text-[#047857]',
    'bg-[#FFFBEB] text-[#B45309]',
    'bg-[#F5F3FF] text-[#6D28D9]',
  ];

  return (
    <section id="dashboard" aria-label="Dashboard" className="space-y-5">
      {/* Top Minimalist Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="min-w-0">
          <h2
            id="heading"
            className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#0F172A] leading-tight"
          >
            {tr(
              lang,
              'Bảng điều khiển dự án',
              'Project Dashboard',
              '项目总控仪表盘'
            )}
          </h2>
          <p className="text-sm text-[#64748B] mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>
              {tr(
                lang,
                `Lô CR5-1B Phú Mỹ Hưng · Cập nhật ${st.overallVerifiedDate}`,
                `Lot CR5-1B Phu My Hung · Updated ${st.overallVerifiedDate}`,
                `富美兴 CR5-1B 地块 · 更新于 ${st.overallVerifiedDate}`
              )}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-xs font-medium text-[#475569] shadow-2xs tabular-nums">
            <Calendar className="w-3.5 h-3.5 text-[#64748B]" strokeWidth={1.75} />
            {tr(
              lang,
              `Báo cáo: ${st.overallVerifiedDate}`,
              `Report: ${st.overallVerifiedDate}`,
              `日报: ${st.overallVerifiedDate}`
            )}
          </span>
          <button
            type="button"
            onClick={() => setIsPerspectiveZoomOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-medium text-[#334155] shadow-2xs transition-colors cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5 text-[#64748B]" strokeWidth={1.75} />
            {tr(lang, 'Phối cảnh', 'Perspective', '效果图')}
          </button>
          <button
            type="button"
            data-testid="quick-card-qa-export"
            onClick={() => onSwitchView('admin')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={2} />
            {tr(lang, 'Xuất CSV & PDF', 'Export CSV & PDF', '导出 CSV & PDF')}
          </button>
        </div>
      </div>

      {/* Row 1: 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Tiến độ thi công + Sparkline */}
        <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm flex flex-col justify-between gap-3 min-w-0 hover:border-[#CBD5E1] transition-colors">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-medium text-[#64748B]">
                {tr(lang, 'Tiến độ thi công', 'Construction progress', '施工总体进度')}
              </span>
              <div className="text-3xl font-bold tracking-tight text-[#0F172A] mt-1 tabular-nums">
                {Number.isFinite(actual) ? `${actual.toFixed(1)}%` : '—'}
              </div>
            </div>
            <span className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4" strokeWidth={1.85} />
            </span>
          </div>
          <MiniSparkline value={actual} />
        </article>

        {/* KPI 2: Hồ sơ đệ trình kỹ thuật */}
        <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm flex flex-col justify-between gap-3 min-w-0 hover:border-[#CBD5E1] transition-colors">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-medium text-[#64748B]">
                {tr(
                  lang,
                  'Hồ sơ đệ trình kỹ thuật',
                  'Technical submittals',
                  '技术报审档案'
                )}
              </span>
              <div className="text-3xl font-bold tracking-tight text-[#0F172A] mt-1 tabular-nums">
                {subs.length}
              </div>
            </div>
            <span className="w-9 h-9 rounded-lg bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
              <FileCheck2 className="w-4 h-4" strokeWidth={1.85} />
            </span>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#047857] text-[11px] font-semibold tabular-nums">
                {approvalRatePct.toFixed(1)}%{' '}
                {tr(lang, 'ĐÃ DUYỆT', 'APPROVED', '已批准')}
              </span>
              <span className="text-[11px] text-[#64748B] tabular-nums">
                {approvedCount}/{subs.length}
              </span>
            </div>
            <div className="h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
              <span
                className="block h-full bg-[#10B981] rounded-full transition-all duration-300"
                style={{ width: `${Math.max(0, Math.min(100, approvalRatePct))}%` }}
              />
            </div>
          </div>
        </article>

        {/* KPI 3: RFI / VO / Nghiệm thu */}
        <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm flex flex-col justify-between gap-3 min-w-0 hover:border-[#CBD5E1] transition-colors">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-medium text-[#64748B]">
                {tr(
                  lang,
                  'RFI / VO / Nghiệm thu',
                  'RFI / VO / QA-QC',
                  'RFI / VO / 验收'
                )}
              </span>
              <div className="text-3xl font-bold tracking-tight text-[#0F172A] mt-1 tabular-nums">
                {data.tables.issues.length}
              </div>
            </div>
            <span className="w-9 h-9 rounded-lg bg-[#FFFBEB] text-[#D97706] flex items-center justify-center shrink-0">
              <MessageSquareWarning className="w-4 h-4" strokeWidth={1.85} />
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FFFBEB] text-[#B45309] text-[11px] font-semibold">
              {tr(lang, 'Chờ phản hồi', 'Awaiting response', '待回复处理')}
            </span>
            <button
              type="button"
              onClick={() => onSwitchView('issues')}
              className="text-[11px] font-medium text-[#64748B] hover:text-[#2563EB] inline-flex items-center gap-0.5 cursor-pointer transition-colors"
            >
              {tr(lang, 'Chi tiết', 'Details', '详情')}
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </article>

        {/* KPI 4: Hạng mục phối hợp trọng tâm */}
        <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm flex flex-col justify-between gap-3 min-w-0 hover:border-[#CBD5E1] transition-colors">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-medium text-[#64748B]">
                {tr(
                  lang,
                  'Hạng mục phối hợp trọng tâm',
                  'Priority coordination',
                  '重点协调事项'
                )}
              </span>
              <div className="text-3xl font-bold tracking-tight text-[#0F172A] mt-1 tabular-nums">
                {focus.length}
              </div>
            </div>
            <span className="w-9 h-9 rounded-lg bg-[#F5F3FF] text-[#7C3AED] flex items-center justify-center shrink-0">
              <Target className="w-4 h-4" strokeWidth={1.85} />
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-semibold">
              {tr(lang, 'Đang xử lý', 'In progress', '跟进中')}
            </span>
            <button
              type="button"
              onClick={() => onSwitchView('focus')}
              className="text-[11px] font-medium text-[#64748B] hover:text-[#2563EB] inline-flex items-center gap-0.5 cursor-pointer transition-colors"
            >
              {tr(lang, 'Xem danh sách', 'View all', '查看全部')}
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </article>
      </div>

      {/* Row 2: 5 Quick Link Cards (Single Horizontal Row) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {quickLinks.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              data-testid={`quick-card-${card.id}`}
              onClick={() => onSwitchView(card.targetView)}
              className="group text-left bg-white border border-[#E2E8F0] rounded-xl p-3.5 shadow-sm hover:border-[#CBD5E1] hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center gap-3 min-w-0"
            >
              <span
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${card.iconWrap}`}
              >
                <Icon className="w-4 h-4" strokeWidth={1.8} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono font-semibold text-[#94A3B8]">
                    {card.code}
                  </span>
                  <span className="text-xs font-semibold text-[#0F172A] truncate group-hover:text-[#2563EB] transition-colors">
                    {card.title}
                  </span>
                </div>
                <div className="text-[11px] text-[#64748B] truncate mt-0.5">
                  {card.subtitle}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Bento 2-Column Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left (~60%): 2.1 Khối lượng ghi nhận theo khu vực thi công */}
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 shadow-sm flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
            <div>
              <h3 className="text-base font-semibold text-[#0F172A] tracking-tight">
                {tr(
                  lang,
                  '2.1 Khối lượng ghi nhận theo khu vực thi công',
                  '2.1 Recorded progress by construction zone',
                  '2.1 各施工区域实测进度统计'
                )}
              </h3>
              <p className="text-xs text-[#64748B] mt-1">
                {tr(
                  lang,
                  'Nhấn +1% hoặc Cập nhật tại từng khu vực để ghi nhận số liệu thực tế mới nhất.',
                  'Use +1% or Update on any zone to record latest field progress.',
                  '点击“+1%”或“更新”可实时录入各施工区域最新实测进度。'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSwitchView('wbs_plan')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#E2E8F0] hover:border-[#BFDBFE] text-xs font-medium text-[#334155] hover:text-[#2563EB] transition-colors cursor-pointer shrink-0"
            >
              <Layers className="w-3.5 h-3.5" strokeWidth={1.75} />
              {tr(lang, 'Mặt cắt KT-MC01', 'KT-MC01 Elevation', 'KT-MC01 剖面')}
            </button>
          </div>

          <div className="space-y-3 flex-1">
            {data.areaProgress.map((areaItem, idx) => {
              const isEditing = editingZoneIdx === idx;
              const zs = zoneStyles[idx % zoneStyles.length];
              const pct = Math.max(0, Math.min(100, areaItem.actual));
              return (
                <article
                  key={areaItem.area}
                  className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/60 hover:bg-[#F8FAFC] transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`px-2 py-0.5 rounded-md border font-mono text-[11px] font-semibold shrink-0 ${zs.chip}`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <strong className="text-sm font-semibold text-[#0F172A] truncate">
                        {tr(lang, areaItem.area, areaItem.areaEn)}
                      </strong>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-bold text-[#0F172A] font-mono tabular-nums mr-1">
                        {areaItem.actual}%
                      </span>
                      {onUpdateZoneProgress && !isEditing && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateZoneProgress(
                                idx,
                                Math.min(100, areaItem.actual + 1)
                              )
                            }
                            className="px-2 py-1 rounded-md bg-white border border-[#E2E8F0] hover:border-[#2563EB] hover:text-[#2563EB] text-[11px] font-mono font-semibold text-[#334155] transition-colors cursor-pointer"
                            title={tr(
                              lang,
                              'Tăng nhanh +1% khối lượng ghi nhận',
                              'Quick increment +1%',
                              '快速增加 +1% 进度'
                            )}
                          >
                            +1%
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartEditZone(idx)}
                            className="px-2.5 py-1 rounded-md bg-white border border-[#E2E8F0] hover:bg-[#0F172A] hover:text-white hover:border-[#0F172A] text-[11px] font-medium text-[#334155] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            {tr(lang, 'Cập nhật', 'Update', '更新')}
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-[#475569] mt-2 leading-relaxed">
                    {tr(lang, areaItem.work, areaItem.workEn)}
                  </p>

                  <div className="h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden my-3">
                    <span
                      className={`block h-full ${zs.bar} rounded-full transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {isEditing ? (
                    <form
                      onSubmit={handleSaveZoneEdit}
                      className="mt-3 p-3.5 rounded-lg bg-white border border-[#E2E8F0] space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-medium text-[#475569] mb-1">
                            {tr(
                              lang,
                              'Khối lượng (%)',
                              'Progress (0–100%)',
                              '完成百分比 (%)'
                            )}
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={editPercent}
                            onChange={(e) =>
                              setEditPercent(Number(e.target.value))
                            }
                            className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#475569] mb-1">
                            {tr(lang, 'Ngày báo cáo', 'Report Date', '报告日期')}
                          </label>
                          <input
                            type="text"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                            placeholder="28/12/2026"
                            className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#475569] mb-1">
                            {tr(
                              lang,
                              'Nhân lực toàn site',
                              'Site Manpower',
                              '现场总人数'
                            )}
                          </label>
                          <input
                            type="text"
                            value={editManpower}
                            onChange={(e) => setEditManpower(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] tabular-nums"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#475569] mb-1">
                          {tr(
                            lang,
                            'Nội dung công việc thực tế',
                            'Active work description',
                            '实际施工内容'
                          )}
                        </label>
                        <input
                          type="text"
                          value={editWork}
                          onChange={(e) => setEditWork(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingZoneIdx(null)}
                          className="px-3 py-1.5 text-xs font-medium border border-[#E2E8F0] rounded-md bg-white hover:bg-[#F8FAFC] text-[#475569] cursor-pointer"
                        >
                          {tr(lang, 'Hủy', 'Cancel', '取消')}
                        </button>
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-md cursor-pointer transition-colors"
                        >
                          {tr(lang, 'Lưu thay đổi', 'Save progress', '保存更新')}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-3 text-[11px] text-[#64748B] tabular-nums">
                      <span>
                        {tr(
                          lang,
                          'Gói thầu xây dựng chính · VICONS',
                          'Main package · VICONS',
                          '施工总承包 · VICONS'
                        )}
                      </span>
                      <a
                        href={areaItem.sourceRef}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 font-medium text-[#2563EB] hover:text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0"
                      >
                        {tr(
                          lang,
                          `Báo cáo ${areaItem.reportDate}`,
                          `Report ${areaItem.reportDate}`,
                          `日报 ${areaItem.reportDate}`
                        )}
                        <ArrowUpRight className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>

        {/* Right (~40%): Two Stacked Cards (2.2 & 2.3) */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Top Card: 2.2 Thông số nhanh dự án (2x2 Grid) */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 shadow-sm">
            <h3 className="text-base font-semibold text-[#0F172A] tracking-tight mb-4">
              {tr(
                lang,
                '2.2 Thông số nhanh dự án',
                '2.2 Project quick specs',
                '2.2 项目核心参数速览'
              )}
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-white border border-[#E2E8F0] flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#64748B]">
                    {tr(lang, 'Nhân lực', 'Manpower', '现场人力')}
                  </span>
                  <span className="w-7 h-7 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[#2563EB] flex items-center justify-center shrink-0">
                    <Users className="w-3.5 h-3.5" strokeWidth={1.8} />
                  </span>
                </div>
                <strong className="text-xl font-bold text-[#0F172A] tabular-nums">
                  {st.manpowerTotal}
                </strong>
                <span className="text-[11px] text-[#64748B] truncate tabular-nums">
                  {tr(lang, `Cập nhật ${st.overallVerifiedDate}`, `As of ${st.overallVerifiedDate}`, `统计 ${st.overallVerifiedDate}`)}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-[#E2E8F0] flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#64748B]">
                    {tr(lang, 'Nhà thầu', 'Contractor', '总承包商')}
                  </span>
                  <span className="w-7 h-7 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[#059669] flex items-center justify-center shrink-0">
                    <Building2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                  </span>
                </div>
                <strong className="text-xl font-bold text-[#0F172A] tracking-tight">
                  VICONS
                </strong>
                <span className="text-[11px] text-[#64748B] truncate font-mono">
                  26-CC-0141-CT
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-[#E2E8F0] flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#64748B]">
                    {tr(lang, 'Kho CDE', 'CDE Drive', 'CDE 档案')}
                  </span>
                  <span className="w-7 h-7 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[#7C3AED] flex items-center justify-center shrink-0">
                    <FolderKanban className="w-3.5 h-3.5" strokeWidth={1.8} />
                  </span>
                </div>
                <strong className="text-xl font-bold text-[#0F172A] tabular-nums">
                  {st.driveFileCount}{' '}
                  <span className="text-xs font-medium text-[#64748B]">
                    {tr(lang, 'tệp', 'files', '份')}
                  </span>
                </strong>
                <span className="text-[11px] text-[#64748B] truncate">
                  {tr(lang, 'Drive CR5-1B (10 tab)', 'Drive CR5-1B (10 tabs)', 'Drive CR5-1B (10表)')}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-[#E2E8F0] flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#64748B]">
                    {tr(lang, 'Tiến độ HĐ', 'Contract term', '合同工期')}
                  </span>
                  <span className="w-7 h-7 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[#D97706] flex items-center justify-center shrink-0">
                    <CalendarClock className="w-3.5 h-3.5" strokeWidth={1.8} />
                  </span>
                </div>
                <strong className="text-xl font-bold text-[#0F172A] tabular-nums">
                  483{' '}
                  <span className="text-xs font-medium text-[#64748B]">
                    {tr(lang, 'ngày', 'days', '天')}
                  </span>
                </strong>
                <span className="text-[11px] text-[#64748B] truncate tabular-nums">
                  25/02/2026 – 30/09/2027
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Card: 2.3 Tỷ lệ phê duyệt Đệ trình Kỹ thuật (Donut + Bars) */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 shadow-sm flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-5">
              <h3 className="text-base font-semibold text-[#0F172A] tracking-tight">
                {tr(
                  lang,
                  '2.3 Tỷ lệ phê duyệt Đệ trình Kỹ thuật',
                  '2.3 Submittal approval breakdown',
                  '2.3 技术报审批准率统计'
                )}
              </h3>
              <button
                type="button"
                onClick={() => onSwitchView('submittals')}
                className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                {tr(lang, 'Mở danh sách', 'Open list', '打开台账')}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6 my-auto">
              <div className="flex flex-col items-center gap-2.5 shrink-0">
                <ApprovalDonut
                  percent={approvalRatePct}
                  label={tr(lang, 'Đã duyệt', 'Approved', '已批准')}
                />
                <div className="text-[11px] text-[#64748B] text-center tabular-nums flex items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                    <strong className="text-[#0F172A]">{approvedCount}</strong>{' '}
                    {tr(lang, 'Duyệt', 'OK', '已批')}
                  </span>
                  <span className="text-[#CBD5E1]">·</span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#E2E8F0]" />
                    <strong className="text-[#0F172A]">{reviewCount}</strong>{' '}
                    {tr(lang, 'Xem xét', 'Review', '待审')}
                  </span>
                </div>
              </div>

              <div className="flex-1 w-full space-y-4">
                {categoryBreakdown.map((cat) => (
                  <div key={cat.label}>
                    <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                      <span className="font-medium text-[#334155] flex items-center gap-1.5 truncate">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${cat.dotColor}`} />
                        <span className="truncate">{cat.label}</span>
                      </span>
                      <span className="font-mono text-[11px] text-[#475569] tabular-nums shrink-0">
                        <strong className="text-[#0F172A]">{cat.count}</strong> ({cat.share}%)
                      </span>
                    </div>
                    <div className="h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                      <span
                        className={`block h-full ${cat.barColor} rounded-full transition-all duration-300`}
                        style={{ width: `${(cat.count * 100) / totalSubs}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2.4 Danh mục phối hợp trọng tâm */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-base font-semibold text-[#0F172A] tracking-tight">
              {tr(
                lang,
                '2.4 Danh mục phối hợp trọng tâm',
                '2.4 Priority coordination items',
                '2.4 现场重点协调事项'
              )}
            </h3>
            <p className="text-xs text-[#64748B] mt-1">
              {tr(
                lang,
                'Các đầu việc kỹ thuật và nghiệm thu đang ưu tiên theo dõi tại công trường CR5-1B.',
                'Active technical and site coordination items ordered by date.',
                '按日期排序的现场重点技术澄清与协调清单。'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSwitchView('focus')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#E2E8F0] hover:border-[#BFDBFE] text-xs font-medium text-[#334155] hover:text-[#2563EB] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {tr(
              lang,
              `Xem toàn bộ ${focus.length} hạng mục`,
              `View all ${focus.length} items`,
              `查看全部 ${focus.length} 项`
            )}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {priorities.map((item, idx) => {
            const codePill = priorityCodeStyles[idx % priorityCodeStyles.length];
            const isPending = item.status === 'overdue' || item.status === 'unknown';
            return (
              <div
                key={item.code}
                className="p-4 rounded-xl border border-[#E2E8F0] bg-white hover:border-[#CBD5E1] hover:shadow-xs transition-all flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-md font-mono text-[10.5px] font-semibold ${codePill}`}
                      >
                        {String(idx + 1).padStart(2, '0')} · {item.code}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[#475569] text-[10.5px] font-medium">
                        {rowType(item, lang)}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                        isPending
                          ? 'bg-[#FFFBEB] text-[#B45309]'
                          : 'bg-[#EFF6FF] text-[#1D4ED8]'
                      }`}
                    >
                      {isPending
                        ? tr(lang, 'Chờ duyệt', 'Pending', '待审批')
                        : tr(lang, 'Đang xem xét', 'In review', '审核中')}
                    </span>
                  </div>
                  <h4 className="text-[13px] font-semibold text-[#0F172A] leading-snug">
                    {rowTitle(item, lang)}
                  </h4>
                  <p className="text-[11.5px] text-[#64748B] tabular-nums">
                    {rowOwner(item, lang)} · {rowDateLabel(item, lang)}:{' '}
                    <span className="font-medium text-[#334155]">{item.date || '—'}</span>
                  </p>
                </div>

                <div className="pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between gap-3">
                  {onPreviewRow ? (
                    <button
                      type="button"
                      onClick={() => onPreviewRow(item, 'focus')}
                      className="px-2.5 py-1 rounded-md bg-[#F8FAFC] hover:bg-[#0F172A] border border-[#E2E8F0] hover:border-[#0F172A] text-[11px] font-medium text-[#334155] hover:text-white transition-colors cursor-pointer"
                    >
                      {tr(lang, 'Xem & Duyệt', 'Preview & Update', '预览与审批')}
                    </button>
                  ) : (
                    <span />
                  )}
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-[11.5px] font-medium text-[#2563EB] hover:text-[#1D4ED8] hover:underline whitespace-nowrap"
                    >
                      {tr(lang, 'Hồ sơ gốc', 'Source file', '查看原件')}
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Compact Secondary Bento Row: Geotechnical Monitoring & HSE Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#2563EB] flex items-center justify-center shrink-0">
                <Gauge className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#0F172A]">
                  {tr(
                    lang,
                    'Quan trắc Địa kỹ thuật (TCVN 9360)',
                    'Geotechnical Monitoring (TCVN 9360)',
                    '岩土变形监测 (TCVN 9360)'
                  )}
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  {tr(lang, 'Độ lún đài móng & tường vây B1', 'Settlement & B1 diaphragm wall', '承台沉降与B1地连墙')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSwitchView('monitoring')}
              className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] inline-flex items-center gap-0.5 cursor-pointer shrink-0"
            >
              {tr(lang, 'Chi tiết', 'Open', '查看')}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#F1F5F9]">
              <div className="text-[10.5px] text-[#64748B] font-medium">
                {tr(lang, 'Độ lún Smax', 'Settlement', '最大沉降')}
              </div>
              <div className="text-sm font-bold text-[#0F172A] font-mono mt-0.5 tabular-nums">
                4,2 mm
              </div>
              <div className="text-[10px] text-[#059669] mt-0.5">≤ 80 mm</div>
            </div>
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#F1F5F9]">
              <div className="text-[10.5px] text-[#64748B] font-medium">
                {tr(lang, 'Tường vây B1', 'Wall tilt', '墙体位移')}
              </div>
              <div className="text-sm font-bold text-[#0F172A] font-mono mt-0.5 tabular-nums">
                6,8 mm
              </div>
              <div className="text-[10px] text-[#059669] mt-0.5">≤ 25 mm</div>
            </div>
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#F1F5F9]">
              <div className="text-[10.5px] text-[#64748B] font-medium">
                {tr(lang, 'Lân cận', 'Adjacent', '周边建筑')}
              </div>
              <div className="text-sm font-bold text-[#0F172A] mt-0.5">
                {tr(lang, '02 Chu kỳ', '02 Cycles', '02 周期')}
              </div>
              <div className="text-[10px] text-[#059669] mt-0.5">
                {tr(lang, 'Ổn định', 'Stable', '稳定')}
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#059669] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#0F172A]">
                  {tr(
                    lang,
                    'Thiết bị Chủ lực & An toàn HSE',
                    'Major Equipment & HSE Safety',
                    '主力设备与 HSE 安全'
                  )}
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  {tr(lang, 'Hồ sơ tuần tra & giấy phép PTW', 'Patrol log & active PTWs', '安全巡检与作业许可')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSwitchView('daily')}
              className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] inline-flex items-center gap-0.5 cursor-pointer shrink-0"
            >
              {tr(lang, 'Nhật ký', 'Daily log', '日志')}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#F1F5F9]">
              <div className="text-[10.5px] text-[#64748B] font-medium flex items-center gap-1">
                <Users className="w-3 h-3" />
                {tr(lang, 'Nhân lực', 'Workforce', '人力')}
              </div>
              <div className="text-sm font-bold text-[#0F172A] font-mono mt-0.5 tabular-nums">
                {st.manpowerTotal}
              </div>
              <div className="text-[10px] text-[#64748B] mt-0.5">VICONS</div>
            </div>
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#F1F5F9]">
              <div className="text-[10.5px] text-[#64748B] font-medium flex items-center gap-1">
                <Wrench className="w-3 h-3" />
                {tr(lang, 'Cẩu & Vận thăng', 'Cranes', '塔吊升降机')}
              </div>
              <div className="text-sm font-bold text-[#0F172A] font-mono mt-0.5 tabular-nums">
                01 · 02
              </div>
              <div className="text-[10px] text-[#64748B] mt-0.5">
                {tr(lang, 'Hoạt động', 'Active', '运行中')}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#ECFDF5]/70 border border-[#D1FAE5]">
              <div className="text-[10.5px] text-[#047857] font-medium">HSE</div>
              <div className="text-sm font-bold text-[#065F46] font-mono mt-0.5">
                100%
              </div>
              <div className="text-[10px] text-[#047857] mt-0.5">LTI-Free</div>
            </div>
          </div>
        </section>
      </div>

      {/* Full-Screen Perspective Lightbox Modal */}
      {isPerspectiveZoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/85 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Phối cảnh kiến trúc dự án CR5-1B"
          onClick={() => setIsPerspectiveZoomOpen(false)}
        >
          <div
            className="bg-[#0F172A] border border-white/15 rounded-2xl max-w-5xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 text-white">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#93C5FD]">
                  PHÚ MỸ HƯNG · CR5-1B ARCHITECTURAL PERSPECTIVE
                </span>
                <h4 className="text-sm font-semibold mt-0.5">
                  {tr(
                    lang,
                    'Khu thương mại và nhà ở hỗn hợp CR5-1 (Điều chỉnh Block D - Lô CR5-1B)',
                    'CR5-1 Mixed-Use Commercial & Residential Complex (Block D Adjustment – Lot CR5-1B)',
                    'CR5-1 商业与住宅综合体项目（Block D 调整 — CR5-1B 地块）'
                  )}
                </h4>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPerspectiveMode('original')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    perspectiveMode === 'original'
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-white/10 text-white/80 hover:bg-white/20'
                  }`}
                >
                  {tr(lang, 'Phối cảnh Gốc', 'Day View', '日景原图')}
                </button>
                <button
                  type="button"
                  onClick={() => setPerspectiveMode('night')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    perspectiveMode === 'night'
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-white/10 text-white/80 hover:bg-white/20'
                  }`}
                >
                  {tr(lang, 'Phối cảnh Đêm', 'Night View', '夜景图')}
                </button>
                <a
                  href={CONFIG.PERSPECTIVE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-md text-xs font-medium bg-white/10 hover:bg-white/20 text-[#BFDBFE]"
                >
                  Drive ↗
                </a>
                <button
                  type="button"
                  onClick={() => setIsPerspectiveZoomOpen(false)}
                  aria-label="Close"
                  className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="bg-[#020617] p-3 sm:p-4 flex items-center justify-center">
              <img
                src={activePerspectiveSrc}
                alt="CR5-1B Architectural Perspective Full View"
                className="max-h-[75vh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
