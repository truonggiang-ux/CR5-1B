import React, { useState, useMemo, useEffect } from 'react';
import {
  PortalData,
  PortalViewId,
  getUnifiedRowsForView,
  filterAndSortRows,
  NormalizedStatus,
  UnifiedRow,
  CONFIG,
  CR5_DRIVE_CONTRACTOR_PACKAGES,
  CR5_MAIN_CONTRACTOR_SUBMITTAL_FOLDERS,
  getAllMainContractorDriveRows,
} from '../utils/cr5PortalData';
import {
  INITIAL_PTW_HSE_RECORDS,
  INITIAL_PROCUREMENT_ITEMS,
  INITIAL_DEFECT_NCR_ITEMS,
  INITIAL_IPC_CERTIFICATES,
  INITIAL_ITP_THREE_PARTY_RECORDS,
} from '../utils/cr5WbsAndZonesData';
import { type AppLanguage } from '../utils/projectAiAssistantLogic';
import {
  tr,
  rowTitle,
  rowDetail,
  rowType,
  rowOwner,
  rowDateLabel,
  rowSubmittalCategory,
  rowDriveSubfolder,
} from '../utils/cr5I18nZh';
import restoredPerspectiveImg from '../assets/images/cr5_1b_restored_clean.png';
import nightPerspectiveImg from '../assets/images/cr5_1b_official_perspective_1793433895802.jpg';

interface PortalRegisterViewProps {
  data: PortalData;
  view: PortalViewId;
  viewTitle: string;
  lang: AppLanguage;
  onPreviewRow?: (row: UnifiedRow) => void;
  onOpenAddRecord?: () => void;
  onQuickToggleStatus?: (
    view: PortalViewId,
    code: string,
    nextStatus: 'Da duyet' | 'Dang xem xet'
  ) => void;
}

const PAGE_SIZE = 25;

export const PortalRegisterView: React.FC<PortalRegisterViewProps> = ({
  data,
  view,
  viewTitle,
  lang,
  onPreviewRow,
  onOpenAddRecord,
  onQuickToggleStatus,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [ownerFilter, setOwnerFilter] = useState('all');
  const [driveSubfolderFilter, setDriveSubfolderFilter] = useState('all');
  const [driveScopeMode, setDriveScopeMode] = useState<
    'MODULE' | 'ALL_MAIN_CONTRACTOR'
  >('MODULE');
  const [selectedDrivePackage, setSelectedDrivePackage] =
    useState<string>('06_MAIN_CONTRACTOR');
  const [sortBy, setSortBy] = useState<'date' | 'oldest' | 'code'>('date');
  const [displayMode, setDisplayMode] = useState<'table' | 'cards'>('table');
  const [page, setPage] = useState(1);
  const [ptwRecords, setPtwRecords] = useState(INITIAL_PTW_HSE_RECORDS);
  const [procurementFilter, setProcurementFilter] = useState<'ALL' | 'ALERT'>(
    'ALL'
  );
  const [ncrList, setNcrList] = useState(INITIAL_DEFECT_NCR_ITEMS);
  const [itpFilter, setItpFilter] = useState<
    'ALL' | 'MIR' | 'WIR' | 'MEP_PCCC'
  >('ALL');

  useEffect(() => {
    setQuery('');
    setStatusFilter('all');
    setTypeFilter('all');
    setOwnerFilter('all');
    setDriveSubfolderFilter('all');
    setDriveScopeMode('MODULE');
    setSelectedDrivePackage('06_MAIN_CONTRACTOR');
    setSortBy('date');
    setPage(1);
  }, [view]);

  useEffect(() => {
    setTypeFilter('all');
    setOwnerFilter('all');
  }, [lang]);

  const moduleRows = useMemo(
    () => getUnifiedRowsForView(data, view),
    [data, view]
  );

  const allMainContractorRows = useMemo(
    () => getAllMainContractorDriveRows(data),
    [data]
  );

  const allRows = useMemo(
    () =>
      driveScopeMode === 'ALL_MAIN_CONTRACTOR'
        ? allMainContractorRows
        : moduleRows,
    [driveScopeMode, allMainContractorRows, moduleRows]
  );

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    allRows.forEach((r) => {
      set.add(rowType(r, lang));
    });
    return Array.from(set);
  }, [allRows, lang]);

  const availableOwners = useMemo(() => {
    const set = new Set<string>();
    allRows.forEach((r) => {
      const val = rowOwner(r, lang).trim();
      if (val) set.add(val);
    });
    return Array.from(set);
  }, [allRows, lang]);

  const driveSubfolderSummary = useMemo(() => {
    return CR5_MAIN_CONTRACTOR_SUBMITTAL_FOLDERS.map((folder) => {
      const matching = allRows.filter(
        (r) => r.driveSubfolderCode === folder.code
      );
      const approved = matching.filter((r) => r.status === 'approved').length;
      return {
        folder,
        total: matching.length,
        approved,
        review: matching.length - approved,
      };
    }).filter((item) =>
      driveScopeMode === 'ALL_MAIN_CONTRACTOR' ? true : item.total > 0
    );
  }, [allRows, driveScopeMode]);

  const filteredRows = useMemo(() => {
    const base = filterAndSortRows(allRows, {
      status: statusFilter,
      type: typeFilter === 'all' ? 'all' : typeFilter,
      query,
      sort: sortBy,
      driveSubfolderCode: driveSubfolderFilter,
    });
    if (ownerFilter === 'all') return base;
    return base.filter(
      (r) =>
        r.owner.toLowerCase() === ownerFilter.toLowerCase() ||
        r.ownerVi.toLowerCase() === ownerFilter.toLowerCase() ||
        rowOwner(r, lang).toLowerCase() === ownerFilter.toLowerCase()
    );
  }, [
    allRows,
    statusFilter,
    typeFilter,
    ownerFilter,
    driveSubfolderFilter,
    query,
    sortBy,
    lang,
  ]);

  const totalCount = filteredRows.length;
  const approvedInFiltered = useMemo(
    () => filteredRows.filter((r) => r.status === 'approved').length,
    [filteredRows]
  );
  const reviewInFiltered = totalCount - approvedInFiltered;

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const currentSlice = filteredRows.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const getStatusLabel = (status: NormalizedStatus): string => {
    if (status === 'approved' || status === 'unknown') {
      return tr(lang, 'Đã phê duyệt', 'Approved', '已批准');
    }
    return tr(lang, 'Đang xem xét', 'Under review', '审核中');
  };

  const statusColorClass: Record<NormalizedStatus, string> = {
    approved:
      'inline-block px-2.5 py-0.5 rounded bg-[#e3f6ec] text-[#155736] border border-[#b2e2c7] font-bold text-[11px]',
    review:
      'inline-block px-2.5 py-0.5 rounded bg-[#fef3c7] text-[#7a5200] border border-[#f3d678] font-bold text-[11px]',
    overdue:
      'inline-block px-2.5 py-0.5 rounded bg-[#fef3c7] text-[#7a5200] border border-[#f3d678] font-bold text-[11px]',
    unknown:
      'inline-block px-2.5 py-0.5 rounded bg-[#e3f6ec] text-[#155736] border border-[#b2e2c7] font-bold text-[11px]',
  };

  const getCategoryBadgeClass = (typeText: string) => {
    const t = typeText.toLowerCase();
    if (t.includes('shop') || t.includes('bản vẽ') || t.includes('图纸')) {
      return 'inline-block px-2 py-0.5 rounded bg-[#e7f0fa] text-[#163f6e] border border-[#bfd6f2] font-bold text-[11px]';
    }
    if (
      t.includes('vật') ||
      t.includes('mat') ||
      t.includes('mas') ||
      t.includes('材料')
    ) {
      return 'inline-block px-2 py-0.5 rounded bg-[#e3f6ec] text-[#155736] border border-[#b2e2c7] font-bold text-[11px]';
    }
    if (
      t.includes('biện pháp') ||
      t.includes('method') ||
      t.includes('施工方案')
    ) {
      return 'inline-block px-2 py-0.5 rounded bg-[#fef3c7] text-[#7a5200] border border-[#f3d678] font-bold text-[11px]';
    }
    if (t.includes('rfi') || t.includes('问询')) {
      return 'inline-block px-2 py-0.5 rounded bg-[#edeafc] text-[#4329ab] border border-[#cbc2f7] font-bold text-[11px]';
    }
    if (
      t.includes('vo') ||
      t.includes('thanh toán') ||
      t.includes('hợp đồng') ||
      t.includes('变更') ||
      t.includes('合同')
    ) {
      return 'inline-block px-2 py-0.5 rounded bg-[#fdece3] text-[#8a350b] border border-[#f5c7b0] font-bold text-[11px]';
    }
    return 'inline-block px-2 py-0.5 rounded bg-[#e0f5f7] text-[#095c63] border border-[#b3e4e8] font-bold text-[11px]';
  };

  const getOwnerBadgeClass = (ownerText: string) => {
    const u = ownerText.toUpperCase();
    if (u.includes('VICONS')) {
      return 'inline-block px-2 py-0.5 rounded bg-[#e6f4ea] text-[#185c37] border border-[#b7dfc4] font-bold text-[11px]';
    }
    if (u.includes('FQM')) {
      return 'inline-block px-2 py-0.5 rounded bg-[#edeafc] text-[#4329ab] border border-[#cbc2f7] font-bold text-[11px]';
    }
    if (
      u.includes('PHÚ MỸ HƯNG') ||
      u.includes('PHU MY HUNG') ||
      u.includes('富美兴')
    ) {
      return 'inline-block px-2 py-0.5 rounded bg-[#fef4d1] text-[#7a5200] border border-[#f2d675] font-bold text-[11px]';
    }
    return 'inline-block px-2 py-0.5 rounded bg-[#e8f1fb] text-[#1d4d83] border border-[#bfd5ef] font-bold text-[11px]';
  };

  const handleReset = () => {
    setQuery('');
    setStatusFilter('all');
    setTypeFilter('all');
    setOwnerFilter('all');
    setDriveSubfolderFilter('all');
    setSortBy('date');
    setPage(1);
  };

  const handleExportCurrentCsv = () => {
    const headers = [
      'Code',
      'Revision',
      'Title_VI',
      'Title_EN',
      'Drive_Contractor_Folder',
      'Submittal_Category',
      'Category',
      'Organization',
      'Status',
      'Date',
      'Source_URL',
    ];
    const escapeCell = (val: string) => {
      const s = String(val ?? '');
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csvRows = [
      headers,
      ...filteredRows.map((r) => [
        r.code,
        r.rev || '00',
        r.titleVi,
        r.title,
        rowDriveSubfolder(r, lang),
        rowSubmittalCategory(r, lang),
        rowType(r, lang),
        rowOwner(r, lang),
        getStatusLabel(r.status),
        r.date,
        r.url,
      ]),
    ];
    const csv =
      '\uFEFF' +
      csvRows.map((row) => row.map(escapeCell).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CR5-1B_${view}_register.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const approvalRatePct =
    totalCount > 0 ? ((approvedInFiltered * 100) / totalCount).toFixed(1) : '0.0';

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    allRows.forEach((r) => {
      const key = r.typeVi;
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries());
  }, [allRows]);

  return (
    <section
      id="register"
      aria-label={`${viewTitle} Register`}
      className="space-y-4"
    >
      {/* 4 Numbered Semantic KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <article className="bg-linear-to-b from-[#f2f7fd] to-white border border-[#cfe0f5] border-t-4 border-t-[#1d4d83] rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1d4d83]">
              {tr(lang, '01. Tổng số hồ sơ', '01. Total Records', '01. 档案总数')}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#dceaf9] text-[#163f6e] text-[10px] font-bold">
              {tr(lang, 'SỔ DỮ LIỆU', 'REGISTER', '数据台账')}
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#0f2c4d] my-1.5 tabular-nums">
            {totalCount}{' '}
            <span className="text-xs font-semibold text-[#4b5d73]">
              / {allRows.length}
            </span>
          </div>
          <div className="h-1.5 bg-[#e1ebf6] rounded-full overflow-hidden">
            <span
              className="block h-full bg-[#1d4d83] rounded-full"
              style={{
                width: `${allRows.length ? (totalCount * 100) / allRows.length : 100}%`,
              }}
            />
          </div>
        </article>

        <article
          onClick={() => {
            setStatusFilter(statusFilter === 'approved' ? 'all' : 'approved');
            setPage(1);
          }}
          className={`bg-linear-to-b from-[#f1faf5] to-white border border-[#c8ead7] border-t-4 border-t-[#1f7a4c] rounded-xl p-4 shadow-2xs cursor-pointer transition-shadow hover:shadow-md ${
            statusFilter === 'approved' ? 'ring-2 ring-[#1f7a4c]' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1f7a4c]">
              {tr(lang, '02. Đã phê duyệt', '02. Approved', '02. 已批准')}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#daf3e5] text-[#155736] text-[10px] font-bold tabular-nums">
              {approvalRatePct}%
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#12452b] my-1.5 tabular-nums">
            {approvedInFiltered}
          </div>
          <div className="h-1.5 bg-[#dff0e6] rounded-full overflow-hidden">
            <span
              className="block h-full bg-[#1f7a4c] rounded-full"
              style={{ width: `${approvalRatePct}%` }}
            />
          </div>
        </article>

        <article
          onClick={() => {
            setStatusFilter(statusFilter === 'review' ? 'all' : 'review');
            setPage(1);
          }}
          className={`bg-linear-to-b from-[#fffbf0] to-white border border-[#f5e1a4] border-t-4 border-t-[#d99b00] rounded-xl p-4 shadow-2xs cursor-pointer transition-shadow hover:shadow-md ${
            statusFilter === 'review' ? 'ring-2 ring-[#d99b00]' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#9e6f00]">
              {tr(lang, '03. Đang xem xét', '03. Under Review', '03. 审核中')}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#fef0c2] text-[#7a5200] text-[10px] font-bold tabular-nums">
              {totalCount > 0
                ? ((reviewInFiltered * 100) / totalCount).toFixed(1)
                : '0.0'}
              %
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#5c3f00] my-1.5 tabular-nums">
            {reviewInFiltered}
          </div>
          <div className="h-1.5 bg-[#f5ebd0] rounded-full overflow-hidden">
            <span
              className="block h-full bg-[#d99b00] rounded-full"
              style={{
                width: `${totalCount > 0 ? (reviewInFiltered * 100) / totalCount : 0}%`,
              }}
            />
          </div>
        </article>

        <article className="bg-linear-to-b from-[#f5f3fe] to-white border border-[#d9d2f9] border-t-4 border-t-[#5b3fd1] rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5b3fd1]">
              {tr(lang, '04. Đơn vị chủ trì', '04. Lead Units', '04. 主责单位')}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#e8e2fc] text-[#4329ab] text-[10px] font-bold">
              ISO 19650 CDE
            </span>
          </div>
          <div className="text-lg sm:text-xl font-extrabold text-[#2e1a7a] my-1.5">
            VICONS · FQM
          </div>
          <div className="h-1.5 bg-[#e6e1f7] rounded-full overflow-hidden">
            <span
              className="block h-full bg-[#5b3fd1] rounded-full"
              style={{ width: '100%' }}
            />
          </div>
        </article>
      </div>

      {/* 05. NHẬT KÝ NGÀY: PTW & HSE */}
      {view === 'daily' && (
        <div className="bg-white border border-[#dce4ee] rounded-xl p-4 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#14263d]">
              {tr(
                lang,
                '05.1 Giấy phép Thi công PTW & An toàn HSE',
                '05.1 Active Permit-to-Work (PTW) & HSE Control',
                '05.1 施工许可证 (PTW) 与 HSE 安全管控'
              )}
            </h3>
            <span className="px-2.5 py-1 rounded-lg bg-[#e6f4ea] text-[#155736] text-xs font-mono font-bold">
              ✓ 100% LTI-Free · {ptwRecords.length} PTW
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 text-xs">
            {ptwRecords.map((ptw, idx) => (
              <article
                key={ptw.id}
                className="p-3.5 rounded-xl border border-[#dce4ee] border-t-4 border-t-[#0d828c] bg-[#f6fcfd] flex flex-col justify-between gap-2"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between font-mono text-[11px] font-bold">
                    <span className="text-[#095c63]">{ptw.id}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setPtwRecords((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? {
                                  ...item,
                                  status:
                                    item.status === 'ACTIVE'
                                      ? 'CLOSED'
                                      : 'ACTIVE',
                                }
                              : item
                          )
                        )
                      }
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        ptw.status === 'ACTIVE'
                          ? 'bg-[#dcf4e6] text-[#155736]'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {ptw.status === 'ACTIVE'
                        ? tr(lang, '● Hiệu lực', '● Active', '● 生效中')
                        : tr(lang, '✓ Đã đóng', '✓ Closed', '✓ 已关闭')}
                    </button>
                  </div>
                  <div className="font-extrabold text-[#10253e]">
                    {tr(lang, ptw.permitTypeLabelVi, ptw.permitTypeLabelEn)}
                  </div>
                  <p className="text-[11px] text-[#3b526e] line-clamp-2">
                    {tr(lang, ptw.workDescriptionVi, ptw.workDescriptionEn)}
                  </p>
                </div>
                <div className="pt-1.5 border-t border-[#dce6f2] text-[11px] text-[#4b5d73] flex items-center justify-between">
                  <span>📍 {ptw.location}</span>
                  <span>
                    {ptw.workersCount} {tr(lang, 'người', 'staff', '人')}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* 06. KẾ HOẠCH MUA HÀNG */}
      {view === 'focus' && (
        <div className="bg-white border border-[#dce4ee] rounded-xl p-4 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#14263d]">
              {tr(
                lang,
                '06.1 Kế hoạch Mua hàng & Vật tư Long-Lead',
                '06.1 Procurement Schedule & Long-Lead Packages',
                '06.1 采购计划与长周期设备材料表'
              )}
            </h3>
            <div className="flex items-center gap-1.5 bg-[#f0f4f9] p-1 rounded-lg border border-[#d5e0ed]">
              <button
                type="button"
                onClick={() => setProcurementFilter('ALL')}
                className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                  procurementFilter === 'ALL'
                    ? 'bg-[#10253e] text-[#f1d575]'
                    : 'text-[#3b526e]'
                }`}
              >
                {tr(
                  lang,
                  `Tất cả (${INITIAL_PROCUREMENT_ITEMS.length})`,
                  `All (${INITIAL_PROCUREMENT_ITEMS.length})`,
                  `全部 (${INITIAL_PROCUREMENT_ITEMS.length})`
                )}
              </button>
              <button
                type="button"
                onClick={() => setProcurementFilter('ALERT')}
                className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                  procurementFilter === 'ALERT'
                    ? 'bg-[#b84a14] text-white'
                    : 'text-[#8a350b]'
                }`}
              >
                {tr(lang, '⚠️ Cảnh báo hạn', '⚠️ Tender Alerts', '⚠️ 招标/送样预警')}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#dce4ee] rounded-xl">
            <table className="w-full text-left border-collapse min-w-[780px] text-xs">
              <thead>
                <tr className="bg-[#10253e] text-white text-[11px] uppercase">
                  <th className="py-2 px-3 font-bold">
                    {tr(lang, 'Mã Gói', 'Code', '包号')}
                  </th>
                  <th className="py-2 px-3 font-bold">
                    {tr(lang, 'Hạng mục Vật tư / Thiết bị', 'Package / Item', '材料 / 设备名称')}
                  </th>
                  <th className="py-2 px-3 font-bold">
                    {tr(lang, 'Thương hiệu', 'Brand', '品牌')}
                  </th>
                  <th className="py-2 px-3 font-bold">
                    {tr(lang, 'Phụ trách', 'Owner', '负责单位')}
                  </th>
                  <th className="py-2 px-3 font-bold">
                    {tr(lang, 'Hạn trình mẫu', 'MAS Deadline', '送样期限')}
                  </th>
                  <th className="py-2 px-3 font-bold">
                    {tr(lang, 'Ngày cấp hàng', 'Delivery', '到场日期')}
                  </th>
                  <th className="py-2 px-3 font-bold">
                    {tr(lang, 'Trạng thái', 'Status', '状态')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6edf5]">
                {INITIAL_PROCUREMENT_ITEMS.filter((item) =>
                  procurementFilter === 'ALL'
                    ? true
                    : item.status !== 'APPROVED'
                ).map((item) => (
                  <tr key={item.id} className="hover:bg-[#f4f8fd]">
                    <td className="py-2 px-3 font-mono font-bold text-[#1d4d83]">
                      {item.packageCode}
                    </td>
                    <td className="py-2 px-3 font-bold text-[#14263d]">
                      {tr(lang, item.itemNameVi, item.itemNameEn)}
                    </td>
                    <td className="py-2 px-3 text-[#2c435e]">
                      {item.supplierBrand}
                    </td>
                    <td className="py-2 px-3 font-bold text-[#155736]">
                      {item.owner}
                    </td>
                    <td className="py-2 px-3 font-mono font-bold text-[#8a350b]">
                      {item.tenderOrMasDeadline}
                    </td>
                    <td className="py-2 px-3 font-mono text-[#14263d]">
                      {item.deliveryRequiredDate}
                    </td>
                    <td className="py-2 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          item.status === 'APPROVED'
                            ? 'bg-[#dcf4e6] text-[#155736]'
                            : 'bg-[#fef3c7] text-[#7a5200]'
                        }`}
                      >
                        {item.status === 'APPROVED'
                          ? tr(lang, '✓ Đã duyệt MAS', '✓ MAS Approved', '✓ 已批MAS')
                          : tr(lang, '⏳ Đang trình mẫu', '⏳ Pending Sample', '⏳ 待送样审批')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 07. RFI & NCR */}
      {view === 'issues' && (
        <div className="bg-white border border-[#dce4ee] rounded-xl p-4 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#14263d]">
              {tr(
                lang,
                '07.1 Kiểm soát Chất lượng QA/QC & Khắc phục Hiện trường',
                '07.1 Field QA/QC & Non-Conformance Control',
                '07.1 现场质量管控与整改闭环 (QA/QC)'
              )}
            </h3>
            <span className="px-2.5 py-1 rounded-lg bg-[#f3faf6] border border-[#b7dfc4] text-xs font-bold text-[#155736]">
              {tr(lang, '✓ 100% Đúng hạn', '✓ 100% On-Time', '✓ 100% 按期闭环')}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {ncrList.map((ncr, idx) => (
              <article
                key={ncr.id}
                className="p-3.5 rounded-xl border border-[#dce4ee] border-l-4 border-l-[#1d4d83] bg-[#f8fafd] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] font-bold">
                  <span className="text-[#1d4d83]">
                    {ncr.id} · {ncr.discipline}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setNcrList((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? {
                                ...item,
                                status:
                                  item.status === 'CLOSED'
                                    ? 'VERIFIED'
                                    : 'CLOSED',
                              }
                            : item
                        )
                      )
                    }
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      ncr.status === 'CLOSED'
                        ? 'bg-[#dcf4e6] text-[#155736]'
                        : 'bg-[#fef3c7] text-[#7a5200]'
                    }`}
                  >
                    {ncr.status === 'CLOSED'
                      ? tr(lang, '✓ Đã đóng', '✓ Closed', '✓ 已关闭')
                      : tr(lang, '● Đang kiểm tra', '● Verifying', '● 复检中')}
                  </button>
                </div>
                <div className="font-extrabold text-[#10253e]">
                  {tr(lang, ncr.titleVi, ncr.titleEn)}
                </div>
                <div className="pt-1 border-t border-[#e2ebf5] flex items-center justify-between text-[11px] text-[#5c708a]">
                  <span>📍 {ncr.location}</span>
                  <span>
                    {ncr.assignedTo} · <strong>{ncr.dueDate}</strong>
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* 08. HỒ SƠ ĐỆ TRÌNH CDE */}
      {view === 'submittals' && (
        <div className="bg-linear-to-r from-[#0b1d33] to-[#17365c] text-white rounded-xl px-4 py-3 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h3 className="text-xs sm:text-sm font-extrabold text-white">
            {tr(
              lang,
              '08.1 Kiểm soát SLA Phê duyệt Đệ trình CDE (230 Hồ sơ)',
              '08.1 CDE Submittal SLA Turnaround Filter (230 Records)',
              '08.1 CDE 报审 SLA 审批管控与关键路径筛选（230 份档案）'
            )}
          </h3>
          <button
            type="button"
            data-testid="sla-blocker-filter-btn"
            onClick={() => {
              setStatusFilter((prev) =>
                prev === 'review' ? 'all' : 'review'
              );
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
              statusFilter === 'review'
                ? 'bg-[#e8b900] text-[#0b1d33]'
                : 'bg-white/15 hover:bg-white/25 text-white border border-white/25'
            }`}
          >
            {statusFilter === 'review'
              ? tr(
                  lang,
                  '✓ Đang lọc 43 Hồ sơ Ưu tiên SLA (Xem tất cả)',
                  '✓ Filtering 43 Priority Submittals (Show all)',
                  '✓ 已筛选 43 份优先审批档案（点击查看全部）'
                )
              : tr(
                  lang,
                  '🔥 Lọc 43 Hồ sơ Ưu tiên SLA',
                  '🔥 Filter 43 SLA Priority Submittals',
                  '🔥 筛选 43 份 SLA 优先报审档案'
                )}
          </button>
        </div>
      )}

      {/* 09. THANH TOÁN HỢP ĐỒNG */}
      {view === 'payment' && (
        <div className="bg-white border border-[#dce4ee] rounded-xl p-4 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#14263d]">
              {tr(
                lang,
                '09.1 Theo dõi Tạm ứng, Bảo lãnh & Giải ngân IPC (VICONS)',
                '09.1 Interim Payment Certificates (IPC) & Bonds (VICONS)',
                '09.1 预付款、履约保函与期中支付证书 (IPC · VICONS)'
              )}
            </h3>
            <span className="px-2.5 py-1 rounded-lg bg-[#10253e] text-[#f1d575] text-xs font-mono font-bold">
              {tr(
                lang,
                'HĐ VICONS: 430,44 tỷ VNĐ',
                'VICONS Contract: 430.44B VND',
                'VICONS合同额：4,304.4 亿越南盾'
              )}
            </span>
          </div>

          <div className="overflow-x-auto border border-[#dce4ee] rounded-xl">
            <table className="w-full text-left border-collapse min-w-[780px] text-xs">
              <thead>
                <tr className="bg-[#10253e] text-white text-[11px] uppercase">
                  <th className="py-2 px-3 font-bold">
                    {tr(lang, 'Kỳ IPC', 'IPC Period', 'IPC 期次')}
                  </th>
                  <th className="py-2 px-3 font-bold">
                    {tr(lang, 'Nội dung Nghiệm thu & Giải ngân', 'Work Scope', '验收与支付内容')}
                  </th>
                  <th className="py-2 px-3 font-bold text-right">
                    {tr(lang, 'Giá trị Gộp', 'Gross Amount', '应付总额')}
                  </th>
                  <th className="py-2 px-3 font-bold text-right">
                    {tr(lang, 'Giữ lại 5%', 'Retention 5%', '5% 质保金')}
                  </th>
                  <th className="py-2 px-3 font-bold text-right">
                    {tr(lang, 'Thu hồi Tạm ứng', 'Advance Rec.', '扣回预付款')}
                  </th>
                  <th className="py-2 px-3 font-bold text-right">
                    {tr(lang, 'Thực nhận (Net)', 'Net Payable', '实付净额')}
                  </th>
                  <th className="py-2 px-3 font-bold">
                    {tr(lang, 'Trạng thái', 'Status', '状态')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6edf5]">
                {INITIAL_IPC_CERTIFICATES.map((ipc) => (
                  <tr key={ipc.id} className="hover:bg-[#f4f8fd]">
                    <td className="py-2 px-3 font-mono font-extrabold text-[#1d4d83]">
                      <div>{ipc.ipcNo}</div>
                      <div className="text-[10px] text-[#5c708a]">
                        {ipc.periodLabel}
                      </div>
                    </td>
                    <td className="py-2 px-3 text-[#14263d] font-semibold">
                      {tr(lang, ipc.workScopeVi, ipc.workScopeEn)}
                    </td>
                    <td className="py-2 px-3 font-mono text-right text-[#14263d]">
                      {ipc.grossAmountVnd}
                    </td>
                    <td className="py-2 px-3 font-mono text-right text-[#607086]">
                      {ipc.retentionDeductVnd}
                    </td>
                    <td className="py-2 px-3 font-mono text-right text-[#607086]">
                      {ipc.advanceRecoveryVnd}
                    </td>
                    <td className="py-2 px-3 font-mono font-extrabold text-right text-[#155736]">
                      {ipc.netPayableVnd}
                    </td>
                    <td className="py-2 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          ipc.status === 'PAID'
                            ? 'bg-[#dcf4e6] text-[#155736]'
                            : ipc.status === 'CERTIFIED_FQM'
                            ? 'bg-[#dceaf9] text-[#163f6e]'
                            : 'bg-[#fef3c7] text-[#7a5200]'
                        }`}
                      >
                        {ipc.status === 'PAID'
                          ? tr(lang, '✓ Đã giải ngân', '✓ Paid', '✓ 已支付')
                          : ipc.status === 'CERTIFIED_FQM'
                          ? tr(lang, '✓ FQM đã ký', '✓ FQM Certified', '✓ FQM已签认')
                          : tr(lang, '⏳ Đang thẩm tra', '⏳ Under Review', '⏳ 审核中')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 10. HÌNH ẢNH & NGHIỆM THU */}
      {view === 'monitoring' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#dce4ee] rounded-xl p-4 shadow-2xs space-y-3">
            <h3 className="text-sm font-extrabold text-[#14263d]">
              {tr(
                lang,
                '10.1 Hình ảnh Hiện trường & Kết quả Thí nghiệm LAS-XD',
                '10.1 Site Progress Photos & LAS-XD Lab Certificates',
                '10.1 现场施工照片与 LAS-XD 实验室检测报告'
              )}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
              {[
                {
                  img: restoredPerspectiveImg,
                  tag: 'LAS-XD · 8F–9F',
                  title: tr(
                    lang,
                    'Nghiệm thu Cốt thép 8F–9F & Nén mẫu Bê tông M450 R28 (Đạt 108%)',
                    '8F–9F Rebar Inspection & M450 Concrete R28 Compression Test (108%)',
                    '8F–9F 钢筋验收与 M450 混凝土 R28 抗压试验（达标 108%）'
                  ),
                  date: '15/10/2026 · Zone 01 & Zone 02',
                },
                {
                  img: nightPerspectiveImg,
                  tag: 'LAS-XD · 5F–6F',
                  title: tr(
                    lang,
                    'Nghiệm thu Tường gạch AAC Tầng 5F (85%) & Ngâm nước Chống thấm 6F',
                    '5F AAC Masonry Inspection (85%) & 6F 72h Waterproofing Ponding Test',
                    '5F AAC 砌块墙验收 (85%) 与 6F 72小时蓄水防水试验'
                  ),
                  date: '15/10/2026 · Zone 05 – Zone 08',
                },
                {
                  img: restoredPerspectiveImg,
                  tag: 'LAS-XD · GF & B1',
                  title: tr(
                    lang,
                    'Kiểm tra Vữa chống cháy Pumice Tầng GF & Quan trắc Lún Thịnh Phát',
                    'GF Pumice Fireproofing Thickness & Thinh Phat Settlement Monitoring',
                    '首层 GF 防火砂浆厚度检测与盛发沉降监测'
                  ),
                  date: '15/10/2026 · Zone 10 (GF & BF1)',
                },
              ].map((ph) => (
                <article
                  key={ph.tag}
                  className="rounded-xl overflow-hidden border border-[#dce4ee] bg-[#f8fafd]"
                >
                  <img
                    src={ph.img}
                    alt={ph.title}
                    className="w-full h-32 object-cover"
                  />
                  <div className="p-3 space-y-1">
                    <div className="text-[10px] font-mono font-bold text-[#1d4d83]">
                      {ph.tag}
                    </div>
                    <div className="font-bold text-[#14263d]">{ph.title}</div>
                    <div className="text-[11px] text-[#5c708a]">{ph.date}</div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* 3-Party ITP Inspection Register */}
          <div className="bg-white border border-[#dce4ee] rounded-xl p-4 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#14263d]">
                {tr(
                  lang,
                  '10.2 Biên bản Nghiệm thu 3 Bên ITP (VICONS · FQM · PMH)',
                  '10.2 Three-Party ITP Inspection Register (VICONS · FQM · PMH)',
                  '10.2 三方质量验收台账 ITP (VICONS · FQM · 富美兴)'
                )}
              </h3>
              <div className="flex items-center gap-1 bg-[#f0f4f9] p-1 rounded-lg border border-[#d5e0ed]">
                {(['ALL', 'MIR', 'WIR', 'MEP_PCCC'] as const).map((tp) => (
                  <button
                    key={tp}
                    type="button"
                    onClick={() => setItpFilter(tp)}
                    className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                      itpFilter === tp
                        ? 'bg-[#10253e] text-[#f1d575]'
                        : 'text-[#3b526e]'
                    }`}
                  >
                    {tp === 'ALL' ? tr(lang, 'Tất cả ITP', 'All ITP', '全部 ITP') : tp}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto border border-[#dce4ee] rounded-xl">
              <table className="w-full text-left border-collapse min-w-[780px] text-xs">
                <thead>
                  <tr className="bg-[#10253e] text-white text-[11px] uppercase">
                    <th className="py-2 px-3 font-bold">
                      {tr(lang, 'Mã ITP', 'ITP Code', 'ITP 编号')}
                    </th>
                    <th className="py-2 px-3 font-bold">
                      {tr(lang, 'Nội dung Nghiệm thu 3 Bên', 'Inspection Title', '三方验收内容')}
                    </th>
                    <th className="py-2 px-3 font-bold">VICONS</th>
                    <th className="py-2 px-3 font-bold">TVGS FQM</th>
                    <th className="py-2 px-3 font-bold">
                      {tr(lang, 'CĐT PMH', 'PMH Owner', '业主富美兴')}
                    </th>
                    <th className="py-2 px-3 font-bold">
                      {tr(lang, 'Kết quả', 'Result', '验收结果')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e6edf5]">
                  {INITIAL_ITP_THREE_PARTY_RECORDS.filter((r) =>
                    itpFilter === 'ALL' ? true : r.itpType === itpFilter
                  ).map((itp) => (
                    <tr key={itp.id} className="hover:bg-[#f4f8fd]">
                      <td className="py-2 px-3 font-mono font-bold text-[#1d4d83]">
                        [{itp.itpType}] {itp.code}
                      </td>
                      <td className="py-2 px-3">
                        <div className="font-bold text-[#14263d]">
                          {tr(lang, itp.titleVi, itp.titleEn)}
                        </div>
                        <div className="text-[11px] text-[#5c708a]">
                          📍 {itp.floorZone} · {itp.inspectionDate}
                        </div>
                      </td>
                      <td className="py-2 px-3 font-semibold text-[#155736]">
                        {itp.viconsSign}
                      </td>
                      <td className="py-2 px-3 font-semibold text-[#4329ab]">
                        {itp.fqmSign}
                      </td>
                      <td className="py-2 px-3 font-semibold text-[#7a5200]">
                        {itp.pmhSign}
                      </td>
                      <td className="py-2 px-3 text-[11px] text-[#2c435e]">
                        <div className="font-bold text-[#155736]">
                          {itp.result === 'PASSED_3_PARTY'
                            ? tr(lang, '✓ Đạt 3 Bên', '✓ Passed', '✓ 三方验收合格')
                            : tr(lang, '⏳ Đang nghiệm thu', '⏳ Scheduled', '⏳ 待现场验收')}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          STREAMLINED GOOGLE DRIVE CONTRACTOR FOLDER EXPLORER (CONCISE & TRILINGUAL)
          ===================================================================== */}
      <div
        data-testid="drive-contractor-folder-explorer"
        className="bg-white border border-[#cfe0f5] rounded-xl p-4 shadow-2xs space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#e4edf7]">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-extrabold text-[#10253e]">
              {tr(
                lang,
                '📁 Thư mục Google Drive Nhà thầu (06. VICONS)',
                '📁 Contractor Google Drive Folders (06. VICONS)',
                '📁 承包商 Google Drive 文件夹分类 (06. VICONS)'
              )}
            </h3>
            {driveSubfolderFilter !== 'all' && (
              <button
                type="button"
                onClick={() => {
                  setDriveSubfolderFilter('all');
                  setPage(1);
                }}
                className="text-xs font-bold text-[#1d4d83] hover:underline cursor-pointer"
              >
                {tr(lang, '✕ Bỏ lọc', '✕ Clear filter', '✕ 清除筛选')}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Phạm vi hiển thị thư mục Drive"
              className="flex items-center gap-1 p-1 bg-[#f0f4f9] border border-[#cbd9ea] rounded-lg"
            >
              <button
                type="button"
                data-testid="drive-scope-module-btn"
                onClick={() => {
                  setDriveScopeMode('MODULE');
                  setDriveSubfolderFilter('all');
                  setTypeFilter('all');
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                  driveScopeMode === 'MODULE'
                    ? 'bg-[#10253e] text-[#f1d575] shadow-2xs'
                    : 'text-[#3b526e] hover:text-[#10253e]'
                }`}
              >
                {tr(
                  lang,
                  `📂 Mục hiện tại (${moduleRows.length})`,
                  `📂 Current Module (${moduleRows.length})`,
                  `📂 当前模块 (${moduleRows.length})`
                )}
              </button>
              <button
                type="button"
                data-testid="drive-scope-all-contractor-btn"
                onClick={() => {
                  setDriveScopeMode('ALL_MAIN_CONTRACTOR');
                  setSelectedDrivePackage('06_MAIN_CONTRACTOR');
                  setDriveSubfolderFilter('all');
                  setTypeFilter('all');
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                  driveScopeMode === 'ALL_MAIN_CONTRACTOR'
                    ? 'bg-[#1f7a4c] text-white shadow-2xs'
                    : 'text-[#185c37] hover:bg-[#e3f6ec]'
                }`}
              >
                {tr(
                  lang,
                  `📁 Toàn bộ 06. VICONS (${allMainContractorRows.length})`,
                  `📁 Full 06. VICONS (${allMainContractorRows.length})`,
                  `📁 全部 06. VICONS (${allMainContractorRows.length})`
                )}
              </button>
            </div>

            <a
              href={CONFIG.MAIN_CONSTRUCTION_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded-lg bg-[#eef4fb] hover:bg-[#1d4d83] text-[#1d4d83] hover:text-white border border-[#bfd5ef] text-xs font-bold transition-colors whitespace-nowrap"
            >
              {tr(lang, 'Mở Drive ↗', 'Open Drive ↗', '打开 Drive ↗')}
            </a>
          </div>
        </div>

        {/* 4 Thư mục Gói thầu trên Google Drive */}
        <div className="flex flex-wrap items-center gap-1.5">
          {CR5_DRIVE_CONTRACTOR_PACKAGES.map((pkg) => {
            const isSelected = selectedDrivePackage === pkg.packageCode;
            return (
              <button
                key={pkg.packageCode}
                type="button"
                onClick={() => {
                  setSelectedDrivePackage(pkg.packageCode);
                  if (pkg.packageCode === '01_PMH_EMPLOYER') {
                    setOwnerFilter(
                      ownerFilter === 'Phú Mỹ Hưng' ? 'all' : 'Phú Mỹ Hưng'
                    );
                  } else if (pkg.packageCode === '04_FQM_CONSULTANT') {
                    setOwnerFilter(
                      ownerFilter === 'Tư vấn FQM' ? 'all' : 'Tư vấn FQM'
                    );
                  } else {
                    setOwnerFilter('all');
                  }
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                  isSelected
                    ? 'bg-[#10253e] text-[#e8b900] border-[#10253e]'
                    : 'bg-[#f6f9fc] text-[#1f3652] border-[#d6e2f0] hover:bg-[#e8f1fb]'
                }`}
              >
                <span>📁</span>
                <span>{tr(lang, pkg.titleVi, pkg.titleEn)}</span>
              </button>
            );
          })}
        </div>

        {/* Các Thư mục con trong "06. Nhà thầu chính (VICONS)" */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          <button
            type="button"
            data-testid="drive-subfolder-all"
            onClick={() => {
              setDriveSubfolderFilter('all');
              setTypeFilter('all');
              setPage(1);
            }}
            className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1 ${
              driveSubfolderFilter === 'all'
                ? 'bg-[#10253e] text-white border-[#10253e] shadow-xs'
                : 'bg-[#f8fafd] hover:bg-[#eef4fb] text-[#14263d] border-[#d6e2f0]'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span
                className={`text-[10px] font-mono font-extrabold px-1.5 py-0.5 rounded ${
                  driveSubfolderFilter === 'all'
                    ? 'bg-[#e8b900] text-[#10253e]'
                    : 'bg-[#dceaf9] text-[#163f6e]'
                }`}
              >
                📁 06. ALL
              </span>
              <span className="text-xs font-mono font-extrabold tabular-nums">
                {allRows.length}
              </span>
            </div>
            <div className="text-xs font-extrabold leading-snug truncate">
              {tr(lang, '00. Tất cả Đệ trình', '00. All Submittals', '00. 全部报审档案')}
            </div>
          </button>

          {driveSubfolderSummary.map(({ folder, total, approved, review }) => {
            const isSelected = driveSubfolderFilter === folder.code;
            return (
              <button
                key={folder.code}
                type="button"
                data-testid={`drive-subfolder-${folder.code}`}
                onClick={() => {
                  setDriveSubfolderFilter(isSelected ? 'all' : folder.code);
                  setTypeFilter('all');
                  setPage(1);
                }}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1 ${
                  isSelected
                    ? 'bg-[#10253e] text-white border-[#10253e] ring-2 ring-[#e8b900] shadow-xs'
                    : 'bg-[#f8fafd] hover:bg-[#eef4fb] text-[#14263d] border-[#d6e2f0]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-[10px] font-mono font-extrabold px-1.5 py-0.5 rounded ${
                      isSelected
                        ? 'bg-[#e8b900] text-[#10253e]'
                        : 'bg-[#e3f6ec] text-[#155736]'
                    }`}
                  >
                    📁 {folder.folderNo}
                  </span>
                  <span className="text-xs font-mono font-extrabold tabular-nums">
                    {total}
                  </span>
                </div>
                <div className="text-xs font-extrabold leading-snug truncate">
                  {tr(lang, folder.shortVi, folder.shortEn)}
                </div>
                <div
                  className={`flex items-center justify-between text-[10px] font-mono ${
                    isSelected ? 'text-[#f1d575]' : 'text-[#4b5d73]'
                  }`}
                >
                  <span>✓ {approved}</span>
                  <span>⏳ {review}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Register Card */}
      <div className="bg-white border border-[#dce4ee] rounded-xl p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h3 className="text-[15px] font-bold text-[#14263d]">
              {driveScopeMode === 'ALL_MAIN_CONTRACTOR'
                ? tr(
                    lang,
                    '📁 06. Nhà thầu chính (VICONS) — Tổng hợp Hồ sơ Đệ trình',
                    '📁 06. Main Contractor (VICONS) — Master Submittal Register',
                    '📁 06. 施工总承包商 (VICONS) — 全部报审档案汇总表'
                  )
                : viewTitle}
            </h3>
            {/* Quick-Filter Category Chips */}
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('all');
                  setStatusFilter('all');
                  setOwnerFilter('all');
                  setDriveSubfolderFilter('all');
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                  typeFilter === 'all' &&
                  statusFilter === 'all' &&
                  ownerFilter === 'all' &&
                  driveSubfolderFilter === 'all'
                    ? 'bg-[#10253e] text-[#e8b900]'
                    : 'bg-[#eef4fb] text-[#163f6e] hover:bg-[#dceaf9]'
                }`}
              >
                {tr(
                  lang,
                  `00. Tất cả (${allRows.length})`,
                  `00. All (${allRows.length})`,
                  `00. 全部 (${allRows.length})`
                )}
              </button>
              {categoryCounts.map(([catViName, count], idx) => {
                const isSelected = typeFilter === catViName;
                const sampleRow = allRows.find((r) => r.typeVi === catViName);
                const localizedCat = sampleRow
                  ? rowType(sampleRow, lang)
                  : catViName;
                return (
                  <button
                    key={catViName}
                    type="button"
                    onClick={() => {
                      setTypeFilter(isSelected ? 'all' : catViName);
                      setPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#e8b900] text-[#0b1d33] shadow-2xs'
                        : 'bg-[#f4f7fb] text-[#2c3e55] border border-[#dce4ee] hover:bg-[#e7f0fa]'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}. {localizedCat} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="View layout mode"
              className="flex items-center gap-1 p-1 bg-[#f3f6fa] border border-[#dce4ee] rounded-lg"
            >
              <button
                type="button"
                onClick={() => setDisplayMode('table')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  displayMode === 'table'
                    ? 'bg-white text-[#14263d] shadow-2xs'
                    : 'text-[#607086] hover:text-[#14263d]'
                }`}
              >
                {tr(lang, 'Bảng', 'Table', '表格')}
              </button>
              <button
                type="button"
                onClick={() => setDisplayMode('cards')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  displayMode === 'cards'
                    ? 'bg-white text-[#14263d] shadow-2xs'
                    : 'text-[#607086] hover:text-[#14263d]'
                }`}
              >
                {tr(lang, 'Thẻ', 'Cards', '卡片')}
              </button>
            </div>

            {onOpenAddRecord && (
              <button
                type="button"
                onClick={onOpenAddRecord}
                className="px-3 py-1.5 text-xs font-bold bg-[#e8b900] hover:bg-[#d8ac00] text-[#10253e] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {tr(lang, '+ Thêm mới', '+ Add Record', '+ 新增档案')}
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCurrentCsv}
              className="px-3 py-1.5 text-xs font-semibold border border-[#cbd6e3] rounded-lg bg-white hover:bg-[#f4f7fb] text-[#14263d] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {tr(lang, 'Xuất CSV ↓', 'Export CSV ↓', '导出 CSV ↓')}
            </button>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="flex flex-wrap items-center gap-2 my-3">
          <input
            id="search"
            type="search"
            aria-label="Search register"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={tr(
              lang,
              'Tìm theo mã hồ sơ, tiêu đề, thư mục Drive...',
              'Search code, title, Drive folder...',
              '搜索档案编号、标题、Drive文件夹或负责单位...'
            )}
            className="flex-1 min-w-[200px] px-3 py-2 text-xs border border-[#cbd6e3] rounded-lg bg-white text-[#14263d] focus:outline-none focus:ring-2 focus:ring-[#10253e]"
          />

          <select
            id="drive-subfolder"
            aria-label="Filter Drive Contractor Subfolder"
            value={driveSubfolderFilter}
            onChange={(e) => {
              setDriveSubfolderFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-2 text-xs font-semibold border border-[#cbd6e3] rounded-lg bg-[#f4f8fd] text-[#10253e]"
          >
            <option value="all">
              {tr(
                lang,
                '📁 Tất cả Thư mục (06. VICONS)',
                '📁 All Drive Subfolders',
                '📁 全部 Drive 子文件夹'
              )}
            </option>
            {CR5_MAIN_CONTRACTOR_SUBMITTAL_FOLDERS.map((f) => (
              <option key={f.code} value={f.code}>
                📁 {tr(lang, f.shortVi, f.shortEn)}
              </option>
            ))}
          </select>

          <select
            id="status"
            aria-label="Filter status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-2 text-xs border border-[#cbd6e3] rounded-lg bg-white text-[#14263d]"
          >
            <option value="all">
              {tr(lang, 'Tất cả trạng thái', 'All statuses', '全部状态')}
            </option>
            <option value="approved">
              {tr(lang, 'Đã phê duyệt', 'Approved', '已批准')}
            </option>
            <option value="review">
              {tr(lang, 'Đang xem xét', 'Under review', '审核中')}
            </option>
          </select>

          <select
            id="type"
            aria-label="Filter category"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-2 text-xs border border-[#cbd6e3] rounded-lg bg-white text-[#14263d]"
          >
            <option value="all">
              {tr(lang, 'Tất cả phân loại', 'All categories', '全部分类')}
            </option>
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            id="owner"
            aria-label="Filter organization"
            value={ownerFilter}
            onChange={(e) => {
              setOwnerFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-2 text-xs border border-[#cbd6e3] rounded-lg bg-white text-[#14263d]"
          >
            <option value="all">
              {tr(lang, 'Tất cả đơn vị', 'All organizations', '全部单位')}
            </option>
            {availableOwners.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>

          <select
            id="sort"
            aria-label="Sort records"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'date' | 'oldest' | 'code')
            }
            className="px-2.5 py-2 text-xs border border-[#cbd6e3] rounded-lg bg-white text-[#14263d]"
          >
            <option value="date">
              {tr(lang, 'Mới nhất trước', 'Newest first', '最新日期优先')}
            </option>
            <option value="oldest">
              {tr(lang, 'Cũ nhất trước', 'Oldest first', '最早日期优先')}
            </option>
            <option value="code">
              {tr(lang, 'Theo mã hồ sơ', 'By code', '按档案编号')}
            </option>
          </select>

          <button
            id="reset"
            type="button"
            onClick={handleReset}
            className="px-3 py-2 text-xs font-semibold border border-[#cbd6e3] rounded-lg bg-white hover:bg-[#f4f7fb] text-[#14263d] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {tr(lang, 'Đặt lại', 'Reset', '重置')}
          </button>
        </div>

        {/* Document Register View: Table or Cards */}
        {displayMode === 'table' ? (
          <div
            className="overflow-x-auto border border-[#dce4ee] rounded-lg"
            tabIndex={0}
            aria-label="Scrollable document register"
          >
            <table className="w-full border-collapse text-xs min-w-[960px]">
              <thead>
                <tr className="bg-[#10253e] text-white text-[10px] font-bold uppercase tracking-wider border-b border-[#1c3554]">
                  <th className="py-3 px-3 text-center w-[52px]">
                    {tr(lang, 'STT', 'No.', '序号')}
                  </th>
                  <th className="py-3 px-3 text-left w-[145px]">
                    {tr(lang, 'Mã hồ sơ / Rev', 'Code / Rev', '档案编号 / 版本')}
                  </th>
                  <th className="py-3 px-3 text-left min-w-[270px]">
                    {tr(
                      lang,
                      'Tiêu đề & Nội dung',
                      'Document / Details',
                      '档案标题与详情'
                    )}
                  </th>
                  <th className="py-3 px-3 text-left min-w-[210px]">
                    {tr(
                      lang,
                      'Thư mục Drive / Phân loại',
                      'Drive Folder & Category',
                      'Drive 文件夹 / 报审分类'
                    )}
                  </th>
                  <th className="py-3 px-3 text-left">
                    {tr(lang, 'Đơn vị', 'Organization', '负责单位')}
                  </th>
                  <th className="py-3 px-3 text-left">
                    {tr(lang, 'Trạng thái', 'Status', '状态')}
                  </th>
                  <th className="py-3 px-3 text-left">
                    {tr(lang, 'Ngày mốc', 'Date', '日期')}
                  </th>
                  <th className="py-3 px-3 text-left">
                    {tr(lang, 'Thao tác', 'Actions', '操作')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8edf4]">
                {currentSlice.length > 0 ? (
                  currentSlice.map((row, idx) => {
                    const globalIdx = (safePage - 1) * PAGE_SIZE + idx + 1;
                    const isApproved = row.status === 'approved';
                    const submittalLabel = rowSubmittalCategory(row, lang);
                    const driveFolderLabel = rowDriveSubfolder(row, lang);
                    const ownerLabel = rowOwner(row, lang);
                    return (
                      <tr
                        key={`${row.code}-${idx}`}
                        className="hover:bg-[#f4f8fd] transition-colors"
                      >
                        <td className="py-3 px-3 align-top text-center font-mono tabular-nums">
                          <span className="inline-block px-1.5 py-0.5 rounded bg-[#10253e] text-[#e8b900] text-[10px] font-extrabold">
                            {String(globalIdx).padStart(2, '0')}
                          </span>
                        </td>
                        <td className="py-3 px-3 align-top font-mono tabular-nums">
                          <strong className="px-2 py-0.5 rounded bg-[#eef4fb] text-[#163f6e] border border-[#c9dcf4] inline-block">
                            {row.code}
                          </strong>
                          {row.rev && (
                            <div className="text-[11px] text-[#607086] mt-0.5">
                              Rev {row.rev}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 align-top">
                          <strong className="text-[#14263d] block leading-snug">
                            {rowTitle(row, lang)}
                          </strong>
                          <details className="mt-1 text-[11px] text-[#607086]">
                            <summary className="cursor-pointer hover:text-[#14263d] font-medium">
                              {tr(lang, 'Chi tiết', 'Details', '查看详情')}
                            </summary>
                            <div className="mt-1 p-2 bg-[#f4f7fb] rounded-md space-y-1 text-[#14263d] border border-[#dce4ee]">
                              <p>{rowDetail(row, lang)}</p>
                              <p className="text-[10px] font-mono text-[#1d4d83]">
                                📁 {driveFolderLabel}
                              </p>
                            </div>
                          </details>
                        </td>
                        <td className="py-3 px-3 align-top space-y-1">
                          <div>
                            <span
                              className={getCategoryBadgeClass(submittalLabel)}
                            >
                              {submittalLabel}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-[#3b526e] leading-tight">
                            📁 {driveFolderLabel}
                          </div>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <span className={getOwnerBadgeClass(ownerLabel)}>
                            {ownerLabel}
                          </span>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <span className={statusColorClass[row.status]}>
                            {getStatusLabel(row.status)}
                          </span>
                          {onQuickToggleStatus && (
                            <button
                              type="button"
                              onClick={() =>
                                onQuickToggleStatus(
                                  row.sourceModule || view,
                                  row.code,
                                  isApproved ? 'Dang xem xet' : 'Da duyet'
                                )
                              }
                              className="block mt-1 text-[10px] font-bold text-[#1d4d83] hover:underline cursor-pointer"
                            >
                              {isApproved
                                ? tr(
                                    lang,
                                    '↺ Chuyển Xem xét',
                                    '↺ Set Review',
                                    '↺ 转为审核中'
                                  )
                                : tr(
                                    lang,
                                    '✓ Duyệt nhanh',
                                    '✓ Quick Approve',
                                    '✓ 快速批准'
                                  )}
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-3 align-top tabular-nums">
                          <span className="text-[11px] text-[#607086] block">
                            {rowDateLabel(row, lang)}
                          </span>
                          <span className="font-mono font-bold text-[#14263d]">
                            {row.date || '—'}
                          </span>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <div className="flex flex-col items-start gap-1">
                            {row.url ? (
                              <a
                                href={row.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2 py-0.5 rounded bg-[#eef4fb] border border-[#c9dcf4] font-bold text-[#1d4d83] hover:bg-[#1d4d83] hover:text-white transition-colors whitespace-nowrap"
                              >
                                {tr(lang, 'Mở file ↗', 'Open ↗', '打开文件 ↗')}
                              </a>
                            ) : (
                              <span className="text-[#607086]">—</span>
                            )}
                            {onPreviewRow && (
                              <button
                                type="button"
                                onClick={() => onPreviewRow(row)}
                                className="text-[11px] font-bold text-[#4b5d73] hover:text-[#14263d] underline cursor-pointer"
                              >
                                {tr(lang, 'Xem / Duyệt', 'Preview', '预览 / 审批')}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-[#607086]">
                      {tr(
                        lang,
                        'Không tìm thấy hồ sơ nào khớp bộ lọc.',
                        'No records match these filters.',
                        '未找到符合筛选条件的档案。'
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {currentSlice.length > 0 ? (
              currentSlice.map((row, idx) => {
                const globalIdx = (safePage - 1) * PAGE_SIZE + idx + 1;
                const submittalLabel = rowSubmittalCategory(row, lang);
                const driveFolderLabel = rowDriveSubfolder(row, lang);
                const ownerLabel = rowOwner(row, lang);
                const isApproved = row.status === 'approved';
                return (
                  <article
                    key={`${row.code}-${idx}`}
                    className={`p-4 rounded-xl border border-[#dce4ee] border-l-4 ${
                      isApproved
                        ? 'border-l-[#1f7a4c] bg-[#f8fcfa]'
                        : 'border-l-[#d99b00] bg-[#fffdf7]'
                    } flex flex-col justify-between gap-2.5`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-[#10253e] text-[#e8b900] text-[10px] font-extrabold">
                            #{String(globalIdx).padStart(2, '0')}
                          </span>
                          <strong className="px-2 py-0.5 rounded bg-white border border-[#dce4ee] text-[#14263d]">
                            {row.code}
                          </strong>
                        </div>
                        <span className={statusColorClass[row.status]}>
                          {getStatusLabel(row.status)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={getCategoryBadgeClass(submittalLabel)}>
                          {submittalLabel}
                        </span>
                        <span className={getOwnerBadgeClass(ownerLabel)}>
                          {ownerLabel}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-[#1d4d83] bg-[#eef4fb] px-2 py-1 rounded border border-[#c9dcf4]">
                        📁 {driveFolderLabel}
                      </div>
                      <h4 className="text-xs font-extrabold text-[#14263d] leading-snug">
                        {rowTitle(row, lang)}
                      </h4>
                      <p className="text-[11px] text-[#3b526e] line-clamp-2">
                        {rowDetail(row, lang)}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-[#dce4ee] flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono font-bold text-[#4b5d73] tabular-nums">
                        {row.date || '—'}
                      </span>
                      <div className="flex items-center gap-2.5 shrink-0">
                        {onPreviewRow && (
                          <button
                            type="button"
                            onClick={() => onPreviewRow(row)}
                            className="font-bold text-[#14263d] hover:underline cursor-pointer"
                          >
                            {tr(lang, 'Xem', 'Preview', '预览')}
                          </button>
                        )}
                        {row.url && (
                          <a
                            href={row.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-0.5 rounded bg-[#eef4fb] font-bold text-[#1d4d83] hover:bg-[#1d4d83] hover:text-white transition-colors"
                          >
                            ↗
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="col-span-full py-10 text-center text-xs text-[#607086]">
                {tr(
                  lang,
                  'Không tìm thấy hồ sơ nào khớp bộ lọc.',
                  'No records match these filters.',
                  '未找到符合筛选条件的档案。'
                )}
              </div>
            )}
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-4 mt-4 pt-2">
          <span className="text-xs text-[#607086] tabular-nums">
            {tr(
              lang,
              `Trang ${safePage} / ${totalPages} · ${
                totalCount ? (safePage - 1) * PAGE_SIZE + 1 : 0
              }–${Math.min(safePage * PAGE_SIZE, totalCount)} / ${totalCount} hồ sơ`,
              `Page ${safePage} of ${totalPages} · ${
                totalCount ? (safePage - 1) * PAGE_SIZE + 1 : 0
              }–${Math.min(safePage * PAGE_SIZE, totalCount)} of ${totalCount}`,
              `第 ${safePage} / ${totalPages} 页 · 显示 ${
                totalCount ? (safePage - 1) * PAGE_SIZE + 1 : 0
              }–${Math.min(safePage * PAGE_SIZE, totalCount)} / 共 ${totalCount} 份档案`
            )}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 text-xs font-semibold border border-[#cbd6e3] rounded-lg bg-white hover:bg-[#f4f7fb] disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {tr(lang, '← Trước', '← Previous', '← 上一页')}
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 text-xs font-semibold border border-[#cbd6e3] rounded-lg bg-white hover:bg-[#f4f7fb] disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {tr(lang, 'Tiếp →', 'Next →', '下一页 →')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
