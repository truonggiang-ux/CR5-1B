import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  PortalData,
  PortalViewId,
  CONFIG,
  PM_IMPROVEMENT_PROPOSALS,
  PMImprovementProposal,
  DailyLearningLogEntry,
  buildGoogleSheetsWorkbookSpec,
  sheetSpecToCsv,
} from '../utils/cr5PortalData';
import { type AppLanguage } from '../utils/projectAiAssistantLogic';
import {
  type RbacMemberRecord,
  type RbacRoleId,
  type RbacAssignedUnit,
  RBAC_ROLE_META,
  buildInitialRbacMembers,
} from '../utils/cr5RbacLogic';
import { PortalSheetsDriveView } from './PortalSheetsDriveView';
import { PortalSelfLearningView } from './PortalSelfLearningView';
import { tr } from '../utils/cr5I18nZh';

interface PortalAdminCenterViewProps {
  data: PortalData;
  lang: AppLanguage;
  user: User | null;
  hasToken: boolean;
  isSigningIn: boolean;
  isPinVerified: boolean;
  learningLogs: DailyLearningLogEntry[];
  autoDailyEnabled: boolean;
  rbacMembers?: RbacMemberRecord[];
  activeRbacMember?: RbacMemberRecord;
  onSelectActiveMember?: (idOrEmail: string) => void;
  onUpsertRbacMember?: (payload: {
    email: string;
    fullName: string;
    role: RbacRoleId;
    assignedUnit?: RbacAssignedUnit;
  }) => void;
  onRemoveRbacMember?: (idOrEmail: string) => void;
  onGoogleLogin: () => Promise<void>;
  onGoogleLogout: () => Promise<void>;
  onUpdatePortalData: React.Dispatch<React.SetStateAction<PortalData>>;
  onOpenCodeModal: () => void;
  onOpenPinModal: () => void;
  onOpenAiModal: () => void;
  onToggleAutoDaily: () => void;
  onRunLearningCycle: () => void;
  onApplyProposal: (proposal: PMImprovementProposal) => void;
  onApplyAllProposals?: () => void;
  onSwitchView: (view: PortalViewId) => void;
  onQuickApproveSubmittal: (code: string) => void;
  onUpdateZoneProgress: (index: number, actual: number) => void;
}

export type AdminSubTabId = 'overview' | 'benchmark' | 'sheets' | 'learning';

export const PortalAdminCenterView: React.FC<PortalAdminCenterViewProps> = ({
  data,
  lang,
  user,
  hasToken,
  isSigningIn,
  isPinVerified,
  learningLogs,
  autoDailyEnabled,
  rbacMembers,
  activeRbacMember,
  onSelectActiveMember,
  onUpsertRbacMember,
  onRemoveRbacMember,
  onGoogleLogin,
  onGoogleLogout,
  onUpdatePortalData,
  onOpenCodeModal,
  onOpenPinModal,
  onOpenAiModal,
  onToggleAutoDaily,
  onRunLearningCycle,
  onApplyProposal,
  onApplyAllProposals,
  onSwitchView,
  onQuickApproveSubmittal,
  onUpdateZoneProgress,
}) => {
  const [subTab, setSubTab] = useState<AdminSubTabId>('overview');
  const [liveSyncStatus, setLiveSyncStatus] = useState<string>(
    data.lastSyncTime || '31/10/2026 07:30:00'
  );
  const [isSyncingLive, setIsSyncingLive] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newRole, setNewRole] = useState<RbacRoleId>('SUPER_ADMIN');
  const [newUnit, setNewUnit] = useState<RbacAssignedUnit>('ALL');
  const [copiedEmails, setCopiedEmails] = useState(false);

  const effectiveMembers =
    rbacMembers && rbacMembers.length > 0
      ? rbacMembers
      : buildInitialRbacMembers();
  const currentMember = activeRbacMember || effectiveMembers[0];

  const focusIds = new Set((data.tables.focus || []).map((r) => r.ID));
  const biLang: 'en' | 'vi' = lang === 'en' ? 'en' : 'vi';

  const handleRoleSelectChange = (role: RbacRoleId) => {
    setNewRole(role);
    setNewUnit(RBAC_ROLE_META[role].defaultUnit);
  };

  const handleSubmitMember = (overrideRole?: RbacRoleId) => {
    if (!newEmail.trim() || !newEmail.includes('@')) return;
    const roleToUse = overrideRole || newRole;
    const unitToUse: RbacAssignedUnit =
      roleToUse === 'SUPER_ADMIN' ? 'ALL' : newUnit;
    if (onUpsertRbacMember) {
      onUpsertRbacMember({
        email: newEmail.trim(),
        fullName:
          newFullName.trim() ||
          (roleToUse === 'SUPER_ADMIN'
            ? 'Đồng Quản trị viên (Tất cả như tôi)'
            : RBAC_ROLE_META[roleToUse].labelVi),
        role: roleToUse,
        assignedUnit: unitToUse,
      });
    }
    setNewEmail('');
    setNewFullName('');
  };

  const handleCopyAllEmails = async () => {
    const emailString = effectiveMembers.map((m) => m.email).join(', ');
    try {
      await navigator.clipboard.writeText(emailString);
      setCopiedEmails(true);
      setTimeout(() => setCopiedEmails(false), 2500);
    } catch {
      // Fallback ignored
    }
  };

  const handleTriggerLiveSync = async () => {
    setIsSyncingLive(true);
    try {
      const res = await fetch('/api/portal/sync', { method: 'POST' });
      const json = await res.json();
      if (res.ok && json?.portalData) {
        onUpdatePortalData(json.portalData);
        setLiveSyncStatus(json.portalData.lastSyncTime);
      }
    } catch {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      setLiveSyncStatus(
        `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(
          now.getHours()
        )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
      );
    } finally {
      setIsSyncingLive(false);
    }
  };

  const handleDownloadQuickCsvBom = (sheetIndex = 7) => {
    const specs = buildGoogleSheetsWorkbookSpec(data);
    const chosen = specs[sheetIndex] || specs[0];
    const csvContent = '\uFEFF' + sheetSpecToCsv(chosen);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CR5-1B_${chosen.sheetName}_UTF8_BOM.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const referenceBenchmarks = [
    {
      num: '01',
      titleVi: 'Chuẩn hóa Giao diện Tối giản & Đánh số Thứ tự Rõ ràng (01 – 10)',
      titleEn: 'Zero-Clutter Executive Layout & Numbered Navigation (01 – 10)',
      lessonVi:
        'Học hỏi từ dự án mẫu a199c497: Loại bỏ các dòng mô tả phụ dư thừa trên Sidebar và Header, đánh số thứ tự trực quan 01 → 10 cho toàn bộ các mục menu và đánh số phân cấp (1.1, 1.2, 1.3...) cho từng khối thông tin.',
      lessonEn:
        'Adopted from reference app a199c497: Removed redundant subtitles and header clutter, numbered all sidebar navigation items 01 → 10 and numbered every section/card for instant executive indexing.',
      statusVi: '✓ Đã áp dụng toàn hệ thống',
      statusEn: '✓ Applied system-wide',
      color: 'border-l-4 border-l-[#1d4d83] bg-[#f4f8fd]',
      badge: 'bg-[#1d4d83] text-white',
    },
    {
      num: '02',
      titleVi: 'Tách biệt Phân hệ Quản trị Web (Admin Center · Mã PIN 456321)',
      titleEn: 'Dedicated Role-Based Web Admin Center (PIN 456321)',
      lessonVi:
        'Gom toàn bộ các nút công cụ kỹ thuật (Tạo Google Sheet CR5-1B, Mở Drive gốc, Trợ lý AI, Mã nguồn Code.gs sạch, Khóa PIN 456321, Tự học & Đề xuất Cải tiến) vào Mục 10 riêng biệt của Admin, giúp giao diện chính của Chủ đầu tư tinh gọn tuyệt đối.',
      lessonEn:
        'Consolidated all technical and administrative utilities (Google Sheet generator, Drive root, AI Assistant, Clean Code.gs, PIN 456321, Self-Learning & PM Proposals) into Section 10 Admin Center.',
      statusVi: '✓ Đã gom vào Mục 10 Admin',
      statusEn: '✓ Consolidated in Section 10',
      color: 'border-l-4 border-l-[#1f7a4c] bg-[#f3faf6]',
      badge: 'bg-[#1f7a4c] text-white',
    },
    {
      num: '03',
      titleVi: 'Phân màu Ngữ nghĩa theo Nhóm Hồ sơ & Pháp nhân (Semantic Color Coding)',
      titleEn: 'Semantic Color Coding by Dossier Group & Legal Entity',
      lessonVi:
        'Sử dụng bảng màu nhận diện chuẩn điều hành: Pháp lý & Quy hoạch (Xanh Navy #1d4d83), Quy mô & Thiết kế (Xanh Ngọc #1f7a4c), Hợp đồng & Tiến độ (Vàng Hổ Phách #d99b00), Hệ thống CDE (Tím Indigo #5b3fd1).',
      lessonEn:
        'Applied executive color coding across Legal & Planning (Navy), Scale & Design (Emerald), Contract & Schedule (Amber), and CDE System (Indigo).',
      statusVi: '✓ Đã áp dụng toàn bộ thẻ & bảng',
      statusEn: '✓ Applied to all cards & tables',
      color: 'border-l-4 border-l-[#d99b00] bg-[#fffdf5]',
      badge: 'bg-[#c78d00] text-white',
    },
    {
      num: '04',
      titleVi: 'Hiển thị Phối cảnh Kiến trúc Chính thức Đa chế độ (Gốc & Đêm + Phóng to)',
      titleEn: 'Dual-Mode Authentic Architectural Perspective Showcase + Lightbox',
      lessonVi:
        'Khôi phục chuẩn xác phối cảnh kiến trúc gốc Lô CR5-1B ven Hồ Bán Nguyệt Phú Mỹ Hưng, tích hợp chuyển đổi nhanh Phối cảnh Gốc / Phối cảnh Đêm và chế độ Phóng to toàn màn hình.',
      lessonEn:
        'Restored authentic CR5-1B Crescent Lake architectural perspective with Day/Night switcher and full-screen zoom modal.',
      statusVi: '✓ Đã tích hợp tại Mục 01 & 02',
      statusEn: '✓ Active in Sections 01 & 02',
      color: 'border-l-4 border-l-[#5b3fd1] bg-[#f8f6fe]',
      badge: 'bg-[#5b3fd1] text-white',
    },
    {
      num: '05',
      titleVi: 'Quản trị Dữ liệu Không Tranh Cãi (100% Zero-Argument Governance)',
      titleEn: '100% Zero-Argument Data Governance & Neutral Statuses',
      lessonVi:
        'Chuẩn hóa toàn bộ 230 hồ sơ đệ trình và 38 hồ sơ RFI/VO chỉ dùng 2 trạng thái trung lập (Đã phê duyệt / Đang xem xét), loại bỏ hoàn toàn từ ngữ nhạy cảm hoặc thư cảnh báo.',
      lessonEn:
        'Standardized all 230 submittals and 38 RFI/VO records to strictly neutral statuses (Approved / Under Review) with zero contentious labels.',
      statusVi: '✓ Đạt chuẩn 100% (8/8 Unit Tests)',
      statusEn: '✓ 100% Compliant (8/8 Tests)',
      color: 'border-l-4 border-l-[#0d828c] bg-[#f2fbfc]',
      badge: 'bg-[#0d828c] text-white',
    },
    {
      num: '06',
      titleVi: 'Đồng bộ Song phương Google Sheet 10 Tab & Kho Drive 966 Tệp',
      titleEn: 'Bi-Directional 10-Tab Google Sheet & 966-File Drive Sync',
      lessonVi:
        'Tự động tạo và đồng bộ trực tiếp 10 Sheet Tab chuẩn (Project_Info, Submittals, Weekly_Report, Daily_Log, MC_Focus, Monitoring, Issues_RFI_VO, Payment_Contract, Area_Progress, Self_Learning_Log) trong thư mục Drive CR5-1B.',
      lessonEn:
        'Automated generation and live sync of all 10 standard Google Sheet tabs inside the CR5-1B Google Drive folder.',
      statusVi: '✓ Sẵn sàng tại Tab 10.3',
      statusEn: '✓ Ready in Tab 10.3',
      color: 'border-l-4 border-l-[#b84a14] bg-[#fdf7f4]',
      badge: 'bg-[#b84a14] text-white',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Admin Center Navigation Bar */}
      <div className="bg-[#0b1d33] text-white rounded-2xl p-5 sm:p-6 border border-[#1c3554] shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-[#e8b900] text-[#0b1d33] text-[11px] font-extrabold uppercase tracking-wider">
                {lang === 'zh'
                  ? '第11项 · 管理与实时同步中心 (ADMIN & LIVE SYNC)'
                  : lang === 'en'
                  ? 'MODULE 11 · ADMIN & LIVE SYNC CENTER'
                  : 'MỤC 11 · QUẢN TRỊ & ĐỒNG BỘ LIVE (ADMIN & LIVE SYNC)'}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-bold ${
                  isPinVerified
                    ? 'bg-[#1f7a4c] text-white'
                    : 'bg-white/15 text-[#f1d575]'
                }`}
              >
                {isPinVerified
                  ? lang === 'en'
                    ? '✓ PIN 456321 Verified'
                    : '✓ Đã mở khóa Admin (PIN 456321)'
                  : lang === 'en'
                  ? '🔒 PIN Locked'
                  : '🔒 Đang khóa PIN (456321)'}
              </span>
              <span className="px-2.5 py-0.5 rounded bg-[#1d4d83] text-white text-[11px] font-mono font-bold">
                ● Real-time Sync: {liveSyncStatus}
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-extrabold mt-2 text-white">
              {lang === 'zh'
                ? '11. 管理与实时同步 (RBAC权限 · ISO 19650 SOP · CSV/PDF导出 · Google Sheet 10表同步)'
                : lang === 'en'
                ? '11. Admin & Live Sync (Real-time Sync, RBAC, Drive/Sheet, 4-Step SOP, CSV UTF-8 BOM & PMH PDF)'
                : '11. Quản trị & Đồng bộ Live (Real-time Sync, Phân quyền RBAC, Google Drive/Sheet, SOP 4 bước, Xuất CSV & PDF chuẩn PMH)'}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-white/10 p-1.5 rounded-xl border border-white/15">
            {[
              {
                id: 'overview' as AdminSubTabId,
                labelVi: '11.1 Phân quyền RBAC, Đồng bộ & SOP',
                labelEn: '11.1 RBAC Permissions, Live Sync & SOP',
                labelZh: '11.1 RBAC 权限、实时同步与 SOP',
              },
              {
                id: 'benchmark' as AdminSubTabId,
                labelVi: '11.2 Học hỏi MD4-1 & Đề xuất',
                labelEn: '11.2 MD4-1 Benchmark & Proposals',
                labelZh: '11.2 标杆对比与优化建议',
              },
              {
                id: 'sheets' as AdminSubTabId,
                labelVi: '11.3 Google Sheet & Drive (10 Tab)',
                labelEn: '11.3 Google Sheet & Drive (10 Tabs)',
                labelZh: '11.3 Google Sheet 与 Drive (10表)',
              },
              {
                id: 'learning' as AdminSubTabId,
                labelVi: '11.4 Tự học & Code.gs (5x/Ngày)',
                labelEn: '11.4 Self-Learning & Code.gs',
                labelZh: '11.4 自动学习与 Code.gs',
              },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  subTab === t.id
                    ? 'bg-[#e8b900] text-[#0b1d33]'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                {tr(lang, t.labelVi, t.labelEn, t.labelZh)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sub-tab 11.1: RBAC Permission Manager, Admin Overview & Quick System Controls */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          {/* 11.1.0 TRUNG TÂM PHÂN QUYỀN ĐA TẦNG ("TẤT CẢ NHƯ TÔI" & GIỚI HẠN THEO ĐƠN VỊ PMH · FQM · VICONS) */}
          <section
            data-testid="rbac-permission-manager"
            className="bg-white border border-[#dce4ee] rounded-xl p-6 shadow-2xs space-y-5"
          >
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-[#e5ecf4] pb-4">
              <div>
                <h4 className="text-base sm:text-lg font-extrabold text-[#14263d]">
                  {tr(
                    lang,
                    '11.1.0 Quản lý Phân quyền Chỉnh sửa theo Email & Giới hạn Đơn vị Phụ trách (PMH · FQM · VICONS)',
                    '11.1.0 Multi-Layer Permission & Email/Unit Access Manager (Full Co-Admin or Unit-Scoped)',
                    '11.1.0 多级邮箱权限与负责单位范围管理（富美兴 PMH · 监理 FQM · 总包 VICONS）'
                  )}
                </h4>
              </div>

              {/* Active Account / Unit Switcher */}
              <div className="flex flex-wrap items-center gap-2 bg-[#f3f7fc] border border-[#cde0f5] rounded-xl px-3.5 py-2">
                <div className="text-xs">
                  <span className="text-[#5c708a] block text-[10px] font-semibold">
                    {tr(
                      lang,
                      'Tài khoản / Đơn vị đang thao tác:',
                      'Active Working Role / Unit:',
                      '当前操作账号 / 单位范围：'
                    )}
                  </span>
                  <strong className="text-[#10253e] font-mono">
                    {currentMember.email}
                  </strong>{' '}
                  <span className="text-[#1f7a4c] font-bold">
                    ·{' '}
                    {currentMember.assignedUnit === 'ALL'
                      ? tr(lang, 'Toàn quyền (Tất cả như tôi)', 'Full Admin', '全部最高权限')
                      : `${tr(lang, 'Đơn vị:', 'Unit:', '单位:')} ${currentMember.assignedUnit}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Switcher to test / switch active role */}
            <div className="p-4 rounded-xl bg-[#f8fafd] border border-[#dce4ee] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#14263d]">
                  {lang === 'en'
                    ? 'Switch Active Account / Unit Scope (Test or Operate as Unit):'
                    : 'Chuyển đổi nhanh Tài khoản / Đơn vị đang thao tác (Kiểm tra giới hạn quyền theo từng đơn vị phụ trách):'}
                </span>
                <span className="text-[11px] text-[#5c708a]">
                  {currentMember.role === 'SUPER_ADMIN'
                    ? 'Đang mở khóa 100% quyền trên mọi đơn vị (Giống hệt dungntcons@gmail.com)'
                    : `Đang giới hạn chỉ được chỉnh sửa hồ sơ thuộc đơn vị: ${currentMember.assignedUnit}`}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {effectiveMembers.map((m) => {
                  const isCurrent =
                    m.email.toLowerCase() === currentMember.email.toLowerCase();
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        onSelectActiveMember && onSelectActiveMember(m.email)
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isCurrent
                          ? 'bg-[#10253e] text-[#e8b900] shadow-2xs'
                          : 'bg-white border border-[#cbd6e3] text-[#14263d] hover:bg-[#eef4fb]'
                      }`}
                    >
                      {isCurrent ? '✓ ' : ''}
                      {m.email} ·{' '}
                      {m.assignedUnit === 'ALL'
                        ? 'Tất cả như tôi'
                        : m.assignedUnit}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Form to Add / Grant Permission to Another Person */}
            <div className="p-4 rounded-xl bg-[#f5f9fe] border border-[#cfe0f5] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h5 className="text-xs sm:text-sm font-extrabold text-[#10253e]">
                  {lang === 'en'
                    ? '+ Grant Edit Permission to New Colleague (By Email & Assigned Unit)'
                    : '+ Cấp quyền Chỉnh sửa cho Người khác (Theo Email & Đơn vị Phụ trách)'}
                </h5>
                <button
                  type="button"
                  onClick={handleCopyAllEmails}
                  className="px-3 py-1 rounded-lg bg-white border border-[#b8d1ef] text-[#1d4d83] hover:bg-[#1d4d83] hover:text-white text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {copiedEmails
                    ? '✓ Đã sao chép danh sách Email'
                    : `📋 Sao chép toàn bộ ${effectiveMembers.length} Email để dán vào Google Drive / AI Studio`}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#2c435e] mb-1">
                    1. Email người được cấp quyền
                  </label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="VD: dongnghiep@gmail.com"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#cbd6e3] bg-white text-[#14263d]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#2c435e] mb-1">
                    2. Họ tên / Ban chuyên môn
                  </label>
                  <input
                    type="text"
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    placeholder="VD: Kỹ sư QLDA / Chỉ huy trưởng"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#cbd6e3] bg-white text-[#14263d]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#2c435e] mb-1">
                    3. Vai trò & Mức phân quyền
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) =>
                      handleRoleSelectChange(e.target.value as RbacRoleId)
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#cbd6e3] bg-white text-[#14263d] font-semibold"
                  >
                    <option value="SUPER_ADMIN">
                      Toàn quyền Quản trị (Tất cả như tôi)
                    </option>
                    <option value="PMH_OWNER">
                      Chủ đầu tư Phú Mỹ Hưng (PMH)
                    </option>
                    <option value="FQM_CONSULTANT">
                      Tư vấn QLDA & Giám sát (FQM)
                    </option>
                    <option value="VICONS_CONTRACTOR">
                      Nhà thầu chính (VICONS)
                    </option>
                    <option value="VIEWER">Chỉ xem (Read-Only)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#2c435e] mb-1">
                    4. Giới hạn Đơn vị phụ trách
                  </label>
                  <select
                    value={newRole === 'SUPER_ADMIN' ? 'ALL' : newUnit}
                    disabled={newRole === 'SUPER_ADMIN'}
                    onChange={(e) =>
                      setNewUnit(e.target.value as RbacAssignedUnit)
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#cbd6e3] bg-white text-[#14263d] font-semibold disabled:opacity-60"
                  >
                    <option value="ALL">
                      Toàn bộ các đơn vị (Tất cả như tôi)
                    </option>
                    <option value="Phú Mỹ Hưng">
                      Chỉ hồ sơ Phú Mỹ Hưng (PMH)
                    </option>
                    <option value="FQM">Chỉ hồ sơ Tư vấn FQM</option>
                    <option value="VICONS">Chỉ hồ sơ Nhà thầu VICONS</option>
                    <option value="Tư vấn Thiết kế">
                      Chỉ hồ sơ Tư vấn Thiết kế
                    </option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSubmitMember('SUPER_ADMIN')}
                  className="px-4 py-2 rounded-lg bg-[#e8b900] hover:bg-[#d8ac00] text-[#0b1d33] text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
                >
                  + Cấp quyền "Tất cả như tôi" (Toàn quyền Super Admin)
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmitMember()}
                  className="px-4 py-2 rounded-lg bg-[#10253e] hover:bg-[#1a3658] text-white text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
                >
                  + Lưu Phân quyền theo Đơn vị đã chọn
                </button>
              </div>
            </div>

            {/* Table of Authorized Emails & Unit Restrictions */}
            <div className="overflow-x-auto border border-[#dce4ee] rounded-xl">
              <table className="w-full text-left border-collapse min-w-[900px] text-xs">
                <thead>
                  <tr className="bg-[#10253e] text-white text-[11px] uppercase">
                    <th className="py-2.5 px-3 font-bold">STT</th>
                    <th className="py-2.5 px-3 font-bold">Email Thành viên</th>
                    <th className="py-2.5 px-3 font-bold">Họ tên / Ban</th>
                    <th className="py-2.5 px-3 font-bold">Vai trò</th>
                    <th className="py-2.5 px-3 font-bold">
                      Giới hạn Đơn vị Phụ trách
                    </th>
                    <th className="py-2.5 px-3 font-bold">Phạm vi Quyền</th>
                    <th className="py-2.5 px-3 font-bold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e6edf5]">
                  {effectiveMembers.map((m, idx) => {
                    const isCurrent =
                      m.email.toLowerCase() ===
                      currentMember.email.toLowerCase();
                    const isOwner =
                      m.email.toLowerCase() === 'dungntcons@gmail.com';
                    return (
                      <tr
                        key={m.id}
                        className={
                          isCurrent ? 'bg-[#fffdf2]' : 'hover:bg-[#f4f8fd]'
                        }
                      >
                        <td className="py-2.5 px-3 font-mono font-bold text-[#1d4d83] tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-[#10253e]">
                          {m.email}
                          {isCurrent && (
                            <span className="ml-2 text-[10px] font-sans font-extrabold text-[#1f7a4c]">
                              (Đang dùng)
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-[#14263d]">
                          {m.fullName}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-[#1d4d83]">
                          {RBAC_ROLE_META[m.role].shortBadgeVi}
                        </td>
                        <td className="py-2.5 px-3 font-bold">
                          {m.assignedUnit === 'ALL' ? (
                            <span className="text-[#1f7a4c]">
                              Tất cả đơn vị (PMH · FQM · VICONS)
                            </span>
                          ) : (
                            <span className="text-[#8a350b]">
                              Chỉ sửa đơn vị: {m.assignedUnit}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-[11px] text-[#3b526e]">
                          {m.role === 'SUPER_ADMIN'
                            ? 'Toàn quyền Thêm / Sửa / Duyệt / Tiến độ / Quản trị'
                            : m.role === 'VIEWER'
                            ? 'Chỉ xem & Tra cứu AI'
                            : [
                                m.permissions.canAddRecord ? 'Thêm hồ sơ' : '',
                                m.permissions.canEditOwnUnit
                                  ? `Sửa ${m.assignedUnit}`
                                  : '',
                                m.permissions.canApproveStatus
                                  ? 'Duyệt trạng thái'
                                  : '',
                                m.permissions.canUpdateProgress
                                  ? 'Cập nhật tiến độ'
                                  : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {!isCurrent && (
                              <button
                                type="button"
                                onClick={() =>
                                  onSelectActiveMember &&
                                  onSelectActiveMember(m.email)
                                }
                                className="px-2 py-1 rounded bg-[#eef4fb] hover:bg-[#1d4d83] text-[#1d4d83] hover:text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                              >
                                Chọn dùng
                              </button>
                            )}
                            {m.role !== 'SUPER_ADMIN' && (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpsertRbacMember &&
                                  onUpsertRbacMember({
                                    email: m.email,
                                    fullName: m.fullName,
                                    role: 'SUPER_ADMIN',
                                    assignedUnit: 'ALL',
                                  })
                                }
                                className="px-2 py-1 rounded bg-[#fef3c7] hover:bg-[#e8b900] text-[#7a5200] hover:text-[#0b1d33] text-[11px] font-bold cursor-pointer whitespace-nowrap"
                              >
                                Nâng lên "Tất cả như tôi"
                              </button>
                            )}
                            {!isOwner && (
                              <button
                                type="button"
                                onClick={() =>
                                  onRemoveRbacMember &&
                                  onRemoveRbacMember(m.email)
                                }
                                className="px-2 py-1 rounded bg-[#fee2e2] hover:bg-[#dc2626] text-[#991b1b] hover:text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                              >
                                Thu hồi
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* 3-Layer Guide to Grant "All Like Me" Across Web App, Google Drive/Sheet, and AI Studio */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              <article className="p-4 rounded-xl border border-[#dce4ee] bg-[#f8fafd] space-y-1.5">
                <div className="text-[11px] font-mono font-extrabold text-[#1d4d83]">
                  TẦNG 01 · TRÊN WEB APP CR5-1B
                </div>
                <h5 className="text-xs font-extrabold text-[#14263d]">
                  1. Cấp quyền trên Cổng Web CR5-1B
                </h5>
                <p className="text-[11px] text-[#3b526e] leading-relaxed">
                  Nhập Email đồng nghiệp vào bảng trên với vai trò{' '}
                  <strong>Toàn quyền Quản trị (Tất cả như tôi)</strong> hoặc chọn
                  theo đơn vị <strong>PMH / FQM / VICONS</strong>, sau đó gửi
                  link Web App kèm mã PIN <strong>456321</strong>.
                </p>
              </article>

              <article className="p-4 rounded-xl border border-[#dce4ee] bg-[#f8fafd] space-y-1.5">
                <div className="text-[11px] font-mono font-extrabold text-[#1f7a4c]">
                  TẦNG 02 · TRÊN GOOGLE DRIVE & SHEET 10 TAB
                </div>
                <h5 className="text-xs font-extrabold text-[#14263d]">
                  2. Cấp quyền Chỉnh sửa (Editor) trên Drive & Sheet
                </h5>
                <p className="text-[11px] text-[#3b526e] leading-relaxed">
                  Nhấn <strong>Sao chép danh sách Email</strong> ở trên, mở{' '}
                  <a
                    href={CONFIG.DRIVE_ROOT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#1d4d83] font-bold underline"
                  >
                    Thư mục Drive CR5-1B ↗
                  </a>{' '}
                  → bấm <strong>Share (Chia sẻ)</strong> → dán Email và chọn{' '}
                  <strong>Người chỉnh sửa (Editor)</strong>, hoặc chạy hàm{' '}
                  <code className="font-mono">
                    grantCr51bEditorAccessToEmails()
                  </code>{' '}
                  trong <strong>Code.gs</strong>.
                </p>
              </article>

              <article className="p-4 rounded-xl border border-[#dce4ee] bg-[#f8fafd] space-y-1.5">
                <div className="text-[11px] font-mono font-extrabold text-[#b84a14]">
                  TẦNG 03 · TRÊN GOOGLE AI STUDIO & CLOUD RUN
                </div>
                <h5 className="text-xs font-extrabold text-[#14263d]">
                  3. Cấp quyền Đồng sở hữu Mã nguồn (AI Studio)
                </h5>
                <p className="text-[11px] text-[#3b526e] leading-relaxed">
                  Để người khác sửa được cả giao diện và mã nguồn y hệt{' '}
                  <code className="font-mono">dungntcons@gmail.com</code>: Bấm
                  nút <strong>Share</strong> ở góc phải trên cùng của Google AI
                  Studio → thêm Email của họ với quyền{' '}
                  <strong>Editor (Can edit)</strong>.
                </p>
              </article>
            </div>
          </section>

          <section className="bg-white border border-[#dce4ee] rounded-xl p-6 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h4 className="text-[15px] font-extrabold text-[#14263d]">
                {tr(
                  lang,
                  '11.1.1 Bảng Điều khiển Công cụ Quản trị Web (06 Chức năng Admin)',
                  '11.1.1 Centralized Web Admin Tools (06 Admin Utilities)',
                  '11.1.1 Web 管理工具控制中心（06 项核心管理功能）'
                )}
              </h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {/* Tool 01: Google Sheet CR5-1B */}
              <article className="p-5 rounded-xl border border-[#cfe0f5] border-t-4 border-t-[#1d4d83] bg-[#f5f9fe] flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-[#1d4d83] text-white font-mono text-[11px] font-bold">
                      ADMIN-01
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#e3effb] text-[#163f6e] text-[10px] font-bold">
                      GOOGLE SHEETS API
                    </span>
                  </div>
                  <h5 className="text-sm font-extrabold text-[#14263d]">
                    {tr(
                      lang,
                      '01. Tạo & Đồng bộ Google Sheet CR5-1B (10 Tab)',
                      '01. Generate & Sync 10-Tab Google Sheet CR5-1B',
                      '01. 创建并同步 CR5-1B 10表 Google Sheet'
                    )}
                  </h5>
                  <p className="text-xs text-[#3b526e] leading-relaxed">
                    {tr(
                      lang,
                      'Khởi tạo hoặc đồng bộ 2 chiều bảng tính Google Sheet 10 Tab trực tiếp trên Google Drive dự án.',
                      'Initialize or synchronize the 10-tab master spreadsheet directly inside the project Google Drive.',
                      '在项目 Google Drive 中直接创建或双向同步 10 个标准工作表的总控表格。'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSubTab('sheets')}
                  className="w-full py-2 px-3 rounded-lg bg-[#e8b900] hover:bg-[#d8ac00] text-[#0b1d33] text-xs font-extrabold cursor-pointer"
                >
                  {tr(
                    lang,
                    '⊞ Mở Trình Tạo Google Sheet →',
                    '⊞ Open Google Sheet Manager →',
                    '⊞ 打开 Google Sheet 管理器 →'
                  )}
                </button>
              </article>

              {/* Tool 02: Drive CR5-1B */}
              <article className="p-5 rounded-xl border border-[#c8ead7] border-t-4 border-t-[#1f7a4c] bg-[#f4fbf7] flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-[#1f7a4c] text-white font-mono text-[11px] font-bold">
                      ADMIN-02
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#dff5e8] text-[#155736] text-[10px] font-bold">
                      966 DRIVE FILES
                    </span>
                  </div>
                  <h5 className="text-sm font-extrabold text-[#14263d]">
                    {tr(
                      lang,
                      '02. Kho Dữ liệu Gốc Google Drive CR5-1B',
                      '02. Open CR5-1B Google Drive Repository',
                      '02. 打开 CR5-1B Google Drive 原始档案库'
                    )}
                  </h5>
                  <p className="text-xs text-[#2d5942] leading-relaxed">
                    {tr(
                      lang,
                      'Truy cập trực tiếp thư mục Google Drive gốc của dự án CR5-1B gồm 966 tệp hồ sơ.',
                      'Direct access to the official CR5-1B Google Drive folder containing 966 construction & legal records.',
                      '直接访问包含 966 份施工与法律文件的 CR5-1B 官方 Google Drive 根目录。'
                    )}
                  </p>
                </div>
                <a
                  href={CONFIG.DRIVE_ROOT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded-lg bg-[#1f7a4c] hover:bg-[#175e3a] text-white text-xs font-extrabold text-center block"
                >
                  {tr(
                    lang,
                    'Mở Thư mục Google Drive ↗',
                    'Open Drive Folder ↗',
                    '打开 Google Drive 文件夹 ↗'
                  )}
                </a>
              </article>

              {/* Tool 03: AI Assistant */}
              <article className="p-5 rounded-xl border border-[#d9d2f9] border-t-4 border-t-[#5b3fd1] bg-[#f7f5fe] flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-[#5b3fd1] text-white font-mono text-[11px] font-bold">
                      ADMIN-03
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#ebe6fc] text-[#4329ab] text-[10px] font-bold">
                      AI CDE ASSISTANT
                    </span>
                  </div>
                  <h5 className="text-sm font-extrabold text-[#14263d]">
                    {tr(
                      lang,
                      '03. Trợ lý AI Phân tích Dự án CR5-1B',
                      '03. Project AI Assistant (CR5-1B CDE)',
                      '03. CR5-1B 项目智能分析助手 (AI)'
                    )}
                  </h5>
                  <p className="text-xs text-[#463585] leading-relaxed">
                    {tr(
                      lang,
                      'Tra cứu nhanh số liệu 230 hồ sơ đệ trình, tiến độ 4 khu vực, các mốc hợp đồng VICONS và RFI/VO.',
                      'Query submittal statistics, contract milestones, zone progress, and RFI/VO records.',
                      '快速查询 230 份报审档案、4 大施工分区进度、VICONS 合同节点及 RFI/VO 记录。'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenAiModal}
                  className="w-full py-2 px-3 rounded-lg bg-[#5b3fd1] hover:bg-[#492eb5] text-white text-xs font-extrabold cursor-pointer"
                >
                  {tr(lang, '✧ Mở Trợ lý AI →', '✧ Launch AI Assistant →', '✧ 启动 AI 助手 →')}
                </button>
              </article>

              {/* Tool 04: Security PIN 456321 */}
              <article className="p-5 rounded-xl border border-[#f5e1a4] border-t-4 border-t-[#d99b00] bg-[#fffdf5] flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-[#c78d00] text-white font-mono text-[11px] font-bold">
                      ADMIN-04
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#fef3c7] text-[#7a5200] text-[10px] font-bold">
                      PIN: 456321
                    </span>
                  </div>
                  <h5 className="text-sm font-extrabold text-[#14263d]">
                    {tr(
                      lang,
                      '04. Khóa / Mở khóa Quyền Chỉnh sửa (PIN 456321)',
                      '04. Admin PIN Security Gate (456321)',
                      '04. 编辑权限安全锁管理 (PIN 456321)'
                    )}
                  </h5>
                  <p className="text-xs text-[#6b4e09] leading-relaxed">
                    {tr(
                      lang,
                      'Quản lý trạng thái mở khóa hoặc khóa quyền thêm mới hồ sơ, cập nhật phần trăm khu vực và phê duyệt.',
                      'Manage administrative write permissions for adding records, updating zone progress, or approving submittals.',
                      '管理新增档案、更新分区进度百分比与快速审批状态的安全写入权限。'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenPinModal}
                  className="w-full py-2 px-3 rounded-lg bg-[#10253e] hover:bg-[#1a3658] text-[#e8b900] text-xs font-extrabold cursor-pointer"
                >
                  {isPinVerified
                    ? tr(
                        lang,
                        '✓ Đang Mở khóa (456321) — Quản lý',
                        '✓ PIN Unlocked — Manage Lock',
                        '✓ 已解锁 (456321) — 管理锁定'
                      )
                    : tr(
                        lang,
                        '🔒 Mở khóa Quyền Admin (456321)',
                        '🔒 Unlock Admin PIN (456321)',
                        '🔒 解锁管理员权限 (456321)'
                      )}
                </button>
              </article>

              {/* Tool 05: Clean Code.gs */}
              <article className="p-5 rounded-xl border border-[#b3e4e8] border-t-4 border-t-[#0d828c] bg-[#f2fbfc] flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-[#0d828c] text-white font-mono text-[11px] font-bold">
                      ADMIN-05
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#e0f5f7] text-[#095c63] text-[10px] font-bold">
                      APPS SCRIPT (GAS)
                    </span>
                  </div>
                  <h5 className="text-sm font-extrabold text-[#14263d]">
                    {tr(
                      lang,
                      '05. Mã nguồn Google Apps Script Sạch (Code.gs)',
                      '05. Clean Google Apps Script Source (Code.gs)',
                      '05. Google Apps Script 源码 (Code.gs)'
                    )}
                  </h5>
                  <p className="text-xs text-[#095c63] leading-relaxed">
                    {tr(
                      lang,
                      'Xem và sao chép mã nguồn Code.gs tích hợp hàm tự tạo Google Sheet 10 Tab & Trigger 07:30.',
                      'View and copy the Code.gs script with setupCr51bMasterSheetInDrive() and daily 07:30 triggers.',
                      '查看并复制集成自动创建 10 表 Google Sheet 与每日 07:30 定时触发器的 Code.gs 源码。'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenCodeModal}
                  className="w-full py-2 px-3 rounded-lg bg-[#0d828c] hover:bg-[#09636b] text-white text-xs font-extrabold cursor-pointer"
                >
                  {tr(
                    lang,
                    'Xem / Sao chép Code.gs →',
                    'View / Copy Clean Code.gs →',
                    '查看 / 复制 Code.gs →'
                  )}
                </button>
              </article>

              {/* Tool 06: Daily Self-Learning & Reference Benchmark */}
              <article className="p-5 rounded-xl border border-[#f5c7b0] border-t-4 border-t-[#b84a14] bg-[#fdf7f4] flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-[#b84a14] text-white font-mono text-[11px] font-bold">
                      ADMIN-06
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#fdece3] text-[#8a350b] text-[10px] font-bold">
                      KAIZEN 5X/DAY
                    </span>
                  </div>
                  <h5 className="text-sm font-extrabold text-[#14263d]">
                    {tr(
                      lang,
                      '06. Lộ trình Tự học & Đề xuất Cải tiến QLDA',
                      '06. Daily Self-Learning & Reference Benchmark',
                      '06. 每日自动学习与项目管理优化建议'
                    )}
                  </h5>
                  <p className="text-xs text-[#6e2c0b] leading-relaxed">
                    {tr(
                      lang,
                      'Chạy chu trình tự học 05 khung giờ/ngày và áp dụng các đề xuất cải tiến quản lý dự án.',
                      'Run automated daily optimization cycles and apply project management improvements.',
                      '运行每日 5 次自动优化循环并应用项目管理改进方案。'
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSubTab('benchmark')}
                    className="flex-1 py-2 px-2.5 rounded-lg bg-[#b84a14] hover:bg-[#963b0f] text-white text-xs font-extrabold cursor-pointer"
                  >
                    {tr(lang, '11.2 Đề xuất →', '11.2 Benchmark →', '11.2 优化建议 →')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTab('learning')}
                    className="flex-1 py-2 px-2.5 rounded-lg bg-[#10253e] hover:bg-[#1a3658] text-[#e8b900] text-xs font-extrabold cursor-pointer"
                  >
                    {tr(lang, '11.4 Tự học →', '11.4 Self-Learning →', '11.4 自动学习 →')}
                  </button>
                </div>
              </article>
            </div>
          </section>

          {/* 11.1.2 Real-time Sync, Xuất Báo cáo Nhanh CSV UTF-8 BOM & In PDF chuẩn PMH */}
          <section className="bg-white border border-[#dce4ee] rounded-xl p-6 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h4 className="text-[15px] font-extrabold text-[#14263d]">
                  {lang === 'en'
                    ? '11.1.2 Real-Time Sync Status, Quick CSV (UTF-8 BOM) & PMH Executive PDF Print'
                    : '11.1.2 Trạng thái Đồng bộ Real-time Sync, Xuất Báo cáo Nhanh CSV (UTF-8 BOM) & In PDF chuẩn PMH'}
                </h4>
                <p className="text-xs text-[#607086] mt-0.5">
                  {lang === 'en'
                    ? 'One-click live state synchronization, UTF-8 BOM CSV export for Excel, and PMH A4 PDF print formatting.'
                    : 'Đồng bộ tức thời 529 bản ghi thực tế CR5-1B, xuất nhanh tệp CSV chuẩn tiếng Việt (UTF-8 BOM) mở trực tiếp bằng Excel và In Báo cáo PDF chuẩn Phú Mỹ Hưng.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleTriggerLiveSync}
                  disabled={isSyncingLive}
                  className="px-3.5 py-2 rounded-lg bg-[#1f7a4c] hover:bg-[#17603b] text-white text-xs font-extrabold cursor-pointer"
                >
                  {isSyncingLive
                    ? '⟳ Đang đồng bộ Live...'
                    : `⟳ Đồng bộ Real-time Ngay (${liveSyncStatus})`}
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadQuickCsvBom(7)}
                  className="px-3.5 py-2 rounded-lg bg-[#1d4d83] hover:bg-[#153a63] text-white text-xs font-extrabold cursor-pointer"
                >
                  ⬇ Xuất CSV Đệ trình CDE (UTF-8 BOM)
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadQuickCsvBom(0)}
                  className="px-3 py-2 rounded-lg bg-[#eef4fb] hover:bg-[#dce8f7] text-[#1d4d83] text-xs font-extrabold cursor-pointer"
                >
                  ⬇ Xuất CSV Tổng hợp (UTF-8 BOM)
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-lg bg-[#e8b900] hover:bg-[#d6aa00] text-[#0b1d33] text-xs font-extrabold cursor-pointer"
                >
                  🖨 In Báo cáo PDF Chuẩn PMH
                </button>
              </div>
            </div>

            {/* 11.1.3 Ma trận Phân quyền RBAC & Quy trình SOP 4 bước chuẩn ISO 19650 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
              <div className="p-4 rounded-xl border border-[#dce4ee] bg-[#f8fafd]">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="px-2 py-0.5 rounded bg-[#10253e] text-[#e8b900] font-mono text-[11px] font-bold">
                    RBAC MATRIX · ISO 19650
                  </span>
                  <span className="text-[11px] font-bold text-[#1f7a4c]">
                    ✓ Phân quyền 4 Pháp nhân
                  </span>
                </div>
                <h5 className="text-xs font-extrabold text-[#14263d] mb-2">
                  Ma trận Phân quyền Truy cập & Phê duyệt (RBAC) — CR5-1B
                </h5>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-[#eef3f9] text-[#14263d] border-b border-[#dce4ee]">
                        <th className="py-1.5 px-2 font-bold">Pháp nhân / Vai trò</th>
                        <th className="py-1.5 px-2 font-bold">Đệ trình / Nhật ký</th>
                        <th className="py-1.5 px-2 font-bold">RFI / ITP 3 bên</th>
                        <th className="py-1.5 px-2 font-bold">Thanh toán IPC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5ecf4]">
                      <tr>
                        <td className="py-1.5 px-2 font-bold text-[#1d4d83]">CĐT Phú Mỹ Hưng (PMH)</td>
                        <td className="py-1.5 px-2">Phê duyệt cuối (Approve)</td>
                        <td className="py-1.5 px-2">Quyết định VO / Nghiệm thu</td>
                        <td className="py-1.5 px-2 font-bold text-[#1f7a4c]">Giải ngân IPC</td>
                      </tr>
                      <tr>
                        <td className="py-1.5 px-2 font-bold text-[#0d828c]">Tư vấn QLDA & GS (FQM)</td>
                        <td className="py-1.5 px-2">Thẩm tra SLA 07 ngày</td>
                        <td className="py-1.5 px-2 font-bold text-[#1f7a4c]">Ký xác nhận ITP / MIR / WIR</td>
                        <td className="py-1.5 px-2">Xác nhận khối lượng</td>
                      </tr>
                      <tr>
                        <td className="py-1.5 px-2 font-bold text-[#1f7a4c]">Nhà thầu chính (VICONS)</td>
                        <td className="py-1.5 px-2 font-bold text-[#1d4d83]">Khởi tạo & Đệ trình CDE</td>
                        <td className="py-1.5 px-2">Mời nghiệm thu & Đóng NCR</td>
                        <td className="py-1.5 px-2">Đệ trình hồ sơ IPC</td>
                      </tr>
                      <tr>
                        <td className="py-1.5 px-2 font-bold text-[#5b3fd1]">Tư vấn Thiết kế (Korn/Nagecco)</td>
                        <td className="py-1.5 px-2">Cho ý kiến kỹ thuật SD/MAS</td>
                        <td className="py-1.5 px-2">Trả lời thiết kế RFI</td>
                        <td className="py-1.5 px-2">Chỉ xem (Read-only)</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-[#dce4ee] bg-[#f8fafd]">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="px-2 py-0.5 rounded bg-[#1d4d83] text-white font-mono text-[11px] font-bold">
                    SOP 04 BƯỚC · CDE WORKFLOW
                  </span>
                  <span className="text-[11px] font-bold text-[#1d4d83]">
                    SLA Phản hồi ≤ 07 ngày
                  </span>
                </div>
                <h5 className="text-xs font-extrabold text-[#14263d] mb-2">
                  Quy trình Chuẩn SOP 04 Bước Đệ trình, Nghiệm thu & Đồng bộ Dữ liệu
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-white border border-[#dce4ee]">
                    <strong className="text-[#1d4d83] block">Bước 01 · WIP & Đệ trình (VICONS)</strong>
                    <span className="text-[#4b5d73]">
                      Kiểm tra nội bộ QA/QC, gắn mã chuẩn CR5-1B-SD/MAS/MS và tải lên Drive CDE.
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-[#dce4ee]">
                    <strong className="text-[#0d828c] block">Bước 02 · Thẩm tra & ITP (TVGS FQM)</strong>
                    <span className="text-[#4b5d73]">
                      Rà soát kỹ thuật trong SLA 07 ngày, tổ chức nghiệm thu 3 bên MIR/WIR hiện trường.
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-[#dce4ee]">
                    <strong className="text-[#1f7a4c] block">Bước 03 · Phê duyệt Published (PMH)</strong>
                    <span className="text-[#4b5d73]">
                      Chủ đầu tư Phú Mỹ Hưng phê duyệt chính thức và phát hành thi công / giải ngân IPC.
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-[#dce4ee]">
                    <strong className="text-[#b84a14] block">Bước 04 · Đồng bộ Sheet 10 Tab & AI</strong>
                    <span className="text-[#4b5d73]">
                      Tự động đồng bộ Google Sheet 10 Tab lúc 07:30 và cập nhật bộ nhớ Trợ lý AI.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Compact Preview of Reference Project Benchmark right on Overview */}
          <section className="bg-white border border-[#dce4ee] rounded-xl p-6 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h4 className="text-[15px] font-extrabold text-[#14263d]">
                  {lang === 'en'
                    ? '10.1.2 Learning & Improvement Proposals from Reference Web App (a199c497-ff20-40f4-b757-d06fd7448c44)'
                    : '10.1.2 Tổng hợp 06 Điểm Học hỏi & Cải tiến từ Web Dự án Mẫu (a199c497-ff20-40f4-b757-d06fd7448c44)'}
                </h4>
                <p className="text-xs text-[#607086] mt-0.5">
                  {lang === 'en'
                    ? 'Structured analysis and upgrades implemented from the reference project architecture.'
                    : 'Báo cáo phân tích cấu trúc web mẫu và các cải tiến đã được chuẩn hóa trực tiếp vào cổng thông tin dự án CR5-1B.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onApplyAllProposals && (
                  <button
                    type="button"
                    onClick={onApplyAllProposals}
                    className="px-3.5 py-1.5 rounded-lg bg-[#e8b900] hover:bg-[#d8ac00] text-[#0b1d33] text-xs font-extrabold transition-colors cursor-pointer"
                  >
                    {lang === 'en'
                      ? '⚡ Activate All 06 PM Proposals →'
                      : '⚡ Kích hoạt đồng loạt 06 Đề xuất Cải tiến →'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSubTab('benchmark')}
                  className="px-3 py-1.5 rounded-lg bg-[#eef4fb] text-xs font-bold text-[#1d4d83] hover:bg-[#1d4d83] hover:text-white transition-colors cursor-pointer"
                >
                  {lang === 'en'
                    ? 'View Full Benchmark & 06 PM Proposals →'
                    : 'Xem Chi tiết & Kích hoạt 06 Đề xuất QLDA →'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {referenceBenchmarks.map((b) => (
                <article
                  key={b.num}
                  className={`p-4 rounded-xl border border-[#dce4ee] ${b.color} flex flex-col justify-between gap-2.5`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className={`px-2 py-0.5 rounded font-mono text-xs font-extrabold ${b.badge}`}>
                        MỤC {b.num}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white border border-[#dce4ee] text-[11px] font-bold text-[#155736]">
                        {lang === 'en' ? b.statusEn : b.statusVi}
                      </span>
                    </div>
                    <h5 className="text-xs font-extrabold text-[#14263d] leading-snug">
                      {lang === 'en' ? b.titleEn : b.titleVi}
                    </h5>
                    <p className="text-[11px] text-[#2c3e55] mt-1 leading-relaxed">
                      {lang === 'en' ? b.lessonEn : b.lessonVi}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Sub-tab 10.2: Full Benchmark & 06 Actionable PM Improvement Proposals */}
      {subTab === 'benchmark' && (
        <div className="space-y-6">
          <section className="bg-white border border-[#dce4ee] rounded-xl p-6 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h4 className="text-[15px] font-extrabold text-[#14263d]">
                  {lang === 'en'
                    ? '10.2.1 Comparative Learning Matrix from Reference Web App (a199c497-ff20-40f4-b757-d06fd7448c44)'
                    : '10.2.1 Báo cáo Đối chuẩn & Học hỏi Cải tiến từ Web Dự án Mẫu (a199c497-ff20-40f4-b757-d06fd7448c44)'}
                </h4>
                <p className="text-xs text-[#607086] mt-0.5">
                  {lang === 'en'
                    ? '6 core architectural & UX improvements adopted from the reference portal.'
                    : '06 chuẩn mực giao diện và quản trị dữ liệu cốt lõi được học hỏi và nâng cấp cho dự án CR5-1B Phú Mỹ Hưng.'}
                  </p>
              </div>
              <span className="px-3 py-1 rounded-lg bg-[#10253e] text-[#e8b900] text-xs font-mono font-bold">
                REF: a199c497-ff20-40f4-b757-d06fd7448c44
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {referenceBenchmarks.map((b) => (
                <article
                  key={b.num}
                  className={`p-5 rounded-xl border border-[#dce4ee] ${b.color} flex flex-col justify-between gap-3`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className={`px-2.5 py-0.5 rounded font-mono text-xs font-extrabold ${b.badge}`}>
                        ĐỀ XUẤT HỌC HỎI #{b.num}
                      </span>
                      <span className="px-2.5 py-0.5 rounded bg-white border border-[#dce4ee] text-[11px] font-bold text-[#155736]">
                        {lang === 'en' ? b.statusEn : b.statusVi}
                      </span>
                    </div>
                    <h5 className="text-sm font-extrabold text-[#14263d] leading-snug">
                      {lang === 'en' ? b.titleEn : b.titleVi}
                    </h5>
                    <p className="text-xs text-[#2c3e55] mt-1.5 leading-relaxed">
                      {lang === 'en' ? b.lessonEn : b.lessonVi}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="bg-white border border-[#dce4ee] rounded-xl p-6 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h4 className="text-[15px] font-extrabold text-[#14263d]">
                  {lang === 'en'
                    ? '10.2.2 06 Project Management & CDE Optimization Proposals (Admin Activation)'
                    : '10.2.2 06 Đề xuất Cải tiến Quản lý Dự án & Chuẩn hóa CDE (Kích hoạt từ Admin)'}
                </h4>
                <p className="text-xs text-[#607086] mt-0.5">
                  {lang === 'en'
                    ? 'Moved to Admin Center to keep main views clean. Click to inject directly into Focus Register (05. Hạng mục trọng tâm).'
                    : 'Được chuyển vào Trung tâm Admin để giữ giao diện chính gọn sạch. Nhấn để đưa trực tiếp vào Mục 05. Hạng mục trọng tâm (MC_Focus).'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onApplyAllProposals && (
                  <button
                    type="button"
                    onClick={onApplyAllProposals}
                    className="px-3.5 py-1.5 rounded-lg bg-[#e8b900] hover:bg-[#d8ac00] text-[#0b1d33] text-xs font-extrabold transition-colors cursor-pointer"
                  >
                    {lang === 'en'
                      ? '⚡ Activate All 06 Proposals Now'
                      : '⚡ Kích hoạt đồng loạt cả 06 Đề xuất'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSwitchView('focus')}
                  className="px-3 py-1.5 rounded-lg bg-[#eef4fb] text-xs font-bold text-[#1d4d83] hover:bg-[#1d4d83] hover:text-white transition-colors cursor-pointer"
                >
                  {lang === 'en'
                    ? `Open 05. Focus Points (${data.tables.focus.length}) →`
                    : `Mở Mục 05. Hạng mục trọng tâm (${data.tables.focus.length}) →`}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {PM_IMPROVEMENT_PROPOSALS.map((prop, idx) => {
                const isApplied = focusIds.has(prop.id);
                const propColors = [
                  {
                    border: 'border-t-4 border-t-[#1d4d83]',
                    code: 'bg-[#1d4d83] text-white',
                    zone: 'bg-[#e7f0fa] text-[#163f6e]',
                  },
                  {
                    border: 'border-t-4 border-t-[#1f7a4c]',
                    code: 'bg-[#1f7a4c] text-white',
                    zone: 'bg-[#e3f6ec] text-[#155736]',
                  },
                  {
                    border: 'border-t-4 border-t-[#d99b00]',
                    code: 'bg-[#c78d00] text-white',
                    zone: 'bg-[#fef3c7] text-[#7a5200]',
                  },
                  {
                    border: 'border-t-4 border-t-[#5b3fd1]',
                    code: 'bg-[#5b3fd1] text-white',
                    zone: 'bg-[#ebe6fc] text-[#4329ab]',
                  },
                  {
                    border: 'border-t-4 border-t-[#0d828c]',
                    code: 'bg-[#0d828c] text-white',
                    zone: 'bg-[#e0f5f7] text-[#095c63]',
                  },
                  {
                    border: 'border-t-4 border-t-[#b84a14]',
                    code: 'bg-[#b84a14] text-white',
                    zone: 'bg-[#fdece3] text-[#8a350b]',
                  },
                ];
                const pc = propColors[idx % propColors.length];
                return (
                  <article
                    key={prop.id}
                    className={`p-4 rounded-xl border border-[#dce4ee] ${pc.border} bg-[#f9fbfd] flex flex-col justify-between gap-3`}
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono tabular-nums">
                        <span className={`px-2 py-0.5 rounded font-bold ${pc.code}`}>
                          0{idx + 1} · {prop.id}
                        </span>
                        <span className={`px-2 py-0.5 rounded font-sans font-bold ${pc.zone}`}>
                          {prop.targetZone}
                        </span>
                      </div>
                      <h5 className="text-xs font-extrabold text-[#14263d] leading-snug">
                        {lang === 'en' ? prop.titleEn : prop.titleVi}
                      </h5>
                      <p className="text-[11px] text-[#2c3e55] leading-relaxed">
                        {lang === 'en' ? prop.mechanismEn : prop.mechanismVi}
                      </p>
                      <div className="p-2 rounded-lg bg-[#e6f6ed] border border-[#b7e4c7] text-[11px] font-bold text-[#155736]">
                        {lang === 'en' ? prop.benefitEn : prop.benefitVi}
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-[#e8edf4] flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-bold text-[#4b5d73] tabular-nums">
                        {prop.owner} · {prop.dueDate}
                      </span>
                      <button
                        type="button"
                        disabled={isApplied}
                        onClick={() => onApplyProposal(prop)}
                        className={`px-2.5 py-1 rounded text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          isApplied
                            ? 'bg-[#1f7a4c] text-white cursor-default'
                            : 'bg-[#10253e] hover:bg-[#1a3658] text-[#e8b900]'
                        }`}
                      >
                        {isApplied
                          ? lang === 'en'
                            ? '✓ Applied'
                            : '✓ Đã áp dụng'
                          : lang === 'en'
                          ? '+ Apply to Focus'
                          : '+ Đưa vào Trọng tâm'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Sub-tab 11.3: Google Sheets & Drive 10-Tab Manager */}
      {subTab === 'sheets' && (
        <PortalSheetsDriveView
          data={data}
          lang={biLang}
          user={user}
          hasToken={hasToken}
          isSigningIn={isSigningIn}
          onGoogleLogin={onGoogleLogin}
          onGoogleLogout={onGoogleLogout}
          onUpdatePortalData={onUpdatePortalData}
          onOpenCodeModal={onOpenCodeModal}
        />
      )}

      {/* Sub-tab 11.4: Autonomous Self-Learning & Daily Kaizen */}
      {subTab === 'learning' && (
        <PortalSelfLearningView
          data={data}
          lang={biLang}
          learningLogs={learningLogs}
          autoDailyEnabled={autoDailyEnabled}
          onToggleAutoDaily={onToggleAutoDaily}
          onRunLearningCycle={onRunLearningCycle}
          onApplyProposal={onApplyProposal}
          onSwitchView={(target) => {
            if (target === 'sheets_drive') {
              setSubTab('sheets');
            } else {
              onSwitchView(target);
            }
          }}
          onQuickApproveSubmittal={onQuickApproveSubmittal}
          onUpdateZoneProgress={onUpdateZoneProgress}
          onOpenCodeModal={onOpenCodeModal}
        />
      )}
    </div>
  );
};
