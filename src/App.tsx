/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { User } from 'firebase/auth';
import { PortalSidebar } from './components/PortalSidebar';
import {
  buildInitialPortalData,
  PortalData,
  PortalViewId,
  CONFIG,
  addSubmittalRecord,
  addStandardRecord,
  updateRecordStatus,
  updateAreaProgress,
  applyProposalToFocus,
  runDailySelfLearningCycle,
  DailyLearningLogEntry,
  PM_IMPROVEMENT_PROPOSALS,
  PMImprovementProposal,
  StandardModuleKey,
  UnifiedRow,
  getUnifiedRowsForView,
  dateKey,
} from './utils/cr5PortalData';
import {
  applyLocalDailyReportToPortalData,
  type DriveSyncMergeSummary,
  type ExtractedDailyReportSummary,
  type ScannedDriveFile,
} from './utils/cr5DriveSyncEngine';
import { buildCleanAppsScriptCode } from './utils/cleanCodeGs';
import {
  buildInitialRbacMembers,
  resolveActiveRbacMember,
  canMemberEditRecord,
  canMemberUpdateProgress,
  upsertRbacMember,
  removeRbacMember,
  RBAC_ROLE_META,
  type RbacMemberRecord,
  type RbacRoleId,
  type RbacAssignedUnit,
} from './utils/cr5RbacLogic';
import {
  initAuth,
  googleSignIn,
  logout,
} from './utils/googleWorkspace';
import { PortalDashboardView } from './components/PortalDashboardView';
import { PortalGeneralInfoView } from './components/PortalGeneralInfoView';
import { PortalElevationWbsView } from './components/PortalElevationWbsView';
import { PortalRegisterView } from './components/PortalRegisterView';
import { PortalAdminCenterView } from './components/PortalAdminCenterView';
import { PortalFloatingAiDrawer } from './components/PortalFloatingAiDrawer';
import {
  buildInitialElevationFloors,
  buildInitialZones2D,
  buildInitialWbsSchedule,
  updateZone2DProgress,
  upsertWbsScheduleItem,
  type ElevationFloorSpec,
  type Zone2DItem,
  type WbsMilestoneItem,
  type KanbanColumnId,
} from './utils/cr5WbsAndZonesData';
import { type AppLanguage } from './utils/projectAiAssistantLogic';
import {
  NewSubmittalModal,
  UniversalRecordModal,
  DocumentPreviewModal,
  ProjectPinGateModal,
  AiAssistantModal,
  GlobalSearchModal,
} from './components/PortalModals';
import { PortalDriveSyncModal } from './components/PortalDriveSyncModal';

interface NavItemConfig {
  id: PortalViewId;
  num: string;
  labelVi: string;
  labelEn: string;
  labelZh: string;
  showCount?: boolean;
}

const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'info',
    num: '01',
    labelVi: '01. Thông tin chung',
    labelEn: '01. General Information',
    labelZh: '01. 项目概况',
    showCount: true,
  },
  {
    id: 'wbs_plan',
    num: '02',
    labelVi: '02. Mặt bằng & Tiến độ WBS',
    labelEn: '02. Floor Plan & WBS Schedule',
    labelZh: '02. 平面与WBS进度',
    showCount: true,
  },
  {
    id: 'dashboard',
    num: '03',
    labelVi: '03. Bảng điều khiển',
    labelEn: '03. Executive Dashboard',
    labelZh: '03. 指挥仪表盘',
    showCount: false,
  },
  {
    id: 'weekly',
    num: '04',
    labelVi: '04. Báo cáo tuần',
    labelEn: '04. Weekly Reports',
    labelZh: '04. 周报记录',
    showCount: true,
  },
  {
    id: 'daily',
    num: '05',
    labelVi: '05. Nhật ký ngày',
    labelEn: '05. Daily Logs & PTW',
    labelZh: '05. 施工日志与安全许可',
    showCount: true,
  },
  {
    id: 'focus',
    num: '06',
    labelVi: '06. Kế hoạch mua hàng',
    labelEn: '06. Procurement Plan',
    labelZh: '06. 采购与重点计划',
    showCount: true,
  },
  {
    id: 'issues',
    num: '07',
    labelVi: '07. RFI',
    labelEn: '07. RFI & Defects/NCR',
    labelZh: '07. RFI与质量缺陷',
    showCount: true,
  },
  {
    id: 'submittals',
    num: '08',
    labelVi: '08. Hồ sơ Đệ trình CDE',
    labelEn: '08. CDE Submittals',
    labelZh: '08. CDE报审档案',
    showCount: true,
  },
  {
    id: 'payment',
    num: '09',
    labelVi: '09. Thanh toán Hợp đồng',
    labelEn: '09. Contract Payments (IPC)',
    labelZh: '09. 合同与工程款支付',
    showCount: true,
  },
  {
    id: 'monitoring',
    num: '10',
    labelVi: '10. Hình ảnh & Nghiệm thu',
    labelEn: '10. Photos & 3-Party ITP',
    labelZh: '10. 现场影像与三方验收',
    showCount: true,
  },
  {
    id: 'admin',
    num: '11',
    labelVi: '11. Quản trị & Đồng bộ Live',
    labelEn: '11. Admin & Live Sync',
    labelZh: '11. 管理与实时同步',
    showCount: true,
  },
];

export default function App() {
  const [data, setData] = useState<PortalData>(() => {
    try {
      const saved = localStorage.getItem('cr5_1b_portal_data_v3_3110');
      if (saved) {
        const parsed = JSON.parse(saved) as PortalData;
        if (
          parsed &&
          parsed.tables &&
          Array.isArray(parsed.areaProgress) &&
          Array.isArray(parsed.tables.submittals) &&
          Array.isArray(parsed.tables.focus) &&
          parsed.tables.focus.length >= 25 &&
          dateKey(parsed.stats?.overallVerifiedDate || '31/10/2026') >=
            dateKey('31/10/2026')
        ) {
          return parsed;
        }
      }
    } catch {
      // Fallback to default dataset
    }
    return buildInitialPortalData();
  });
  const [view, setView] = useState<PortalViewId>('dashboard');
  const [lang, setLang] = useState<AppLanguage>('vi');
  const elevationFloors =
    data.elevationFloors && data.elevationFloors.length > 0
      ? data.elevationFloors
      : buildInitialElevationFloors();
  const zones2D =
    data.zones2D && data.zones2D.length > 0
      ? data.zones2D
      : buildInitialZones2D();
  const wbsItems =
    data.wbsItems && data.wbsItems.length > 0
      ? data.wbsItems
      : buildInitialWbsSchedule();
  const [driveSyncInitialFolder, setDriveSyncInitialFolder] = useState<
    string | undefined
  >(undefined);
  const [isImportingDailyReport, setIsImportingDailyReport] = useState(false);
  const [isFloatingAiOpen, setIsFloatingAiOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notice, setNotice] = useState<string>('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isUniversalModalOpen, setIsUniversalModalOpen] = useState(false);
  const [isCodeModalOpen, setIsCodeModalOpen] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isDriveSyncModalOpen, setIsDriveSyncModalOpen] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [isPinVerified, setIsPinVerified] = useState(true);
  const [previewRow, setPreviewRow] = useState<UnifiedRow | null>(null);
  const [previewSourceView, setPreviewSourceView] =
    useState<PortalViewId | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [autoDailyEnabled, setAutoDailyEnabled] = useState(true);
  const [learningLogs, setLearningLogs] = useState<DailyLearningLogEntry[]>(
    () => {
      try {
        const savedLogs = localStorage.getItem('cr5_1b_learning_logs_v3_3110');
        if (savedLogs) {
          const parsed = JSON.parse(savedLogs) as DailyLearningLogEntry[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch {
        // Fallback to initial log entry
      }
      return [
        {
          cycleId: 'LEARN-DAY-01',
          timestamp: '31/10/2026 07:30:00',
          maturityScore: 96.4,
          analyzedRecordsCount: 1495,
          approvalRateSnapshot: '81.3%',
          zoneAvgSnapshot: '58.0%',
          keyFindingVi:
            'Đã đồng bộ CR5-1B-Daily Report 31-10-2026.pdf từ Drive (1nGF_RZqVjrLjygW86i-uLqt5C9-oxUEL): Kết cấu BF–10F hoàn thành 100%, đang thi công 11F đạt 40%; Xây tường 5F hoàn thành 100%, đang xây 6F đạt 45%; Chống thấm 6F hoàn thành 100%, 7F đạt 65%; Vữa chống cháy GF đạt 82%.',
          keyFindingEn:
            'Synced CR5-1B-Daily Report 31-10-2026.pdf from Drive: BF–10F structure 100% done, active 11F at 40%; 5F masonry 100% done, active 6F at 45%; 6F waterproofing 100% done, active 7F at 65%; GF fireproof mortar at 82%.',
          autoActionVi:
            'Đã kích hoạt lịch tự học 05 khung giờ/ngày (07:30 · 10:00 · 13:30 · 16:00 · 17:30) và cập nhật số liệu nghiệm thu ngày 31/10/2026.',
          autoActionEn:
            'Activated 5x/day self-learning schedule and updated 31/10/2026 site inspection metrics.',
          recommendedProposalId: 'CR5-1B-IMP-01',
        },
      ];
    }
  );
  const pendingAdminActionRef = useRef<(() => void) | null>(null);

  // Google Workspace OAuth State
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [hasToken, setHasToken] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);

  // Multi-Layer Email & Unit-Scoped RBAC State ("Tất cả như tôi" & PMH · FQM · VICONS)
  const [rbacMembers, setRbacMembers] = useState<RbacMemberRecord[]>(() => {
    try {
      const saved = localStorage.getItem('cr5_1b_rbac_members_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as RbacMemberRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback to default RBAC member roster
    }
    return buildInitialRbacMembers();
  });
  const [selectedRbacEmail, setSelectedRbacEmail] = useState<string>(
    'dungntcons@gmail.com'
  );

  const activeRbacMember = resolveActiveRbacMember(
    rbacMembers,
    selectedRbacEmail,
    googleUser?.email
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (u) => {
        setGoogleUser(u);
        setHasToken(true);
      },
      () => {
        setGoogleUser(null);
        setHasToken(false);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    fetch('/api/portal/data')
      .then((r) => (r.ok ? r.json() : null))
      .then((serverData: PortalData | null) => {
        if (serverData && serverData.tables && Array.isArray(serverData.areaProgress)) {
          setData((prev) => {
            const prevSyncIso = prev.lastDriveSyncIso || '';
            const srvSyncIso = serverData.lastDriveSyncIso || '';
            if (prevSyncIso && (!srvSyncIso || prevSyncIso > srvSyncIso)) {
              return prev;
            }
            if (srvSyncIso && (!prevSyncIso || srvSyncIso > prevSyncIso)) {
              return serverData;
            }
            const prevDate = dateKey(prev.stats?.overallVerifiedDate || '31/10/2026');
            const srvDate = dateKey(serverData.stats?.overallVerifiedDate || '31/10/2026');
            if (prevDate > srvDate) {
              return prev;
            }
            if (srvDate > prevDate) {
              return serverData;
            }
            if (
              prev.tables.focus.length > serverData.tables.focus.length ||
              prev.tables.submittals.length > serverData.tables.submittals.length
            ) {
              return prev;
            }
            return serverData;
          });
        }
      })
      .catch(() => {
        // Initial client dataset is already loaded
      });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('cr5_1b_portal_data_v3_3110', JSON.stringify(data));
    } catch {
      // Ignore storage quota limits
    }
  }, [data]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'cr5_1b_learning_logs_v3_3110',
        JSON.stringify(learningLogs)
      );
    } catch {
      // Ignore storage quota limits
    }
  }, [learningLogs]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'cr5_1b_rbac_members_v1',
        JSON.stringify(rbacMembers)
      );
    } catch {
      // Ignore storage quota limits
    }
  }, [rbacMembers]);

  const handleUpsertRbacMember = (payload: {
    email: string;
    fullName: string;
    role: RbacRoleId;
    assignedUnit?: RbacAssignedUnit;
  }) => {
    setRbacMembers((prev) => upsertRbacMember(prev, payload));
    const roleMeta = RBAC_ROLE_META[payload.role];
    const unitLabel =
      payload.assignedUnit || roleMeta.defaultUnit;
    setNotice(
      lang === 'en'
        ? `Granted role "${roleMeta.labelEn}" (Unit: ${unitLabel}) to ${payload.email}.`
        : `Đã cấp quyền "${roleMeta.labelVi}" (Đơn vị phụ trách: ${
            unitLabel === 'ALL'
              ? 'TẤT CẢ ĐƠN VỊ — Tất cả như tôi'
              : unitLabel
          }) cho email ${payload.email}.`
    );
  };

  const handleRemoveRbacMember = (email: string) => {
    setRbacMembers((prev) => removeRbacMember(prev, email));
    if (selectedRbacEmail.toLowerCase() === email.toLowerCase()) {
      setSelectedRbacEmail('dungntcons@gmail.com');
    }
    setNotice(
      lang === 'en'
        ? `Revoked access for ${email}.`
        : `Đã thu hồi quyền chỉnh sửa của tài khoản ${email}.`
    );
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchModalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const requirePinThen = (action: () => void) => {
    if (isPinVerified) {
      action();
    } else {
      pendingAdminActionRef.current = action;
      setIsPinModalOpen(true);
    }
  };

  const handleGoogleLogin = async () => {
    setIsSigningIn(true);
    try {
      const res = await googleSignIn();
      if (res) {
        setGoogleUser(res.user);
        setHasToken(true);
        setNotice(
          lang === 'en'
            ? `Connected Google Workspace (${res.user.email || 'Account'}) for CR5-1B Drive & Sheets.`
            : `Đã kết nối Google Workspace (${res.user.email || 'Tài khoản'}) cho Drive & Google Sheet CR5-1B.`
        );
      }
    } catch (err) {
      console.error('Google Sign-In failed:', err);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleLogout = async () => {
    await logout();
    setGoogleUser(null);
    setHasToken(false);
  };

  const handleApplyDriveSyncedData = async (
    nextData: PortalData,
    summary: DriveSyncMergeSummary,
    scannedFiles: ScannedDriveFile[]
  ) => {
    setData(nextData);
    try {
      await fetch('/api/portal/hydrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          portalData: nextData,
          driveSummary: summary,
          scannedFilesSample: scannedFiles.slice(0, 300),
        }),
      });
    } catch {
      // Local state & localStorage already updated
    }
    setNotice(
      lang === 'en'
        ? `Synced ${summary.totalScannedFiles} Drive files (${summary.totalFolders} folders): +${summary.newlyImportedCount} new records, latest date ${summary.newestDriveDate}.`
        : lang === 'zh'
        ? `已从云盘同步 ${summary.totalScannedFiles} 个文件（${summary.totalFolders} 个目录）：新增 ${summary.newlyImportedCount} 条记录，最新日期 ${summary.newestDriveDate}。`
        : `Đã đồng bộ ${summary.totalScannedFiles} tệp trên Drive (${summary.totalFolders} thư mục): +${summary.newlyImportedCount} hồ sơ mới, mốc mới nhất ${summary.newestDriveDate}.`
    );
  };

  const handleImportDailyReportFile = async (file: File) => {
    const perm = canMemberUpdateProgress(activeRbacMember);
    if (!perm.allowed) {
      setNotice(lang === 'en' ? perm.reasonEn : perm.reasonVi);
      return;
    }

    setIsImportingDailyReport(true);
    try {
      const lower = file.name.toLowerCase();
      const isPdf =
        file.type === 'application/pdf' || lower.endsWith('.pdf');
      const isBinaryOffice = /\.(docx|xlsx|xlsm)$/i.test(lower);
      let base64Data: string | undefined;
      let contentText: string | undefined;

      if (isPdf || isBinaryOffice) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Không đọc được tệp'));
          reader.readAsDataURL(file);
        });
        const idx = dataUrl.indexOf(',');
        base64Data = idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
      } else {
        contentText = await file.text();
      }

      const parseRes = await fetch('/api/drive/parse-daily-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileId: `local_${Date.now()}`,
          fileName: file.name,
          fileUrl: CONFIG.DAILY_REPORT_FOLDER_URL,
          mimeType: isPdf
            ? 'application/pdf'
            : file.type || 'application/octet-stream',
          modifiedTime: new Date(file.lastModified).toISOString(),
          base64Data,
          contentText,
        }),
      });

      if (!parseRes.ok) {
        throw new Error(`Không thể phân tích báo cáo ngày (HTTP ${parseRes.status}).`);
      }

      const json = await parseRes.json();
      const extracted = json?.extracted as
        | ExtractedDailyReportSummary
        | undefined;
      if (!extracted) {
        throw new Error('Không trích xuất được dữ liệu báo cáo ngày.');
      }

      const applied = applyLocalDailyReportToPortalData(data, extracted);
      setData(applied.updatedData);

      try {
        await fetch('/api/portal/hydrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ portalData: applied.updatedData }),
        });
      } catch {
        // Local state & localStorage already persisted
      }

      const aiWarnNote =
        json?.usedAi === false && json?.aiError
          ? ` (⚠ AI fallback: ${json.aiError})`
          : '';
      setNotice(
        lang === 'en'
          ? `Imported Daily Report "${extracted.fileName}" (${extracted.reportDate}): updated ${applied.updatedFloorsCount} elevation levels, ${applied.updatedZonesCount} 2D zones, and ${applied.updatedWbsCount} WBS tasks.${aiWarnNote}`
          : `Đã cập nhật Mặt bằng & Tiến độ theo Báo cáo ngày "${extracted.fileName}" (${extracted.reportDate}): ${applied.updatedFloorsCount} tầng KT-MC01, ${applied.updatedZonesCount} Zone 2D và ${applied.updatedWbsCount} hạng mục WBS.${aiWarnNote}`
      );
    } catch (err) {
      setNotice(
        err instanceof Error
          ? err.message
          : 'Không thể nhập tệp báo cáo ngày.'
      );
    } finally {
      setIsImportingDailyReport(false);
    }
  };

  const handleSwitchView = (nextView: PortalViewId) => {
    setView(nextView);
    setMobileMenuOpen(false);
    setNotice('');
  };

  const handleCopyCleanCode = async () => {
    try {
      await navigator.clipboard.writeText(buildCleanAppsScriptCode());
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      setIsCodeModalOpen(true);
    }
  };

  const handleAddSubmittal = async (payload: {
    maHoSo: string;
    loaiHoSo: 'Shopdrawing' | 'Vat lieu' | 'Bien phap thi cong';
    tieuDe: string;
    hanPhanHoi: string;
    linkHoSo: string;
  }) => {
    const perm = canMemberEditRecord(activeRbacMember, 'VICONS');
    if (!perm.allowed) {
      setNotice(lang === 'en' ? perm.reasonEn : perm.reasonVi);
      return;
    }
    try {
      const res = await fetch('/api/portal/submittals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (res.ok && result?.portalData) {
        setData(result.portalData);
      } else {
        setData((prev) => addSubmittalRecord(prev, payload));
      }
      setNotice(
        lang === 'en'
          ? `Added submittal ${payload.maHoSo} to Main Construction register.`
          : `Đã thêm hồ sơ ${payload.maHoSo} vào sổ đăng ký Nhà thầu chính (VICONS).`
      );
    } catch {
      setData((prev) => addSubmittalRecord(prev, payload));
    }
  };

  const handleAddStandardRecord = async (
    moduleKey: StandardModuleKey,
    payload: {
      id: string;
      title: string;
      detail: string;
      owner: string;
      status: 'Da duyet' | 'Dang xem xet';
      due: string;
      sourceRef: string;
    }
  ) => {
    const perm = canMemberEditRecord(activeRbacMember, payload.owner);
    if (!perm.allowed) {
      setNotice(lang === 'en' ? perm.reasonEn : perm.reasonVi);
      return;
    }
    try {
      const res = await fetch('/api/portal/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moduleKey, ...payload }),
      });
      const result = await res.json();
      if (res.ok && result?.portalData) {
        setData(result.portalData);
      } else {
        setData((prev) => addStandardRecord(prev, moduleKey, payload));
      }
      setNotice(
        lang === 'en'
          ? `Added record ${payload.id} to ${moduleKey.toUpperCase()} register.`
          : `Đã thêm bản ghi ${payload.id} vào sổ dữ liệu ${moduleKey.toUpperCase()}.`
      );
    } catch {
      setData((prev) => addStandardRecord(prev, moduleKey, payload));
    }
  };

  const handleToggleStatus = (
    targetView: PortalViewId,
    code: string,
    nextStatus: 'Da duyet' | 'Dang xem xet'
  ) => {
    const rows = getUnifiedRowsForView(data, targetView);
    const targetRow = rows.find((r) => r.code === code);
    const recordOwner = targetRow?.ownerVi || targetRow?.owner || '';
    const perm = canMemberEditRecord(activeRbacMember, recordOwner);
    if (!perm.allowed) {
      setNotice(lang === 'en' ? perm.reasonEn : perm.reasonVi);
      return;
    }
    requirePinThen(async () => {
      setData((prev) => updateRecordStatus(prev, targetView, code, nextStatus));
      setPreviewRow((prev) =>
        prev && prev.code === code
          ? {
              ...prev,
              status: nextStatus === 'Da duyet' ? 'approved' : 'review',
            }
          : prev
      );
      setNotice(
        lang === 'en'
          ? `Updated status for ${code} to ${
              nextStatus === 'Da duyet' ? 'Approved' : 'Under review'
            } (by ${activeRbacMember.email}).`
          : `Đã cập nhật trạng thái hồ sơ ${code} sang ${
              nextStatus === 'Da duyet' ? 'Đã phê duyệt' : 'Đang xem xét'
            } (bởi ${activeRbacMember.email} · Đơn vị: ${
              activeRbacMember.assignedUnit === 'ALL'
                ? 'Tất cả như tôi'
                : activeRbacMember.assignedUnit
            }).`
      );
      try {
        await fetch('/api/portal/status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ view: targetView, code, status: nextStatus }),
        });
      } catch {
        // Local state already updated
      }
    });
  };

  const handleUpdateZoneProgress = (
    areaIndex: number,
    actual: number,
    options?: { work?: string; reportDate?: string; manpowerTotal?: string }
  ) => {
    const perm = canMemberUpdateProgress(activeRbacMember);
    if (!perm.allowed) {
      setNotice(lang === 'en' ? perm.reasonEn : perm.reasonVi);
      return;
    }
    requirePinThen(async () => {
      setData((prev) => updateAreaProgress(prev, areaIndex, actual, options));
      const areaName =
        data.areaProgress[areaIndex]?.area || `Zone ${areaIndex + 1}`;
      setNotice(
        lang === 'en'
          ? `Updated recorded progress for ${areaName} to ${actual}%.`
          : `Đã cập nhật khối lượng ghi nhận tại ${areaName} thành ${actual}%.`
      );
      try {
        const res = await fetch('/api/portal/area-progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            areaIndex,
            actual,
            work: options?.work,
            reportDate: options?.reportDate,
            manpowerTotal: options?.manpowerTotal,
          }),
        });
        const result = await res.json();
        if (res.ok && result?.portalData) {
          setData(result.portalData);
        }
      } catch {
        // Local state already updated
      }
    });
  };

  const handleApplyProposal = (proposal: PMImprovementProposal) => {
    requirePinThen(async () => {
      setData((prev) => applyProposalToFocus(prev, proposal));
      setNotice(
        lang === 'en'
          ? `Applied proposal ${proposal.id} to Focus Coordination Register (05. MC_Focus).`
          : `Đã áp dụng đề xuất cải tiến ${proposal.id} vào Mục 05. Hạng mục trọng tâm (MC_Focus).`
      );
      try {
        const res = await fetch('/api/portal/apply-proposal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ proposalId: proposal.id }),
        });
        const result = await res.json();
        if (res.ok && result?.portalData) {
          setData(result.portalData);
        }
      } catch {
        // Local state already updated
      }
    });
  };

  const handleApplyAllProposals = () => {
    requirePinThen(async () => {
      setData((prev) => {
        let next = prev;
        for (const prop of PM_IMPROVEMENT_PROPOSALS) {
          next = applyProposalToFocus(next, prop);
        }
        return next;
      });
      setNotice(
        lang === 'en'
          ? 'Activated all 06 PM & CDE Improvement Proposals into 05. Focus Points (MC_Focus).'
          : 'Đã kích hoạt đồng loạt cả 06 Đề xuất Cải tiến QLDA & CDE vào Mục 05. Hạng mục trọng tâm (MC_Focus).'
      );
      try {
        const res = await fetch('/api/portal/apply-all-proposals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        });
        const result = await res.json();
        if (res.ok && result?.portalData) {
          setData(result.portalData);
        }
      } catch {
        // Local state already updated
      }
    });
  };

  const handleRunLearningCycle = () => {
    requirePinThen(async () => {
      const nextCycleNum = learningLogs.length + 1;
      const result = runDailySelfLearningCycle(data, nextCycleNum);
      setData(result.updatedPortalData);
      setLearningLogs((prev) => [result.logEntry, ...prev]);
      setNotice(
        lang === 'en'
          ? `Completed Self-Learning Cycle ${result.logEntry.cycleId} (Maturity: ${result.logEntry.maturityScore}%). Activated ${result.recommendedProposal.id} in Focus Register.`
          : `Đã hoàn tất Chu trình Tự học ${result.logEntry.cycleId} (Chỉ số trưởng thành CDE: ${result.logEntry.maturityScore}%). Đã kích hoạt đề xuất ${result.recommendedProposal.id} vào Sổ Trọng tâm.`
      );
      try {
        const res = await fetch('/api/portal/self-learn', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cycleCount: nextCycleNum }),
        });
        const serverRes = await res.json();
        if (res.ok && serverRes?.portalData) {
          setData(serverRes.portalData);
        }
      } catch {
        // Local state already updated
      }
    });
  };

  const normalizedView: PortalViewId =
    view === 'sheets_drive' || view === 'learning' ? 'admin' : view;

  const activeNav =
    NAV_ITEMS.find((item) => item.id === normalizedView) || NAV_ITEMS[2];

  const getNavLabel = (item: NavItemConfig): string => {
    if (lang === 'en') return item.labelEn;
    if (lang === 'zh') return item.labelZh;
    return item.labelVi;
  };

  const getCountForNav = (id: PortalViewId): string => {
    if (id === 'dashboard') return '';
    if (id === 'wbs_plan') return '26F';
    if (id === 'admin' || id === 'sheets_drive' || id === 'learning') return '06';
    const tbl = data.tables[id as keyof PortalData['tables']];
    return Array.isArray(tbl) ? String(tbl.length) : '';
  };

  const handleSaveZone2DUpdate = (
    zoneId: string,
    patch: {
      completionPct: number;
      kanbanStatus: KanbanColumnId;
      itpLevel: 0 | 1 | 2 | 3 | 4;
      checklist: [boolean, boolean, boolean, boolean];
      noteVi?: string;
    }
  ) => {
    const perm = canMemberUpdateProgress(activeRbacMember);
    if (!perm.allowed) {
      setNotice(lang === 'en' ? perm.reasonEn : perm.reasonVi);
      return;
    }
    requirePinThen(async () => {
      const updated = updateZone2DProgress(
        zones2D,
        elevationFloors,
        zoneId,
        patch
      );
      const nextPortalData: PortalData = {
        ...data,
        zones2D: updated.updatedZones,
        elevationFloors: updated.updatedFloors,
        wbsItems,
      };
      setData(nextPortalData);
      setNotice(
        lang === 'en'
          ? `Synchronized Zone ${zoneId} (${patch.completionPct}%, ITP ${patch.itpLevel}/4) across 2D Plan, Kanban & Elevation KT-MC01.`
          : `Đã đồng bộ 2 chiều Zone ${zoneId} (${patch.completionPct}%, Nghiệm thu ITP ${patch.itpLevel}/4) lên Mặt bằng 2D, Bảng Kanban & Mặt cắt Đứng KT-MC01.`
      );
      try {
        await fetch('/api/portal/hydrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ portalData: nextPortalData }),
        });
      } catch {
        // Local state & localStorage already updated
      }
    });
  };

  const handleUpsertWbsTask = (payload: {
    id: string;
    wbsCode: string;
    titleVi: string;
    owner: string;
    plannedStart: string;
    plannedFinish: string;
    actualPct: number;
    isCritical: boolean;
    lookaheadWindow: 'all' | '2w' | '4w';
    linkedFloorCode?: string;
    linkedZoneId?: string;
  }) => {
    const perm = canMemberUpdateProgress(activeRbacMember, payload.owner);
    if (!perm.allowed) {
      setNotice(lang === 'en' ? perm.reasonEn : perm.reasonVi);
      return;
    }
    requirePinThen(async () => {
      const nextWbs = upsertWbsScheduleItem(wbsItems, payload);
      const nextPortalData: PortalData = {
        ...data,
        wbsItems: nextWbs,
        elevationFloors,
        zones2D,
      };
      setData(nextPortalData);
      setNotice(
        lang === 'en'
          ? `Saved WBS task ${payload.wbsCode} (${payload.actualPct}%) to Gantt schedule.`
          : `Đã lưu hạng mục tiến độ WBS ${payload.wbsCode} (${payload.actualPct}%) vào Biểu đồ Gantt.`
      );
      try {
        await fetch('/api/portal/hydrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ portalData: nextPortalData }),
        });
      } catch {
        // Local state & localStorage already updated
      }
    });
  };

  const biLang: 'en' | 'vi' = lang === 'en' ? 'en' : 'vi';

  const defaultStandardModule: StandardModuleKey =
    view === 'weekly' ||
    view === 'daily' ||
    view === 'focus' ||
    view === 'monitoring' ||
    view === 'issues' ||
    view === 'payment' ||
    view === 'info'
      ? view
      : 'weekly';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Mobile Header Bar */}
      <div className="lg:hidden sticky top-0 z-30 bg-[#0F172A] text-white px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Toggle navigation"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((o) => !o)}
            className="border border-white/25 text-[#f1d575] px-2.5 py-1 rounded text-xs font-semibold cursor-pointer"
          >
            ☰
          </button>
          <strong className="text-sm font-bold tracking-tight">
            CR5-1B Project
          </strong>
        </div>

        <div className="flex items-center gap-1 bg-white/10 p-0.5 rounded-md">
          <button
            type="button"
            onClick={() => setLang('vi')}
            className={`px-2 py-0.5 text-[11px] font-bold rounded cursor-pointer ${
              lang === 'vi'
                ? 'bg-[#e8b900] text-[#10253e]'
                : 'text-white/80 hover:text-white'
            }`}
          >
            VN
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-2 py-0.5 text-[11px] font-bold rounded cursor-pointer ${
              lang === 'en'
                ? 'bg-[#e8b900] text-[#10253e]'
                : 'text-white/80 hover:text-white'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLang('zh')}
            className={`px-2 py-0.5 text-[11px] font-bold rounded cursor-pointer ${
              lang === 'zh'
                ? 'bg-[#e8b900] text-[#10253e]'
                : 'text-white/80 hover:text-white'
            }`}
          >
            中文
          </button>
        </div>
      </div>

      {/* Redesigned Left Sidebar */}
      <PortalSidebar
        activeView={normalizedView}
        lang={lang}
        mobileMenuOpen={mobileMenuOpen}
        collapsed={sidebarCollapsed}
        overallProgress={data.stats.overallProgress}
        getCountForNav={getCountForNav}
        onSwitchView={handleSwitchView}
        onChangeLang={setLang}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
      />

      {/* Main Content Area */}
      <main
        className={`${
          sidebarCollapsed ? 'lg:ml-[78px]' : 'lg:ml-[264px]'
        } px-5 sm:px-8 lg:px-10 py-6 max-w-[1640px] transition-all duration-200`}
      >
        <header
          className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
            view === 'dashboard'
              ? 'mb-5 pb-4 border-b border-[#E2E8F0]'
              : 'mb-5'
          }`}
        >
          <div className="min-w-0">
            {view === 'dashboard' ? (
              <div className="flex items-center gap-2 text-xs text-[#64748B] font-medium">
                <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-white border border-[#E2E8F0] text-[#334155]">
                  03
                </span>
                <span>{getNavLabel(activeNav).replace(/^\d+\.\s*/, '')}</span>
                <span className="text-[#CBD5E1]">/</span>
                <span className="text-[#94A3B8]">CR5-1B · PMH</span>
              </div>
            ) : (
              <h2
                id="heading"
                className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#0F172A]"
              >
                {getNavLabel(activeNav)}
              </h2>
            )}
          </div>

          {/* Right Header Controls — Active RBAC Role Badge & Quick Search */}
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center shrink-0">
            <button
              type="button"
              onClick={() => handleSwitchView('admin')}
              title={
                lang === 'en'
                  ? 'Click to manage email permissions & unit scope in Section 11'
                  : lang === 'zh'
                  ? '点击打开第11项 · 管理邮箱权限与负责单位范围'
                  : 'Nhấn để mở Mục 11 · Quản lý Phân quyền Email & Giới hạn Đơn vị Phụ trách'
              }
              className="px-3 py-1.5 text-xs font-medium border border-[#E2E8F0] rounded-lg bg-white hover:bg-[#F8FAFC] text-[#334155] whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 shadow-2xs transition-colors"
            >
              <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" />
              <span className="font-mono font-semibold">
                {activeRbacMember.email}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[#F1F5F9] text-[#334155] text-[10px] font-semibold">
                {activeRbacMember.assignedUnit === 'ALL'
                  ? lang === 'en'
                    ? 'Full Admin'
                    : lang === 'zh'
                    ? '全部最高权限'
                    : 'Tất cả như tôi'
                  : activeRbacMember.assignedUnit}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDriveSyncInitialFolder(undefined);
                setIsDriveSyncModalOpen(true);
              }}
              className="px-3 py-1.5 text-xs font-semibold border border-[#E2E8F0] rounded-lg bg-white hover:bg-[#F8FAFC] text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 shadow-2xs transition-colors"
            >
              <span className="text-[#2563EB]">⟳</span>
              <span>
                {lang === 'en'
                  ? 'Sync from Drive'
                  : lang === 'zh'
                  ? '同步云盘数据'
                  : 'Cập nhật từ Drive'}
              </span>
              {data.driveSyncSummary?.newestDriveDate && (
                <span className="px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#1D4ED8] text-[10px] font-mono tabular-nums">
                  {data.driveSyncSummary.newestDriveDate}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsSearchModalOpen(true)}
              aria-label="Quick global search"
              className="px-3 py-1.5 text-xs font-medium border border-[#E2E8F0] rounded-lg bg-white hover:bg-[#F8FAFC] text-[#334155] whitespace-nowrap shrink-0 cursor-pointer shadow-2xs transition-colors"
            >
              {lang === 'en'
                ? '⌕ Search (Ctrl+K)'
                : lang === 'zh'
                ? '⌕ 快速搜索 (Ctrl+K)'
                : '⌕ Tìm nhanh (Ctrl+K)'}
            </button>

            {view === 'submittals' && (
              <button
                id="newRecord"
                type="button"
                onClick={() =>
                  requirePinThen(() => setIsAddModalOpen(true))
                }
                className="px-3.5 py-2 text-xs font-semibold bg-[#10253e] hover:bg-[#1a3658] text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {lang === 'en'
                  ? '+ New submittal'
                  : lang === 'zh'
                  ? '+ 新增报审'
                  : '+ Thêm đệ trình'}
              </button>
            )}
          </div>
        </header>

        {notice && (
          <div
            id="notice"
            role="status"
            aria-live="polite"
            className="px-4 py-3 bg-[#e0f4e8] border border-[#9fd7b6] text-[#1b5636] rounded-lg mb-5 text-xs font-medium flex items-center justify-between gap-3"
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice('')}
              className="text-xs font-bold underline cursor-pointer"
            >
              {lang === 'en' ? 'Dismiss' : lang === 'zh' ? '关闭' : 'Đóng'}
            </button>
          </div>
        )}

        {/* Active View Content */}
        {view === 'info' ? (
          <PortalGeneralInfoView
            data={data}
            lang={lang}
            onApplyProposal={handleApplyProposal}
            onSwitchView={handleSwitchView}
          />
        ) : view === 'wbs_plan' ? (
          <PortalElevationWbsView
            lang={lang}
            floors={elevationFloors}
            zones={zones2D}
            wbsItems={wbsItems}
            verifiedDate={data.stats.overallVerifiedDate}
            syncedReport={data.elevationSyncedReport}
            isImportingReport={isImportingDailyReport}
            onOpenDriveSync={() => {
              setDriveSyncInitialFolder(CONFIG.DAILY_REPORT_FOLDER_ID);
              setIsDriveSyncModalOpen(true);
            }}
            onImportDailyReportFile={handleImportDailyReportFile}
            onSaveZoneUpdate={handleSaveZone2DUpdate}
            onSaveWbsItem={handleUpsertWbsTask}
          />
        ) : view === 'dashboard' ? (
          <PortalDashboardView
            data={data}
            lang={lang}
            onSwitchView={handleSwitchView}
            onUpdateZoneProgress={handleUpdateZoneProgress}
            onApplyProposal={handleApplyProposal}
            onPreviewRow={(row, sourceView) => {
              setPreviewSourceView(sourceView);
              setPreviewRow(row);
            }}
          />
        ) : view === 'admin' || view === 'sheets_drive' || view === 'learning' ? (
          <PortalAdminCenterView
            data={data}
            lang={lang}
            user={googleUser}
            hasToken={hasToken}
            isSigningIn={isSigningIn}
            onGoogleLogin={handleGoogleLogin}
            onGoogleLogout={handleGoogleLogout}
            onUpdatePortalData={setData}
            onOpenCodeModal={() => setIsCodeModalOpen(true)}
            onOpenPinModal={() => setIsPinModalOpen(true)}
            onOpenAiModal={() => setIsAiModalOpen(true)}
            isPinVerified={isPinVerified}
            learningLogs={learningLogs}
            autoDailyEnabled={autoDailyEnabled}
            onToggleAutoDaily={() => {
              setAutoDailyEnabled((prev) => {
                const next = !prev;
                setNotice(
                  lang === 'en'
                    ? next
                      ? 'Auto-Daily Self-Learning Engine enabled (5 checkpoints/day).'
                      : 'Auto-Daily Self-Learning Engine paused.'
                    : lang === 'zh'
                    ? next
                      ? '已开启每日自动学习与优化模式（每日5个检查点）。'
                      : '已暂停每日自动学习与优化模式。'
                    : next
                    ? 'Đã bật Chế độ Tự học & Tự động Cải tiến Mỗi ngày (05 khung giờ/ngày).'
                    : 'Đã tạm dừng Chế độ Tự động Cải tiến Mỗi ngày.'
                );
                return next;
              });
            }}
            onRunLearningCycle={handleRunLearningCycle}
            onApplyProposal={handleApplyProposal}
            onApplyAllProposals={handleApplyAllProposals}
            onSwitchView={handleSwitchView}
            onQuickApproveSubmittal={(code) =>
              handleToggleStatus('submittals', code, 'Da duyet')
            }
            onUpdateZoneProgress={handleUpdateZoneProgress}
            rbacMembers={rbacMembers}
            activeRbacMember={activeRbacMember}
            onSelectActiveMember={(email) => {
              setSelectedRbacEmail(email);
              const found = resolveActiveRbacMember(rbacMembers, email);
              setNotice(
                lang === 'en'
                  ? `Switched active account to ${found.email} (Unit scope: ${found.assignedUnit}).`
                  : lang === 'zh'
                  ? `已切换当前操作账号：${found.email}（单位范围：${found.assignedUnit}）。`
                  : `Đã chuyển sang tài khoản phân quyền: ${found.email} (${
                      found.assignedUnit === 'ALL'
                        ? 'Toàn quyền Tất cả như tôi — Chỉnh sửa mọi đơn vị'
                        : `Giới hạn chỉnh sửa riêng đơn vị: ${found.assignedUnit}`
                    }).`
              );
            }}
            onUpsertRbacMember={handleUpsertRbacMember}
            onRemoveRbacMember={handleRemoveRbacMember}
          />
        ) : (
          <PortalRegisterView
            data={data}
            view={view}
            viewTitle={getNavLabel(activeNav)}
            lang={lang}
            onPreviewRow={(row) => {
              setPreviewSourceView(view);
              setPreviewRow(row);
            }}
            onQuickToggleStatus={handleToggleStatus}
            onOpenAddRecord={() =>
              requirePinThen(() =>
                view === 'submittals'
                  ? setIsAddModalOpen(true)
                  : setIsUniversalModalOpen(true)
              )
            }
          />
        )}

        <footer className="mt-8 pt-4 border-t border-[#dce4ee] text-[11px] text-[#607086] flex flex-wrap items-center justify-between gap-3">
          <span>
            {lang === 'en'
              ? 'CR5-1B · Main construction package (VICONS) · PM/CS FQM · Phu My Hung Development Corp.'
              : lang === 'zh'
              ? 'CR5-1B项目 · 半月湖区CR5-1B地块 · 富美兴 · 总承包商 VICONS · 监理顾问 FQM'
              : 'Dự án CR5-1B · Lô CR5-1B Khu Hồ Bán Nguyệt · Phú Mỹ Hưng · Nhà thầu chính VICONS · TVGS FQM.'}
          </span>
          <button
            type="button"
            onClick={() => handleSwitchView('admin')}
            className="text-xs font-semibold text-[#1d4d83] hover:underline cursor-pointer"
          >
            {lang === 'en'
              ? '11. Open Admin & Live Sync (Google Sheet · Drive · RBAC) →'
              : lang === 'zh'
              ? '11. 打开管理与实时同步 (Google Sheet · Drive · RBAC) →'
              : '11. Mở Quản trị & Đồng bộ Live (Google Sheet · Drive · RBAC) →'}
          </button>
        </footer>
      </main>

      {/* Floating Multi-turn Context-Aware AI Assistant Drawer (✦ Trợ lý AI · gemini-3.8-flash) */}
      <PortalFloatingAiDrawer
        isOpen={isFloatingAiOpen}
        onOpen={() => setIsFloatingAiOpen(true)}
        onClose={() => setIsFloatingAiOpen(false)}
        data={data}
        lang={lang}
      />

      {/* Modals */}
      <NewSubmittalModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        lang={biLang}
        onSubmitSubmittal={handleAddSubmittal}
      />

      <UniversalRecordModal
        isOpen={isUniversalModalOpen}
        onClose={() => setIsUniversalModalOpen(false)}
        lang={biLang}
        defaultModule={defaultStandardModule}
        onSaveStandardRecord={handleAddStandardRecord}
      />

      <DocumentPreviewModal
        row={previewRow}
        view={previewSourceView || view}
        lang={biLang}
        onClose={() => {
          setPreviewRow(null);
          setPreviewSourceView(null);
        }}
        onToggleStatus={handleToggleStatus}
      />

      <ProjectPinGateModal
        isOpen={isPinModalOpen}
        onClose={() => {
          pendingAdminActionRef.current = null;
          setIsPinModalOpen(false);
        }}
        lang={biLang}
        isVerified={isPinVerified}
        onVerifySuccess={() => {
          setIsPinVerified(true);
          setNotice(
            lang === 'en'
              ? 'Verified project PIN (456321). Full administrative access enabled.'
              : 'Đã xác thực mật khẩu dự án (456321). Đã mở toàn quyền quản trị CR5-1B.'
          );
          if (pendingAdminActionRef.current) {
            const fn = pendingAdminActionRef.current;
            pendingAdminActionRef.current = null;
            fn();
          }
        }}
        onLockPortal={() => {
          setIsPinVerified(false);
          setNotice(
            lang === 'en'
              ? 'Portal locked. Enter PIN 456321 before adding or modifying records.'
              : 'Đã khóa chế độ chỉnh sửa. Vui lòng nhập mật khẩu 456321 khi thêm hoặc cập nhật hồ sơ.'
          );
        }}
      />

      <AiAssistantModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        lang={biLang}
      />

      <GlobalSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        data={data}
        lang={biLang}
        onSelectResult={(targetView, row) => {
          setView(targetView);
          setPreviewSourceView(targetView);
          setPreviewRow(row);
        }}
      />

      <PortalDriveSyncModal
        isOpen={isDriveSyncModalOpen}
        onClose={() => setIsDriveSyncModalOpen(false)}
        data={data}
        lang={lang}
        user={googleUser}
        hasToken={hasToken}
        isSigningIn={isSigningIn}
        initialFolderId={driveSyncInitialFolder}
        onGoogleLogin={handleGoogleLogin}
        onGoogleLogout={handleGoogleLogout}
        onApplySyncedData={handleApplyDriveSyncedData}
      />

      {/* Clean Code.gs Viewer & Copy Modal */}
      {isCodeModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#10253e]/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="codeModalTitle"
        >
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[88vh] flex flex-col border border-[#dce4ee] shadow-xl overflow-hidden">
            <div className="px-6 py-4 bg-[#10253e] text-white flex items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#e8b900]">
                  GOOGLE APPS SCRIPT · ZERO-ARGUMENT + AUTO-SHEET EDITION
                </span>
                <h3 id="codeModalTitle" className="text-base font-bold mt-0.5">
                  Code.gs — Tích hợp hàm setupCr51bMasterSheetInDrive() tự tạo Google Sheet 10 Tab trên Drive CR5-1B (1RCbndjpCz5QJNj49CPZXPPFabik4Xb0C)
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyCleanCode}
                  className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-[#e8b900] text-[#10253e] hover:bg-[#f2c400] whitespace-nowrap cursor-pointer"
                >
                  {copiedCode ? '✓ Đã sao chép Code.gs' : 'Sao chép toàn bộ Code.gs'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsCodeModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>

            <div className="p-5 bg-[#f8fafc] border-b border-[#dce4ee] text-xs text-[#14263d] grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3 bg-white rounded-lg border border-[#dce4ee]">
                <strong className="block text-[#10253e] mb-1">
                  1. Tự tạo Google Sheet 10 Tab trên Drive CR5-1B
                </strong>
                <span className="text-[#607086]">
                  Chạy hàm <code className="font-mono">setupCr51bMasterSheetInDrive()</code> để tự tạo & định dạng 10 Tab chuẩn trong thư mục <code className="font-mono">1RCbndjpCz5QJNj49CPZXPPFabik4Xb0C</code>.
                </span>
              </div>
              <div className="p-3 bg-white rounded-lg border border-[#dce4ee]">
                <strong className="block text-[#10253e] mb-1">
                  2. Đã xóa toàn bộ mục gây tranh cãi
                </strong>
                <span className="text-[#607086]">
                  Đã gỡ bỏ cột Kế hoạch (Behind plan), xóa Thư cảnh báo số 1 (CR5-1B-LET-01), bỏ Quá hạn / Chưa xác nhận và đổi Defect thành Nghiệm thu QA/QC.
                </span>
              </div>
              <div className="p-3 bg-white rounded-lg border border-[#dce4ee]">
                <strong className="block text-[#10253e] mb-1">
                  3. Bảo mật PIN 456321 (H8) & Chuẩn pháp nhân
                </strong>
                <span className="text-[#607086]">
                  Đồng bộ mã bảo mật <code className="font-mono">456321</code> từ dự án H8 và chuẩn hóa pháp nhân (Phú Mỹ Hưng, VICONS, FQM, Ban QLDA).
                </span>
              </div>
            </div>

            <div className="p-4 overflow-y-auto flex-1 bg-[#0f172a] text-[#e2e8f0] font-mono text-xs">
              <pre className="whitespace-pre-wrap break-all leading-relaxed">
                {buildCleanAppsScriptCode()}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
