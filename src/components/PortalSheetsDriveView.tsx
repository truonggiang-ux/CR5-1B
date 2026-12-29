import React, { useState, useMemo, useEffect } from 'react';
import { User } from 'firebase/auth';
import {
  PortalData,
  CONFIG,
  buildGoogleSheetsWorkbookSpec,
  sheetSpecToCsv,
  sheetSpecToTsv,
} from '../utils/cr5PortalData';
import {
  createOrSyncCr51bGoogleSheet,
  pullPortalDataFromGoogleSheet,
  listCr51bDriveFolderFiles,
  crawlCr51bDriveHierarchy,
  tryPullMatchingMasterSheet,
  DriveFileMeta,
  ProvisionedSheetResult,
} from '../utils/googleWorkspace';
import {
  mergeDriveFilesIntoPortalData,
  type ScannedDriveFile,
} from '../utils/cr5DriveSyncEngine';

interface PortalSheetsDriveViewProps {
  data: PortalData;
  lang: 'en' | 'vi';
  user: User | null;
  hasToken: boolean;
  isSigningIn: boolean;
  onGoogleLogin: () => Promise<void>;
  onGoogleLogout: () => Promise<void>;
  onUpdatePortalData: (nextData: PortalData) => void;
  onOpenCodeModal: () => void;
}

type PendingMutation =
  | { type: 'create_new'; title: string; folderId: string }
  | { type: 'sync_existing'; spreadsheetId: string }
  | null;

const SHEET_PAGE_SIZE = 40;

export const PortalSheetsDriveView: React.FC<PortalSheetsDriveViewProps> = ({
  data,
  lang,
  user,
  hasToken,
  isSigningIn,
  onGoogleLogin,
  onGoogleLogout,
  onUpdatePortalData,
  onOpenCodeModal,
}) => {
  const specs = useMemo(() => buildGoogleSheetsWorkbookSpec(data), [data]);
  const [selectedTabIdx, setSelectedTabIdx] = useState(0);
  const [sheetSearch, setSheetSearch] = useState('');
  const [sheetPage, setSheetPage] = useState(1);
  const [targetFolderId, setTargetFolderId] = useState(
    CONFIG.PROJECT_DRIVE_FOLDER_ID
  );
  const [customSheetTitle, setCustomSheetTitle] = useState(
    'CR5-1B_CMD2.0_Master_Database'
  );
  const [activeSpreadsheetId, setActiveSpreadsheetId] = useState(
    CONFIG.SPREADSHEET_ID
  );
  const [pendingMutation, setPendingMutation] = useState<PendingMutation>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    kind: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [lastProvisioned, setLastProvisioned] =
    useState<ProvisionedSheetResult | null>(null);
  const [driveFiles, setDriveFiles] = useState<DriveFileMeta[]>([]);
  const [copiedTsv, setCopiedTsv] = useState(false);

  const currentSpec = specs[selectedTabIdx] || specs[0];
  const totalWorkbookRows = useMemo(
    () => specs.reduce((acc, s) => acc + s.rows.length, 0),
    [specs]
  );

  useEffect(() => {
    setSheetSearch('');
    setSheetPage(1);
  }, [selectedTabIdx]);

  const filteredTabRows = useMemo(() => {
    const q = sheetSearch.trim().toLowerCase();
    if (!q) return currentSpec.rows;
    return currentSpec.rows.filter((row) =>
      row.some((cell) => String(cell || '').toLowerCase().includes(q))
    );
  }, [currentSpec.rows, sheetSearch]);

  const totalTabPages = Math.max(
    1,
    Math.ceil(filteredTabRows.length / SHEET_PAGE_SIZE)
  );
  const safeSheetPage = Math.min(sheetPage, totalTabPages);
  const currentTabSlice = filteredTabRows.slice(
    (safeSheetPage - 1) * SHEET_PAGE_SIZE,
    safeSheetPage * SHEET_PAGE_SIZE
  );

  const handleConfirmMutation = async () => {
    if (!pendingMutation) return;
    const action = pendingMutation;
    setPendingMutation(null);
    setIsWorking(true);
    setStatusBanner(null);

    try {
      if (action.type === 'create_new') {
        const res = await createOrSyncCr51bGoogleSheet(data, {
          targetFolderId: action.folderId,
          sheetTitle: action.title,
        });
        setLastProvisioned(res);
        setActiveSpreadsheetId(res.spreadsheetId);
        setStatusBanner({
          kind: 'success',
          text:
            lang === 'en'
              ? `Created & formatted 10-tab Google Sheet "${res.sheetTitle}" (${res.totalRowsWritten} records) in Drive CR5-1B!`
              : `Đã khởi tạo & định dạng thành công Google Sheet 10 Tab "${res.sheetTitle}" (${res.totalRowsWritten} bản ghi) trên Drive CR5-1B!`,
        });
      } else if (action.type === 'sync_existing') {
        const res = await createOrSyncCr51bGoogleSheet(data, {
          existingSpreadsheetId: action.spreadsheetId,
          targetFolderId: targetFolderId,
        });
        setLastProvisioned(res);
        setStatusBanner({
          kind: 'success',
          text:
            lang === 'en'
              ? `Synchronized all 10 tabs (${res.totalRowsWritten} records) to Google Sheet ${res.spreadsheetId}.`
              : `Đã đồng bộ đầy đủ 10 Tab (${res.totalRowsWritten} bản ghi) lên Google Sheet ${res.spreadsheetId}.`,
        });
      }
    } catch (err: any) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'AUTH_REQUIRED') {
        setStatusBanner({
          kind: 'error',
          text:
            lang === 'en'
              ? 'Please sign in with Google first to create or update Google Sheets in Drive CR5-1B.'
              : 'Vui lòng nhấn "Sign in with Google" trước để tạo hoặc đồng bộ Google Sheet trên Drive CR5-1B.',
        });
      } else {
        setStatusBanner({
          kind: 'error',
          text: msg,
        });
      }
    } finally {
      setIsWorking(false);
    }
  };

  const persistHydratedPortal = async (
    nextData: PortalData,
    extra?: { driveSummary?: unknown; scannedFilesSample?: ScannedDriveFile[] }
  ) => {
    try {
      await fetch('/api/portal/hydrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          portalData: nextData,
          driveSummary: extra?.driveSummary,
          scannedFilesSample: extra?.scannedFilesSample,
        }),
      });
    } catch {
      // Local state still updated
    }
  };

  const handlePullFromSheet = async () => {
    if (!hasToken) {
      setStatusBanner({
        kind: 'error',
        text:
          lang === 'en'
            ? 'Please sign in with Google first to read live data from Google Sheets.'
            : 'Vui lòng đăng nhập Google trước để đọc dữ liệu trực tiếp từ Google Sheet.',
      });
      return;
    }
    setIsWorking(true);
    setStatusBanner(null);
    try {
      const updated = await pullPortalDataFromGoogleSheet(
        activeSpreadsheetId.trim(),
        data
      );
      onUpdatePortalData(updated);
      await persistHydratedPortal(updated);
      setStatusBanner({
        kind: 'success',
        text:
          lang === 'en'
            ? `Loaded live project data from Google Sheet (${activeSpreadsheetId}).`
            : `Đã nạp dữ liệu trực tiếp từ Google Sheet (${activeSpreadsheetId}) vào toàn bộ các phân hệ CR5-1B!`,
      });
    } catch (err) {
      setStatusBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsWorking(false);
    }
  };

  const handleScanDriveFolder = async (folderIdToScan: string) => {
    if (!hasToken) {
      setStatusBanner({
        kind: 'error',
        text:
          lang === 'en'
            ? 'Please sign in with Google first to scan the CR5-1B Drive folder.'
            : 'Vui lòng đăng nhập Google trước để quét thư mục Drive CR5-1B.',
      });
      return;
    }
    setIsWorking(true);
    setStatusBanner(null);
    try {
      const files = await listCr51bDriveFolderFiles(folderIdToScan.trim());
      setDriveFiles(files);
      setStatusBanner({
        kind: 'info',
        text:
          lang === 'en'
            ? `Found ${files.length} items in Drive folder ${folderIdToScan}.`
            : `Đã quét thấy ${files.length} tệp / thư mục con trong Drive CR5-1B (${folderIdToScan}).`,
      });
    } catch (err) {
      setStatusBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsWorking(false);
    }
  };

  const handleRecursiveDriveSyncAndImport = async () => {
    if (!hasToken) {
      setStatusBanner({
        kind: 'error',
        text:
          lang === 'en'
            ? 'Please sign in with Google first to crawl and import CR5-1B Drive data.'
            : 'Vui lòng đăng nhập Google trước để quét đệ quy & nạp dữ liệu mới nhất từ Drive CR5-1B.',
      });
      return;
    }
    setIsWorking(true);
    setStatusBanner({
      kind: 'info',
      text:
        lang === 'en'
          ? 'Scanning CR5-1B Google Drive folders recursively...'
          : 'Đang quét đệ quy toàn bộ thư mục con trên Google Drive CR5-1B...',
    });
    try {
      const rootId = targetFolderId.trim() || CONFIG.PROJECT_DRIVE_FOLDER_ID;
      const extraSeeds =
        rootId === CONFIG.PROJECT_DRIVE_FOLDER_ID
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

      const crawl = await crawlCr51bDriveHierarchy(rootId, undefined, extraSeeds);
      setDriveFiles(
        crawl.files.slice(0, 120).map((f) => ({
          id: f.id,
          name: f.name,
          mimeType: f.mimeType,
          modifiedTime: f.modifiedTime,
          webViewLink: f.webViewLink,
        }))
      );

      let workingData = data;
      const sheetRes = await tryPullMatchingMasterSheet(
        crawl.spreadsheets,
        workingData,
        activeSpreadsheetId.trim()
      );
      if (sheetRes) {
        workingData = sheetRes.hydratedData;
        setActiveSpreadsheetId(sheetRes.spreadsheetId);
      }

      const { updatedData, summary } = mergeDriveFilesIntoPortalData(
        workingData,
        crawl.files,
        {
          totalFolders: crawl.totalFolders,
          masterSpreadsheetId: sheetRes?.spreadsheetId,
        }
      );

      onUpdatePortalData(updatedData);
      await persistHydratedPortal(updatedData, {
        driveSummary: summary,
        scannedFilesSample: crawl.files.slice(0, 300),
      });

      setStatusBanner({
        kind: 'success',
        text:
          lang === 'en'
            ? `Synced ${summary.totalScannedFiles} Drive files (${summary.totalFolders} folders): +${summary.newlyImportedCount} new records, ${summary.updatedExistingCount} updated links, latest date ${summary.newestDriveDate}.`
            : `Đã đồng bộ ${summary.totalScannedFiles} tệp (${summary.totalFolders} thư mục): +${summary.newlyImportedCount} hồ sơ mới, ${summary.updatedExistingCount} cập nhật liên kết, mốc mới nhất ${summary.newestDriveDate}.`,
      });
    } catch (err) {
      setStatusBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsWorking(false);
    }
  };

  const handleDownloadCsv = () => {
    const csvContent = '\uFEFF' + sheetSpecToCsv(currentSpec);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CR5-1B_${currentSpec.sheetName}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyTsv = async () => {
    try {
      await navigator.clipboard.writeText(sheetSpecToTsv(currentSpec));
      setCopiedTsv(true);
      setTimeout(() => setCopiedTsv(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <section
      id="sheets-drive-hub"
      aria-label="Google Sheets and Drive CDE Manager"
      className="space-y-6"
    >
      {/* Top Connection & Provisioning Card */}
      <div className="bg-white border border-[#dce4ee] rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-[#edf1f6]">
          <div>
            <span className="inline-block bg-[#10253e] text-[#e8b900] px-2.5 py-1 rounded text-[10px] font-extrabold uppercase tracking-wider">
              GOOGLE WORKSPACE · DRIVE & SHEETS ENGINE
            </span>
            <h3 className="text-lg font-extrabold text-[#14263d] mt-2">
              {lang === 'en'
                ? '10.3.1 CR5-1B Master Google Sheet Provisioner & Drive Sync'
                : '10.3.1 Khởi tạo & Đồng bộ Google Sheet 10 Tab trên Drive CR5-1B'}
            </h3>
            <p className="text-xs text-[#607086] mt-1 tabular-nums">
              {lang === 'en'
                ? `Target Drive Folder: 1RCbndjpCz5QJNj49CPZXPPFabik4Xb0C · 10 standardized tabs (${totalWorkbookRows} verified records) ready for all portal features.`
                : `Thư mục Drive đích: 1RCbndjpCz5QJNj49CPZXPPFabik4Xb0C · Chuẩn hóa 10 Tab (${totalWorkbookRows} bản ghi xác thực) chạy toàn bộ tính năng dự án CR5-1B.`}
            </p>
          </div>

          {/* Official Google Sign-In / Connected User Controls */}
          <div className="flex flex-wrap items-center gap-3">
            {!hasToken ? (
              <button
                type="button"
                onClick={onGoogleLogin}
                disabled={isSigningIn}
                className="gsi-material-button inline-flex items-center gap-2.5 px-4 py-2.5 bg-white hover:bg-[#f8fafd] text-[#1f1f1f] border border-[#747775] rounded-full text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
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
                    {isSigningIn ? 'Signing in…' : 'Sign in with Google'}
                  </span>
                </div>
              </button>
            ) : (
              <div className="flex items-center gap-2.5 bg-[#f3f6fa] border border-[#dce4ee] px-3.5 py-2 rounded-xl">
                <div className="text-xs">
                  <strong className="text-[#14263d] block">
                    ✓ {user?.email || 'Connected to Google Workspace'}
                  </strong>
                  <span className="text-[11px] text-[#607086]">
                    Drive & Sheets API Ready
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onGoogleLogout}
                  className="ml-2 px-2.5 py-1 text-[11px] font-semibold border border-[#cbd6e3] rounded-md bg-white hover:bg-[#f4f7fb] text-[#14263d] cursor-pointer"
                >
                  {lang === 'en' ? 'Sign out' : 'Đăng xuất'}
                </button>
              </div>
            )}

            <a
              href={CONFIG.DRIVE_ROOT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 text-xs font-semibold border border-[#cbd6e3] rounded-lg bg-white hover:bg-[#f4f7fb] text-[#14263d] whitespace-nowrap shrink-0"
            >
              {lang === 'en'
                ? 'Open Drive CR5-1B Folder ↗'
                : 'Mở thư mục Drive CR5-1B ↗'}
            </a>
          </div>
        </div>

        {/* Configuration Inputs & Action Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
          <div>
            <label
              htmlFor="cr5-drive-folder-id"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#607086] mb-1"
            >
              {lang === 'en'
                ? 'Target CR5-1B Drive Folder ID'
                : 'ID Thư mục Google Drive CR5-1B'}
            </label>
            <input
              id="cr5-drive-folder-id"
              type="text"
              value={targetFolderId}
              onChange={(e) => setTargetFolderId(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono border border-[#cbd6e3] rounded-lg bg-[#f8fafc] text-[#14263d]"
            />
          </div>

          <div>
            <label
              htmlFor="cr5-new-sheet-title"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#607086] mb-1"
            >
              {lang === 'en'
                ? 'New Google Sheet Name (10 Tabs)'
                : 'Tên file Google Sheet mới (Chuẩn 10 Tab)'}
            </label>
            <input
              id="cr5-new-sheet-title"
              type="text"
              value={customSheetTitle}
              onChange={(e) => setCustomSheetTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono border border-[#cbd6e3] rounded-lg bg-white text-[#14263d]"
            />
          </div>

          <div>
            <label
              htmlFor="cr5-active-sheet-id"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#607086] mb-1"
            >
              {lang === 'en'
                ? 'Active Google Spreadsheet ID'
                : 'ID Google Sheet hiện tại để đồng bộ'}
            </label>
            <input
              id="cr5-active-sheet-id"
              type="text"
              value={activeSpreadsheetId}
              onChange={(e) => setActiveSpreadsheetId(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono border border-[#cbd6e3] rounded-lg bg-white text-[#14263d]"
            />
          </div>
        </div>

        {/* Primary Action Bar */}
        <div className="flex flex-wrap items-center gap-2.5 mt-5 pt-4 border-t border-[#edf1f6]">
          <button
            type="button"
            disabled={isWorking}
            onClick={() =>
              setPendingMutation({
                type: 'create_new',
                title:
                  customSheetTitle.trim() || 'CR5-1B_CMD2.0_Master_Database',
                folderId:
                  targetFolderId.trim() || CONFIG.PROJECT_DRIVE_FOLDER_ID,
              })
            }
            className="px-4 py-2.5 text-xs font-bold bg-[#e8b900] hover:bg-[#d8ac00] text-[#10253e] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {lang === 'en'
              ? '+ Create 10-Tab Google Sheet in Drive CR5-1B'
              : '+ Tạo Google Sheet 10 Tab mới trên Drive CR5-1B'}
          </button>

          <button
            type="button"
            disabled={isWorking}
            onClick={() =>
              setPendingMutation({
                type: 'sync_existing',
                spreadsheetId:
                  activeSpreadsheetId.trim() || CONFIG.SPREADSHEET_ID,
              })
            }
            className="px-4 py-2.5 text-xs font-semibold bg-[#10253e] hover:bg-[#1b3a5f] text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {lang === 'en'
              ? 'Sync 10 Tabs to Active Sheet'
              : 'Đồng bộ 10 Tab vào Sheet hiện tại'}
          </button>

          <button
            type="button"
            disabled={isWorking}
            onClick={handlePullFromSheet}
            className="px-3.5 py-2.5 text-xs font-semibold border border-[#cbd6e3] bg-white hover:bg-[#f4f7fb] text-[#14263d] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {lang === 'en'
              ? 'Read Data from Google Sheet'
              : 'Nạp dữ liệu từ Google Sheet'}
          </button>

          <button
            type="button"
            disabled={isWorking}
            onClick={() => handleScanDriveFolder(targetFolderId)}
            className="px-3.5 py-2.5 text-xs font-semibold border border-[#cbd6e3] bg-white hover:bg-[#f4f7fb] text-[#14263d] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {lang === 'en'
              ? 'Scan Drive Folder CR5-1B'
              : 'Quét thư mục Drive CR5-1B'}
          </button>

          <button
            type="button"
            disabled={isWorking}
            onClick={handleRecursiveDriveSyncAndImport}
            className="px-3.5 py-2.5 text-xs font-bold border border-[#1d4d83] bg-[#eaf2fb] hover:bg-[#dce9f9] text-[#10253e] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {lang === 'en'
              ? '⟳ Recursive Crawl & Import All Drive Data'
              : '⟳ Quét đệ quy & Nạp dữ liệu mới nhất từ Drive'}
          </button>

          <button
            type="button"
            onClick={onOpenCodeModal}
            className="ml-auto px-3.5 py-2.5 text-xs font-semibold border border-[#cbd6e3] bg-[#f8fafc] hover:bg-[#eef3f9] text-[#1d4d83] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'en'
              ? 'Apps Script Auto-Setup (Code.gs) →'
              : 'Mã Code.gs tự tạo Sheet trên Drive →'}
          </button>
        </div>

        {statusBanner && (
          <div
            role="status"
            className={`mt-4 p-3.5 rounded-xl text-xs font-medium border flex items-center justify-between gap-3 ${
              statusBanner.kind === 'success'
                ? 'bg-[#e0f4e8] border-[#9fd7b6] text-[#1b5636]'
                : statusBanner.kind === 'error'
                ? 'bg-[#fdeceb] border-[#f5b5b0] text-[#8c271e]'
                : 'bg-[#eaf2fb] border-[#b6d0ef] text-[#1d4d83]'
            }`}
          >
            <span>{statusBanner.text}</span>
            {lastProvisioned && (
              <a
                href={lastProvisioned.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline whitespace-nowrap shrink-0"
              >
                {lang === 'en'
                  ? 'Open Google Sheet ↗'
                  : 'Mở Google Sheet vừa tạo ↗'}
              </a>
            )}
          </div>
        )}
      </div>

      {/* Live Drive Folder Files (when scanned) */}
      {driveFiles.length > 0 && (
        <div className="bg-white border border-[#dce4ee] rounded-2xl p-6">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h4 className="text-sm font-bold text-[#14263d]">
              {lang === 'en'
                ? `Files & Subfolders in CR5-1B Drive (${driveFiles.length})`
                : `Danh sách Tệp & Thư mục thực tế trên Drive CR5-1B (${driveFiles.length})`}
            </h4>
            <button
              type="button"
              onClick={() =>
                handleScanDriveFolder(CONFIG.MAIN_CONSTRUCTION_FOLDER_ID)
              }
              className="text-xs font-semibold text-[#1d4d83] hover:underline cursor-pointer"
            >
              {lang === 'en'
                ? 'Scan 06. Main construction subfolder →'
                : 'Quét thư mục 06. Main construction →'}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto">
            {driveFiles.map((f) => {
              const isFolder =
                f.mimeType === 'application/vnd.google-apps.folder';
              return (
                <div
                  key={f.id}
                  className="p-3 rounded-lg border border-[#e8edf4] bg-[#f8fafd] flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono text-[#607086] block">
                      {isFolder ? 'FOLDER' : 'FILE'} · {f.id.slice(0, 10)}…
                    </span>
                    <strong className="text-[#14263d] truncate block">
                      {f.name}
                    </strong>
                  </div>
                  {isFolder ? (
                    <button
                      type="button"
                      onClick={() => handleScanDriveFolder(f.id)}
                      className="px-2.5 py-1 text-[11px] font-semibold bg-white border border-[#cbd6e3] rounded hover:bg-[#eef3f9] shrink-0 cursor-pointer"
                    >
                      {lang === 'en' ? 'Open' : 'Mở'}
                    </button>
                  ) : (
                    f.webViewLink && (
                      <a
                        href={f.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 text-[11px] font-semibold text-[#1d4d83] hover:underline shrink-0"
                      >
                        ↗
                      </a>
                    )
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive 10-Tab Google Sheet Workbook Preview & Exporter */}
      <div className="bg-white border border-[#dce4ee] rounded-2xl overflow-hidden">
        <div className="p-5 bg-[#10253e] text-white flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#e8b900]">
              10.3.2 CR5-1B · 10-TAB GOOGLE SHEETS DATABASE SCHEMA
            </span>
            <h4 className="text-base font-bold mt-0.5">
              {String(selectedTabIdx + 1).padStart(2, '0')}.{' '}
              {lang === 'en' ? currentSpec.titleEn : currentSpec.titleVi}
            </h4>
            <p className="text-xs text-[#aabbd0] mt-0.5">
              {lang === 'en'
                ? currentSpec.descriptionEn
                : currentSpec.descriptionVi}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              aria-label="Filter active sheet tab"
              value={sheetSearch}
              onChange={(e) => {
                setSheetSearch(e.target.value);
                setSheetPage(1);
              }}
              placeholder={
                lang === 'en'
                  ? `Search in ${currentSpec.sheetName}...`
                  : `Tìm trong tab ${currentSpec.sheetName}...`
              }
              className="px-3 py-1.5 text-xs rounded-lg bg-white/10 text-white placeholder:text-white/60 border border-white/20 focus:outline-none focus:border-[#e8b900]"
            />
            <button
              type="button"
              onClick={handleCopyTsv}
              className="px-3 py-1.5 text-xs font-bold bg-[#e8b900] text-[#10253e] hover:bg-[#f2c400] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedTsv
                ? lang === 'en'
                  ? '✓ Copied TSV for Sheets'
                  : '✓ Đã chép TSV (Dán vào Sheet)'
                : lang === 'en'
                ? 'Copy Tab TSV'
                : 'Sao chép TSV (Dán thẳng vào Sheet)'}
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="px-3 py-1.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'en'
                ? `Download ${currentSpec.sheetName}.csv`
                : `Tải ${currentSpec.sheetName}.csv`}
            </button>
          </div>
        </div>

        {/* 10 Sheet Tabs Selector */}
        <div
          role="tablist"
          aria-label="Google Sheet tabs"
          className="flex items-center gap-1.5 px-4 py-2.5 bg-[#f4f7fb] border-b border-[#dce4ee] overflow-x-auto"
        >
          {specs.map((spec, idx) => {
            const active = idx === selectedTabIdx;
            return (
              <button
                key={spec.sheetName}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSelectedTabIdx(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 tabular-nums ${
                  active
                    ? 'bg-[#10253e] text-[#e8b900]'
                    : 'bg-white text-[#14263d] border border-[#dce4ee] hover:bg-[#eef3f9]'
                }`}
              >
                <span className="text-[10px] opacity-80">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span>{spec.sheetName}</span>
                <span
                  className={`px-1.5 py-0.2 rounded text-[10px] ${
                    active
                      ? 'bg-white/15 text-white'
                      : 'bg-[#f3f6fa] text-[#607086]'
                  }`}
                >
                  {spec.rows.length}
                </span>
              </button>
            );
          })}
        </div>

        {/* Spreadsheet Grid Preview */}
        <div className="overflow-x-auto max-h-[460px]">
          <table className="w-full border-collapse text-xs min-w-[920px]">
            <thead className="sticky top-0 z-10">
              <tr className="bg-[#10253e] text-[#e8b900] font-mono text-[11px] border-b border-[#dce4ee]">
                <th className="py-2.5 px-3 text-center w-12 bg-[#0b1b2e] text-white/70">
                  #
                </th>
                {currentSpec.headers.map((h, colIdx) => (
                  <th
                    key={h}
                    className="py-2.5 px-3 text-left border-l border-white/15 whitespace-nowrap"
                  >
                    <span className="text-[10px] text-white/60 mr-1.5">
                      {String.fromCharCode(65 + colIdx)}
                    </span>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8edf4]">
              {currentTabSlice.length > 0 ? (
                currentTabSlice.map((row, rIdx) => {
                  const absoluteRowNum =
                    (safeSheetPage - 1) * SHEET_PAGE_SIZE + rIdx + 2;
                  return (
                    <tr key={rIdx} className="hover:bg-[#f8fafd]">
                      <td className="py-2 px-3 text-center font-mono text-[11px] text-[#607086] bg-[#f8fafc] border-r border-[#e8edf4] tabular-nums">
                        {absoluteRowNum}
                      </td>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className="py-2 px-3 align-top border-r border-[#f0f4f8] max-w-[280px] truncate text-[#14263d]"
                          title={cell}
                        >
                          {cell.startsWith('http') ? (
                            <a
                              href={cell}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#1d4d83] hover:underline font-mono"
                            >
                              {cell.slice(0, 38)}… ↗
                            </a>
                          ) : (
                            cell || '—'
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={currentSpec.headers.length + 1}
                    className="py-8 text-center text-[#607086]"
                  >
                    {lang === 'en'
                      ? 'No rows match the search query in this tab.'
                      : 'Không có dòng dữ liệu nào khớp từ khóa tìm kiếm trong tab này.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 bg-[#f8fafc] border-t border-[#dce4ee] text-xs text-[#607086] flex flex-wrap items-center justify-between gap-3 tabular-nums">
          <span>
            {lang === 'en'
              ? `Tab "${currentSpec.sheetName}": ${currentSpec.headers.length} columns × ${filteredTabRows.length} rows (Page ${safeSheetPage}/${totalTabPages})`
              : `Tab "${currentSpec.sheetName}": ${currentSpec.headers.length} cột × ${filteredTabRows.length} dòng (Trang ${safeSheetPage}/${totalTabPages})`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safeSheetPage <= 1}
              onClick={() => setSheetPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 text-xs font-semibold border border-[#cbd6e3] rounded bg-white hover:bg-[#eef3f9] disabled:opacity-45 cursor-pointer"
            >
              {lang === 'en' ? '← Prev' : '← Trước'}
            </button>
            <button
              type="button"
              disabled={safeSheetPage >= totalTabPages}
              onClick={() =>
                setSheetPage((p) => Math.min(totalTabPages, p + 1))
              }
              className="px-2.5 py-1 text-xs font-semibold border border-[#cbd6e3] rounded bg-white hover:bg-[#eef3f9] disabled:opacity-45 cursor-pointer"
            >
              {lang === 'en' ? 'Next →' : 'Tiếp →'}
            </button>
          </div>
        </div>
      </div>

      {/* Mandatory User Confirmation Modal before Mutating Google Drive / Sheets */}
      {pendingMutation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirmMutationTitle"
          className="fixed inset-0 z-50 bg-[#10253e]/60 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl p-6 w-full max-w-[500px] text-[#14263d] shadow-xl space-y-4">
            <h3
              id="confirmMutationTitle"
              className="text-base font-bold text-[#14263d]"
            >
              {pendingMutation.type === 'create_new'
                ? lang === 'en'
                  ? 'Confirm creating new Google Sheet in Drive CR5-1B?'
                  : 'Xác nhận khởi tạo Google Sheet mới trên Drive CR5-1B?'
                : lang === 'en'
                ? 'Confirm updating existing Google Sheet?'
                : 'Xác nhận ghi & đồng bộ dữ liệu lên Google Sheet?'}
            </h3>

            <div className="p-3.5 rounded-xl bg-[#f4f7fb] border border-[#dce4ee] text-xs space-y-1.5">
              {pendingMutation.type === 'create_new' ? (
                <>
                  <p>
                    <strong>
                      {lang === 'en' ? 'Action:' : 'Thao tác:'}
                    </strong>{' '}
                    {lang === 'en'
                      ? `Create spreadsheet "${pendingMutation.title}" and populate 10 tabs.`
                      : `Tạo mới tệp Google Sheet "${pendingMutation.title}" và ghi 10 Tab chuẩn.`}
                  </p>
                  <p>
                    <strong>
                      {lang === 'en'
                        ? 'Target Drive Folder:'
                        : 'Thư mục Drive đích:'}
                    </strong>{' '}
                    <span className="font-mono">{pendingMutation.folderId}</span>
                  </p>
                </>
              ) : (
                <>
                  <p>
                    <strong>
                      {lang === 'en' ? 'Action:' : 'Thao tác:'}
                    </strong>{' '}
                    {lang === 'en'
                      ? 'Update/overwrite 10 project tabs with current CR5-1B portal records.'
                      : 'Cập nhật / ghi đè 10 Tab dữ liệu chuẩn của dự án CR5-1B.'}
                  </p>
                  <p>
                    <strong>
                      {lang === 'en'
                        ? 'Target Spreadsheet ID:'
                        : 'ID Google Sheet:'}
                    </strong>{' '}
                    <span className="font-mono">
                      {pendingMutation.spreadsheetId}
                    </span>
                  </p>
                </>
              )}
              <p>
                <strong>
                  {lang === 'en'
                    ? 'Affected Tabs & Rows:'
                    : 'Phạm vi dữ liệu:'}
                </strong>{' '}
                10 Tabs (MC_Info, MC_AreaProgress, MC_Weekly, MC_Daily, MC_Focus,
                MC_Monitoring, MC_Issues, HoSo, MC_Payment, MC_DriveFiles) ·{' '}
                {totalWorkbookRows} {lang === 'en' ? 'rows' : 'bản ghi'}.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPendingMutation(null)}
                className="px-4 py-2 text-xs font-semibold border border-[#cbd6e3] rounded-lg bg-white hover:bg-[#f4f7fb] cursor-pointer"
              >
                {lang === 'en' ? 'Cancel' : 'Hủy bỏ'}
              </button>
              <button
                type="button"
                onClick={handleConfirmMutation}
                className="px-4 py-2 text-xs font-bold bg-[#e8b900] hover:bg-[#d8ac00] text-[#10253e] rounded-lg cursor-pointer"
              >
                {lang === 'en' ? 'Confirm & Execute' : 'Xác nhận thực hiện'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
