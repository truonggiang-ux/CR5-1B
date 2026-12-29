import React, { useState, useMemo, useEffect } from 'react';
import {
  type ElevationFilterGroup,
  type ElevationViewMode,
  type ElevationFloorSpec,
  type Zone2DItem,
  type WbsMilestoneItem,
  type KanbanColumnId,
  filterWbsScheduleItems,
} from '../utils/cr5WbsAndZonesData';
import { type PortalData } from '../utils/cr5PortalData';
import { type AppLanguage } from '../utils/projectAiAssistantLogic';
import { tr } from '../utils/cr5I18nZh';
import { Cr5ElevationBlueprintCard } from './Cr5ElevationBlueprintCard';

interface PortalElevationWbsViewProps {
  lang: AppLanguage;
  floors: ElevationFloorSpec[];
  zones: Zone2DItem[];
  wbsItems: WbsMilestoneItem[];
  verifiedDate?: string;
  syncedReport?: PortalData['elevationSyncedReport'];
  isImportingReport?: boolean;
  onOpenDriveSync?: () => void;
  onImportDailyReportFile?: (file: File) => Promise<void> | void;
  onSaveZoneUpdate: (
    zoneId: string,
    patch: {
      completionPct: number;
      kanbanStatus: KanbanColumnId;
      itpLevel: 0 | 1 | 2 | 3 | 4;
      checklist: [boolean, boolean, boolean, boolean];
      noteVi?: string;
    }
  ) => void;
  onSaveWbsItem: (payload: {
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
  }) => void;
}

type SubModuleSection = 'all' | 'elevation' | 'zone2d' | 'wbs';

export const PortalElevationWbsView: React.FC<PortalElevationWbsViewProps> = ({
  lang,
  floors,
  zones,
  wbsItems,
  verifiedDate,
  syncedReport,
  isImportingReport,
  onOpenDriveSync,
  onImportDailyReportFile,
  onSaveZoneUpdate,
  onSaveWbsItem,
}) => {
  const [sectionTab, setSectionTab] = useState<SubModuleSection>('all');
  const [elevationMode, setElevationMode] =
    useState<ElevationViewMode>('interactive');
  const [filterGroup, setFilterGroup] = useState<ElevationFilterGroup>('ALL');
  const [selectedFloorCode, setSelectedFloorCode] = useState<string>('L9');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('Z-01');
  const [syncBannerMsg, setSyncBannerMsg] = useState<string>('');

  // Zone Update Form State
  const activeZone = useMemo(
    () => zones.find((z) => z.id === selectedZoneId) || zones[0],
    [zones, selectedZoneId]
  );

  const [formPct, setFormPct] = useState<number>(
    activeZone?.completionPct ?? 70
  );
  const [formStatus, setFormStatus] = useState<KanbanColumnId>(
    activeZone?.kanbanStatus ?? 'in_progress'
  );
  const [formItp, setFormItp] = useState<0 | 1 | 2 | 3 | 4>(
    activeZone?.itpLevel ?? 3
  );
  const [formCheck, setFormCheck] = useState<
    [boolean, boolean, boolean, boolean]
  >(activeZone?.checklist ?? [true, true, true, false]);
  const [formNote, setFormNote] = useState<string>(activeZone?.noteVi ?? '');

  // WBS Filter & Form State
  const [wbsWindow, setWbsWindow] = useState<'all' | '2w' | '4w'>('all');
  const [isWbsFormOpen, setIsWbsFormOpen] = useState<boolean>(false);
  const [wbsId, setWbsId] = useState<string>('MS-04');
  const [wbsCodeInput, setWbsCodeInput] = useState<string>('WBS 2.2 · MS-04');
  const [wbsTitleInput, setWbsTitleInput] = useState<string>(
    'Thi công Kết cấu Thân Tháp Điển hình Tầng 5F – 12F (8F–9F)'
  );
  const [wbsOwnerInput, setWbsOwnerInput] = useState<string>('VICONS · FQM');
  const [wbsStartInput, setWbsStartInput] = useState<string>('26/07/2026');
  const [wbsFinishInput, setWbsFinishInput] = useState<string>('15/11/2026');
  const [wbsPctInput, setWbsPctInput] = useState<number>(70);
  const [wbsCriticalInput, setWbsCriticalInput] = useState<boolean>(true);
  const [wbsLookaheadInput, setWbsLookaheadInput] = useState<
    'all' | '2w' | '4w'
  >('2w');

  const activeFloor = useMemo(
    () => floors.find((f) => f.code === selectedFloorCode) || floors[17],
    [floors, selectedFloorCode]
  );

  const syncZoneFormWithZone = (z: Zone2DItem) => {
    setFormPct(z.completionPct);
    setFormStatus(z.kanbanStatus);
    setFormItp(z.itpLevel);
    setFormCheck([...z.checklist] as [boolean, boolean, boolean, boolean]);
    setFormNote(z.noteVi);
  };

  useEffect(() => {
    if (activeZone) {
      syncZoneFormWithZone(activeZone);
    }
  }, [activeZone]);

  useEffect(() => {
    if (syncedReport?.highestUpdatedFloorCode) {
      const exists = floors.some(
        (f) => f.code === syncedReport.highestUpdatedFloorCode
      );
      if (exists) {
        setSelectedFloorCode(syncedReport.highestUpdatedFloorCode);
      }
    }
  }, [syncedReport?.highestUpdatedFloorCode, floors]);

  // Two-Way Sync 1: Clicking Floor / Wing on Elevation KT-MC01 -> selects 2D Zone
  const handleSelectFloorFromElevation = (
    floorCode: string,
    optionalWing?: ElevationFilterGroup
  ) => {
    setSelectedFloorCode(floorCode);
    if (optionalWing) {
      setFilterGroup(optionalWing);
    }
    const targetFloor = floors.find((f) => f.code === floorCode);
    if (targetFloor && targetFloor.linkedZoneIds.length > 0) {
      let matchedZone = zones.find(
        (z) =>
          targetFloor.linkedZoneIds.includes(z.id) &&
          (!optionalWing ||
            optionalWing === 'ALL' ||
            z.wingGroup === optionalWing)
      );
      if (!matchedZone) {
        matchedZone = zones.find((z) => z.id === targetFloor.linkedZoneIds[0]);
      }
      if (matchedZone) {
        setSelectedZoneId(matchedZone.id);
        syncZoneFormWithZone(matchedZone);
        setSyncBannerMsg(
          lang === 'en'
            ? `⇄ 2-Way Sync: Selected Elevation [${floorCode}] → Synced to 2D Plan [${matchedZone.code}] (${matchedZone.completionPct}%)`
            : `⇄ Đồng bộ 2 chiều: Đã chọn Mặt cắt [${floorCode}] → Tự động chuyển Mặt bằng 2D sang [${matchedZone.code}] (${matchedZone.completionPct}%)`
        );
      }
    }
  };

  // Two-Way Sync 2: Clicking 2D Zone or Kanban Card -> highlights Floor & Wing on Elevation KT-MC01
  const handleSelectZoneFrom2DOrKanban = (zone: Zone2DItem) => {
    setSelectedZoneId(zone.id);
    setSelectedFloorCode(zone.floorLevelCode);
    setFilterGroup(zone.wingGroup);
    syncZoneFormWithZone(zone);
    setSyncBannerMsg(
      lang === 'en'
        ? `⇄ 2-Way Sync: Selected 2D Zone [${zone.code}] → Highlighted Floor [${zone.floorLevelCode}] & Wing [${zone.wingGroup}] on KT-MC01`
        : `⇄ Đồng bộ 2 chiều: Đã chọn Zone [${zone.code}] → Làm sáng Tầng [${zone.floorLevelCode}] & Phân khu [${zone.wingGroup}] trên Mặt cắt Đứng KT-MC01`
    );
  };

  const handleZoneFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeZone) return;
    onSaveZoneUpdate(activeZone.id, {
      completionPct: formPct,
      kanbanStatus: formStatus,
      itpLevel: formItp,
      checklist: formCheck,
      noteVi: formNote,
    });
    setSyncBannerMsg(
      lang === 'en'
        ? `✓ Saved Zone [${activeZone.code}] (${formPct}%, ITP ${formItp}/4) & updated KT-MC01 Elevation [${activeZone.floorLevelCode}].`
        : `✓ Đã lưu cập nhật [${activeZone.code}] (${formPct}%, Nghiệm thu ITP ${formItp}/4) & đồng bộ lên Mặt cắt Đứng [${activeZone.floorLevelCode}].`
    );
  };

  const handleDownloadCadSvg = () => {
    const svgEl = document.getElementById('cr5-1b-kt-mc01-svg');
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const rawSvg = serializer.serializeToString(svgEl);
    const blob = new Blob([rawSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'CR5-1B_CAD_KT-MC01_Elevation.svg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleLoadWbsForEdit = (item: WbsMilestoneItem) => {
    setWbsId(item.id);
    setWbsCodeInput(item.wbsCode);
    setWbsTitleInput(item.titleVi);
    setWbsOwnerInput(item.owner);
    setWbsStartInput(item.plannedStart);
    setWbsFinishInput(item.plannedFinish);
    setWbsPctInput(item.actualPct);
    setWbsCriticalInput(item.isCritical);
    setWbsLookaheadInput(item.lookaheadWindow);
    setIsWbsFormOpen(true);
  };

  const handleWbsFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveWbsItem({
      id: wbsId,
      wbsCode: wbsCodeInput,
      titleVi: wbsTitleInput,
      owner: wbsOwnerInput,
      plannedStart: wbsStartInput,
      plannedFinish: wbsFinishInput,
      actualPct: wbsPctInput,
      isCritical: wbsCriticalInput,
      lookaheadWindow: wbsLookaheadInput,
      linkedFloorCode: selectedFloorCode,
      linkedZoneId: selectedZoneId,
    });
    setIsWbsFormOpen(false);
    setSyncBannerMsg(
      lang === 'en'
        ? `✓ Updated WBS Milestone [${wbsId}] (${wbsPctInput}%) on Gantt Schedule.`
        : `✓ Đã cập nhật công việc WBS [${wbsId}] (${wbsPctInput}%) trên Biểu đồ Gantt.`
    );
  };

  const filteredWbsList = useMemo(
    () => filterWbsScheduleItems(wbsItems, wbsWindow),
    [wbsItems, wbsWindow]
  );

  const checklistLabelsVi = [
    '1. Duyệt Bản vẽ Shopdrawing & Biện pháp (MS/DS)',
    '2. Nghiệm thu Vật tư (MIR) & Cốt thép / Coffa / Xây tô',
    '3. Kiểm tra Lỗ mở MEPF Combine (CSD) & Chống thấm',
    '4. Ký Biên bản Nghiệm thu 3 Bên (VICONS · FQM · PMH)',
  ];

  const checklistLabelsEn = [
    '1. Approved Shopdrawing & Method Statement (MS/DS)',
    '2. Material Inspection (MIR) & Rebar / Formwork / Masonry',
    '3. MEPF Combined Services (CSD) Sleeves & Waterproofing',
    '4. Signed 3-Party ITP Acceptance (VICONS · FQM · PMH)',
  ];

  const checklistLabelsZh = [
    '1. 批准深化设计图纸与施工方案 (MS/DS)',
    '2. 材料进场报验 (MIR) 与钢筋 / 模板 / 砌筑验收',
    '3. 机电综合管线 (CSD) 预留洞口与防水检查',
    '4. 签署三方质量验收纪要 (VICONS · FQM · 富美兴)',
  ];

  const kanbanColumns: Array<{
    id: KanbanColumnId;
    titleVi: string;
    titleEn: string;
    titleZh: string;
    badgeBg: string;
    borderTop: string;
  }> = [
    {
      id: 'todo',
      titleVi: '01. Chưa bắt đầu (To Do)',
      titleEn: '01. Planned / To Do',
      titleZh: '01. 待开始 (To Do)',
      badgeBg: 'bg-slate-200 text-slate-800',
      borderTop: 'border-t-4 border-t-slate-500',
    },
    {
      id: 'in_progress',
      titleVi: '02. Đang thi công (In Progress)',
      titleEn: '02. In Progress (Active)',
      titleZh: '02. 施工中 (In Progress)',
      badgeBg: 'bg-[#dceaf9] text-[#163f6e]',
      borderTop: 'border-t-4 border-t-[#1d4d83]',
    },
    {
      id: 'review',
      titleVi: '03. Chờ nghiệm thu FQM (Review)',
      titleEn: '03. FQM ITP Review',
      titleZh: '03. 待FQM验收 (Review)',
      badgeBg: 'bg-[#fef3c7] text-[#7a5200]',
      borderTop: 'border-t-4 border-t-[#d99b00]',
    },
    {
      id: 'done',
      titleVi: '04. Đã nghiệm thu (Done)',
      titleEn: '04. Completed / Signed-Off',
      titleZh: '04. 已验收完成 (Done)',
      badgeBg: 'bg-[#dcf4e6] text-[#155736]',
      borderTop: 'border-t-4 border-t-[#1f7a4c]',
    },
  ];

  return (
    <section
      id="wbs-elevation-plan"
      aria-label="02. Mặt bằng & Tiến độ WBS"
      className="space-y-6"
    >
      {/* Top Header & 4-Way Sub-Module Switcher */}
      <div className="bg-linear-to-r from-[#0b1d33] via-[#10253e] to-[#173457] text-white rounded-2xl p-5 sm:p-6 border border-[#223d60] shadow-md space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#f1d575] font-mono">
              <span>CAD KT-MC01 · 01B + 24F + TUM (+92,40m / -4,50m)</span>
              <span>·</span>
              <span>12 ZONE 2D & KANBAN</span>
              <span>·</span>
              <span>WBS MS-01..MS-11 (483 NGÀY)</span>
            </div>
            <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
              {lang === 'en'
                ? '02. Interactive Elevation KT-MC01 ⇄ 2D 12-Zone Floor Plan & Kanban ⇄ WBS Gantt Schedule'
                : lang === 'zh'
                ? '02. 建筑立面剖面图 KT-MC01 ⇄ 2D 12分区平面与看板 ⇄ WBS 甘特图进度'
                : '02. Mặt bằng & Tiến độ WBS (Mặt cắt Đứng KT-MC01 ⇄ Mặt bằng 2D 12 Zone & Kanban ⇄ WBS Gantt)'}
            </h3>
          </div>

          {/* 4-Button View Switcher */}
          <div
            role="tablist"
            aria-label="Chế độ hiển thị Mục 02"
            className="flex flex-wrap items-center gap-1.5 bg-[#071426] p-1.5 rounded-xl border border-white/15"
          >
            {[
              {
                id: 'all' as SubModuleSection,
                labelVi: 'Tất cả (Mặt cắt + Mặt bằng 2D + WBS)',
                labelEn: 'All (Elevation + 2D Plan + WBS)',
                labelZh: '全部（剖面 + 2D平面 + WBS）',
              },
              {
                id: 'elevation' as SubModuleSection,
                labelVi: '1. Mặt cắt Đứng CR5-1B (KT-MC01)',
                labelEn: '1. CR5-1B Elevation (KT-MC01)',
                labelZh: '1. 建筑剖面图 (KT-MC01)',
              },
              {
                id: 'zone2d' as SubModuleSection,
                labelVi: '2. Mặt bằng Zone 2D & Kanban',
                labelEn: '2. 2D Zone Plan & Kanban',
                labelZh: '2. 2D分区平面与看板',
              },
              {
                id: 'wbs' as SubModuleSection,
                labelVi: '3. Tiến độ WBS & Biểu đồ Gantt',
                labelEn: '3. WBS Schedule & Gantt Chart',
                labelZh: '3. WBS进度与甘特图',
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={sectionTab === tab.id}
                data-testid={`wbs-subtab-${tab.id}`}
                onClick={() => setSectionTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  sectionTab === tab.id
                    ? 'bg-[#e8b900] text-[#0b1d33]'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                {lang === 'en'
                  ? tab.labelEn
                  : lang === 'zh'
                  ? tab.labelZh
                  : tab.labelVi}
              </button>
            ))}
          </div>
        </div>

        {/* Daily Report Sync Strip (Drive + Direct PDF/TXT Import) */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pt-3 border-t border-white/15">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-md bg-[#071426] border border-[#e8b900]/40 text-[#f1d575] font-mono font-bold tabular-nums">
              {tr(
                lang,
                `Mốc báo cáo ngày: ${verifiedDate || '31/10/2026'}`,
                `Report baseline: ${verifiedDate || '31/10/2026'}`,
                `日报基准日期：${verifiedDate || '31/10/2026'}`
              )}
            </span>
            {syncedReport ? (
              <div className="flex flex-col gap-1">
                <span className="text-white/90 leading-relaxed">
                  <strong className="text-[#f1d575]">{syncedReport.fileName}</strong>
                  {' — '}
                  {lang === 'en' ? syncedReport.summaryEn : syncedReport.summaryVi}
                </span>
                {(syncedReport.updatedFloorsCount || 0) === 0 && (
                  <span className="inline-block w-fit px-2.5 py-1 rounded bg-[#7a5200]/70 border border-[#e8b900]/70 text-[#fde68a] font-semibold">
                    {tr(
                      lang,
                      '⚠ Lần đồng bộ trước chưa trích xuất được % tầng từ nội dung PDF. Hãy bấm "⟳ Cập nhật từ Drive" hoặc tải trực tiếp PDF báo cáo ngày để AI cập nhật tới tầng hiện tại.',
                      '⚠ Previous sync did not extract floor percentages from the PDF. Click "⟳ Sync Daily Report from Drive" or import the PDF directly.',
                      '⚠ 上次同步未提取到PDF中的楼层进度。请重新点击“从云盘同步施工日报”或直接上传日报PDF。'
                    )}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-white/80">
                {tr(
                  lang,
                  'Chưa đồng bộ Báo cáo ngày mới nhất từ Drive — chọn cập nhật từ Drive hoặc tải trực tiếp tệp PDF báo cáo ngày.',
                  'Sync the latest Daily Report from Google Drive or upload a local PDF/TXT Daily Report to refresh floor plan & WBS progress.',
                  '尚未同步最新施工日报 — 请从 Google 云盘同步或直接上传日报 PDF/TXT 文件。'
                )}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenDriveSync && (
              <button
                type="button"
                disabled={isImportingReport}
                onClick={onOpenDriveSync}
                className="px-3.5 py-1.5 rounded-lg bg-[#e8b900] hover:bg-[#d8ac00] text-[#0b1d33] text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-50"
              >
                {tr(
                  lang,
                  '⟳ Cập nhật từ Drive (Báo cáo ngày)',
                  '⟳ Sync Daily Report from Drive',
                  '⟳ 从云盘同步施工日报'
                )}
              </button>
            )}

            {onImportDailyReportFile && (
              <label
                className={`px-3.5 py-1.5 rounded-lg border border-white/30 bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors cursor-pointer ${
                  isImportingReport ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <input
                  type="file"
                  accept=".pdf,.docx,.xlsx,.xlsm,.txt,.csv,.md"
                  disabled={isImportingReport}
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) {
                      onImportDailyReportFile(file);
                    }
                  }}
                />
                {isImportingReport
                  ? tr(
                      lang,
                      'Đang phân tích báo cáo...',
                      'Parsing Daily Report...',
                      '正在解析日报...'
                    )
                  : tr(
                      lang,
                      '📄 Nhập PDF/Doc Báo cáo ngày',
                      '📄 Import Daily Report PDF',
                      '📄 导入日报 PDF/文档'
                    )}
              </label>
            )}
          </div>
        </div>

        {syncBannerMsg && (
          <div
            role="status"
            className="px-3.5 py-2 rounded-lg bg-[#e8b900]/20 border border-[#e8b900]/50 text-[#f9e488] text-xs font-semibold flex items-center justify-between gap-2"
          >
            <span>{syncBannerMsg}</span>
            <button
              type="button"
              onClick={() => setSyncBannerMsg('')}
              className="text-[11px] underline cursor-pointer"
            >
              {lang === 'en' ? 'Dismiss' : 'Ẩn'}
            </button>
          </div>
        )}
      </div>

      {/* =====================================================================
          PART 1: MẶT CẮT ĐỨNG CÔNG TRÌNH CR5-1B (CAD KT-MC01)
          ===================================================================== */}
      {(sectionTab === 'all' || sectionTab === 'elevation') && (
        <div className="bg-white border border-[#dce4ee] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
          {/* Header & 3 View Modes + Download SVG */}
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 pb-4 border-b border-[#e6edf5]">
            <div>
              <h4 className="text-base sm:text-lg font-extrabold text-[#14263d]">
                {tr(
                  lang,
                  '1. Mặt cắt Đứng Công trình CR5-1B (CAD KT-MC01: 24 Tầng nổi + 01 Hầm B1 + Tum · Cao +92,40m)',
                  '1. CR5-1B Building Elevation Section (CAD KT-MC01: 24 Floors + 01 Basement B1 + Roof · +92.40m)',
                  '1. CR5-1B 建筑立面剖面图 (CAD KT-MC01：地上24层 + 地下1层 B1 + 屋面 · 标高 +92.40m)'
                )}
              </h4>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-[#f0f4f9] p-1 rounded-lg border border-[#d5e0ed]">
                {[
                  {
                    id: 'interactive' as ElevationViewMode,
                    labelVi: 'Mô hình Tương tác',
                    labelEn: 'Interactive Model',
                    labelZh: '交互式模型',
                  },
                  {
                    id: 'cad_axes' as ElevationViewMode,
                    labelVi: 'Mặt cắt + Trục & Cao độ',
                    labelEn: 'Section + Grid & Elevations',
                    labelZh: '剖面 + 轴网与标高',
                  },
                  {
                    id: 'cad_blueprint' as ElevationViewMode,
                    labelVi: 'Bản vẽ CAD Gốc KT-MC01',
                    labelEn: 'Original CAD KT-MC01',
                    labelZh: '原始 CAD 蓝图 KT-MC01',
                  },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`elevation-mode-${m.id}`}
                    onClick={() => setElevationMode(m.id)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      elevationMode === m.id
                        ? 'bg-[#10253e] text-[#f1d575] shadow-2xs'
                        : 'text-[#3b526e] hover:text-[#10253e]'
                    }`}
                  >
                    {tr(lang, m.labelVi, m.labelEn, m.labelZh)}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleDownloadCadSvg}
                className="px-3 py-2 rounded-lg bg-[#1f7a4c] hover:bg-[#18633d] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {tr(
                  lang,
                  '⬇ Tải SVG (KT-MC01)',
                  '⬇ Download SVG (KT-MC01)',
                  '⬇ 下载 SVG (KT-MC01)'
                )}
              </button>
            </div>
          </div>

          {/* Zone Wing Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-[#4b5d73] mr-1">
              {tr(lang, 'Bộ lọc phân khu:', 'Filter Zone / Wing:', '分区筛选：')}
            </span>
            {[
              {
                id: 'ALL' as ElevationFilterGroup,
                labelVi: 'Tất cả 26 sàn (RF..BF1)',
                labelEn: 'All 26 Levels (RF..BF1)',
                labelZh: '全部 26 层 (RF..BF1)',
              },
              {
                id: 'T-WEST' as ElevationFilterGroup,
                labelVi: 'Cánh Tây T-WEST (①–③)',
                labelEn: 'West Wing T-WEST (①–③)',
                labelZh: '西翼 T-WEST (①–③轴)',
              },
              {
                id: 'T-CORE' as ElevationFilterGroup,
                labelVi: 'Lõi Cứng T-CORE (③–⑥)',
                labelEn: 'Core Shaft T-CORE (③–⑥)',
                labelZh: '核心筒 T-CORE (③–⑥轴)',
              },
              {
                id: 'T-EAST' as ElevationFilterGroup,
                labelVi: 'Cánh Đông T-EAST (⑥–⑧)',
                labelEn: 'East Wing T-EAST (⑥–⑧)',
                labelZh: '东翼 T-EAST (⑥–⑧轴)',
              },
              {
                id: 'PODIUM' as ElevationFilterGroup,
                labelVi: 'Khối đế T1–T3',
                labelEn: 'Podium T1–T3',
                labelZh: '商业裙楼 T1–T3',
              },
              {
                id: 'BASEMENT' as ElevationFilterGroup,
                labelVi: 'Tầng hầm B1 (-4,50m)',
                labelEn: 'Basement B1 (-4.50m)',
                labelZh: '地下室 B1 (-4.50m)',
              },
              {
                id: 'FOUNDATION' as ElevationFilterGroup,
                labelVi: 'Tường vây & Cọc DW/MP',
                labelEn: 'Diaphragm Wall & Piles',
                labelZh: '地下连续墙与桩基 DW/MP',
              },
            ].map((grp) => (
              <button
                key={grp.id}
                type="button"
                data-testid={`elev-filter-${grp.id}`}
                onClick={() => setFilterGroup(grp.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  filterGroup === grp.id
                    ? 'bg-[#1d4d83] text-white border-[#1d4d83]'
                    : 'bg-[#f5f8fc] text-[#2c435e] border-[#d5e0ed] hover:bg-[#e9f1fb]'
                }`}
              >
                {tr(lang, grp.labelVi, grp.labelEn, grp.labelZh)}
              </button>
            ))}
          </div>

          {/* Main Grid: Left Interactive CAD Elevation SVG (7 cols) + Right Technical Spec Panel KT-MC01 (5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Interactive Real-time BIM Blueprint Elevation Diagram */}
            <div className="lg:col-span-7">
              <Cr5ElevationBlueprintCard
                lang={lang}
                floors={floors}
                filterGroup={filterGroup}
                elevationMode={elevationMode}
                selectedFloorCode={selectedFloorCode}
                verifiedDate={verifiedDate}
                onSelectFloor={handleSelectFloorFromElevation}
              />
            </div>

            {/* Right: Khung Thông số Kỹ thuật Mặt cắt (KT-MC01) & Quick 26-Floor Selector */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-xl border border-[#cfe0f5] border-t-4 border-t-[#1d4d83] bg-[#f7faff] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-extrabold uppercase text-[#1d4d83]">
                    {tr(
                      lang,
                      'THÔNG SỐ KỸ THUẬT MẶT CẮT (KT-MC01)',
                      'ELEVATION TECHNICAL SPECS (KT-MC01)',
                      '剖面图技术参数与施工进度 (KT-MC01)'
                    )}
                  </span>
                  <span className="font-mono text-xs font-extrabold px-2.5 py-0.5 rounded bg-[#10253e] text-[#f1d575]">
                    {activeFloor.code}
                  </span>
                </div>

                <div>
                  <h5 className="text-base font-extrabold text-[#10253e]">
                    {lang === 'en'
                      ? activeFloor.labelEn
                      : lang === 'zh'
                      ? activeFloor.labelZh
                      : activeFloor.labelVi}
                  </h5>
                  <p className="text-xs text-[#3b526e] mt-1 leading-relaxed">
                    {lang === 'en'
                      ? activeFloor.functionEn
                      : lang === 'zh'
                      ? activeFloor.functionZh
                      : activeFloor.functionVi}
                  </p>
                </div>

                {/* 4 Technical Specs Grid */}
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="bg-white p-3 rounded-lg border border-[#dce6f2]">
                    <div className="text-[10px] font-bold uppercase text-[#5c708a]">
                      {tr(lang, 'Cao độ thiết kế', 'Elevation (m)', '设计标高')}
                    </div>
                    <div className="font-mono font-extrabold text-sm text-[#10253e] mt-0.5">
                      {activeFloor.elevationM}
                    </div>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-[#dce6f2]">
                    <div className="text-[10px] font-bold uppercase text-[#5c708a]">
                      {tr(lang, 'Chiều cao tầng', 'Floor Height', '层高')}
                    </div>
                    <div className="font-mono font-extrabold text-sm text-[#10253e] mt-0.5">
                      {activeFloor.floorHeightM}
                    </div>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-[#dce6f2]">
                    <div className="text-[10px] font-bold uppercase text-[#5c708a]">
                      {tr(lang, 'Diện tích sàn (GFA)', 'Floor Area (GFA)', '楼层面积 (GFA)')}
                    </div>
                    <div className="font-mono font-extrabold text-sm text-[#1f7a4c] mt-0.5">
                      {activeFloor.gfaM2.toLocaleString('vi-VN')} m²
                    </div>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-[#dce6f2]">
                    <div className="text-[10px] font-bold uppercase text-[#5c708a]">
                      {tr(lang, 'Nhà thầu · Giám sát', 'Contractor · PM/CS', '总包 · 监理')}
                    </div>
                    <div className="font-extrabold text-sm text-[#1d4d83] mt-0.5">
                      VICONS · FQM
                    </div>
                  </div>
                </div>

                {/* 4 Discipline Progress Bars */}
                <div className="space-y-2.5 pt-1">
                  {[
                    {
                      labelVi: '1. Kết cấu BTCT (Structure)',
                      labelEn: '1. RC Structure',
                      labelZh: '1. 钢筋混凝土结构 (Structure)',
                      pct: activeFloor.structurePct,
                      barColor: 'bg-[#1d4d83]',
                    },
                    {
                      labelVi: '2. Xây tô & Chống thấm (Finishes)',
                      labelEn: '2. Masonry & Waterproofing',
                      labelZh: '2. 砌筑抹灰与防水 (Finishes)',
                      pct: activeFloor.finishesPct,
                      barColor: 'bg-[#1f7a4c]',
                    },
                    {
                      labelVi: '3. Cơ điện & PCCC (MEPF)',
                      labelEn: '3. MEPF & Fire Protection',
                      labelZh: '3. 机电与消防安装 (MEPF)',
                      pct: activeFloor.mepPct,
                      barColor: 'bg-[#d99b00]',
                    },
                    {
                      labelVi: '4. Nghiệm thu TVGS FQM (ITP)',
                      labelEn: '4. FQM ITP Acceptance',
                      labelZh: '4. FQM 监理质量验收 (ITP)',
                      pct: activeFloor.fqmAcceptancePct,
                      barColor: 'bg-[#5b3fd1]',
                    },
                  ].map((bar) => (
                    <div key={bar.labelVi} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold text-[#14263d]">
                        <span>{tr(lang, bar.labelVi, bar.labelEn, bar.labelZh)}</span>
                        <span className="font-mono">{bar.pct}%</span>
                      </div>
                      <div className="h-2 bg-[#e2ebf5] rounded-full overflow-hidden">
                        <span
                          className={`block h-full ${bar.barColor} rounded-full transition-all`}
                          style={{ width: `${bar.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quick 26-Floor Selector Strip (RF, L24..L1, BF1) */}
                <div className="pt-2 border-t border-[#dce6f2] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase text-[#14263d]">
                      {tr(
                        lang,
                        'Chọn nhanh 26 Sàn (RF, L24..L1, BF1)',
                        'Quick Select 26 Levels (RF..BF1)',
                        '快速选择 26 个楼层 (RF, L24..L1, BF1)'
                      )}
                    </span>
                    <span className="text-[11px] text-[#4b5d73]">
                      {tr(lang, activeFloor.statusTagVi, activeFloor.statusTagEn)}
                    </span>
                  </div>
                  <div className="grid grid-cols-7 sm:grid-cols-9 gap-1">
                    {floors.map((f) => {
                      const active = f.code === selectedFloorCode;
                      return (
                        <button
                          key={f.code}
                          type="button"
                          data-testid={`quick-floor-${f.code}`}
                          onClick={() => handleSelectFloorFromElevation(f.code)}
                          className={`py-1 px-1.5 rounded text-[11px] font-mono font-bold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#e8b900] text-[#0b1d33] border-[#c79d00] shadow-2xs'
                              : f.structurePct >= 70
                              ? 'bg-[#e6f4ea] text-[#155736] border-[#b7dfc4] hover:bg-[#d3eedb]'
                              : 'bg-white text-[#2c435e] border-[#d5e0ed] hover:bg-[#eef4fb]'
                          }`}
                        >
                          {f.code}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          PART 2: MẶT BẰNG KIẾN TRÚC CHIA ZONE 2D (12 ZONE) & BẢNG KANBAN 4 CỘT
          ===================================================================== */}
      {(sectionTab === 'all' || sectionTab === 'zone2d') && (
        <div className="bg-white border border-[#dce4ee] rounded-2xl p-5 sm:p-6 shadow-xs space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 pb-4 border-b border-[#e6edf5]">
            <div>
              <h4 className="text-base sm:text-lg font-extrabold text-[#14263d]">
                {tr(
                  lang,
                  '2. Mặt bằng Kiến trúc Chia Zone 2D (12 Zone) & Bảng Điều phối Kanban (4 Cột)',
                  '2. Architectural 2D 12-Zone Floor Plan & 4-Column Kanban Board',
                  '2. 建筑 2D 12分区平面图与 4列看板协调表'
                )}
              </h4>
            </div>
            <div className="text-xs text-[#3b526e] font-medium">
              {tr(
                lang,
                `Đang đồng bộ Tầng: ${selectedFloorCode} ⇄ Zone: ${activeZone?.code}`,
                `Active Floor: ${selectedFloorCode} · Active Zone: ${activeZone?.code}`,
                `当前同步楼层：${selectedFloorCode} ⇄ 分区：${activeZone?.code}`
              )}
            </div>
          </div>

          {/* 2D Zone SVG Plan (7 cols) + Zone Progress Update Form (5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Interactive 2D Floor Plan SVG */}
            <div className="lg:col-span-7 rounded-xl border border-[#233d5e] bg-[#09192e] p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/90 px-1">
                <span className="font-mono font-bold text-[#f1d575]">
                  SƠ ĐỒ MẶT BẰNG CHIA 12 ZONE THI CÔNG (LƯỚI TRỤC ①÷⑧ / A÷E)
                </span>
                <span className="text-[11px] text-[#bfd0e6]">
                  Nhấp vào từng Zone để đồng bộ 2 chiều với Mặt cắt Đứng
                </span>
              </div>

              <svg
                viewBox="0 0 800 460"
                className="w-full h-auto block select-none"
                role="img"
                aria-label="Mặt bằng Kiến trúc Chia Zone 2D CR5-1B"
              >
                <rect x="0" y="0" width="800" height="460" fill="#071426" rx="8" />

                {/* Top Grid Axis Labels ①..⑧ */}
                {['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'].map((g, i) => {
                  const gx = 65 + i * 95;
                  return (
                    <g key={g}>
                      <line
                        x1={gx}
                        y1="28"
                        x2={gx}
                        y2="448"
                        stroke="#1e3a5f"
                        strokeWidth="0.9"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={gx}
                        y="20"
                        textAnchor="middle"
                        fill="#f1d575"
                        fontSize="11"
                        fontWeight="bold"
                      >
                        {g}
                      </text>
                    </g>
                  );
                })}

                {/* Left Grid Axis Labels A..E */}
                {['A', 'B', 'C', 'D', 'E'].map((rowLabel, rIdx) => {
                  const ry = 65 + rIdx * 85;
                  return (
                    <g key={rowLabel}>
                      <line
                        x1="28"
                        y1={ry}
                        x2="780"
                        y2={ry}
                        stroke="#1e3a5f"
                        strokeWidth="0.9"
                        strokeDasharray="4 4"
                      />
                      <text
                        x="16"
                        y={ry + 4}
                        textAnchor="middle"
                        fill="#f1d575"
                        fontSize="11"
                        fontWeight="bold"
                      >
                        {rowLabel}
                      </text>
                    </g>
                  );
                })}

                {/* Render 12 Interactive 2D Zones */}
                {zones.map((z) => {
                  const isSelected = z.id === selectedZoneId;
                  const { x, y, w, h } = z.svgRect;

                  let boxFill = '#16375e';
                  if (z.kanbanStatus === 'done') boxFill = '#185c37';
                  else if (z.kanbanStatus === 'review') boxFill = '#8a5d00';
                  else if (z.kanbanStatus === 'in_progress') boxFill = '#1b4f8a';
                  else boxFill = '#2c3d52';

                  return (
                    <g
                      key={z.id}
                      data-testid={`zone2d-rect-${z.id}`}
                      onClick={() => handleSelectZoneFrom2DOrKanban(z)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={x}
                        y={y}
                        width={w}
                        height={h}
                        rx="6"
                        fill={boxFill}
                        fillOpacity={isSelected ? '0.96' : '0.78'}
                        stroke={isSelected ? '#f1d575' : '#6997c9'}
                        strokeWidth={isSelected ? '3' : '1.2'}
                      />
                      <text
                        x={x + 10}
                        y={y + 20}
                        fill="#f1d575"
                        fontSize="10.5"
                        fontFamily="monospace"
                        fontWeight="bold"
                      >
                        {z.code}
                      </text>
                      <text
                        x={x + w - 10}
                        y={y + 20}
                        textAnchor="end"
                        fill="#ffffff"
                        fontSize="11"
                        fontFamily="monospace"
                        fontWeight="bold"
                      >
                        {z.completionPct}%
                      </text>
                      {h > 65 && (
                        <>
                          <text
                            x={x + 10}
                            y={y + 38}
                            fill="#e2ecf7"
                            fontSize="9.5"
                          >
                            {z.floorRangeLabel} · {z.gridRef}
                          </text>
                          <text
                            x={x + 10}
                            y={y + 54}
                            fill="#b5cce8"
                            fontSize="9"
                          >
                            ITP: {z.itpLevel}/4 · {z.contractor} / {z.supervisor}
                          </text>
                        </>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Right: Zone Progress Update Form */}
            <form
              onSubmit={handleZoneFormSubmit}
              className="lg:col-span-5 rounded-xl border border-[#cfe0f5] border-t-4 border-t-[#1f7a4c] bg-[#f6fbf8] p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-extrabold uppercase text-[#1f7a4c]">
                  {tr(
                    lang,
                    'CẬP NHẬT TIẾN ĐỘ & NGHIỆM THU ZONE 2D',
                    'ZONE 2D PROGRESS & ITP UPDATE',
                    '更新 2D 分区施工进度与 ITP 验收'
                  )}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#10253e] text-[#f1d575] font-mono text-xs font-bold">
                  {activeZone?.id} ({activeZone?.floorLevelCode})
                </span>
              </div>

              <div>
                <h5 className="text-sm font-extrabold text-[#10253e]">
                  {tr(lang, activeZone?.titleVi || '', activeZone?.titleEn || '', activeZone?.titleZh)}
                </h5>
                <p className="text-xs text-[#4b5d73] mt-0.5">
                  {activeZone?.gridRef} · {activeZone?.floorRangeLabel}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="zone-pct-input"
                    className="block text-[11px] font-bold text-[#14263d] mb-1"
                  >
                    {tr(lang, '% Hoàn thành', '% Completion', '完成百分比 %')}
                  </label>
                  <input
                    id="zone-pct-input"
                    type="number"
                    min={0}
                    max={100}
                    value={formPct}
                    onChange={(e) => setFormPct(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#bfd4eb] bg-white text-sm font-mono font-bold text-[#10253e]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="zone-status-select"
                    className="block text-[11px] font-bold text-[#14263d] mb-1"
                  >
                    {tr(lang, 'Trạng thái Kanban', 'Kanban Status', '看板状态')}
                  </label>
                  <select
                    id="zone-status-select"
                    value={formStatus}
                    onChange={(e) =>
                      setFormStatus(e.target.value as KanbanColumnId)
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#bfd4eb] bg-white text-xs font-bold text-[#10253e]"
                  >
                    <option value="todo">{tr(lang, 'Chưa bắt đầu (To Do)', 'To Do', '待开始 (To Do)')}</option>
                    <option value="in_progress">{tr(lang, 'Đang thi công (Active)', 'In Progress', '施工中 (Active)')}</option>
                    <option value="review">{tr(lang, 'Chờ nghiệm thu FQM', 'FQM Review', '待FQM验收')}</option>
                    <option value="done">{tr(lang, 'Đã nghiệm thu (Done)', 'Done', '已验收 (Done)')}</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="zone-itp-select"
                    className="block text-[11px] font-bold text-[#14263d] mb-1"
                  >
                    {tr(lang, 'Nghiệm thu (0–4)', 'ITP Level (0–4)', 'ITP 等级 (0–4)')}
                  </label>
                  <select
                    id="zone-itp-select"
                    value={formItp}
                    onChange={(e) =>
                      setFormItp(Number(e.target.value) as 0 | 1 | 2 | 3 | 4)
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#bfd4eb] bg-white text-xs font-bold text-[#10253e]"
                  >
                    <option value={0}>0/4 · {tr(lang, 'Chuẩn bị', 'Prep', '准备')}</option>
                    <option value={1}>1/4 · {tr(lang, 'Duyệt Shop/MAS', 'Shop/MAS', '图纸/材料审批')}</option>
                    <option value={2}>2/4 · {tr(lang, 'Nội bộ VICONS', 'VICONS QC', 'VICONS自检')}</option>
                    <option value={3}>3/4 · {tr(lang, 'Nghiệm thu FQM', 'FQM ITP', 'FQM监理验收')}</option>
                    <option value={4}>4/4 · {tr(lang, 'Đóng ITP 3 Bên', '3-Party Signed', '三方签认完成')}</option>
                  </select>
                </div>
              </div>

              {/* 4-Step QA/QC Checklist */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-extrabold uppercase text-[#14263d]">
                  {tr(
                    lang,
                    'Checklist 04 Bước Kiểm soát Chất lượng & Nghiệm thu',
                    '4-Step QA/QC & ITP Checklist',
                    '04步质量控制与 ITP 验收清单'
                  )}
                </div>
                {(lang === 'en'
                  ? checklistLabelsEn
                  : lang === 'zh'
                  ? checklistLabelsZh
                  : checklistLabelsVi
                ).map((lbl, cIdx) => (
                  <label
                    key={lbl}
                    className="flex items-center gap-2 text-xs text-[#223954] bg-white px-3 py-1.5 rounded-lg border border-[#dce6f2] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={formCheck[cIdx]}
                      onChange={(e) => {
                        const next: [boolean, boolean, boolean, boolean] = [
                          ...formCheck,
                        ] as [boolean, boolean, boolean, boolean];
                        next[cIdx] = e.target.checked;
                        setFormCheck(next);
                      }}
                      className="rounded"
                    />
                    <span>{lbl}</span>
                  </label>
                ))}
              </div>

              <div>
                <label
                  htmlFor="zone-note-input"
                  className="block text-[11px] font-bold text-[#14263d] mb-1"
                >
                  {tr(lang, 'Ghi chú hiện trường', 'Field Note', '现场备注')}
                </label>
                <input
                  id="zone-note-input"
                  type="text"
                  value={formNote}
                  onChange={(e) => setFormNote(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#bfd4eb] bg-white text-xs text-[#10253e]"
                />
              </div>

              <button
                type="submit"
                data-testid="save-zone-update-btn"
                className="w-full py-2.5 px-4 rounded-lg bg-[#1f7a4c] hover:bg-[#17613b] text-white text-xs font-extrabold transition-colors cursor-pointer"
              >
                {tr(
                  lang,
                  '✓ Lưu cập nhật Zone & Đồng bộ lên Mặt cắt KT-MC01',
                  '✓ Save Zone Update & Sync to KT-MC01 Elevation',
                  '✓ 保存分区更新并同步至 KT-MC01 剖面图'
                )}
              </button>
            </form>
          </div>

          {/* 4-Column Kanban Coordination Board */}
          <div className="space-y-3 pt-2">
            <h5 className="text-sm font-extrabold text-[#14263d]">
              {tr(
                lang,
                'Bảng Điều phối Kanban 04 Cột',
                '4-Column Zone Coordination Kanban Board',
                '04列分区进度看板（点击卡片同步 2D 平面与剖面图）'
              )}
            </h5>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {kanbanColumns.map((col) => {
                const colItems = zones.filter((z) => z.kanbanStatus === col.id);
                return (
                  <div
                    key={col.id}
                    className={`rounded-xl border border-[#dce4ee] ${col.borderTop} bg-[#f8fafd] p-3.5 space-y-2.5`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#14263d]">
                        {lang === 'en'
                          ? col.titleEn
                          : lang === 'zh'
                          ? col.titleZh
                          : col.titleVi}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold ${col.badgeBg}`}
                      >
                        {colItems.length}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {colItems.map((z) => {
                        const isSelected = z.id === selectedZoneId;
                        return (
                          <article
                            key={z.id}
                            data-testid={`kanban-card-${z.id}`}
                            onClick={() => handleSelectZoneFrom2DOrKanban(z)}
                            className={`p-3 rounded-lg border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-[#fffbeb] border-[#e8b900] shadow-xs'
                                : 'bg-white border-[#dce4ee] hover:border-[#94b4d8]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] font-mono font-bold">
                              <span className="text-[#1d4d83]">{z.code}</span>
                              <span className="text-[#155736]">
                                {z.completionPct}%
                              </span>
                            </div>
                            <div className="text-xs font-bold text-[#14263d] mt-1">
                              {tr(lang, z.titleVi, z.titleEn, z.titleZh)}
                            </div>
                            <div className="text-[11px] text-[#5c708a] mt-1 flex items-center justify-between">
                              <span>
                                {tr(lang, 'Sàn:', 'Floor:', '楼层:')}{' '}
                                <strong>{z.floorLevelCode}</strong> · ITP{' '}
                                {z.itpLevel}/4
                              </span>
                              <span>{z.updatedAt}</span>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          PART 3: BẢNG TIẾN ĐỘ KẾ HOẠCH – DỰ BÁO – THỰC TẾ (WBS MS-01..MS-11) & GANTT
          ===================================================================== */}
      {(sectionTab === 'all' || sectionTab === 'wbs') && (
        <div className="bg-white border border-[#dce4ee] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-4 border-b border-[#e6edf5]">
            <div>
              <h4 className="text-base sm:text-lg font-extrabold text-[#14263d]">
                {tr(
                  lang,
                  '3. Bảng Tiến độ Kế hoạch – Dự báo – Thực tế (WBS MS-01..MS-11) & Biểu đồ Gantt',
                  '3. Planned – Forecast – Actual Schedule (WBS MS-01..MS-11) & Interactive Gantt Chart',
                  '3. 计划 – 预测 – 实际进度表 (WBS MS-01..MS-11) 与 483天甘特图'
                )}
              </h4>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-[#f0f4f9] p-1 rounded-lg border border-[#d5e0ed]">
                {[
                  {
                    id: 'all' as const,
                    labelVi: `Tất cả (${wbsItems.length})`,
                    labelEn: `All (${wbsItems.length})`,
                    labelZh: `全部 (${wbsItems.length})`,
                  },
                  {
                    id: '2w' as const,
                    labelVi: '2 tuần tới (2W)',
                    labelEn: 'Next 2 Weeks (2W)',
                    labelZh: '未来2周 (2W)',
                  },
                  {
                    id: '4w' as const,
                    labelVi: '4 tuần tới (4W)',
                    labelEn: 'Next 4 Weeks (4W)',
                    labelZh: '未来4周 (4W)',
                  },
                ].map((flt) => (
                  <button
                    key={flt.id}
                    type="button"
                    data-testid={`wbs-filter-${flt.id}`}
                    onClick={() => setWbsWindow(flt.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      wbsWindow === flt.id
                        ? 'bg-[#10253e] text-[#f1d575]'
                        : 'text-[#3b526e] hover:text-[#10253e]'
                    }`}
                  >
                    {tr(lang, flt.labelVi, flt.labelEn, flt.labelZh)}
                  </button>
                ))}
              </div>

              <button
                type="button"
                data-testid="open-wbs-form-btn"
                onClick={() => {
                  setWbsId(`MS-${wbsItems.length + 1}`);
                  setWbsCodeInput(`WBS 6.${wbsItems.length + 1}`);
                  setWbsTitleInput('');
                  setWbsPctInput(50);
                  setIsWbsFormOpen((o) => !o);
                }}
                className="px-3.5 py-2 rounded-lg bg-[#e8b900] hover:bg-[#d4a900] text-[#0b1d33] text-xs font-extrabold transition-colors cursor-pointer"
              >
                {tr(
                  lang,
                  '+ Thêm / Cập nhật WBS',
                  '+ Add / Update WBS Task',
                  '+ 新增 / 更新 WBS 节点'
                )}
              </button>
            </div>
          </div>

          {/* Inline WBS Add/Edit Form */}
          {isWbsFormOpen && (
            <form
              onSubmit={handleWbsFormSubmit}
              className="p-4 rounded-xl bg-[#fffdf5] border border-[#f2d675] space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#7a5200]">
                  {lang === 'en'
                    ? `Add or Update WBS Milestone (${wbsId})`
                    : `Thêm mới hoặc Cập nhật Hạng mục Tiến độ WBS (${wbsId})`}
                </span>
                <button
                  type="button"
                  onClick={() => setIsWbsFormOpen(false)}
                  className="text-xs font-semibold text-[#5c708a] cursor-pointer"
                >
                  {lang === 'en' ? 'Close' : 'Đóng'}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                <input
                  type="text"
                  required
                  value={wbsId}
                  onChange={(e) => setWbsId(e.target.value)}
                  placeholder="Mã MS (VD: MS-12)"
                  className="px-3 py-1.5 rounded-lg border border-[#d5e0ed] bg-white text-xs font-mono font-bold"
                />
                <input
                  type="text"
                  required
                  value={wbsTitleInput}
                  onChange={(e) => setWbsTitleInput(e.target.value)}
                  placeholder="Tên công việc WBS..."
                  className="sm:col-span-2 px-3 py-1.5 rounded-lg border border-[#d5e0ed] bg-white text-xs"
                />
                <input
                  type="text"
                  value={wbsStartInput}
                  onChange={(e) => setWbsStartInput(e.target.value)}
                  placeholder="Bắt đầu (DD/MM/YYYY)"
                  className="px-3 py-1.5 rounded-lg border border-[#d5e0ed] bg-white text-xs font-mono"
                />
                <input
                  type="text"
                  value={wbsFinishInput}
                  onChange={(e) => setWbsFinishInput(e.target.value)}
                  placeholder="Kết thúc (DD/MM/YYYY)"
                  className="px-3 py-1.5 rounded-lg border border-[#d5e0ed] bg-white text-xs font-mono"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={wbsPctInput}
                    onChange={(e) => setWbsPctInput(Number(e.target.value))}
                    className="w-20 px-2.5 py-1.5 rounded-lg border border-[#d5e0ed] bg-white text-xs font-mono font-bold"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-lg bg-[#10253e] text-[#f1d575] text-xs font-bold cursor-pointer"
                  >
                    {lang === 'en' ? 'Save' : 'Lưu WBS'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* WBS Table + Visual Gantt Chart */}
          <div className="overflow-x-auto border border-[#dce4ee] rounded-xl">
            <table className="w-full text-left border-collapse min-w-[980px]">
              <thead>
                <tr className="bg-[#10253e] text-white text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-3 font-bold">
                    {tr(lang, 'Mã WBS', 'WBS Code', 'WBS 编号')}
                  </th>
                  <th className="py-3 px-3 font-bold">
                    {tr(lang, 'Hạng mục Công việc & Mốc Tiến độ', 'WBS Milestone & Scope', '工作分解项与关键里程碑')}
                  </th>
                  <th className="py-3 px-3 font-bold">
                    {tr(lang, 'Kế hoạch (Baseline)', 'Planned', '计划工期')}
                  </th>
                  <th className="py-3 px-3 font-bold">
                    {tr(lang, 'Dự báo (Forecast)', 'Forecast', '预测工期')}
                  </th>
                  <th className="py-3 px-3 font-bold text-center">
                    {tr(lang, 'Thực tế', 'Actual', '实际完成')}
                  </th>
                  <th className="py-3 px-3 font-bold w-[280px]">
                    {tr(
                      lang,
                      'Biểu đồ Gantt (02/2026 → 09/2027 · 483 Ngày)',
                      'Gantt Chart (02/2026 → 09/2027 · 483 Days)',
                      '甘特图进度 (02/2026 → 09/2027 · 483天)'
                    )}
                  </th>
                  <th className="py-3 px-3 font-bold text-right">
                    {tr(lang, 'Thao tác', 'Action', '操作')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6edf5] text-xs">
                {filteredWbsList.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-[#f4f8fd] transition-colors"
                  >
                    <td className="py-3 px-3 font-mono font-bold text-[#1d4d83] whitespace-nowrap">
                      <div>{item.id}</div>
                      <div className="text-[10px] text-[#5c708a]">
                        {item.isCritical ? '🔥 Đường găng' : item.wbsCode}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-[#14263d]">
                        {lang === 'en'
                          ? item.titleEn
                          : lang === 'zh'
                          ? item.titleZh
                          : item.titleVi}
                      </div>
                      <div className="text-[11px] text-[#5c708a] mt-0.5">
                        {item.phaseGroup} · Phụ trách: <strong>{item.owner}</strong> · Sàn:{' '}
                        <button
                          type="button"
                          onClick={() =>
                            handleSelectFloorFromElevation(item.linkedFloorCode)
                          }
                          className="font-mono font-bold text-[#1d4d83] underline cursor-pointer"
                        >
                          {item.linkedFloorCode}
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-[#2c435e] whitespace-nowrap">
                      {item.plannedStart} → {item.plannedFinish}
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-[#155736] whitespace-nowrap">
                      {item.forecastStart} → {item.forecastFinish}
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-extrabold text-[#10253e]">
                      {item.actualPct}%
                    </td>
                    <td className="py-3 px-3">
                      <div className="relative h-5 bg-[#edf2f8] rounded-md overflow-hidden border border-[#d5e0ed]">
                        {/* Planned Baseline Bar */}
                        <div
                          className="absolute top-1 h-1.5 bg-[#94b0d1] rounded-xs"
                          style={{
                            left: `${item.ganttStartPct}%`,
                            width: `${item.ganttWidthPct}%`,
                          }}
                        />
                        {/* Actual Progress Bar */}
                        <div
                          className={`absolute bottom-1 h-2 rounded-xs ${
                            item.actualPct >= 100
                              ? 'bg-[#1f7a4c]'
                              : item.isCritical
                              ? 'bg-[#d97706]'
                              : 'bg-[#1d4d83]'
                          }`}
                          style={{
                            left: `${item.ganttStartPct}%`,
                            width: `${Math.max(
                              2,
                              (item.ganttWidthPct * item.actualPct) / 100
                            )}%`,
                          }}
                        />
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleLoadWbsForEdit(item)}
                        className="px-2.5 py-1 rounded bg-[#eef4fb] hover:bg-[#dceaf9] text-[#1d4d83] font-bold text-[11px] cursor-pointer"
                      >
                        {lang === 'en' ? 'Update' : 'Cập nhật'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
