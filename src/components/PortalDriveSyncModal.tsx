import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { PortalData, CONFIG, dateKey } from '../utils/cr5PortalData';
import { type AppLanguage } from '../utils/projectAiAssistantLogic';
import {
  crawlCr51bDriveHierarchy,
  tryPullMatchingMasterSheet,
  fetchDriveFileContentForParsing,
  type DriveCrawlProgress,
} from '../utils/googleWorkspace';
import {
  classifyDriveFile,
  mergeDriveFilesIntoPortalData,
  applyLocalDailyReportToPortalData,
  type ScannedDriveFile,
  type DriveSyncMergeSummary,
  type ExtractedDailyReportSummary,
  type DriveTargetModule,
} from '../utils/cr5DriveSyncEngine';
import { tr } from '../utils/cr5I18nZh';

interface PortalDriveSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: PortalData;
  lang: AppLanguage;
  user: User | null;
  hasToken: boolean;
  isSigningIn: boolean;
  initialFolderId?: string;
  onGoogleLogin: () => Promise<void>;
  onGoogleLogout: () => Promise<void>;
  onApplySyncedData: (
    nextData: PortalData,
    summary: DriveSyncMergeSummary,
    scannedFiles: ScannedDriveFile[]
  ) => Promise<void>;
}

const MODULE_LABELS: Record<
  DriveTargetModule,
  { vi: string; en: string; zh: string }
> = {
  daily: { vi: '05. Nhật ký ngày', en: '05. Daily Logs', zh: '05. 施工日志' },
  weekly: { vi: '04. Báo cáo tuần', en: '04. Weekly Reports', zh: '04. 周报记录' },
  submittals: { vi: '08. Hồ sơ Đệ trình', en: '08. CDE Submittals', zh: '08. CDE报审' },
  issues: { vi: '07. RFI / QA-QC', en: '07. RFI / QA-QC', zh: '07. RFI与QA/QC' },
  monitoring: { vi: '10. Quan trắc & ITP', en: '10. Photos & ITP', zh: '10. 影像与验收' },
  payment: { vi: '09. Thanh toán HĐ', en: '09. Payments (IPC)', zh: '09. 合同付款' },
  info: { vi: '01. Pháp lý & Thông tin', en: '01. Legal & Info', zh: '01. 法规与概况' },
};

export const PortalDriveSyncModal: React.FC<PortalDriveSyncModalProps> = ({
  isOpen,
  onClose,
  data,
  lang,
  user,
  hasToken,
  isSigningIn,
  initialFolderId,
  onGoogleLogin,
  onGoogleLogout,
  onApplySyncedData,
}) => {
  const [selectedFolderId, setSelectedFolderId] = useState(
    initialFolderId || CONFIG.PROJECT_DRIVE_FOLDER_ID
  );
  const [includeSubfoldersAndSeeds, setIncludeSubfoldersAndSeeds] =
    useState(true);
  const [autoPullMasterSheet, setAutoPullMasterSheet] = useState(true);
  const [parseLatestDailyReport, setParseLatestDailyReport] = useState(true);

  const [isSyncing, setIsSyncing] = useState(false);
  const [progress, setProgress] = useState<DriveCrawlProgress | null>(null);
  const [phaseText, setPhaseText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [lastSummary, setLastSummary] =
    useState<DriveSyncMergeSummary | null>(null);
  const [matchedSheetNote, setMatchedSheetNote] = useState<string>('');

  useEffect(() => {
    if (isOpen && initialFolderId) {
      setSelectedFolderId(initialFolderId);
    }
  }, [isOpen, initialFolderId]);

  if (!isOpen) return null;

  const folderPresets = [
    {
      id: CONFIG.PROJECT_DRIVE_FOLDER_ID,
      labelVi: 'Toàn bộ Drive CR5-1B (Root)',
      labelEn: 'Full CR5-1B Drive (Root)',
      labelZh: 'CR5-1B 全部云盘目录',
    },
    {
      id: CONFIG.MAIN_CONSTRUCTION_FOLDER_ID,
      labelVi: '06. Main Construction (VICONS)',
      labelEn: '06. Main Construction (VICONS)',
      labelZh: '06. 总承包施工资料',
    },
    {
      id: CONFIG.DAILY_REPORT_FOLDER_ID,
      labelVi: '05. Báo cáo Ngày (Daily Reports)',
      labelEn: '05. Daily Reports Folder',
      labelZh: '05. 施工日报目录',
    },
    {
      id: CONFIG.LEGAL_REGISTER_FOLDER_ID,
      labelVi: '01. Hồ sơ Pháp lý (Legal)',
      labelEn: '01. Legal Register Folder',
      labelZh: '01. 法律合规档案',
    },
  ];

  const handleRunFullDriveSync = async () => {
    if (!hasToken) return;
    setIsSyncing(true);
    setErrorMsg('');
    setLastSummary(null);
    setMatchedSheetNote('');
    setProgress({
      foldersScanned: 0,
      filesFound: 0,
      currentFolder: 'CR5-1B Drive',
    });

    try {
      setPhaseText(
        tr(
          lang,
          'Đang quét cấu trúc thư mục Google Drive CR5-1B...',
          'Crawling CR5-1B Google Drive folder hierarchy...',
          '正在递归扫描 CR5-1B 云盘目录...'
        )
      );

      const extraSeeds =
        includeSubfoldersAndSeeds &&
        selectedFolderId.trim() === CONFIG.PROJECT_DRIVE_FOLDER_ID
          ? [
              {
                id: CONFIG.MAIN_CONSTRUCTION_FOLDER_ID,
                label: '06. Main construction (VICONS)',
              },
              {
                id: CONFIG.DAILY_REPORT_FOLDER_ID,
                label: '05. Daily Reports',
              },
              {
                id: CONFIG.LEGAL_REGISTER_FOLDER_ID,
                label: '01. Legal Register',
              },
            ]
          : undefined;

      const crawlRes = await crawlCr51bDriveHierarchy(
        selectedFolderId.trim() || CONFIG.PROJECT_DRIVE_FOLDER_ID,
        (p) => setProgress(p),
        extraSeeds
      );

      let workingData = data;
      let pulledSpreadsheetId: string | undefined;

      if (autoPullMasterSheet) {
        setPhaseText(
          tr(
            lang,
            'Đang kiểm tra Google Sheet 10 Tab chuẩn trên Drive...',
            'Checking for CR5-1B 10-tab Master Google Sheet...',
            '正在检查云盘中的 CR5-1B 10表主数据库...'
          )
        );
        const sheetRes = await tryPullMatchingMasterSheet(
          crawlRes.spreadsheets,
          workingData
        );
        if (sheetRes) {
          workingData = sheetRes.hydratedData;
          pulledSpreadsheetId = sheetRes.spreadsheetId;
          setMatchedSheetNote(
            tr(
              lang,
              `Đã nạp đồng bộ từ Google Sheet "${sheetRes.title}" (${sheetRes.matchedTabs.length} tab chuẩn).`,
              `Hydrated from Google Sheet "${sheetRes.title}" (${sheetRes.matchedTabs.length} standard tabs).`,
              `已从 Google Sheet "${sheetRes.title}" 同步 ${sheetRes.matchedTabs.length} 个标准表。`
            )
          );
        }
      }

      let extractedDaily: ExtractedDailyReportSummary | null = null;
      let dailyParseWarning = '';
      if (parseLatestDailyReport && crawlRes.files.length > 0) {
        const dailyCandidates = crawlRes.files
          .filter((f) => {
            if (f.mimeType === 'application/vnd.google-apps.folder') return false;
            const cls = classifyDriveFile(f);
            if (cls.module === 'daily') return true;
            const inDailyFolder =
              f.folderId === CONFIG.DAILY_REPORT_FOLDER_ID ||
              /daily|bao cao ngay|nhat ky/i.test(f.folderPath);
            const hasDailyPattern =
              /daily|bao cao ngay|nhat ky|\bbcn\b|\b\d{2}[-/.]\d{2}[-/.]20\d{2}\b/i.test(
                f.name
              ) && !/weekly|tuan|momcm/i.test(f.name);
            return inDailyFolder && hasDailyPattern;
          })
          .sort((a, b) => {
            const da = classifyDriveFile(a).extractedDate;
            const db = classifyDriveFile(b).extractedDate;
            return dateKey(db).localeCompare(dateKey(da));
          });

        if (dailyCandidates.length === 0) {
          dailyParseWarning = tr(
            lang,
            'Không tìm thấy tệp Báo cáo ngày nào trong thư mục Drive vừa quét.',
            'No Daily Report file was found in the scanned Drive folders.',
            '在扫描的云盘目录中未找到施工日报文件。'
          );
        } else {
          const failureReasons: string[] = [];
          for (const candidate of dailyCandidates.slice(0, 3)) {
            setPhaseText(
              tr(
                lang,
                `Đang tải & phân tích AI báo cáo ngày: ${candidate.name}...`,
                `Downloading & AI-parsing daily report: ${candidate.name}...`,
                `正在下载并 AI 解析施工日报：${candidate.name}...`
              )
            );
            try {
              const payload = await fetchDriveFileContentForParsing(candidate);
              if (!payload?.base64Data && !payload?.contentText) {
                failureReasons.push(
                  `${candidate.name}: ${payload?.errorReason || 'Không tải được nội dung tệp'}`
                );
                continue;
              }
              const parseRes = await fetch('/api/drive/parse-daily-report', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  fileId: candidate.id,
                  fileName: candidate.name,
                  fileUrl:
                    candidate.webViewLink ||
                    `https://drive.google.com/file/d/${candidate.id}/view`,
                  mimeType: payload.mimeType || candidate.mimeType,
                  modifiedTime: candidate.modifiedTime,
                  contentText: payload.contentText,
                  base64Data: payload.base64Data,
                }),
              });
              if (!parseRes.ok) {
                failureReasons.push(
                  `${candidate.name}: Server HTTP ${parseRes.status}`
                );
                continue;
              }
              const json = await parseRes.json();
              if (json?.extracted) {
                extractedDaily = json.extracted as ExtractedDailyReportSummary;
                if (json.usedAi === false) {
                  dailyParseWarning = tr(
                    lang,
                    `Đã nhận diện "${candidate.name}" nhưng AI không trích xuất được bảng tầng (${json.aiError || 'hãy thử tải trực tiếp PDF tại Mục 02'}).`,
                    `Detected "${candidate.name}" but AI could not parse floor metrics (${json.aiError || 'try direct PDF upload in Module 02'}).`,
                    `已识别 "${candidate.name}"，但 AI 未能解析楼层进度（${json.aiError || '请在02模块直接上传PDF'}）。`
                  );
                }
                break;
              }
            } catch (parseErr) {
              const reason =
                parseErr instanceof Error ? parseErr.message : String(parseErr);
              failureReasons.push(`${candidate.name}: ${reason}`);
            }
          }
          if (!extractedDaily && failureReasons.length > 0) {
            dailyParseWarning = failureReasons.join(' · ');
          }
        }
      }

      setPhaseText(
        tr(
          lang,
          'Đang hợp nhất hồ sơ & cập nhật mặt bằng + tiến độ WBS toàn dự án...',
          'Merging records & updating Floor Plan + WBS registers...',
          '正在合并档案并更新平面图、WBS与项目台账...'
        )
      );

      const { updatedData, summary } = mergeDriveFilesIntoPortalData(
        workingData,
        crawlRes.files,
        {
          totalFolders: crawlRes.totalFolders,
          masterSpreadsheetId: pulledSpreadsheetId,
          extractedDailyReport: extractedDaily,
        }
      );

      if (
        !dailyParseWarning &&
        parseLatestDailyReport &&
        extractedDaily &&
        (summary.updatedFloorsCount || 0) === 0
      ) {
        dailyParseWarning = tr(
          lang,
          `Báo cáo "${extractedDaily.fileName}" không trả về số liệu phần trăm tầng nào (0F cập nhật). Hãy kiểm tra định dạng PDF hoặc tải tệp PDF trực tiếp.`,
          `Report "${extractedDaily.fileName}" yielded 0 floor updates. Check the file or upload it directly.`,
          `日报 "${extractedDaily.fileName}" 未提取到任何楼层百分比。请检查文件或直接上传。`
        );
      }

      const enrichedSummary: DriveSyncMergeSummary = dailyParseWarning
        ? { ...summary, aiParseWarning: dailyParseWarning }
        : summary;

      await onApplySyncedData(updatedData, enrichedSummary, crawlRes.files);
      setLastSummary(enrichedSummary);
      setPhaseText('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(
        msg === 'AUTH_REQUIRED'
          ? tr(
              lang,
              'Phiên Google Workspace đã hết hạn. Vui lòng nhấn "Sign in with Google" lại.',
              'Google Workspace session expired. Please sign in again.',
              'Google Workspace 会话已过期，请重新登录。'
            )
          : msg
      );
      setPhaseText('');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLocalDailyReportUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsSyncing(true);
    setErrorMsg('');
    setLastSummary(null);
    setMatchedSheetNote('');
    setPhaseText(
      tr(
        lang,
        `Đang phân tích báo cáo ngày "${file.name}" để cập nhật Mặt bằng KT-MC01, 2D Zone & WBS...`,
        `Parsing Daily Report "${file.name}" to update KT-MC01 Elevation, 2D Zones & WBS...`,
        `正在解析日报 "${file.name}" 以更新立面、平面与WBS进度...`
      )
    );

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
        throw new Error(`Không thể phân tích tệp báo cáo ngày (HTTP ${parseRes.status}).`);
      }

      const json = await parseRes.json();
      const extracted = json?.extracted as
        | ExtractedDailyReportSummary
        | undefined;
      if (!extracted) {
        throw new Error('Không trích xuất được dữ liệu từ báo cáo ngày.');
      }

      const applied = applyLocalDailyReportToPortalData(data, extracted);
      const aiWarning =
        json?.usedAi === false
          ? tr(
              lang,
              `Không kích hoạt được trích xuất AI cho "${file.name}" (${json?.aiError || 'chỉ đọc thông tin cơ bản'}).`,
              `AI extraction fallback for "${file.name}" (${json?.aiError || 'basic metadata only'}).`,
              `未能为 "${file.name}" 启用 AI 解析（${json?.aiError || '仅读取基础信息'}）。`
            )
          : applied.updatedFloorsCount === 0
          ? tr(
              lang,
              `Không tìm thấy số liệu tầng (L1..L24) trong "${file.name}".`,
              `No floor percentages found inside "${file.name}".`,
              `在 "${file.name}" 中未检测到楼层进度数据。`
            )
          : undefined;

      const syntheticSummary: DriveSyncMergeSummary = {
        totalScannedFiles: data.stats.driveFileCount,
        totalFolders: data.driveSyncSummary?.totalFolders || 1,
        newestDriveDate: applied.updatedData.stats.overallVerifiedDate,
        newlyImportedCount: 1,
        updatedExistingCount: 0,
        moduleAdds: {
          daily: 1,
          weekly: 0,
          submittals: 0,
          issues: 0,
          monitoring: 0,
          payment: 0,
          info: 0,
        },
        importedItems: [],
        extractedDailyReport: extracted,
        updatedFloorsCount: applied.updatedFloorsCount,
        updatedZonesCount: applied.updatedZonesCount,
        updatedWbsCount: applied.updatedWbsCount,
        aiParseWarning: aiWarning,
      };

      await onApplySyncedData(applied.updatedData, syntheticSummary, []);
      setLastSummary(syntheticSummary);
      setPhaseText('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
      setPhaseText('');
    } finally {
      setIsSyncing(false);
    }
  };

  const existingDriveSummary = data.driveSyncSummary;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#10253e]/65 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="driveSyncModalTitle"
    >
      <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col border border-[#dce4ee] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#10253e] text-white flex items-center justify-between gap-4">
          <div className="min-w-0">
            <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-[#e8b900]">
              GOOGLE DRIVE & SHEETS LIVE SYNC · CR5-1B
            </span>
            <h3
              id="driveSyncModalTitle"
              className="text-base sm:text-lg font-extrabold mt-0.5 truncate"
            >
              {tr(
                lang,
                'Cập nhật dữ liệu mới nhất từ Google Drive vào Web App',
                'Sync Latest Project Data from Google Drive',
                '从 Google 云盘同步最新项目数据'
              )}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSyncing}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer disabled:opacity-40"
          >
            {tr(lang, 'Đóng', 'Close', '关闭')}
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs text-[#14263d]">
          {/* Auth Box */}
          {!hasToken ? (
            <div className="p-5 rounded-xl bg-[#f4f7fb] border border-[#dce4ee] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1">
                  <strong className="text-sm font-bold text-[#10253e] block">
                    {tr(
                      lang,
                      'Kết nối Google Workspace để đọc dữ liệu thật trên Drive CR5-1B',
                      'Connect Google Workspace to Read Live CR5-1B Drive Files',
                      '连接 Google Workspace 以读取 CR5-1B 实时云盘文件'
                    )}
                  </strong>
                  <p className="text-xs text-[#607086] leading-relaxed">
                    {tr(
                      lang,
                      'Hệ thống chỉ đọc danh sách tệp, Google Sheet 10 Tab và báo cáo mới nhất trong thư mục Drive dự án của bạn (không tự ý chỉnh sửa tệp gốc trên Drive).',
                      'Reads files, spreadsheets, and latest reports from your CR5-1B Drive folders without modifying original Drive files.',
                      '仅读取您的 CR5-1B 项目云盘文件、10表数据库与最新日报，不会擅自修改云盘原文件。'
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onGoogleLogin}
                  disabled={isSigningIn}
                  className="gsi-material-button inline-flex items-center gap-2.5 px-4 py-2.5 bg-white hover:bg-[#f8fafd] text-[#1f1f1f] border border-[#747775] rounded-full text-xs font-semibold shadow-xs transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <div className="gsi-material-button-state" />
                  <div className="gsi-material-button-content-wrapper flex items-center gap-2.5">
                    <div className="gsi-material-button-icon w-4 h-4 shrink-0">
                      <svg
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        className="block w-4 h-4"
                      >
                        <path
                          fill="#EA4335"
                          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                        />
                        <path
                          fill="#34A853"
                          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                        />
                        <path fill="none" d="M0 0h48v48H0z" />
                      </svg>
                    </div>
                    <span className="gsi-material-button-contents">
                      {isSigningIn
                        ? tr(lang, 'Đang đăng nhập…', 'Signing in…', '正在登录…')
                        : 'Sign in with Google'}
                    </span>
                  </div>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#eef7f1] border border-[#b4dfc2] flex flex-wrap items-center justify-between gap-3">
              <div>
                <strong className="text-[#155736] block">
                  ✓ {user?.email || 'Google Workspace Connected'}
                </strong>
                <span className="text-[11px] text-[#2c6648]">
                  {tr(
                    lang,
                    'Sẵn sàng đọc dữ liệu thật từ Google Drive & Google Sheets CR5-1B.',
                    'Ready to scan and import live CR5-1B Google Drive & Sheets data.',
                    '已授权，可立即读取 CR5-1B Google 云盘与表格最新数据。'
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={onGoogleLogout}
                disabled={isSyncing}
                className="px-3 py-1.5 text-[11px] font-semibold bg-white border border-[#cbd6e3] rounded-lg hover:bg-[#f4f7fb] cursor-pointer"
              >
                {tr(lang, 'Đổi tài khoản', 'Switch account', '切换账号')}
              </button>
            </div>
          )}

          {/* Last Sync Snapshot */}
          {existingDriveSummary && !lastSummary && (
            <div className="p-3.5 rounded-xl bg-[#f8fafc] border border-[#dce4ee] flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
              <span className="text-[#4b5d73]">
                {tr(
                  lang,
                  `Lần đồng bộ Drive gần nhất: ${existingDriveSummary.lastScannedAt} · ${existingDriveSummary.totalScannedFiles} tệp (${existingDriveSummary.totalFolders} thư mục) · Mốc dữ liệu: ${existingDriveSummary.newestDriveDate}`,
                  `Last Drive sync: ${existingDriveSummary.lastScannedAt} · ${existingDriveSummary.totalScannedFiles} files (${existingDriveSummary.totalFolders} folders) · Latest date: ${existingDriveSummary.newestDriveDate}`,
                  `上次云盘同步：${existingDriveSummary.lastScannedAt} · ${existingDriveSummary.totalScannedFiles} 个文件（${existingDriveSummary.totalFolders} 个目录）· 最新日期：${existingDriveSummary.newestDriveDate}`
                )}
              </span>
            </div>
          )}

          {/* Folder Selector & Options */}
          <div className="space-y-3">
            <div>
              <label
                htmlFor="drive-sync-folder-select"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#607086] mb-1.5"
              >
                {tr(
                  lang,
                  'Chọn thư mục Google Drive nguồn',
                  'Source Google Drive Folder',
                  '选择 Google 云盘源文件夹'
                )}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
                {folderPresets.map((preset) => {
                  const active = selectedFolderId.trim() === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={isSyncing}
                      onClick={() => setSelectedFolderId(preset.id)}
                      className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#10253e] text-white border-[#10253e]'
                          : 'bg-[#f8fafc] hover:bg-[#eef3f9] text-[#14263d] border-[#dce4ee]'
                      }`}
                    >
                      <strong className="block text-xs">
                        {lang === 'en'
                          ? preset.labelEn
                          : lang === 'zh'
                          ? preset.labelZh
                          : preset.labelVi}
                      </strong>
                      <span
                        className={`font-mono text-[10px] ${
                          active ? 'text-[#e8b900]' : 'text-[#607086]'
                        }`}
                      >
                        {preset.id}
                      </span>
                    </button>
                  );
                })}
              </div>
              <input
                id="drive-sync-folder-select"
                type="text"
                value={selectedFolderId}
                disabled={isSyncing}
                onChange={(e) => setSelectedFolderId(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-[#cbd6e3] rounded-lg bg-white text-[#14263d]"
              />
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeSubfoldersAndSeeds}
                  disabled={isSyncing}
                  onChange={(e) =>
                    setIncludeSubfoldersAndSeeds(e.target.checked)
                  }
                  className="mt-0.5 accent-[#10253e]"
                />
                <span>
                  {tr(
                    lang,
                    'Quét đệ quy toàn bộ thư mục con (Nhật ký ngày, Hồ sơ nhà thầu, Pháp lý) & tự động phân loại vào các mục 01–10',
                    'Recursively crawl subfolders & classify files into portal registers (01–10)',
                    '递归扫描所有子目录并自动分类导入台账（01–10模块）'
                  )}
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoPullMasterSheet}
                  disabled={isSyncing}
                  onChange={(e) => setAutoPullMasterSheet(e.target.checked)}
                  className="mt-0.5 accent-[#10253e]"
                />
                <span>
                  {tr(
                    lang,
                    'Tự động tìm & nạp dữ liệu từ Google Sheet 10 Tab chuẩn (nếu có trên Drive)',
                    'Auto-detect & hydrate from CR5-1B 10-Tab Master Google Sheet if present',
                    '自动检测并读取云盘中的 CR5-1B 10表主控表格（如有）'
                  )}
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={parseLatestDailyReport}
                  disabled={isSyncing}
                  onChange={(e) => setParseLatestDailyReport(e.target.checked)}
                  className="mt-0.5 accent-[#10253e]"
                />
                <span>
                  {tr(
                    lang,
                    'Đọc tệp Báo cáo ngày mới nhất (PDF / Doc) để cập nhật ngày xác thực, nhân lực & tiến độ công trường',
                    'Extract date, manpower & progress from the newest Daily Report file',
                    '自动解析最新施工日报文件以更新日期、人力及现场进度'
                  )}
                </span>
              </label>
            </div>
          </div>

          {/* Primary Trigger */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#edf1f6]">
            <a
              href={CONFIG.DRIVE_ROOT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-[#1d4d83] hover:underline"
            >
              {tr(
                lang,
                'Mở thư mục Drive CR5-1B gốc ↗',
                'Open CR5-1B Drive Root ↗',
                '打开 CR5-1B 云盘根目录 ↗'
              )}
            </a>

            <button
              type="button"
              disabled={!hasToken || isSyncing}
              onClick={handleRunFullDriveSync}
              className="px-5 py-2.5 rounded-lg text-xs font-extrabold bg-[#e8b900] hover:bg-[#d8ac00] text-[#10253e] transition-colors cursor-pointer disabled:opacity-45"
            >
              {isSyncing
                ? tr(
                    lang,
                    '⟳ Đang quét & đồng bộ Drive...',
                    '⟳ Scanning & Syncing Drive...',
                    '⟳ 正在扫描并同步云盘...'
                  )
                : tr(
                    lang,
                    '⟳ Bắt đầu quét & cập nhật từ Drive',
                    '⟳ Scan & Sync Latest from Drive',
                    '⟳ 开始扫描并同步最新数据'
                  )}
            </button>
          </div>

          {/* Secondary Direct Local File Import */}
          <div className="p-3.5 rounded-xl bg-[#f8fafc] border border-[#dce4ee] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-0.5">
              <strong className="text-xs font-bold text-[#10253e] block">
                {tr(
                  lang,
                  'Hoặc tải trực tiếp tệp Báo cáo ngày từ máy (PDF / TXT)',
                  'Or Upload Local Daily Report File (PDF / TXT)',
                  '或从本地直接导入施工日报（PDF / TXT）'
                )}
              </strong>
              <span className="text-[11px] text-[#607086] block">
                {tr(
                  lang,
                  'Trích xuất số liệu thực tế cập nhật ngay Mặt cắt Đứng KT-MC01, 12 Zone 2D, Tiến độ WBS & Nhật ký ngày.',
                  'Extracts verified metrics to update KT-MC01 Elevation, 2D Zones, WBS & Daily Register.',
                  '自动提取实际数据并更新立面图 KT-MC01、2D 分区、WBS 进度及施工日志。'
                )}
              </span>
            </div>
            <label
              className={`px-3.5 py-2 rounded-lg border border-[#1d4d83] bg-white hover:bg-[#edf3f9] text-[#1d4d83] text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                isSyncing ? 'opacity-50 pointer-events-none' : ''
              }`}
            >
              <input
                type="file"
                accept=".pdf,.docx,.xlsx,.xlsm,.txt,.csv,.md"
                disabled={isSyncing}
                className="hidden"
                onChange={handleLocalDailyReportUpload}
              />
              {tr(
                lang,
                '📄 Chọn tệp Báo cáo ngày',
                '📄 Select Daily Report File',
                '📄 选择日报文件'
              )}
            </label>
          </div>

          {/* Live Progress */}
          {isSyncing && progress && (
            <div className="p-4 rounded-xl bg-[#eaf2fb] border border-[#b6d0ef] text-[#1d4d83] space-y-1.5 tabular-nums">
              <div className="flex items-center justify-between font-bold">
                <span>{phaseText}</span>
                <span>
                  {progress.foldersScanned}{' '}
                  {tr(lang, 'thư mục', 'folders', '目录')} ·{' '}
                  {progress.filesFound} {tr(lang, 'tệp', 'files', '文件')}
                </span>
              </div>
              <p className="text-[11px] font-mono truncate opacity-85">
                {progress.currentFolder}
              </p>
            </div>
          )}

          {/* Error Banner */}
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-[#fdeceb] border border-[#f5b5b0] text-[#8c271e] font-medium">
              {errorMsg}
            </div>
          )}

          {/* Sync Result Diff */}
          {lastSummary && (
            <div className="p-4 rounded-xl bg-[#f4f7fb] border border-[#dce4ee] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-sm font-extrabold text-[#155736]">
                  {tr(
                    lang,
                    '✓ Đã đồng bộ dữ liệu mới nhất vào Web App (Dashboard · Mặt bằng · WBS)!',
                    '✓ Successfully synced latest data into Portal (Dashboard · Floor Plan · WBS)!',
                    '✓ 已成功将最新数据同步至门户（看板 · 平面 · WBS）！'
                  )}
                </strong>
                <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded bg-[#10253e] text-[#e8b900] tabular-nums">
                  {tr(lang, 'Mốc mới nhất:', 'Latest Date:', '最新日期:')}{' '}
                  {lastSummary.newestDriveDate}
                </span>
              </div>

              {matchedSheetNote && (
                <div className="p-2.5 rounded-lg bg-[#e0f4e8] border border-[#9fd7b6] text-[#1b5636] font-semibold">
                  {matchedSheetNote}
                </div>
              )}

              {lastSummary.aiParseWarning && (
                <div className="p-3 rounded-lg bg-[#fef6e0] border border-[#efc44d] text-[#7a5200] font-semibold">
                  ⚠ {lastSummary.aiParseWarning}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
                <div className="p-3 rounded-lg bg-white border border-[#dce4ee]">
                  <span className="text-[10px] text-[#607086] uppercase font-bold block">
                    {tr(lang, 'Tệp trên Drive', 'Drive Files', '云盘文件数')}
                  </span>
                  <strong className="text-lg font-extrabold text-[#14263d]">
                    {lastSummary.totalScannedFiles}
                  </strong>
                  <span className="text-[10px] text-[#607086] block">
                    {lastSummary.totalFolders}{' '}
                    {tr(lang, 'thư mục', 'folders', '个目录')}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#dce4ee]">
                  <span className="text-[10px] text-[#607086] uppercase font-bold block">
                    {tr(lang, 'Hồ sơ mới thêm', 'Newly Added', '新增记录')}
                  </span>
                  <strong className="text-lg font-extrabold text-[#155736]">
                    +{lastSummary.newlyImportedCount}
                  </strong>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#dce4ee]">
                  <span className="text-[10px] text-[#607086] uppercase font-bold block">
                    {tr(lang, 'Cập nhật Mặt bằng/WBS', 'Floor/WBS Updates', '平面/WBS更新')}
                  </span>
                  <strong className="text-lg font-extrabold text-[#1d4d83]">
                    {(lastSummary.updatedFloorsCount || 0) +
                      (lastSummary.updatedZonesCount || 0) +
                      (lastSummary.updatedWbsCount || 0)}
                  </strong>
                  <span className="text-[10px] text-[#607086] block">
                    {lastSummary.updatedFloorsCount || 0}F ·{' '}
                    {lastSummary.updatedZonesCount || 0}Z ·{' '}
                    {lastSummary.updatedWbsCount || 0} WBS
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#dce4ee]">
                  <span className="text-[10px] text-[#607086] uppercase font-bold block">
                    {tr(lang, 'Nhân lực ghi nhận', 'Site Manpower', '现场人力')}
                  </span>
                  <strong className="text-lg font-extrabold text-[#14263d]">
                    {data.stats.manpowerTotal}
                  </strong>
                </div>
              </div>

              {lastSummary.extractedDailyReport && (
                <div className="p-3 rounded-lg bg-white border border-[#dce4ee] space-y-1">
                  <strong className="text-[11px] uppercase tracking-wider text-[#10253e] block">
                    {tr(
                      lang,
                      `Báo cáo ngày mới nhất: ${lastSummary.extractedDailyReport.fileName} (${lastSummary.extractedDailyReport.reportDate})`,
                      `Latest Daily Report: ${lastSummary.extractedDailyReport.fileName} (${lastSummary.extractedDailyReport.reportDate})`,
                      `最新施工日报：${lastSummary.extractedDailyReport.fileName}（${lastSummary.extractedDailyReport.reportDate}）`
                    )}
                  </strong>
                  <p className="text-xs text-[#2c3e55]">
                    {lang === 'en'
                      ? lastSummary.extractedDailyReport.summaryEn
                      : lastSummary.extractedDailyReport.summaryVi}
                  </p>
                </div>
              )}

              {/* Module Breakdown */}
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(lastSummary.moduleAdds) as DriveTargetModule[])
                  .filter((mod) => lastSummary.moduleAdds[mod] > 0)
                  .map((mod) => (
                    <span
                      key={mod}
                      className="px-2.5 py-1 rounded-md bg-white border border-[#dce4ee] text-[11px] font-semibold text-[#10253e] tabular-nums"
                    >
                      {lang === 'en'
                        ? MODULE_LABELS[mod].en
                        : lang === 'zh'
                        ? MODULE_LABELS[mod].zh
                        : MODULE_LABELS[mod].vi}
                      : +{lastSummary.moduleAdds[mod]}
                    </span>
                  ))}
              </div>

              {lastSummary.importedItems.length > 0 ? (
                <div className="max-h-48 overflow-y-auto divide-y divide-[#e8edf4] bg-white rounded-lg border border-[#dce4ee]">
                  {lastSummary.importedItems.slice(0, 40).map((item) => (
                    <div
                      key={item.fileId}
                      className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <strong className="block truncate text-[#14263d]">
                          {item.name}
                        </strong>
                        <span className="text-[10px] text-[#607086] block truncate">
                          {lang === 'en'
                            ? MODULE_LABELS[item.module].en
                            : lang === 'zh'
                            ? MODULE_LABELS[item.module].zh
                            : MODULE_LABELS[item.module].vi}{' '}
                          · {item.dateVn} · {item.folderPath}
                        </span>
                      </div>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-1 text-[11px] font-semibold text-[#1d4d83] hover:underline shrink-0"
                      >
                        ↗
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#4b5d73]">
                  {tr(
                    lang,
                    'Tất cả tệp tìm thấy trên Drive đã được đối chiếu và trùng khớp với sổ hồ sơ hiện có trên Web App.',
                    'All scanned Drive files are already matched in the existing portal registers.',
                    '云盘中扫描到的所有文件均已与门户当前台账同步一致。'
                  )}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
