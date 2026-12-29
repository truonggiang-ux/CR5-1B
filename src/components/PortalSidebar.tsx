import React from 'react';
import {
  Camera,
  CalendarDays,
  ChevronsLeft,
  ChevronsRight,
  CreditCard,
  FolderCheck,
  Info,
  Layers,
  LayoutDashboard,
  MessageSquareWarning,
  NotebookPen,
  Settings2,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import { PortalViewId } from '../utils/cr5PortalData';
import { type AppLanguage } from '../utils/projectAiAssistantLogic';
import { tr } from '../utils/cr5I18nZh';
import pmhEmblemGold from '../assets/images/pmh-emblem-gold-v2.png';

interface SidebarItemSpec {
  id: PortalViewId;
  labelVi: string;
  labelEn: string;
  labelZh: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  iconColor: string;
  badgeClass: string;
  showCount: boolean;
}

interface SidebarGroupSpec {
  key: string;
  titleVi: string;
  titleEn: string;
  titleZh: string;
  items: SidebarItemSpec[];
}

const SIDEBAR_GROUPS: SidebarGroupSpec[] = [
  {
    key: 'overview',
    titleVi: 'TỔNG QUAN',
    titleEn: 'OVERVIEW',
    titleZh: '总览',
    items: [
      {
        id: 'info',
        labelVi: 'Thông tin chung',
        labelEn: 'General Information',
        labelZh: '项目概况',
        icon: Info,
        iconColor: 'text-blue-400',
        badgeClass: 'bg-blue-500/20 text-blue-300 border-blue-400/30 shadow-[0_0_8px_rgba(59,130,246,0.22)]',
        showCount: true,
      },
      {
        id: 'wbs_plan',
        labelVi: 'Mặt bằng & Tiến độ',
        labelEn: 'Floor Plan & Progress',
        labelZh: '平面与WBS进度',
        icon: Layers,
        iconColor: 'text-cyan-400',
        badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/30 shadow-[0_0_8px_rgba(6,182,212,0.22)]',
        showCount: true,
      },
      {
        id: 'dashboard',
        labelVi: 'Bảng điều khiển',
        labelEn: 'Executive Dashboard',
        labelZh: '指挥仪表盘',
        icon: LayoutDashboard,
        iconColor: 'text-indigo-400',
        badgeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/30',
        showCount: false,
      },
    ],
  },
  {
    key: 'construction',
    titleVi: 'THI CÔNG',
    titleEn: 'CONSTRUCTION',
    titleZh: '施工现场',
    items: [
      {
        id: 'weekly',
        labelVi: 'Báo cáo tuần',
        labelEn: 'Weekly Reports',
        labelZh: '周报记录',
        icon: CalendarDays,
        iconColor: 'text-emerald-400',
        badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30 shadow-[0_0_8px_rgba(16,185,129,0.22)]',
        showCount: true,
      },
      {
        id: 'daily',
        labelVi: 'Nhật ký ngày',
        labelEn: 'Daily Logs & PTW',
        labelZh: '施工日志与许可',
        icon: NotebookPen,
        iconColor: 'text-orange-400',
        badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-400/30 shadow-[0_0_8px_rgba(249,115,22,0.22)]',
        showCount: true,
      },
      {
        id: 'monitoring',
        labelVi: 'Hình ảnh & Nghiệm thu',
        labelEn: 'Photos & 3-Party ITP',
        labelZh: '影像与三方验收',
        icon: Camera,
        iconColor: 'text-rose-400',
        badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-400/30 shadow-[0_0_8px_rgba(244,63,94,0.22)]',
        showCount: true,
      },
    ],
  },
  {
    key: 'technical',
    titleVi: 'KỸ THUẬT & HỒ SƠ',
    titleEn: 'TECHNICAL & CDE',
    titleZh: '技术与档案',
    items: [
      {
        id: 'focus',
        labelVi: 'Kế hoạch mua hàng',
        labelEn: 'Procurement Plan',
        labelZh: '采购与重点计划',
        icon: ShoppingCart,
        iconColor: 'text-amber-400',
        badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/30 shadow-[0_0_8px_rgba(245,158,11,0.22)]',
        showCount: true,
      },
      {
        id: 'issues',
        labelVi: 'RFI',
        labelEn: 'RFI & Defects/NCR',
        labelZh: 'RFI与质量缺陷',
        icon: MessageSquareWarning,
        iconColor: 'text-purple-400',
        badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-400/30 shadow-[0_0_8px_rgba(168,85,247,0.22)]',
        showCount: true,
      },
      {
        id: 'submittals',
        labelVi: 'Hồ sơ Đệ trình CDE',
        labelEn: 'CDE Submittals',
        labelZh: 'CDE报审档案',
        icon: FolderCheck,
        iconColor: 'text-sky-400',
        badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-400/30 shadow-[0_0_8px_rgba(14,165,233,0.22)]',
        showCount: true,
      },
      {
        id: 'payment',
        labelVi: 'Thanh toán Hợp đồng',
        labelEn: 'Contract Payments',
        labelZh: '合同与工程款',
        icon: CreditCard,
        iconColor: 'text-teal-400',
        badgeClass: 'bg-teal-500/20 text-teal-300 border-teal-400/30 shadow-[0_0_8px_rgba(20,184,166,0.22)]',
        showCount: true,
      },
    ],
  },
  {
    key: 'system',
    titleVi: 'HỆ THỐNG',
    titleEn: 'SYSTEM',
    titleZh: '系统管理',
    items: [
      {
        id: 'admin',
        labelVi: 'Quản trị & Đồng bộ',
        labelEn: 'Admin & Live Sync',
        labelZh: '管理与实时同步',
        icon: Settings2,
        iconColor: 'text-pink-400',
        badgeClass: 'bg-pink-500/20 text-pink-300 border-pink-400/30 shadow-[0_0_8px_rgba(236,72,153,0.22)]',
        showCount: true,
      },
    ],
  },
];

interface PortalSidebarProps {
  activeView: PortalViewId;
  lang: AppLanguage;
  mobileMenuOpen: boolean;
  collapsed: boolean;
  overallProgress: string;
  getCountForNav: (id: PortalViewId) => string;
  onSwitchView: (id: PortalViewId) => void;
  onChangeLang: (lang: AppLanguage) => void;
  onToggleCollapse: () => void;
}

export const PortalSidebar: React.FC<PortalSidebarProps> = ({
  activeView,
  lang,
  mobileMenuOpen,
  collapsed,
  overallProgress,
  getCountForNav,
  onSwitchView,
  onChangeLang,
  onToggleCollapse,
}) => {
  const numericProgress = Number.isFinite(parseFloat(overallProgress))
    ? Math.max(0, Math.min(100, parseFloat(overallProgress)))
    : 0;

  return (
    <aside
      aria-label="Sidebar"
      className={`${
        collapsed ? 'lg:w-[78px] w-[264px]' : 'w-[264px]'
      } fixed inset-y-0 left-0 z-20 flex flex-col border-r border-white/[0.08] bg-linear-to-b from-[#0B1120] via-[#0D1528] to-[#0F172A] text-slate-300 transition-all duration-200 overflow-hidden ${
        mobileMenuOpen
          ? 'translate-x-0 top-[46px]'
          : '-translate-x-full lg:translate-x-0'
      }`}
    >
      {/* Subtle Top Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-56 h-44 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.16),rgba(250,204,21,0.06)_45%,transparent_75%)] blur-xl"
      />

      {/* Header with Extracted Gold Phu My Hung Emblem */}
      <div
        className={`relative z-10 flex items-center ${
          collapsed ? 'lg:flex-col lg:justify-center lg:gap-2 px-3 py-4' : 'justify-between gap-2.5 px-4 py-4'
        } border-b border-white/[0.08] shrink-0`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-400/[0.08] border border-amber-300/20 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(251,191,36,0.16)]">
            <img
              src={pmhEmblemGold}
              alt="Phú Mỹ Hưng"
              className="w-7 h-7 object-contain drop-shadow-[0_0_6px_rgba(251,191,36,0.45)]"
            />
          </div>

          <div className={`min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
            <h1 className="text-[16px] font-bold text-white tracking-tight leading-tight truncate">
              CR5-1B Project
            </h1>
            <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-400 whitespace-nowrap">
              <span className="truncate">Phú Mỹ Hưng · BIM Portal</span>
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.95)] shrink-0"
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={
            collapsed
              ? tr(lang, 'Mở rộng menu', 'Expand sidebar', '展开导航')
              : tr(lang, 'Thu gọn menu', 'Collapse sidebar', '收起导航')
          }
          className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
        >
          {collapsed ? (
            <ChevronsRight className="w-3.5 h-3.5" strokeWidth={2} />
          ) : (
            <ChevronsLeft className="w-3.5 h-3.5" strokeWidth={2} />
          )}
        </button>
      </div>

      {/* Grouped Navigation List */}
      <nav
        aria-label="Project navigation"
        className={`relative z-10 flex-1 overflow-y-auto overflow-x-hidden py-3 space-y-4 ${
          collapsed ? 'lg:px-2 px-3' : 'px-3'
        }`}
      >
        {SIDEBAR_GROUPS.map((group) => (
          <div key={group.key} className="space-y-1">
            <div
              className={`px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 ${
                collapsed ? 'lg:hidden' : ''
              }`}
            >
              {tr(lang, group.titleVi, group.titleEn, group.titleZh)}
            </div>
            {collapsed && (
              <div className="hidden lg:block h-px bg-white/[0.06] mx-2 my-1.5" />
            )}

            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              const label = tr(lang, item.labelVi, item.labelEn, item.labelZh);
              const countStr = item.showCount ? getCountForNav(item.id) : '';

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSwitchView(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  title={collapsed ? label : undefined}
                  className={`group relative w-full min-w-0 rounded-xl flex items-center transition-all duration-150 cursor-pointer ${
                    collapsed
                      ? 'lg:justify-center lg:px-0 lg:py-2.5 px-2.5 py-2 gap-2.5'
                      : 'px-2.5 py-2 gap-2.5'
                  } ${
                    isActive
                      ? 'bg-blue-500/20 text-white border border-blue-400/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                      : 'text-slate-300 border border-transparent hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  {/* Glowing Cyan Left Edge Accent for Active Item */}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.95)]"
                    />
                  )}

                  <span
                    className={`flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                      isActive ? 'text-white' : item.iconColor
                    }`}
                  >
                    <Icon className="w-[17px] h-[17px]" strokeWidth={1.85} />
                  </span>

                  <span
                    className={`text-[12.5px] font-medium truncate min-w-0 text-left ${
                      isActive ? 'text-white font-semibold' : 'text-slate-300 group-hover:text-white'
                    } ${collapsed ? 'lg:hidden' : ''}`}
                  >
                    {label}
                  </span>

                  {item.showCount && countStr && (
                    <span
                      className={`ml-auto px-2 py-0.5 rounded-full border font-mono text-[10px] font-semibold tabular-nums shrink-0 ${
                        isActive
                          ? 'bg-blue-400/25 text-white border-cyan-300/40 shadow-[0_0_10px_rgba(56,189,248,0.3)]'
                          : item.badgeClass
                      } ${collapsed ? 'lg:hidden' : ''}`}
                    >
                      {countStr}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer: Glassmorphism Progress Card & Language Segmented Control */}
      <div className="relative z-10 mt-auto px-3 pb-3.5 pt-2.5 border-t border-white/[0.07] space-y-2.5 shrink-0">
        {/* Glassmorphism Overall Progress Card with Gradient Border */}
        <div
          className={`rounded-xl p-[1px] bg-linear-to-r from-emerald-400/50 via-cyan-400/40 to-purple-500/55 shadow-[0_0_18px_rgba(16,185,129,0.08)] ${
            collapsed ? 'lg:hidden' : ''
          }`}
        >
          <div className="rounded-[11px] bg-[#0F172A]/88 backdrop-blur-md px-3 py-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {tr(lang, 'TIẾN ĐỘ TỔNG THỂ', 'OVERALL PROGRESS', '总体进度')}
              </span>
              <span className="inline-flex items-center gap-1 text-sm font-bold text-white font-mono tabular-nums">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" strokeWidth={2.2} />
                {numericProgress.toFixed(1)}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-linear-to-r from-emerald-400 via-teal-400 to-blue-500 transition-all duration-500 shadow-[0_0_8px_rgba(52,211,153,0.45)]"
                style={{ width: `${numericProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Compact Progress Indicator when collapsed on desktop */}
        {collapsed && (
          <div
            className="hidden lg:flex flex-col items-center py-1.5 px-1 rounded-lg bg-white/[0.04] border border-white/[0.08]"
            title={`${tr(lang, 'Tiến độ tổng thể', 'Overall progress', '总体进度')}: ${numericProgress.toFixed(1)}%`}
          >
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400 mb-0.5" strokeWidth={2.2} />
            <span className="text-[10px] font-mono font-bold text-white tabular-nums">
              {Math.round(numericProgress)}%
            </span>
          </div>
        )}

        {/* Language Segmented Control */}
        <div
          role="group"
          aria-label="Language switcher"
          className={`flex items-center p-1 rounded-full bg-[#090F1D] border border-white/[0.09] ${
            collapsed ? 'lg:flex-col lg:rounded-xl lg:gap-1 gap-1' : 'gap-0.5'
          }`}
        >
          <button
            type="button"
            onClick={() => onChangeLang('vi')}
            title="VN · Tiếng Việt"
            className={`${
              collapsed ? 'lg:w-full lg:px-1 px-2 flex-1' : 'flex-1 px-1.5'
            } py-1.5 text-[10px] font-semibold rounded-full transition-all whitespace-nowrap text-center cursor-pointer ${
              lang === 'vi'
                ? 'bg-[#2563EB] text-white shadow-[0_0_12px_rgba(37,99,235,0.45)]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {collapsed ? (
              <>
                <span className="hidden lg:inline">VN</span>
                <span className="lg:hidden">VN · Tiếng Việt</span>
              </>
            ) : (
              'VN · Tiếng Việt'
            )}
          </button>
          <button
            type="button"
            onClick={() => onChangeLang('en')}
            title="EN · English"
            className={`${
              collapsed ? 'lg:w-full lg:px-1 px-2 flex-1' : 'flex-1 px-1.5'
            } py-1.5 text-[10px] font-semibold rounded-full transition-all whitespace-nowrap text-center cursor-pointer ${
              lang === 'en'
                ? 'bg-[#2563EB] text-white shadow-[0_0_12px_rgba(37,99,235,0.45)]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {collapsed ? (
              <>
                <span className="hidden lg:inline">EN</span>
                <span className="lg:hidden">EN · English</span>
              </>
            ) : (
              'EN · English'
            )}
          </button>
          <button
            type="button"
            onClick={() => onChangeLang('zh')}
            title="中文"
            className={`${
              collapsed ? 'lg:w-full lg:px-1 px-2' : 'px-2.5'
            } py-1.5 text-[10px] font-semibold rounded-full transition-all whitespace-nowrap text-center cursor-pointer ${
              lang === 'zh'
                ? 'bg-[#2563EB] text-white shadow-[0_0_12px_rgba(37,99,235,0.45)]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            中文
          </button>
        </div>
      </div>
    </aside>
  );
};
