import React, { useState } from 'react';
import {
  PortalData,
  PortalViewId,
  DAILY_SELF_LEARNING_SLOTS,
  SELF_LEARNING_30DAY_ROADMAP,
  PM_IMPROVEMENT_PROPOSALS,
  PMImprovementProposal,
  DailyLearningLogEntry,
} from '../utils/cr5PortalData';

interface PortalSelfLearningViewProps {
  data: PortalData;
  lang: 'en' | 'vi';
  learningLogs: DailyLearningLogEntry[];
  autoDailyEnabled: boolean;
  onToggleAutoDaily: () => void;
  onRunLearningCycle: () => void;
  onApplyProposal: (proposal: PMImprovementProposal) => void;
  onSwitchView: (view: PortalViewId) => void;
  onQuickApproveSubmittal?: (code: string) => void;
  onUpdateZoneProgress?: (index: number, actual: number) => void;
  onOpenCodeModal?: () => void;
}

export const PortalSelfLearningView: React.FC<PortalSelfLearningViewProps> = ({
  data,
  lang,
  learningLogs,
  autoDailyEnabled,
  onToggleAutoDaily,
  onRunLearningCycle,
  onApplyProposal,
  onSwitchView,
  onQuickApproveSubmittal,
  onUpdateZoneProgress,
  onOpenCodeModal,
}) => {
  const [selectedPhaseId, setSelectedPhaseId] = useState<string>('ALL');

  const latestLog = learningLogs[0];
  const approvalNumeric = parseFloat(String(data.stats.approvalRate)) || 81.3;
  const zoneAvgNumeric = parseFloat(String(data.stats.overallProgress)) || 71.0;
  const focusIds = new Set((data.tables.focus || []).map((r) => r.ID));
  const appliedProposalsCount = PM_IMPROVEMENT_PROPOSALS.filter((p) =>
    focusIds.has(p.id)
  ).length;

  const computedMaturity = Number(
    Math.min(
      99.8,
      90.5 +
        (approvalNumeric - 80) * 0.4 +
        (zoneAvgNumeric - 70) * 0.35 +
        appliedProposalsCount * 0.65 +
        Math.min(learningLogs.length * 0.25, 2.5)
    ).toFixed(1)
  );
  const currentMaturity = Math.max(
    latestLog ? latestLog.maturityScore : 95.8,
    computedMaturity
  );

  const totalRegisterCount =
    data.tables.submittals.length +
    data.tables.weekly.length +
    data.tables.daily.length +
    data.tables.focus.length +
    data.tables.monitoring.length +
    data.tables.issues.length +
    data.tables.payment.length +
    data.tables.info.length;

  const priorityReviewSubmittals = (data.tables.submittals || [])
    .filter((s) => s.status !== 'Da duyet')
    .slice(0, 5);

  const visiblePhases =
    selectedPhaseId === 'ALL'
      ? SELF_LEARNING_30DAY_ROADMAP
      : SELF_LEARNING_30DAY_ROADMAP.filter((p) => p.phaseId === selectedPhaseId);

  return (
    <section
      id="self-learning"
      aria-label="Daily Self-Learning Roadmap"
      className="space-y-6"
    >
      {/* Top Executive Banner */}
      <div className="bg-[#10253e] text-white rounded-2xl p-6 border border-[#233f63]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-[#e8b900] text-[#10253e] text-[10px] font-extrabold uppercase tracking-wider">
                {lang === 'en'
                  ? 'AUTONOMOUS CDE · CONTINUOUS DAILY KAIZEN'
                  : 'CƠ CHẾ TỰ HỌC DỰ ÁN GỐC · CẢI TIẾN MỖI NGÀY'}
              </span>
              <span className="text-xs font-mono text-[#aabbd0] tabular-nums">
                Drive ID: 1RCbndjpCz5QJNj49CPZXPPFabik4Xb0C · H8 Reference
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              {lang === 'en'
                ? 'Self-Learning Roadmap & Automated Daily Project Optimization'
                : 'Lộ trình Tự học theo Dự án Gốc & Tự động Cải tiến Mỗi ngày'}
            </h3>
            <p className="text-xs text-[#d0dceb] leading-relaxed">
              {lang === 'en'
                ? 'Continuously learns from the original CR5-1B Drive repository (966 files), VICONS Daily/Weekly construction logs, and Reference Project H8 workflows to automatically surface zero-argument optimizations every day.'
                : 'Hệ thống tự động đối chiếu dữ liệu từ Dự án gốc trên Google Drive CR5-1B (966 tệp), 115 Báo cáo ngày, 55 Báo cáo tuần của Nhà thầu chính VICONS và chuẩn Dự án mẫu H8 để tự động phát hiện điểm nghẽn, chuẩn hóa SLA và cập nhật Sổ Trọng tâm mỗi ngày.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleAutoDaily}
              aria-pressed={autoDailyEnabled}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                autoDailyEnabled
                  ? 'bg-[#1c5e3c] border-[#379966] text-white'
                  : 'bg-white/10 border-white/25 text-white hover:bg-white/15'
              }`}
            >
              {autoDailyEnabled
                ? lang === 'en'
                  ? '● Auto-Daily Engine: ON (5x/Day)'
                  : '● Tự động Cải tiến Hàng ngày: ĐANG BẬT'
                : lang === 'en'
                ? '○ Enable Auto-Daily Engine'
                : '○ Bật Tự động Cải tiến Hàng ngày'}
            </button>

            <button
              type="button"
              onClick={onRunLearningCycle}
              className="px-4 py-2.5 rounded-xl text-xs font-extrabold bg-[#e8b900] hover:bg-[#f2c400] text-[#10253e] transition-colors cursor-pointer whitespace-nowrap"
            >
              {lang === 'en'
                ? '⚡ Run Self-Learning Cycle Now'
                : '⚡ Chạy Chu trình Tự học Hôm nay'}
            </button>
          </div>
        </div>
      </div>

      {/* 4 Telemetry & Maturity KPIs (Numbered 01 -> 04 & Color-Coded) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <article className="bg-linear-to-b from-[#f2f7fd] to-white border border-[#cfe0f5] border-t-4 border-t-[#1d4d83] rounded-xl p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold tracking-wider uppercase text-[#1d4d83]">
              {lang === 'en'
                ? '01. CDE Self-Learning Maturity'
                : '01. Chỉ số Trưởng thành Tự học'}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#dceaf9] text-[#163f6e] text-[10px] font-bold">
              ISO 19650
            </span>
          </div>
          <div className="text-3xl font-extrabold tracking-tight text-[#0f2c4d] my-2 tabular-nums">
            {currentMaturity}%
          </div>
          <div className="text-xs text-[#216541] font-semibold tabular-nums">
            {lang === 'en'
              ? `Cycle #${learningLogs.length} · Target 99.5%`
              : `Chu kỳ #${learningLogs.length} · Mục tiêu 99,5%`}
          </div>
        </article>

        <article className="bg-linear-to-b from-[#f1faf5] to-white border border-[#c8ead7] border-t-4 border-t-[#1f7a4c] rounded-xl p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold tracking-wider uppercase text-[#1f7a4c]">
              {lang === 'en'
                ? '02. Source Corpus Analyzed'
                : '02. Nguồn Dữ liệu Phân tích'}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#daf3e5] text-[#155736] text-[10px] font-bold">
              DRIVE + CDE
            </span>
          </div>
          <div className="text-3xl font-extrabold tracking-tight text-[#12452b] my-2 tabular-nums">
            {(totalRegisterCount + data.stats.driveFileCount).toLocaleString()}
          </div>
          <div className="text-xs text-[#2d5942] font-medium tabular-nums">
            {lang === 'en'
              ? `${totalRegisterCount} register rows + ${data.stats.driveFileCount} Drive files`
              : `${totalRegisterCount} bản ghi sổ + ${data.stats.driveFileCount} tệp Drive CR5-1B`}
          </div>
        </article>

        <article className="bg-linear-to-b from-[#fffbf0] to-white border border-[#f5e1a4] border-t-4 border-t-[#d99b00] rounded-xl p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold tracking-wider uppercase text-[#9e6f00]">
              {lang === 'en'
                ? '03. Automated Checkpoints'
                : '03. Khung giờ Tự học / Ngày'}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#fef0c2] text-[#7a5200] text-[10px] font-bold">
              5X / DAY
            </span>
          </div>
          <div className="text-3xl font-extrabold tracking-tight text-[#5c3f00] my-2 tabular-nums">
            05 {lang === 'en' ? 'slots' : 'khung giờ'}
          </div>
          <div className="text-xs text-[#6b4e09] font-mono tabular-nums">
            07:30 · 10:00 · 13:30 · 16:00 · 17:30
          </div>
        </article>

        <article className="bg-linear-to-b from-[#f5f3fe] to-white border border-[#d9d2f9] border-t-4 border-t-[#5b3fd1] rounded-xl p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold tracking-wider uppercase text-[#5b3fd1]">
              {lang === 'en'
                ? '04. Applied Focus Actions'
                : '04. Đề xuất Đã Kích hoạt'}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#e8e2fc] text-[#4329ab] text-[10px] font-bold">
              MC_FOCUS
            </span>
          </div>
          <div className="text-3xl font-extrabold tracking-tight text-[#2e1a7a] my-2 tabular-nums">
            {appliedProposalsCount} / {PM_IMPROVEMENT_PROPOSALS.length}
          </div>
          <div className="text-xs text-[#463585] font-medium tabular-nums">
            {lang === 'en'
              ? `${data.tables.focus.length} total items in MC_Focus`
              : `Tổng cộng ${data.tables.focus.length} hạng mục trong MC_Focus`}
          </div>
        </article>
      </div>

      {/* 5-Stage Daily Self-Learning Schedule (07:30 -> 17:30) */}
      <div className="bg-white border border-[#dce4ee] rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-[15px] font-bold text-[#14263d]">
              {lang === 'en'
                ? '10.4.1 5-Stage Daily Autonomous Self-Learning Loop (07:30 – 17:30)'
                : '10.4.1 Chu trình 05 Bước Tự học & Tự động Cải tiến Mỗi ngày (07:30 – 17:30)'}
            </h3>
            <p className="text-xs text-[#607086] mt-0.5">
              {lang === 'en'
                ? 'How the portal learns from the original CR5-1B project repository and upgrades its registers every day.'
                : 'Cơ chế vận hành tự động mỗi ngày dựa trên dữ liệu thực tế từ dự án gốc CR5-1B và dự án mẫu H8.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenCodeModal && (
              <button
                type="button"
                onClick={onOpenCodeModal}
                className="px-3 py-1 rounded-lg bg-[#f3f6fa] hover:bg-[#e5ecf5] border border-[#dce4ee] text-[#10253e] text-xs font-semibold cursor-pointer"
              >
                {lang === 'en'
                  ? '⚙ Google Apps Script Daily Trigger (07:30)'
                  : '⚙ Cài đặt Trigger Tự học 07:30 trên Code.gs'}
              </button>
            )}
            <span className="text-xs font-mono text-[#607086] tabular-nums">
              Asia/Ho_Chi_Minh (GMT+7)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
          {DAILY_SELF_LEARNING_SLOTS.map((slot) => (
            <article
              key={slot.id}
              className="p-4 rounded-xl border border-[#e3eaf3] bg-[#f8fafd] flex flex-col justify-between gap-3 min-w-0 overflow-hidden"
            >
              <div className="space-y-2 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#10253e] text-[#e8b900] font-mono text-xs font-bold tabular-nums">
                    {slot.timeSlot}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-[#607086]">
                    {slot.id}
                  </span>
                </div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#1d4d83]">
                  {slot.stageCode}
                </div>
                <h4 className="text-xs font-bold text-[#14263d] leading-snug break-words">
                  {lang === 'en' ? slot.titleEn : slot.titleVi}
                </h4>
                <p className="text-[11px] text-[#607086] leading-relaxed break-words">
                  {lang === 'en' ? slot.mechanismEn : slot.mechanismVi}
                </p>
              </div>

              <div className="pt-2.5 border-t border-[#e3eaf3] space-y-1">
                <div className="text-[10px] font-mono text-[#607086] truncate">
                  {slot.sourceModule}
                </div>
                <div className="text-[11px] font-semibold text-[#216541]">
                  → {lang === 'en' ? slot.dailyOutputEn : slot.dailyOutputVi}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Live Daily Action Panels: Priority Submittal Sign-Off + Daily Zone Velocity Stepping */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Panel A: Top 5 Under-Review Submittals Auto-Ranked for Today */}
        <div className="lg:col-span-7 bg-white border border-[#dce4ee] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-[15px] font-bold text-[#14263d]">
                  {lang === 'en'
                    ? `10.4.2 Daily Priority Submittal Sign-Off Queue (${data.stats.reviewCount} Under Review)`
                    : `10.4.2 Top 05 Hồ sơ Kỹ thuật Cần Ưu tiên Duyệt Hôm nay (Còn ${data.stats.reviewCount} hồ sơ Đang xem xét)`}
                </h3>
                <p className="text-xs text-[#607086] mt-0.5">
                  {lang === 'en'
                    ? 'Auto-ranked from HoSo register to protect 8F–9F structural slab & 5F–6F waterproofing SLA. Approve directly below.'
                    : 'Hệ thống tự học tự động trích xuất 05 hồ sơ Đang xem xét ưu tiên cao nhất để tăng tỷ lệ phê duyệt (hiện đạt ' +
                      data.stats.approvalRate +
                      '%).'}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded bg-[#e0f4e8] text-[#1b5636] text-xs font-mono font-bold tabular-nums">
                {data.stats.approvedCount}/{data.stats.totalFiles} ({data.stats.approvalRate}%)
              </span>
            </div>

            <div className="divide-y divide-[#edf1f6]">
              {priorityReviewSubmittals.map((sub) => (
                <div
                  key={sub.code}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-mono text-[10px] text-[#607086]">
                      <strong className="text-[#10253e]">{sub.code}</strong>
                      <span>· {sub.type}</span>
                      <span>· Rev {sub.revision}</span>
                    </div>
                    <div className="font-medium text-[#14263d] truncate mt-0.5">
                      {sub.title}
                    </div>
                  </div>
                  {onQuickApproveSubmittal && (
                    <button
                      type="button"
                      onClick={() => onQuickApproveSubmittal(sub.code)}
                      className="px-2.5 py-1 rounded bg-[#1c5e3c] hover:bg-[#15482e] text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                    >
                      {lang === 'en' ? '✓ Approve Now' : '✓ Duyệt ngay'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-[#edf1f6] flex items-center justify-between text-xs">
            <span className="text-[#607086]">
              {lang === 'en'
                ? '100% Zero-Argument: Only Approved & Under Review statuses.'
                : 'Chuẩn Không Tranh Cãi: Chỉ gồm Đã duyệt & Đang xem xét (48h SLA).'}
            </span>
            <button
              type="button"
              onClick={() => onSwitchView('submittals')}
              className="font-semibold text-[#1d4d83] hover:underline cursor-pointer"
            >
              {lang === 'en' ? 'All 230 Submittals →' : 'Mở toàn bộ 230 Hồ sơ →'}
            </button>
          </div>
        </div>

        {/* Panel B: Daily Zone Velocity Stepping */}
        <div className="lg:col-span-5 bg-white border border-[#dce4ee] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-[15px] font-bold text-[#14263d]">
                  {lang === 'en'
                    ? '10.4.3 Daily Zone Velocity Optimizer (04 Zones)'
                    : '10.4.3 Điều phối & Tăng tốc 04 Khu vực Thi công Hôm nay'}
                </h3>
                <p className="text-xs text-[#607086] mt-0.5">
                  {lang === 'en'
                    ? 'Step daily verified field completion (+1% increment) from VICONS Daily Report.'
                    : 'Cập nhật nhanh sản lượng nghiệm thu thực tế mỗi ngày (+1%) theo Báo cáo ngày VICONS.'}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded bg-[#10253e] text-[#e8b900] text-xs font-mono font-bold tabular-nums">
                Avg: {data.stats.overallProgress}
              </span>
            </div>

            <div className="space-y-3">
              {data.areaProgress.map((zone, idx) => (
                <div
                  key={zone.area}
                  className="p-3 rounded-lg border border-[#e6edf5] bg-[#f8fafd]"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <strong className="text-[#14263d] truncate">
                      {zone.area}
                    </strong>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono font-bold text-[#10253e] tabular-nums">
                        {zone.actual}%
                      </span>
                      {onUpdateZoneProgress && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateZoneProgress(idx, Math.min(100, zone.actual + 1))
                          }
                          className="px-2 py-0.5 rounded bg-[#10253e] hover:bg-[#1c3b61] text-[#e8b900] font-mono text-[11px] font-bold cursor-pointer"
                        >
                          +1%
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="h-1.5 bg-[#e2e8f0] rounded-full overflow-hidden mt-2">
                    <div
                      className="h-full bg-[#315f93] rounded-full transition-all"
                      style={{ width: `${zone.actual}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-[#edf1f6] flex items-center justify-between text-xs">
            <span className="text-[#607086] tabular-nums">
              {lang === 'en'
                ? `Active Site Manpower: ${data.stats.manpowerTotal} workers`
                : `Quân số hiện trường: ${data.stats.manpowerTotal} nhân sự`}
            </span>
            <button
              type="button"
              onClick={() => onSwitchView('daily')}
              className="font-semibold text-[#1d4d83] hover:underline cursor-pointer"
            >
              {lang === 'en' ? '115 Daily Logs →' : '115 Báo cáo Ngày →'}
            </button>
          </div>
        </div>
      </div>

      {/* 30-Day Progressive Self-Learning Roadmap (4 Cycles) */}
      <div className="bg-white border border-[#dce4ee] rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-[15px] font-bold text-[#14263d]">
              {lang === 'en'
                ? '10.4.4 30-Day Progressive Self-Learning Roadmap (Original Project + Reference H8)'
                : '10.4.4 Lộ trình Tự học 30 Ngày Liên tục theo Dự án Gốc & Dự án Mẫu H8'}
            </h3>
            <p className="text-xs text-[#607086] mt-0.5">
              {lang === 'en'
                ? '4 iterative learning phases transforming raw Drive folders into an autonomous ISO 19650 project command center.'
                : '04 giai đoạn tiến hóa tự động từ kho dữ liệu Drive CR5-1B gốc sang hệ thống điều hành dự án tự trị chuẩn ISO 19650.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedPhaseId('ALL')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                selectedPhaseId === 'ALL'
                  ? 'bg-[#10253e] text-white'
                  : 'bg-[#f3f6fa] text-[#607086] hover:text-[#14263d]'
              }`}
            >
              {lang === 'en' ? 'All 4 Phases' : 'Tất cả 04 Giai đoạn'}
            </button>
            {SELF_LEARNING_30DAY_ROADMAP.map((p) => (
              <button
                key={p.phaseId}
                type="button"
                onClick={() => setSelectedPhaseId(p.phaseId)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold cursor-pointer ${
                  selectedPhaseId === p.phaseId
                    ? 'bg-[#10253e] text-white'
                    : 'bg-[#f3f6fa] text-[#607086] hover:text-[#14263d]'
                }`}
              >
                {p.phaseId}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visiblePhases.map((phase) => (
            <article
              key={phase.phaseId}
              className="p-5 rounded-xl border border-[#dce4ee] bg-[#fbfcfe] flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-[#1d4d83]">
                    {phase.phaseId} ·{' '}
                    {lang === 'en' ? phase.dayRangeEn : phase.dayRangeVi}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#e0f4e8] text-[#1b5636] text-[11px] font-mono font-bold tabular-nums">
                    Target Maturity: {phase.targetMaturity}%
                  </span>
                </div>

                <h4 className="text-sm font-bold text-[#14263d]">
                  {lang === 'en' ? phase.titleEn : phase.titleVi}
                </h4>

                <div className="text-[11px] text-[#607086] font-medium">
                  <strong className="text-[#14263d]">
                    {lang === 'en' ? 'Learning Source: ' : 'Nguồn đối chuẩn: '}
                  </strong>
                  {phase.referenceSource}
                </div>

                <ul className="space-y-1.5 text-xs text-[#14263d] pl-4 list-disc">
                  {(lang === 'en' ? phase.objectivesEn : phase.objectivesVi).map(
                    (obj, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {obj}
                      </li>
                    )
                  )}
                </ul>
              </div>

              <div className="pt-3 border-t border-[#e8edf4] flex items-center justify-between gap-2 text-xs">
                <span className="text-[#216541] font-semibold">
                  ⟳ {lang === 'en' ? phase.autoRuleEn : phase.autoRuleVi}
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Live Daily Self-Learning Execution Log & Actionable Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-[#dce4ee] rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-[15px] font-bold text-[#14263d]">
                {lang === 'en'
                  ? 'Daily Self-Learning Execution Log'
                  : 'Nhật ký Tự học & Cải tiến Thực tế (Live Log)'}
              </h3>
              <p className="text-xs text-[#607086] mt-0.5">
                {lang === 'en'
                  ? 'Every learning cycle analyzes live CR5-1B registers and records its findings below.'
                  : 'Mỗi chu kỳ tự học phân tích trực tiếp sổ dữ liệu CR5-1B và ghi lại phát hiện cải tiến tại đây.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onRunLearningCycle}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#10253e] hover:bg-[#1a3658] text-white cursor-pointer"
            >
              {lang === 'en' ? '+ Run Next Cycle' : '+ Chạy Chu kỳ Kế tiếp'}
            </button>
          </div>

          <div className="divide-y divide-[#edf1f6]">
            {learningLogs.map((log) => (
              <article key={log.cycleId + log.timestamp} className="py-3.5 first:pt-1 last:pb-0 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
                  <strong className="text-[#10253e]">
                    {log.cycleId} · {log.timestamp}
                  </strong>
                  <span className="px-2 py-0.5 rounded bg-[#e0f4e8] text-[#1b5636] font-bold">
                    Maturity: {log.maturityScore}% · Approval: {log.approvalRateSnapshot} · Zone Avg: {log.zoneAvgSnapshot}
                  </span>
                </div>
                <p className="text-xs text-[#14263d] leading-relaxed">
                  {lang === 'en' ? log.keyFindingEn : log.keyFindingVi}
                </p>
                <p className="text-xs font-semibold text-[#1d4d83]">
                  → {lang === 'en' ? log.autoActionEn : log.autoActionVi}
                </p>
              </article>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#dce4ee] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-[15px] font-bold text-[#14263d]">
              {lang === 'en'
                ? 'Daily Auto-Improvement Queue (Zero-Argument)'
                : 'Hàng đợi Đề xuất Cải tiến Tự động'}
            </h3>
            <p className="text-xs text-[#607086] mt-0.5 mb-3">
              {lang === 'en'
                ? 'Click to apply individual improvements or run the self-learning cycle to auto-apply.'
                : 'Các đề xuất rút ra từ dự án gốc CR5-1B và dự án mẫu H8. Nhấn để áp dụng ngay vào Sổ Trọng tâm (MC_Focus).'}
            </p>

            <div className="divide-y divide-[#edf1f6]">
              {PM_IMPROVEMENT_PROPOSALS.map((prop) => {
                const isApplied = focusIds.has(prop.id);
                return (
                  <div
                    key={prop.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] text-[#607086]">
                        {prop.id} · {prop.targetZone}
                      </div>
                      <div className="font-semibold text-[#14263d] truncate">
                        {lang === 'en' ? prop.titleEn : prop.titleVi}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isApplied}
                      onClick={() => onApplyProposal(prop)}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold shrink-0 cursor-pointer ${
                        isApplied
                          ? 'bg-[#e0f4e8] text-[#1b5636] cursor-default'
                          : 'bg-[#10253e] hover:bg-[#1a3658] text-white'
                      }`}
                    >
                      {isApplied
                        ? lang === 'en'
                          ? '✓ Active'
                          : '✓ Đã kích hoạt'
                        : lang === 'en'
                        ? '+ Activate'
                        : '+ Kích hoạt'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-[#edf1f6] flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onSwitchView('focus')}
              className="text-xs font-semibold text-[#1d4d83] hover:underline cursor-pointer"
            >
              {lang === 'en'
                ? `Open Focus Register (${data.tables.focus.length}) →`
                : `Mở Sổ Trọng tâm (${data.tables.focus.length} mục) →`}
            </button>
            <button
              type="button"
              onClick={() => onSwitchView('sheets_drive')}
              className="text-xs font-semibold text-[#1d4d83] hover:underline cursor-pointer"
            >
              {lang === 'en'
                ? 'Sync 10-Tab Google Sheet →'
                : 'Đồng bộ Google Sheet 10 Tab →'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
