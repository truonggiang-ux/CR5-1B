import {
  type PortalData,
  type StandardRecord,
  type SubmittalRecord,
  computeDashboardStats,
  dateKey,
  extractDriveId,
  CONFIG,
} from './cr5PortalData.ts';
import {
  buildInitialElevationFloors,
  buildInitialZones2D,
  buildInitialWbsSchedule,
  type ElevationFloorSpec,
  type Zone2DItem,
  type WbsMilestoneItem,
  type KanbanColumnId,
} from './cr5WbsAndZonesData.ts';

export interface ScannedDriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  modifiedDateVn: string;
  webViewLink?: string;
  folderId: string;
  folderPath: string;
  ownerName?: string;
  sizeBytes?: number;
}

export interface ExtractedFloorUpdate {
  floorCode: string;
  structurePct?: number;
  finishesPct?: number;
  mepPct?: number;
  fqmAcceptancePct?: number;
  statusTagVi?: string;
  statusTagEn?: string;
}

export interface ExtractedZone2DUpdate {
  zoneId: string;
  completionPct?: number;
  kanbanStatus?: KanbanColumnId;
  itpLevel?: 0 | 1 | 2 | 3 | 4;
  noteVi?: string;
  noteEn?: string;
}

export interface ExtractedWbsUpdate {
  id: string;
  actualPct?: number;
  status?: 'done' | 'active' | 'upcoming';
  forecastFinish?: string;
  titleVi?: string;
  titleEn?: string;
}

export interface ExtractedDailyReportSummary {
  fileId: string;
  fileName: string;
  fileUrl: string;
  reportDate: string; // dd/MM/yyyy
  manpowerTotal?: number;
  summaryVi: string;
  summaryEn: string;
  zoneUpdates?: Array<{
    areaIndex: number;
    actual?: number;
    workVi?: string;
    workEn?: string;
  }>;
  floorUpdates?: ExtractedFloorUpdate[];
  zone2DUpdates?: ExtractedZone2DUpdate[];
  wbsUpdates?: ExtractedWbsUpdate[];
}

export type DriveTargetModule =
  | 'daily'
  | 'weekly'
  | 'submittals'
  | 'issues'
  | 'monitoring'
  | 'payment'
  | 'info';

export interface DriveFileClassification {
  module: DriveTargetModule;
  submittalType?: 'Shopdrawing' | 'Vat lieu' | 'Bien phap thi cong';
  owner: string;
  ownerEn: string;
  status: 'Da duyet' | 'Dang xem xet';
  extractedDate: string;
  code: string;
}

export interface DriveImportedFilePreview {
  fileId: string;
  name: string;
  module: DriveTargetModule;
  folderPath: string;
  dateVn: string;
  url: string;
  action: 'added' | 'updated';
}

export interface DriveSyncMergeSummary {
  totalScannedFiles: number;
  totalFolders: number;
  newestDriveDate: string;
  newlyImportedCount: number;
  updatedExistingCount: number;
  moduleAdds: Record<DriveTargetModule, number>;
  importedItems: DriveImportedFilePreview[];
  extractedDailyReport?: ExtractedDailyReportSummary | null;
  updatedFloorsCount?: number;
  updatedZonesCount?: number;
  updatedWbsCount?: number;
  aiParseWarning?: string;
}

export function formatIsoToVnDate(iso?: string): string {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: CONFIG.TIMEZONE,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).formatToParts(dt);
    const day = parts.find((p) => p.type === 'day')?.value || '';
    const month = parts.find((p) => p.type === 'month')?.value || '';
    const year = parts.find((p) => p.type === 'year')?.value || '';
    if (day && month && year) return `${day}/${month}/${year}`;
  } catch {
    // Fallback UTC formatting
  }
  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const yyyy = String(dt.getFullYear());
  return `${dd}/${mm}/${yyyy}`;
}

export function normalizeVnDate(raw?: string): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  const dmy = s.match(/^([0-3]\d)[-/.]([01]\d)[-/.](20\d{2})$/);
  if (dmy) return `${dmy[1]}/${dmy[2]}/${dmy[3]}`;
  const ymd = s.match(/^(20\d{2})[-/.]([01]\d)[-/.]([0-3]\d)$/);
  if (ymd) return `${ymd[3]}/${ymd[2]}/${ymd[1]}`;
  return s;
}

export function extractDateFromFileNameOrModified(
  name: string,
  modifiedTime?: string
): string {
  const s = String(name || '');
  // Match DD-MM-YYYY, DD/MM/YYYY, DD.MM.YYYY
  const dmy = s.match(/(?:^|[^\d])([0-3]\d)[-/.]([01]\d)[-/.](20\d{2})(?:[^\d]|$)/);
  if (dmy) {
    const d = Number(dmy[1]);
    const m = Number(dmy[2]);
    if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
      return `${dmy[1]}/${dmy[2]}/${dmy[3]}`;
    }
  }

  // Match YYYY-MM-DD or YYYY.MM.DD or YYYY_MM_DD
  const ymd = s.match(/(?:^|[^\d])(20\d{2})[-._/]([01]\d)[-._/]([0-3]\d)(?:[^\d]|$)/);
  if (ymd) {
    const m = Number(ymd[2]);
    const d = Number(ymd[3]);
    if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
      return `${ymd[3]}/${ymd[2]}/${ymd[1]}`;
    }
  }

  // Match compact YYYYMMDD
  const compactYmd = s.match(/(?:^|[^\d])(20\d{2})([01]\d)([0-3]\d)(?:[^\d]|$)/);
  if (compactYmd) {
    const m = Number(compactYmd[2]);
    const d = Number(compactYmd[3]);
    if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
      return `${compactYmd[3]}/${compactYmd[2]}/${compactYmd[1]}`;
    }
  }

  // Match compact YYMMDD prefix common in daily reports (e.g. "261209-CR5-1B-Daily Report.pdf")
  const compactYymmdd = s.match(/(?:^|[^\d])(2[4-9])(0[1-9]|1[0-2])([0-3]\d)(?:[^\d]|$)/);
  if (compactYymmdd) {
    const yy = Number(compactYymmdd[1]);
    const m = Number(compactYymmdd[2]);
    const d = Number(compactYymmdd[3]);
    if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
      return `${compactYymmdd[3]}/${compactYymmdd[2]}/20${yy}`;
    }
  }

  const fromMod = formatIsoToVnDate(modifiedTime);
  return fromMod || '31/10/2026';
}

function normalizeAscii(str: string): string {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();
}

function inferCodeFromFilename(
  name: string,
  prefix: string,
  fileId: string
): string {
  const cleaned = name.replace(/\.[^.]+$/, '').trim();
  const explicit = cleaned.match(
    /(CR5-1B[-_][A-Z0-9-]+|MOMCM[-_A-Z0-9]+|RFI[-_0-9]+|VO[-_0-9]+|IPC[-_0-9]+|NCR[-_0-9]+)/i
  );
  if (explicit) {
    return explicit[1].toUpperCase().replace(/_/g, '-');
  }
  const shortId = fileId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();
  return `${prefix}-${shortId || 'DRV'}`;
}

export function classifyDriveFile(
  file: ScannedDriveFile
): DriveFileClassification {
  const pathNorm = normalizeAscii(file.folderPath);
  const nameNorm = normalizeAscii(file.name);
  const combined = `${pathNorm} ${nameNorm}`;
  const extractedDate = extractDateFromFileNameOrModified(
    file.name,
    file.modifiedTime
  );

  // Infer Owner
  let owner = 'VICONS';
  let ownerEn = 'VICONS';
  if (/fqm|tu van|giam sat|supervision/.test(combined)) {
    owner = 'FQM';
    ownerEn = 'FQM';
  } else if (/phu my hung|\bpmh\b|chu dau tu|legal|phap ly|gp/.test(combined)) {
    owner = 'Phú Mỹ Hưng';
    ownerEn = 'Phu My Hung';
  } else if (/thinh phat|quan trac|monitoring/.test(combined)) {
    owner = 'Thịnh Phát / VICONS';
    ownerEn = 'Thinh Phat / VICONS';
  } else if (/swa|tw-asia|asp|wtd|thiet ke|design/.test(combined)) {
    owner = 'Tư vấn Thiết kế';
    ownerEn = 'Design Consultant';
  }

  // Infer Status
  const isExplicitReview =
    /pending|review|dang xem xet|cho duyet|wip|draft|chua duyet/.test(nameNorm);
  const isExplicitApproved =
    /approved|da duyet|signed|da ky|issued|ban hanh|final/.test(nameNorm);

  // 1. Daily Reports
  if (
    /bao cao ngay|daily report|nhat ky|bcn\b|05\. report/.test(combined) &&
    !/weekly|bao cao tuan|momcm/.test(nameNorm)
  ) {
    return {
      module: 'daily',
      owner: owner === 'Tư vấn Thiết kế' ? 'VICONS' : owner,
      ownerEn: ownerEn === 'Design Consultant' ? 'VICONS' : ownerEn,
      status: isExplicitReview ? 'Dang xem xet' : 'Da duyet',
      extractedDate,
      code: inferCodeFromFilename(file.name, 'CR5-1B-DR', file.id),
    };
  }

  // 2. Weekly Reports & HSE Patrol
  if (
    /bao cao tuan|weekly|momcm|meeting minutes|bien ban hop|site patrol|10\. meeting|hse/.test(
      combined
    )
  ) {
    return {
      module: 'weekly',
      owner: /fqm/.test(combined) ? 'VICONS / FQM' : owner,
      ownerEn: /fqm/.test(combined) ? 'VICONS / FQM' : ownerEn,
      status: isExplicitReview ? 'Dang xem xet' : 'Da duyet',
      extractedDate,
      code: inferCodeFromFilename(file.name, 'CR5-1B-WK', file.id),
    };
  }

  // 3. Issues / RFI / VO / NCR
  if (
    /\brfi\b|\bvo\b|\bve\b|variation|phat sinh|\bncr\b|defect|15\. rfi|17\. vo/.test(
      combined
    )
  ) {
    return {
      module: 'issues',
      owner,
      ownerEn,
      status: isExplicitApproved ? 'Da duyet' : 'Dang xem xet',
      extractedDate,
      code: inferCodeFromFilename(file.name, 'CR5-1B-RFI', file.id),
    };
  }

  // 4. Monitoring
  if (/quan trac|monitoring|lun|nghieng|las-xd|07\. document/.test(combined)) {
    return {
      module: 'monitoring',
      owner: 'Thịnh Phát / VICONS',
      ownerEn: 'Thinh Phat / VICONS',
      status: isExplicitReview ? 'Dang xem xet' : 'Da duyet',
      extractedDate,
      code: inferCodeFromFilename(file.name, 'CR5-1B-MON', file.id),
    };
  }

  // 5. Payment & Contract
  if (
    /\bipc\b|thanh toan|payment|hop dong|contract|phu luc|26-cc-0141|01\. contract/.test(
      combined
    )
  ) {
    return {
      module: 'payment',
      owner: /pmh|phu my hung/.test(combined) ? 'Phú Mỹ Hưng' : 'VICONS / FQM',
      ownerEn: /pmh|phu my hung/.test(combined)
        ? 'Phu My Hung'
        : 'VICONS / FQM',
      status: isExplicitReview ? 'Dang xem xet' : 'Da duyet',
      extractedDate,
      code: inferCodeFromFilename(file.name, 'CR5-1B-PAY', file.id),
    };
  }

  // 6. General Info / Legal / Master Schedule / Perspective
  if (
    /legal|phap ly|quy hoach|gpxd|giay phep|qsd|phoi canh|master schedule|tien do tong|01\. legal|00\./.test(
      combined
    )
  ) {
    return {
      module: 'info',
      owner: 'Phú Mỹ Hưng',
      ownerEn: 'Phu My Hung',
      status: 'Da duyet',
      extractedDate,
      code: inferCodeFromFilename(file.name, 'INF-DRV', file.id),
    };
  }

  // 7. Submittals (MAS / MS / SD)
  let submittalType: 'Shopdrawing' | 'Vat lieu' | 'Bien phap thi cong' =
    'Shopdrawing';
  if (
    /08\. material|vat lieu|\bmas\b|material|sample|trinh mau|co\/cq/.test(
      combined
    )
  ) {
    submittalType = 'Vat lieu';
  } else if (
    /11\. method|bien phap|method statement|\bms\b|\bds\b|\bitp\b/.test(
      combined
    )
  ) {
    submittalType = 'Bien phap thi cong';
  }

  return {
    module: 'submittals',
    submittalType,
    owner: 'VICONS',
    ownerEn: 'VICONS',
    status: isExplicitApproved ? 'Da duyet' : 'Dang xem xet',
    extractedDate,
    code: inferCodeFromFilename(
      file.name,
      submittalType === 'Vat lieu'
        ? 'CR5-1B-MAS'
        : submittalType === 'Bien phap thi cong'
        ? 'CR5-1B-MS'
        : 'CR5-1B-SD',
      file.id
    ),
  };
}

export function isNewerVnDate(candidate: string, baseline: string): boolean {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(candidate)) return false;
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(baseline)) return true;
  return dateKey(candidate) > dateKey(baseline);
}

/**
 * Merges real Drive files (and optional AI/parser-extracted latest Daily Report summary)
 * into PortalData without duplicating existing records.
 */
export function mergeDriveFilesIntoPortalData(
  currentData: PortalData,
  scannedFiles: ScannedDriveFile[],
  options?: {
    totalFolders?: number;
    masterSpreadsheetId?: string;
    extractedDailyReport?: ExtractedDailyReportSummary | null;
    preserveExistingDriveCountMin?: boolean;
  }
): {
  updatedData: PortalData;
  summary: DriveSyncMergeSummary;
} {
  const nonFolderFiles = scannedFiles.filter(
    (f) => f.mimeType !== 'application/vnd.google-apps.folder'
  );

  // Build existing lookup sets across all modules
  const existingIdsByUrl = new Map<string, { module: DriveTargetModule; idx: number }>();
  const existingTitlesNorm = new Set<string>();
  const existingCodes = new Set<string>();

  const stdModules: Array<Exclude<DriveTargetModule, 'submittals'>> = [
    'info',
    'weekly',
    'daily',
    'issues',
    'monitoring',
    'payment',
  ];

  const nextTables = {
    info: [...currentData.tables.info],
    weekly: [...currentData.tables.weekly],
    daily: [...currentData.tables.daily],
    focus: [...currentData.tables.focus],
    monitoring: [...currentData.tables.monitoring],
    issues: [...currentData.tables.issues],
    payment: [...currentData.tables.payment],
    submittals: [...currentData.tables.submittals],
  };

  stdModules.forEach((mod) => {
    nextTables[mod].forEach((rec, idx) => {
      const fid = extractDriveId(rec.SourceRef);
      if (fid) existingIdsByUrl.set(fid, { module: mod, idx });
      existingCodes.add(rec.ID.trim().toUpperCase());
      existingTitlesNorm.add(normalizeAscii(rec.Title));
    });
  });

  nextTables.submittals.forEach((sub, idx) => {
    const fid = extractDriveId(sub.fileUrl);
    if (fid) existingIdsByUrl.set(fid, { module: 'submittals', idx });
    existingCodes.add(sub.code.trim().toUpperCase());
    existingTitlesNorm.add(normalizeAscii(sub.title));
  });

  const moduleAdds: Record<DriveTargetModule, number> = {
    daily: 0,
    weekly: 0,
    submittals: 0,
    issues: 0,
    monitoring: 0,
    payment: 0,
    info: 0,
  };
  const importedItems: DriveImportedFilePreview[] = [];
  let updatedExistingCount = 0;
  let newestDriveDate = currentData.stats.overallVerifiedDate || '31/10/2026';

  const newStdByModule: Record<Exclude<DriveTargetModule, 'submittals'>, StandardRecord[]> = {
    daily: [],
    weekly: [],
    issues: [],
    monitoring: [],
    payment: [],
    info: [],
  };
  const newSubmittals: SubmittalRecord[] = [];

  // Sort scanned files newest first so prepended items stay ordered cleanly
  const sortedFiles = [...nonFolderFiles].sort((a, b) => {
    const da = extractDateFromFileNameOrModified(a.name, a.modifiedTime);
    const db = extractDateFromFileNameOrModified(b.name, b.modifiedTime);
    return dateKey(db).localeCompare(dateKey(da));
  });

  for (const file of sortedFiles) {
    // Skip internal portal Master Sheet files from creating duplicate submittal rows
    const isGoogleSheet =
      file.mimeType === 'application/vnd.google-apps.spreadsheet' &&
      /CR5-1B_CMD2\.0_Master_Database/i.test(file.name);
    if (isGoogleSheet) continue;

    const cls = classifyDriveFile(file);
    const fileUrl =
      file.webViewLink || `https://drive.google.com/file/d/${file.id}/view`;

    if (
      (cls.module === 'daily' || cls.module === 'weekly' || cls.module === 'submittals') &&
      isNewerVnDate(cls.extractedDate, newestDriveDate)
    ) {
      newestDriveDate = cls.extractedDate;
    }

    const existingHit = existingIdsByUrl.get(file.id);
    const titleNorm = normalizeAscii(file.name);

    if (existingHit) {
      // Update modified link/date metadata on existing record
      if (existingHit.module === 'submittals') {
        const cur = nextTables.submittals[existingHit.idx];
        if (cur && cur.modifiedDate !== file.modifiedDateVn) {
          nextTables.submittals[existingHit.idx] = {
            ...cur,
            modifiedDate: file.modifiedDateVn,
            fileUrl: fileUrl || cur.fileUrl,
          };
          updatedExistingCount++;
        }
      } else {
        const cur = nextTables[existingHit.module][existingHit.idx];
        if (cur && (!cur.SourceRef || cur.SourceRef !== fileUrl)) {
          nextTables[existingHit.module][existingHit.idx] = {
            ...cur,
            SourceRef: fileUrl,
          };
          updatedExistingCount++;
        }
      }
      continue;
    }

    if (existingTitlesNorm.has(titleNorm)) {
      continue;
    }

    // Deduplicate code if colliding
    let finalCode = cls.code;
    if (existingCodes.has(finalCode.toUpperCase())) {
      finalCode = `${cls.code}-${file.id.slice(0, 4).toUpperCase()}`;
    }
    existingCodes.add(finalCode.toUpperCase());
    existingTitlesNorm.add(titleNorm);

    if (cls.module === 'submittals') {
      const newSub: SubmittalRecord = {
        id: `DRV-${file.id.slice(0, 10)}`,
        code: finalCode,
        revision: '00',
        type: cls.submittalType || 'Shopdrawing',
        packageName: CONFIG.DEFAULT_PACKAGE_LABEL,
        title: file.name,
        titleEn: file.name,
        contractor: cls.owner,
        submitDate: cls.extractedDate,
        dueDate: cls.extractedDate,
        modifiedDate: file.modifiedDateVn,
        reviewer: 'Ban QLDA CR5-1B',
        reviewerEn: 'CR5-1B Project Management',
        status: cls.status,
        importedFromDrive: true,
        resultNote: `Đồng bộ trực tiếp từ Drive: ${file.folderPath} (Cập nhật ${file.modifiedDateVn})`,
        resultNoteEn: `Synced from Google Drive: ${file.folderPath} (Modified ${file.modifiedDateVn})`,
        fileUrl,
      };
      newSubmittals.push(newSub);
      moduleAdds.submittals++;
      importedItems.push({
        fileId: file.id,
        name: file.name,
        module: 'submittals',
        folderPath: file.folderPath,
        dateVn: cls.extractedDate,
        url: fileUrl,
        action: 'added',
      });
    } else {
      const newRec: StandardRecord = {
        ID: finalCode,
        Title: file.name,
        TitleEn: file.name,
        Detail: `Tệp đồng bộ trực tiếp từ Google Drive (${file.folderPath}) · Ngày hồ sơ: ${cls.extractedDate} · Cập nhật Drive: ${file.modifiedDateVn}`,
        DetailEn: `Synced from Google Drive (${file.folderPath}) · Document date: ${cls.extractedDate} · Drive modified: ${file.modifiedDateVn}`,
        Owner: cls.owner,
        OwnerEn: cls.ownerEn,
        Status: cls.status,
        Due: cls.extractedDate,
        SourceRef: fileUrl,
        Category: file.folderPath.split('/').pop()?.trim() || 'Google Drive',
        CategoryEn: file.folderPath.split('/').pop()?.trim() || 'Google Drive',
      };
      newStdByModule[cls.module].push(newRec);
      moduleAdds[cls.module]++;
      importedItems.push({
        fileId: file.id,
        name: file.name,
        module: cls.module,
        folderPath: file.folderPath,
        dateVn: cls.extractedDate,
        url: fileUrl,
        action: 'added',
      });
    }
  }

  // Merge extracted daily report summary if provided
  let nextAreaProgress = [...currentData.areaProgress];
  let nextManpower = currentData.stats.manpowerTotal;
  const extracted = options?.extractedDailyReport;

  if (extracted) {
    if (isNewerVnDate(extracted.reportDate, newestDriveDate)) {
      newestDriveDate = extracted.reportDate;
    }
    if (extracted.manpowerTotal && extracted.manpowerTotal > 0) {
      nextManpower = extracted.manpowerTotal;
    }
    if (Array.isArray(extracted.zoneUpdates) && extracted.zoneUpdates.length > 0) {
      nextAreaProgress = nextAreaProgress.map((zone, idx) => {
        const patch = extracted.zoneUpdates?.find((u) => u.areaIndex === idx);
        if (!patch) return zone;
        return {
          ...zone,
          actual:
            typeof patch.actual === 'number' && Number.isFinite(patch.actual)
              ? Math.max(0, Math.min(100, Math.round(patch.actual)))
              : zone.actual,
          work: patch.workVi?.trim() || zone.work,
          workEn: patch.workEn?.trim() || zone.workEn,
          reportDate: extracted.reportDate || zone.reportDate,
          sourceRef: extracted.fileUrl || zone.sourceRef,
        };
      });
    }

    // Update or prepend summary detail in daily table for this extracted file
    const targetDaily = newStdByModule.daily.find(
      (r) => extractDriveId(r.SourceRef) === extracted.fileId
    );
    if (targetDaily && extracted.summaryVi) {
      targetDaily.Detail = extracted.summaryVi;
      targetDaily.DetailEn = extracted.summaryEn || extracted.summaryVi;
    } else if (extracted.fileId && extracted.summaryVi) {
      const existingDailyIdx = nextTables.daily.findIndex(
        (r) => extractDriveId(r.SourceRef) === extracted.fileId
      );
      if (existingDailyIdx >= 0) {
        nextTables.daily[existingDailyIdx] = {
          ...nextTables.daily[existingDailyIdx],
          Detail: extracted.summaryVi,
          DetailEn: extracted.summaryEn || extracted.summaryVi,
        };
      }
    }
  }

  // Prepend newly discovered records to each table
  stdModules.forEach((mod) => {
    if (newStdByModule[mod].length > 0) {
      nextTables[mod] = [...newStdByModule[mod], ...nextTables[mod]];
    }
  });
  if (newSubmittals.length > 0) {
    nextTables.submittals = [...newSubmittals, ...nextTables.submittals];
  }

  const realDriveCount =
    options?.preserveExistingDriveCountMin === false
      ? nonFolderFiles.length || currentData.stats.driveFileCount
      : Math.max(nonFolderFiles.length, currentData.stats.driveFileCount);

  const newlyImportedCount = importedItems.length;
  const nowStr = new Date().toLocaleString('vi-VN');

  const nextStats = computeDashboardStats(
    nextTables.submittals,
    nextTables.issues,
    nextTables.focus,
    realDriveCount,
    nextAreaProgress,
    {
      verifiedDate: newestDriveDate,
      manpowerTotal: nextManpower,
    }
  );

  // Synchronize Module 02 (KT-MC01 Elevation, 2D Zones & WBS Schedule)
  const module02Sync = extracted
    ? applyExtractedDailyReportToElevationAndWbs(currentData, extracted)
    : {
        elevationFloors: currentData.elevationFloors,
        zones2D: currentData.zones2D,
        wbsItems: currentData.wbsItems,
        updatedFloorsCount: 0,
        updatedZonesCount: 0,
        updatedWbsCount: 0,
        elevationSyncedReport: currentData.elevationSyncedReport,
      };

  const updatedData: PortalData = {
    ...currentData,
    lastSyncTime: nowStr,
    lastDriveSyncIso: new Date().toISOString(),
    driveSyncSummary: {
      totalScannedFiles: nonFolderFiles.length,
      totalFolders: options?.totalFolders || 1,
      newestDriveDate,
      lastScannedAt: nowStr,
      newlyImportedCount,
      masterSpreadsheetId: options?.masterSpreadsheetId,
    },
    elevationFloors: module02Sync.elevationFloors,
    zones2D: module02Sync.zones2D,
    wbsItems: module02Sync.wbsItems,
    elevationSyncedReport: module02Sync.elevationSyncedReport,
    stats: nextStats,
    areaProgress: nextAreaProgress,
    tables: nextTables,
  };

  return {
    updatedData,
    summary: {
      totalScannedFiles: nonFolderFiles.length,
      totalFolders: options?.totalFolders || 1,
      newestDriveDate,
      newlyImportedCount,
      updatedExistingCount,
      moduleAdds,
      importedItems,
      extractedDailyReport: extracted || null,
      updatedFloorsCount: module02Sync.updatedFloorsCount,
      updatedZonesCount: module02Sync.updatedZonesCount,
      updatedWbsCount: module02Sync.updatedWbsCount,
    },
  };
}

export function normalizeFloorCode(raw: string): string {
  const s = String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[\s.]/g, '');
  if (!s) return '';
  if (/^(RF|ROOF|TUM|MAITHANG|SANTHUONG)$/.test(s)) return 'RF';
  if (/^(BF1|B1|BASEMENT1?|HAM|TANGHAM)$/.test(s)) return 'BF1';
  if (/^(GF|G|TANGTRET|TRET)$/.test(s)) return 'L1';
  const lMatch = s.match(/^L(\d{1,2})$/);
  if (lMatch) {
    const n = Number(lMatch[1]);
    if (n >= 1 && n <= 24) return `L${n}`;
  }
  const ftMatch = s.match(/^(\d{1,2})F$/) || s.match(/^T(\d{1,2})$/);
  if (ftMatch) {
    const n = Number(ftMatch[1]);
    if (n >= 1 && n <= 24) return `L${n}`;
  }
  return s;
}

function deriveKanbanFromPct(pct: number): KanbanColumnId {
  if (pct >= 100) return 'done';
  if (pct >= 65) return 'review';
  if (pct > 0) return 'in_progress';
  return 'todo';
}

function deriveItpFromPct(pct: number): 0 | 1 | 2 | 3 | 4 {
  if (pct >= 100) return 4;
  if (pct >= 65) return 3;
  if (pct >= 30) return 2;
  if (pct > 0) return 1;
  return 0;
}

function deriveChecklistFromItp(
  itp: 0 | 1 | 2 | 3 | 4
): [boolean, boolean, boolean, boolean] {
  return [itp >= 1, itp >= 2, itp >= 3, itp >= 4];
}

export function applyExtractedDailyReportToElevationAndWbs(
  currentData: PortalData,
  extracted: ExtractedDailyReportSummary
): {
  elevationFloors: ElevationFloorSpec[];
  zones2D: Zone2DItem[];
  wbsItems: WbsMilestoneItem[];
  updatedFloorsCount: number;
  updatedZonesCount: number;
  updatedWbsCount: number;
  elevationSyncedReport: NonNullable<PortalData['elevationSyncedReport']>;
} {
  let floors: ElevationFloorSpec[] = (
    currentData.elevationFloors && currentData.elevationFloors.length > 0
      ? currentData.elevationFloors
      : buildInitialElevationFloors()
  ).map((f) => ({ ...f }));

  let zones: Zone2DItem[] = (
    currentData.zones2D && currentData.zones2D.length > 0
      ? currentData.zones2D
      : buildInitialZones2D()
  ).map((z) => ({ ...z }));

  let wbs: WbsMilestoneItem[] = (
    currentData.wbsItems && currentData.wbsItems.length > 0
      ? currentData.wbsItems
      : buildInitialWbsSchedule()
  ).map((w) => ({ ...w }));

  const clampPct = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
  const updatedFloorCodes = new Set<string>();
  const updatedZoneIds = new Set<string>();
  const updatedWbsIds = new Set<string>();

  const normalizedReportDate =
    normalizeVnDate(extracted.reportDate) || extracted.reportDate;

  // 1. Apply explicit floorUpdates onto Elevation KT-MC01
  const floorPatches = new Map<string, ExtractedFloorUpdate>();
  if (Array.isArray(extracted.floorUpdates)) {
    for (const patch of extracted.floorUpdates) {
      const code = normalizeFloorCode(patch.floorCode);
      if (code) {
        const prev = floorPatches.get(code);
        floorPatches.set(code, prev ? { ...prev, ...patch } : patch);
      }
    }
  }

  let highestActiveStructureOrder = 0;
  let highestActiveStructureCode = '';
  let highestCompletedStructureOrder = 0;

  if (floorPatches.size > 0) {
    floors = floors.map((fl) => {
      const patch = floorPatches.get(fl.code);
      if (!patch) return fl;
      updatedFloorCodes.add(fl.code);
      const nextStructurePct =
        typeof patch.structurePct === 'number'
          ? Math.max(fl.structurePct, clampPct(patch.structurePct))
          : fl.structurePct;
      if (
        typeof patch.structurePct === 'number' &&
        patch.structurePct > 0 &&
        fl.order > highestActiveStructureOrder
      ) {
        highestActiveStructureOrder = fl.order;
        highestActiveStructureCode = fl.code;
      }
      if (
        typeof patch.structurePct === 'number' &&
        patch.structurePct >= 100 &&
        fl.order > highestCompletedStructureOrder
      ) {
        highestCompletedStructureOrder = fl.order;
      }
      return {
        ...fl,
        structurePct: nextStructurePct,
        finishesPct:
          typeof patch.finishesPct === 'number'
            ? clampPct(patch.finishesPct)
            : fl.finishesPct,
        mepPct:
          typeof patch.mepPct === 'number' ? clampPct(patch.mepPct) : fl.mepPct,
        fqmAcceptancePct:
          typeof patch.fqmAcceptancePct === 'number'
            ? clampPct(patch.fqmAcceptancePct)
            : fl.fqmAcceptancePct,
        statusTagVi:
          patch.statusTagVi?.trim() ||
          `Cập nhật BCN ${normalizedReportDate}`,
        statusTagEn:
          patch.statusTagEn?.trim() ||
          `Daily Report ${normalizedReportDate}`,
      };
    });

    // Sequential RC Tower Construction Rule:
    // If the report confirms concrete/structural progress has reached floor Lk (order >= 12),
    // any lower floor strictly below the completed frontier (e.g. L11..L14 when L15 is active)
    // cannot remain at 0% / incomplete in the elevation section.
    const completedThresholdOrder = Math.max(
      highestCompletedStructureOrder,
      highestActiveStructureOrder > 2 ? highestActiveStructureOrder - 1 : 0
    );
    if (completedThresholdOrder >= 12) {
      floors = floors.map((fl) => {
        if (fl.order < 2 || fl.order > completedThresholdOrder) return fl;
        const explicitlyPartial =
          floorPatches.has(fl.code) &&
          typeof floorPatches.get(fl.code)?.structurePct === 'number' &&
          (floorPatches.get(fl.code)?.structurePct ?? 100) < 100;
        if (explicitlyPartial || fl.structurePct >= 100) return fl;
        updatedFloorCodes.add(fl.code);
        return {
          ...fl,
          structurePct: 100,
          fqmAcceptancePct: Math.max(fl.fqmAcceptancePct, 100),
          statusTagVi: `Đã xong kết cấu (${normalizedReportDate} · đến ${highestActiveStructureCode || fl.code})`,
          statusTagEn: `Structure completed (${normalizedReportDate} · active ${highestActiveStructureCode || fl.code})`,
        };
      });
    }
  }

  // 2. Apply explicit zone2DUpdates onto 2D Floor Plan & Kanban
  const zonePatches = new Map<string, ExtractedZone2DUpdate>();
  if (Array.isArray(extracted.zone2DUpdates)) {
    for (const zPatch of extracted.zone2DUpdates) {
      const id = String(zPatch.zoneId || '').trim().toUpperCase();
      if (id) zonePatches.set(id, zPatch);
    }
  }

  if (zonePatches.size > 0) {
    zones = zones.map((z) => {
      const patch = zonePatches.get(z.id);
      if (!patch) return z;
      updatedZoneIds.add(z.id);
      const nextPct =
        typeof patch.completionPct === 'number'
          ? clampPct(patch.completionPct)
          : z.completionPct;
      const nextKanban =
        patch.kanbanStatus ||
        (typeof patch.completionPct === 'number'
          ? deriveKanbanFromPct(nextPct)
          : z.kanbanStatus);
      const nextItp =
        patch.itpLevel !== undefined
          ? patch.itpLevel
          : typeof patch.completionPct === 'number'
          ? deriveItpFromPct(nextPct)
          : z.itpLevel;
      return {
        ...z,
        completionPct: nextPct,
        kanbanStatus: nextKanban,
        itpLevel: nextItp,
        checklist: deriveChecklistFromItp(nextItp),
        updatedAt: normalizedReportDate || z.updatedAt,
        noteVi: patch.noteVi?.trim() || z.noteVi,
        noteEn: patch.noteEn?.trim() || z.noteEn,
      };
    });
  }

  // Propagate two-way linkage between directly patched floors and unpatched linked zones
  if (updatedFloorCodes.size > 0) {
    zones = zones.map((z) => {
      if (updatedZoneIds.has(z.id)) return z;
      if (!updatedFloorCodes.has(z.floorLevelCode)) return z;
      const matchedFloor = floors.find((f) => f.code === z.floorLevelCode);
      if (!matchedFloor) return z;
      const nextPct = matchedFloor.structurePct;
      const nextItp = deriveItpFromPct(nextPct);
      updatedZoneIds.add(z.id);
      return {
        ...z,
        completionPct: nextPct,
        kanbanStatus: deriveKanbanFromPct(nextPct),
        itpLevel: nextItp,
        checklist: deriveChecklistFromItp(nextItp),
        updatedAt: normalizedReportDate || z.updatedAt,
        noteVi: `${matchedFloor.statusTagVi} · Đồng bộ KT-MC01 (${normalizedReportDate})`,
        noteEn: `${matchedFloor.statusTagEn} · Synced from KT-MC01 (${normalizedReportDate})`,
      };
    });

    // If Tower 12F-21F structural progress advanced and Z-11 wasn't explicitly patched, update Z-11 from L12..L21 average
    if (!zonePatches.has('Z-11')) {
      const midTowerFloors = floors.filter(
        (f) => f.order >= 11 && f.order <= 22 // L10..L21
      );
      const touchedMidTower = midTowerFloors.some((f) =>
        updatedFloorCodes.has(f.code)
      );
      if (touchedMidTower && midTowerFloors.length > 0) {
        const avgMidPct = Math.round(
          midTowerFloors.reduce((acc, f) => acc + f.structurePct, 0) /
            midTowerFloors.length
        );
        zones = zones.map((z) => {
          if (z.id !== 'Z-11') return z;
          updatedZoneIds.add('Z-11');
          const nextItp = deriveItpFromPct(avgMidPct);
          return {
            ...z,
            completionPct: Math.max(z.completionPct, avgMidPct),
            kanbanStatus: deriveKanbanFromPct(Math.max(z.completionPct, avgMidPct)),
            itpLevel: nextItp,
            checklist: deriveChecklistFromItp(nextItp),
            updatedAt: normalizedReportDate || z.updatedAt,
            noteVi: `Tiến độ thân tháp 10F–21F đạt ${Math.max(z.completionPct, avgMidPct)}% (theo báo cáo ngày ${normalizedReportDate}${highestActiveStructureCode ? `, đến tầng ${highestActiveStructureCode}` : ''}).`,
            noteEn: `Tower 10F–21F structure at ${Math.max(z.completionPct, avgMidPct)}% per Daily Report ${normalizedReportDate}.`,
          };
        });
      }
    }
  }

  // Conversely, reflect explicit zone2DUpdates back onto linked floors if not already in floorUpdates
  if (zonePatches.size > 0) {
    floors = floors.map((fl) => {
      if (updatedFloorCodes.has(fl.code)) return fl;
      const touching = zones.filter(
        (z) =>
          updatedZoneIds.has(z.id) &&
          (z.floorLevelCode === fl.code || fl.linkedZoneIds.includes(z.id))
      );
      if (touching.length === 0) return fl;
      updatedFloorCodes.add(fl.code);
      const avgPct = Math.round(
        touching.reduce((s, item) => s + item.completionPct, 0) / touching.length
      );
      const maxItp = Math.max(...touching.map((t) => t.itpLevel));
      return {
        ...fl,
        structurePct: Math.max(fl.structurePct, avgPct),
        fqmAcceptancePct: Math.max(
          fl.fqmAcceptancePct,
          Math.min(100, maxItp * 25)
        ),
        statusTagVi: `BCN ${normalizedReportDate}: ${avgPct}%`,
        statusTagEn: `Daily ${normalizedReportDate}: ${avgPct}%`,
      };
    });
  }

  // 3. Apply explicit wbsUpdates onto WBS Gantt
  const wbsPatches = new Map<string, ExtractedWbsUpdate>();
  if (Array.isArray(extracted.wbsUpdates)) {
    for (const wPatch of extracted.wbsUpdates) {
      const id = String(wPatch.id || '').trim().toUpperCase();
      if (id) wbsPatches.set(id, wPatch);
    }
  }

  if (wbsPatches.size > 0) {
    wbs = wbs.map((item) => {
      const patch = wbsPatches.get(item.id);
      if (!patch) return item;
      updatedWbsIds.add(item.id);
      const nextPct =
        typeof patch.actualPct === 'number'
          ? clampPct(patch.actualPct)
          : item.actualPct;
      const nextStatus =
        patch.status ||
        (nextPct >= 100 ? 'done' : nextPct > 0 ? 'active' : 'upcoming');
      return {
        ...item,
        actualPct: nextPct,
        status: nextStatus,
        forecastFinish: patch.forecastFinish?.trim() || item.forecastFinish,
        titleVi: patch.titleVi?.trim() || item.titleVi,
        titleEn: patch.titleEn?.trim() || item.titleEn,
      };
    });
  }

  // Derive MS-04 (5F-12F) and MS-05 (13F-24F) structural WBS percentages if floors updated and not explicitly in wbsPatches
  if (updatedFloorCodes.size > 0) {
    const floors5to12 = floors.filter((f) => f.order >= 6 && f.order <= 13); // L5..L12
    const floors13to24 = floors.filter((f) => f.order >= 14 && f.order <= 25); // L13..L24
    const avg5to12 =
      floors5to12.length > 0
        ? Math.round(
            floors5to12.reduce((s, f) => s + f.structurePct, 0) /
              floors5to12.length
          )
        : 0;
    const avg13to24 =
      floors13to24.length > 0
        ? Math.round(
            floors13to24.reduce((s, f) => s + f.structurePct, 0) /
              floors13to24.length
          )
        : 0;

    wbs = wbs.map((item) => {
      if (item.id === 'MS-04' && !wbsPatches.has('MS-04') && avg5to12 > item.actualPct) {
        updatedWbsIds.add('MS-04');
        return {
          ...item,
          actualPct: avg5to12,
          status: avg5to12 >= 100 ? 'done' : 'active',
          linkedFloorCode: highestActiveStructureCode || item.linkedFloorCode,
        };
      }
      if (item.id === 'MS-05' && !wbsPatches.has('MS-05') && avg13to24 > item.actualPct) {
        updatedWbsIds.add('MS-05');
        return {
          ...item,
          actualPct: avg13to24,
          status: avg13to24 >= 100 ? 'done' : avg13to24 > 0 ? 'active' : 'upcoming',
          linkedFloorCode: highestActiveStructureCode || item.linkedFloorCode,
        };
      }
      return item;
    });
  }

  // Also propagate explicit areaProgress zoneUpdates onto corresponding WBS milestones when not explicitly patched
  if (Array.isArray(extracted.zoneUpdates) && extracted.zoneUpdates.length > 0) {
    const areaToMs: Record<number, string> = {
      0: 'MS-04',
      1: 'MS-06',
      2: 'MS-07',
      3: 'MS-08',
    };
    const msToAreaUpdate = new Map<
      string,
      NonNullable<ExtractedDailyReportSummary['zoneUpdates']>[number]
    >();
    for (const zu of extracted.zoneUpdates) {
      const msId = areaToMs[zu.areaIndex];
      if (msId && !wbsPatches.has(msId) && typeof zu.actual === 'number') {
        msToAreaUpdate.set(msId, zu);
      }
    }
    if (msToAreaUpdate.size > 0) {
      wbs = wbs.map((item) => {
        const zu = msToAreaUpdate.get(item.id);
        if (!zu || typeof zu.actual !== 'number') return item;
        if (item.id === 'MS-04' && item.actualPct === 100) return item;
        updatedWbsIds.add(item.id);
        const nextPct = clampPct(zu.actual);
        return {
          ...item,
          actualPct: nextPct,
          status: nextPct >= 100 ? 'done' : nextPct > 0 ? 'active' : 'upcoming',
        };
      });
    }
  }

  return {
    elevationFloors: floors,
    zones2D: zones,
    wbsItems: wbs,
    updatedFloorsCount: updatedFloorCodes.size,
    updatedZonesCount: updatedZoneIds.size,
    updatedWbsCount: updatedWbsIds.size,
    elevationSyncedReport: {
      fileId: extracted.fileId,
      fileName: extracted.fileName,
      fileUrl: extracted.fileUrl,
      reportDate: normalizedReportDate,
      manpowerTotal: extracted.manpowerTotal,
      summaryVi: extracted.summaryVi,
      summaryEn: extracted.summaryEn,
      updatedFloorsCount: updatedFloorCodes.size,
      updatedZonesCount: updatedZoneIds.size,
      updatedWbsCount: updatedWbsIds.size,
      highestUpdatedFloorCode: highestActiveStructureCode || undefined,
    },
  };
}

/**
 * Applies a single parsed Daily Report (e.g. uploaded locally as PDF/TXT or picked from Module 02)
 * cleanly across Module 02 (Elevation/Zones/WBS), Module 03 (Dashboard & AreaProgress),
 * and Module 05 (Daily Log Register) without duplicating rows.
 */
export function applyLocalDailyReportToPortalData(
  currentData: PortalData,
  extracted: ExtractedDailyReportSummary
): {
  updatedData: PortalData;
  updatedFloorsCount: number;
  updatedZonesCount: number;
  updatedWbsCount: number;
} {
  let nextAreaProgress = [...currentData.areaProgress];
  if (Array.isArray(extracted.zoneUpdates) && extracted.zoneUpdates.length > 0) {
    nextAreaProgress = nextAreaProgress.map((zone, idx) => {
      const patch = extracted.zoneUpdates?.find((u) => u.areaIndex === idx);
      if (!patch) return zone;
      return {
        ...zone,
        actual:
          typeof patch.actual === 'number' && Number.isFinite(patch.actual)
            ? Math.max(0, Math.min(100, Math.round(patch.actual)))
            : zone.actual,
        work: patch.workVi?.trim() || zone.work,
        workEn: patch.workEn?.trim() || zone.workEn,
        reportDate: extracted.reportDate || zone.reportDate,
        sourceRef: extracted.fileUrl || zone.sourceRef,
      };
    });
  }

  const verifiedDate = isNewerVnDate(
    extracted.reportDate,
    currentData.stats.overallVerifiedDate
  )
    ? extracted.reportDate
    : currentData.stats.overallVerifiedDate || extracted.reportDate;

  const nextManpower =
    extracted.manpowerTotal && extracted.manpowerTotal > 0
      ? extracted.manpowerTotal
      : currentData.stats.manpowerTotal;

  // Deduplicate / upsert Daily Log entry by fileId, fileName, or reportDate
  const nextDaily = [...currentData.tables.daily];
  const fileTitleNorm = normalizeAscii(extracted.fileName);
  const existingIdx = nextDaily.findIndex(
    (r) =>
      (extracted.fileId && extractDriveId(r.SourceRef) === extracted.fileId) ||
      (fileTitleNorm && normalizeAscii(r.Title) === fileTitleNorm) ||
      (extracted.reportDate && r.Due === extracted.reportDate)
  );

  const dailyRecord: StandardRecord = {
    ID:
      existingIdx >= 0
        ? nextDaily[existingIdx].ID
        : `CR5-1B-DR-${extracted.reportDate.replace(/\//g, '')}`,
    Title: extracted.fileName || `CR5-1B Daily Report ${extracted.reportDate}`,
    TitleEn: extracted.fileName || `CR5-1B Daily Report ${extracted.reportDate}`,
    Detail: extracted.summaryVi,
    DetailEn: extracted.summaryEn || extracted.summaryVi,
    Owner: 'VICONS / FQM',
    OwnerEn: 'VICONS / FQM',
    Status: 'Da duyet',
    Due: extracted.reportDate,
    SourceRef:
      extracted.fileUrl || currentData.config.DAILY_REPORT_FOLDER_URL,
    Category: 'Nhật ký công trường',
    CategoryEn: 'Daily Site Report',
  };

  if (existingIdx >= 0) {
    nextDaily[existingIdx] = dailyRecord;
  } else {
    nextDaily.unshift(dailyRecord);
  }

  const nextTables = {
    ...currentData.tables,
    daily: nextDaily,
  };

  const nextStats = computeDashboardStats(
    nextTables.submittals,
    nextTables.issues,
    nextTables.focus,
    currentData.stats.driveFileCount,
    nextAreaProgress,
    {
      verifiedDate,
      manpowerTotal: nextManpower,
    }
  );

  const module02Sync = applyExtractedDailyReportToElevationAndWbs(
    currentData,
    extracted
  );

  const nowStr = new Date().toLocaleString('vi-VN');
  const updatedData: PortalData = {
    ...currentData,
    lastSyncTime: nowStr,
    lastDriveSyncIso: new Date().toISOString(),
    elevationFloors: module02Sync.elevationFloors,
    zones2D: module02Sync.zones2D,
    wbsItems: module02Sync.wbsItems,
    elevationSyncedReport: module02Sync.elevationSyncedReport,
    stats: nextStats,
    areaProgress: nextAreaProgress,
    tables: nextTables,
  };

  return {
    updatedData,
    updatedFloorsCount: module02Sync.updatedFloorsCount,
    updatedZonesCount: module02Sync.updatedZonesCount,
    updatedWbsCount: module02Sync.updatedWbsCount,
  };
}
