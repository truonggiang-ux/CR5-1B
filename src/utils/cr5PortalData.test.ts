import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInitialPortalData,
  getUnifiedRowsForView,
  filterAndSortRows,
  addSubmittalRecord,
  addStandardRecord,
  updateRecordStatus,
  updateAreaProgress,
  PM_IMPROVEMENT_PROPOSALS,
  DAILY_SELF_LEARNING_SLOTS,
  SELF_LEARNING_30DAY_ROADMAP,
  runDailySelfLearningCycle,
  applyProposalToFocus,
  searchAllPortalRecords,
  buildGoogleSheetsWorkbookSpec,
  sheetSpecToCsv,
  sheetSpecToTsv,
  parseGoogleSheetsWorkbookData,
  statusOf,
  CONFIG,
} from './cr5PortalData.ts';
import { buildCleanAppsScriptCode } from './cleanCodeGs.ts';

test('buildInitialPortalData populates all 9 modules matching CR5-1B INF-12 counts', () => {
  const data = buildInitialPortalData();
  assert.equal(data.config.PROJECT_CODE, 'CR5-1B');
  assert.equal(CONFIG.PROJECT_PIN, '456321');
  assert.equal(
    CONFIG.PROJECT_DRIVE_FOLDER_ID,
    '1RCbndjpCz5QJNj49CPZXPPFabik4Xb0C'
  );
  assert.equal(data.tables.info.length, 12);
  assert.equal(data.tables.weekly.length, 55);
  assert.equal(data.tables.daily.length, 115);
  assert.equal(data.tables.focus.length, 25);
  assert.equal(data.tables.monitoring.length, 2);
  assert.equal(data.tables.issues.length, 38);
  assert.equal(data.tables.submittals.length, 230);
  assert.equal(data.tables.payment.length, 3);
  assert.equal(data.stats.overallProgress, '58.0%');
  assert.equal(data.stats.manpowerTotal, 152);
});

test('zero-argument rules: no warning letter, no unconfirmed/overdue submittals, no personal names', () => {
  const data = buildInitialPortalData();
  const focusCodes = data.tables.focus.map((f) => f.ID);
  assert.equal(focusCodes.includes('CR5-1B-LET-01'), false);

  assert.equal(data.stats.unconfirmedCount, 0);
  assert.equal(data.stats.overdueCount, 0);

  const serialized = JSON.stringify(data.tables);
  assert.equal(
    /Tseng Fan Chih|Nguyễn Tấn Lộc|Nguyễn Kiến Quốc/i.test(serialized),
    false
  );

  const cleanGs = buildCleanAppsScriptCode();
  assert.equal(
    /CR5-1B-LET-01|behind plan|Marked overdue|Not confirmed/i.test(cleanGs),
    false
  );
  assert.equal(cleanGs.includes('setupCr51bMasterSheetInDrive'), true);
});

test('statusOf normalizes Vietnamese and English statuses accurately', () => {
  assert.equal(statusOf('Da duyet'), 'approved');
  assert.equal(statusOf('Đã phê duyệt'), 'approved');
  assert.equal(statusOf('Dang xem xet'), 'review');
  assert.equal(statusOf('Qua han'), 'overdue');
  assert.equal(statusOf('Not confirmed'), 'unknown');
});

test('filterAndSortRows filters by status, category, and search query', () => {
  const data = buildInitialPortalData();
  const rows = getUnifiedRowsForView(data, 'submittals');
  assert.equal(rows.length, 230);

  const onlyMaterials = filterAndSortRows(rows, {
    status: 'all',
    type: 'Materials',
    query: '',
    sort: 'date',
  });
  assert.equal(onlyMaterials.length, data.stats.typeBreakdown.material);

  const searchVietceramics = filterAndSortRows(rows, {
    status: 'all',
    type: 'all',
    query: 'Vietceramics',
    sort: 'code',
  });
  assert.equal(searchVietceramics.length, 1);
  assert.equal(searchVietceramics[0].code, 'CR5-1B-MAS-49');
});

test('addSubmittalRecord and addStandardRecord update registers and stats', () => {
  const initial = buildInitialPortalData();
  const updated = addSubmittalRecord(initial, {
    maHoSo: 'CR5-1B-SD-999',
    loaiHoSo: 'Shopdrawing',
    tieuDe: 'Bản vẽ chi tiết mặt dựng nhôm kính tầng 10F',
    hanPhanHoi: '2026-11-10',
  });
  assert.equal(updated.tables.submittals.length, 231);
  assert.equal(updated.tables.submittals[0].code, 'CR5-1B-SD-999');
  assert.equal(updated.tables.submittals[0].dueDate, '10/11/2026');
  assert.equal(updated.stats.totalFiles, 231);

  const withWeekly = addStandardRecord(updated, 'weekly', {
    id: 'CR5-1B-MOM-099',
    title: 'Biên bản họp giao ban tuần 30',
    due: '2026-10-30',
  });
  assert.equal(withWeekly.tables.weekly.length, 56);
  assert.equal(withWeekly.tables.weekly[0].ID, 'CR5-1B-MOM-099');
  assert.equal(withWeekly.tables.weekly[0].Due, '30/10/2026');

  const toggled = updateRecordStatus(
    withWeekly,
    'submittals',
    'CR5-1B-SD-999',
    'Da duyet'
  );
  assert.equal(toggled.tables.submittals[0].status, 'Da duyet');
});

test('updateAreaProgress, applyProposalToFocus, and searchAllPortalRecords work accurately', () => {
  const initial = buildInitialPortalData();
  const afterZone = updateAreaProgress(initial, 0, 82, {
    work: 'Hoàn tất đổ bê tông sàn 9F',
    reportDate: '2026-10-29',
    manpowerTotal: '235',
  });
  assert.equal(afterZone.areaProgress[0].actual, 82);
  assert.equal(afterZone.areaProgress[0].reportDate, '29/10/2026');
  assert.equal(afterZone.stats.manpowerTotal, 235);
  assert.equal(afterZone.stats.overallProgress, '68.5%');

  assert.equal(PM_IMPROVEMENT_PROPOSALS.length, 6);
  const afterProposal = applyProposalToFocus(
    afterZone,
    PM_IMPROVEMENT_PROPOSALS[0]
  );
  assert.equal(afterProposal.tables.focus.length, 26);
  assert.equal(afterProposal.tables.focus[0].ID, 'CR5-1B-IMP-01');

  const hits = searchAllPortalRecords(afterProposal, 'CR5-1B-IMP-01');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].view, 'focus');
});

test('buildGoogleSheetsWorkbookSpec generates 10 tabs and round-trips via parseGoogleSheetsWorkbookData', () => {
  const initial = buildInitialPortalData();
  const specs = buildGoogleSheetsWorkbookSpec(initial);
  assert.equal(specs.length, 10);
  assert.deepEqual(
    specs.map((s) => s.sheetName),
    [
      'MC_Info',
      'MC_AreaProgress',
      'MC_Weekly',
      'MC_Daily',
      'MC_Focus',
      'MC_Monitoring',
      'MC_Issues',
      'HoSo',
      'MC_Payment',
      'MC_DriveFiles',
    ]
  );

  const csv = sheetSpecToCsv(specs[0]);
  const tsv = sheetSpecToTsv(specs[0]);
  assert.equal(csv.includes('INF-01'), true);
  assert.equal(tsv.includes('INF-01'), true);

  const rawMap: Record<string, string[][]> = {};
  specs.forEach((s) => {
    rawMap[s.sheetName] = [s.headers, ...s.rows];
  });

  const hydrated = parseGoogleSheetsWorkbookData(rawMap, initial);
  assert.equal(hydrated.tables.info.length, 12);
  assert.equal(hydrated.tables.submittals.length, 230);
  assert.equal(hydrated.areaProgress.length, 4);
});

test('runDailySelfLearningCycle analyzes live registers, computes maturity score, and injects improvement into MC_Focus', () => {
  assert.equal(DAILY_SELF_LEARNING_SLOTS.length, 5);
  assert.equal(SELF_LEARNING_30DAY_ROADMAP.length, 4);

  const initial = buildInitialPortalData();
  const res = runDailySelfLearningCycle(initial, 2);
  assert.equal(res.logEntry.cycleId, 'LEARN-DAY-02');
  assert.equal(res.logEntry.maturityScore > 90, true);
  assert.equal(res.recommendedProposal.id, 'CR5-1B-IMP-01');
  assert.equal(
    res.updatedPortalData.tables.focus.some((r) => r.ID === 'CR5-1B-IMP-01'),
    true
  );

  const codeGs = buildCleanAppsScriptCode();
  assert.equal(codeGs.includes('runDailyCr51bSelfLearning'), true);
  assert.equal(codeGs.includes('installDailySelfLearningTrigger'), true);
});

test('Module 02 KT-MC01 Elevation, 2D 12-Zone Kanban & WBS Gantt helpers synchronize 2-way', async () => {
  const {
    buildInitialElevationFloors,
    buildInitialZones2D,
    buildInitialWbsSchedule,
    updateZone2DProgress,
    filterWbsScheduleItems,
    upsertWbsScheduleItem,
  } = await import('./cr5WbsAndZonesData.ts');

  const floors = buildInitialElevationFloors();
  const zones = buildInitialZones2D();
  const wbs = buildInitialWbsSchedule();

  assert.equal(floors.length, 26);
  assert.equal(floors[0].code, 'RF');
  assert.equal(floors[floors.length - 1].code, 'BF1');
  assert.equal(zones.length, 12);
  assert.equal(wbs.length, 11);

  const synced = updateZone2DProgress(zones, floors, 'Z-07', {
    completionPct: 92,
    kanbanStatus: 'done',
    itpLevel: 4,
    checklist: [true, true, true, true],
  });
  const z07 = synced.updatedZones.find((z) => z.id === 'Z-07');
  assert.equal(z07?.completionPct, 92);
  assert.equal(z07?.kanbanStatus, 'done');

  const next4w = filterWbsScheduleItems(wbs, '4w');
  assert.equal(next4w.length > 0, true);

  const withNewTask = upsertWbsScheduleItem(wbs, {
    id: 'MS-12',
    wbsCode: '1.12',
    titleVi: 'Nghiệm thu PCCC & Bàn giao căn hộ mẫu',
    owner: 'PMH · FQM · VICONS',
    plannedStart: '01/08/2027',
    plannedFinish: '15/09/2027',
    actualPct: 25,
    isCritical: true,
    lookaheadWindow: 'all',
  });
  assert.equal(withNewTask.length, 12);
  assert.equal(withNewTask.some((t) => t.id === 'MS-12'), true);
});

test('Multi-turn Context-Aware AI Assistant answers directly and retains topic across follow-ups', async () => {
  const { generateProjectAiResponse } = await import(
    './projectAiAssistantLogic.ts'
  );
  const data = buildInitialPortalData();

  const turn1 = generateProjectAiResponse('Dự án mấy tầng hầm?', data, [], 'vi');
  assert.equal(turn1.topic, 'basement');
  assert.equal(turn1.answer.includes('01 Tầng hầm'), true);
  assert.equal(turn1.answer.includes('-4,50m'), true);

  const turn2 = generateProjectAiResponse(
    'Làm trong bao lâu?',
    data,
    [
      { role: 'user', content: 'Dự án mấy tầng hầm?', topic: 'basement' },
      { role: 'assistant', content: turn1.answer, topic: 'basement' },
    ],
    'vi'
  );
  assert.equal(turn2.topic, 'basement');
  assert.equal(turn2.contextUsed, true);
  assert.equal(turn2.answer.includes('Tầng hầm B1'), true);
});

test('Multi-Layer Email & Unit-Scoped RBAC ("Tất cả như tôi" & PMH · FQM · VICONS) enforces permissions accurately', async () => {
  const {
    buildInitialRbacMembers,
    resolveActiveRbacMember,
    canMemberEditRecord,
    canMemberUpdateProgress,
    upsertRbacMember,
    removeRbacMember,
  } = await import('./cr5RbacLogic.ts');

  const members = buildInitialRbacMembers();
  assert.equal(members.length >= 4, true);

  // 1. Owner dungntcons@gmail.com has SUPER_ADMIN ("Tất cả như tôi") with unit 'ALL'
  const superAdmin = resolveActiveRbacMember(members, 'dungntcons@gmail.com');
  assert.equal(superAdmin.role, 'SUPER_ADMIN');
  assert.equal(superAdmin.assignedUnit, 'ALL');
  assert.equal(canMemberEditRecord(superAdmin, 'VICONS').allowed, true);
  assert.equal(canMemberEditRecord(superAdmin, 'Phú Mỹ Hưng').allowed, true);
  assert.equal(canMemberEditRecord(superAdmin, 'FQM').allowed, true);
  assert.equal(canMemberUpdateProgress(superAdmin, 'VICONS').allowed, true);

  // 2. VICONS_CONTRACTOR can edit VICONS records, but is blocked from editing PMH or FQM records
  const viconsMember = resolveActiveRbacMember(
    members,
    'bch.cr51b@vicons.vn'
  );
  assert.equal(viconsMember.role, 'VICONS_CONTRACTOR');
  assert.equal(viconsMember.assignedUnit, 'VICONS');
  assert.equal(canMemberEditRecord(viconsMember, 'VICONS').allowed, true);
  assert.equal(
    canMemberEditRecord(viconsMember, 'Phú Mỹ Hưng').allowed,
    false
  );
  assert.equal(canMemberEditRecord(viconsMember, 'FQM').allowed, false);

  // 3. FQM_CONSULTANT can edit FQM records, but is blocked from editing PMH records
  const fqmMember = resolveActiveRbacMember(members, 'fqm.cr51b@fqm.com.vn');
  assert.equal(fqmMember.role, 'FQM_CONSULTANT');
  assert.equal(fqmMember.assignedUnit, 'FQM');
  assert.equal(canMemberEditRecord(fqmMember, 'FQM').allowed, true);
  assert.equal(canMemberEditRecord(fqmMember, 'Phú Mỹ Hưng').allowed, false);

  // 4. Upsert new member with "Tất cả như tôi" (SUPER_ADMIN) and remove member
  const updated = upsertRbacMember(members, {
    email: 'colleague.cr51b@gmail.com',
    fullName: 'Kỹ sư Đồng quản trị CR5-1B',
    role: 'SUPER_ADMIN',
    assignedUnit: 'ALL',
  });
  const colleague = resolveActiveRbacMember(
    updated,
    'colleague.cr51b@gmail.com'
  );
  assert.equal(colleague.role, 'SUPER_ADMIN');
  assert.equal(colleague.assignedUnit, 'ALL');
  assert.equal(canMemberEditRecord(colleague, 'Phú Mỹ Hưng').allowed, true);

  const afterRemove = removeRbacMember(updated, 'colleague.cr51b@gmail.com');
  assert.equal(
    afterRemove.some((m) => m.email === 'colleague.cr51b@gmail.com'),
    false
  );

  // Protect owner dungntcons@gmail.com from accidental removal
  const afterAttemptRemoveOwner = removeRbacMember(
    afterRemove,
    'dungntcons@gmail.com'
  );
  assert.equal(
    afterAttemptRemoveOwner.some((m) => m.email === 'dungntcons@gmail.com'),
    true
  );

  // Verify Code.gs includes grantCr51bEditorAccessToEmails()
  const codeGs = buildCleanAppsScriptCode();
  assert.equal(codeGs.includes('grantCr51bEditorAccessToEmails'), true);
});

test('Contractor records are classified by Google Drive Folder Hierarchy (06. Main Contractor Submittals)', async () => {
  const {
    CR5_DRIVE_CONTRACTOR_PACKAGES,
    CR5_MAIN_CONTRACTOR_SUBMITTAL_FOLDERS,
    getAllMainContractorDriveRows,
    getMainContractorDriveFolderSummary,
  } = await import('./cr5PortalData.ts');

  const data = buildInitialPortalData();
  assert.equal(CR5_DRIVE_CONTRACTOR_PACKAGES.length, 4);
  assert.equal(CR5_MAIN_CONTRACTOR_SUBMITTAL_FOLDERS.length, 9);

  // Check 06. Focus / Procurement records have Drive Subfolder classification
  const focusRows = getUnifiedRowsForView(data, 'focus');
  assert.equal(focusRows.length, 25);
  assert.equal(
    focusRows.every((r) => Boolean(r.driveSubfolderCode && r.submittalCategoryVi)),
    true
  );

  // Check all Main Contractor Drive rows and folder summary
  const allContractorRows = getAllMainContractorDriveRows(data);
  assert.equal(allContractorRows.length > 400, true);

  const folderSummary = getMainContractorDriveFolderSummary(data);
  const sdFolder = folderSummary.find((f) => f.folder.code === '06_09_SD');
  const masFolder = folderSummary.find((f) => f.folder.code === '06_08_MAS');
  const msFolder = folderSummary.find((f) => f.folder.code === '06_11_MS');
  assert.equal(sdFolder?.total, 112);
  assert.equal(masFolder?.total, 70);
  assert.equal(msFolder?.total, 52);

  // Filter by driveSubfolderCode
  const filteredMas = filterAndSortRows(allContractorRows, {
    status: 'all',
    type: 'all',
    query: '',
    sort: 'date',
    driveSubfolderCode: '06_08_MAS',
  });
  assert.equal(filteredMas.length, 70);
});

test('Simplified Chinese (zh) localization translates UI labels and dataset rows accurately', async () => {
  const { tr, toZhText, rowTitle, rowType, rowOwner } = await import(
    './cr5I18nZh.ts'
  );
  const data = buildInitialPortalData();
  const submittals = getUnifiedRowsForView(data, 'submittals');

  assert.equal(
    tr('zh', 'Đã phê duyệt', 'Approved', '已批准'),
    '已批准'
  );
  assert.equal(
    toZhText('Shop drawings', 'Bản vẽ thi công (Shopdrawing)'),
    '施工图报审 (SD)'
  );
  const firstRow = submittals[0];
  assert.equal(rowTitle(firstRow, 'zh').length > 0, true);
  assert.equal(rowType(firstRow, 'zh'), '施工图报审 (SD)');
  assert.equal(rowOwner(firstRow, 'zh').length > 0 && rowOwner(firstRow, 'zh') !== firstRow.owner, true);
});

test('cr5DriveSyncEngine classifies Drive files, extracts dates, deduplicates, and preserves newest verifiedDate', async () => {
  const {
    extractDateFromFileNameOrModified,
    classifyDriveFile,
    mergeDriveFilesIntoPortalData,
  } = await import('./cr5DriveSyncEngine.ts');

  assert.equal(
    extractDateFromFileNameOrModified('CR5-1B-Daily Report 05-12-2026.pdf'),
    '05/12/2026'
  );
  assert.equal(
    extractDateFromFileNameOrModified('CR5-1B_Weekly_2026-12-08_R00.pdf'),
    '08/12/2026'
  );

  const dailyCls = classifyDriveFile({
    id: 'drv_daily_001',
    name: 'CR5-1B-Daily Report 05-12-2026.pdf',
    mimeType: 'application/pdf',
    modifiedDateVn: '05/12/2026',
    folderId: '1nGF_RZqVjrLjygW86i-uLqt5C9-oxUEL',
    folderPath: 'CR5-1B Drive / 05. Daily Reports',
  });
  assert.equal(dailyCls.module, 'daily');
  assert.equal(dailyCls.extractedDate, '05/12/2026');

  const masCls = classifyDriveFile({
    id: 'drv_mas_002',
    name: 'CR5-1B-MAS-901 Gach op lat khu vuc sảnh.pdf',
    mimeType: 'application/pdf',
    modifiedDateVn: '06/12/2026',
    folderId: 'folder_mas',
    folderPath: 'CR5-1B Drive / 06. Main construction / 08. Material',
  });
  assert.equal(masCls.module, 'submittals');
  assert.equal(masCls.submittalType, 'Vat lieu');
  assert.equal(masCls.code, 'CR5-1B-MAS-901');

  const initial = buildInitialPortalData();
  const sampleFiles = [
    {
      id: 'drv_daily_001',
      name: 'CR5-1B-Daily Report 05-12-2026.pdf',
      mimeType: 'application/pdf',
      modifiedTime: '2026-12-05T10:00:00Z',
      modifiedDateVn: '05/12/2026',
      webViewLink: 'https://drive.google.com/file/d/drv_daily_001/view',
      folderId: '1nGF_RZqVjrLjygW86i-uLqt5C9-oxUEL',
      folderPath: 'CR5-1B Drive / 05. Daily Reports',
    },
    {
      id: 'drv_mas_002',
      name: 'CR5-1B-MAS-901 Gach op lat khu vuc sảnh.pdf',
      mimeType: 'application/pdf',
      modifiedTime: '2026-12-06T09:00:00Z',
      modifiedDateVn: '06/12/2026',
      webViewLink: 'https://drive.google.com/file/d/drv_mas_002/view',
      folderId: 'folder_mas',
      folderPath: 'CR5-1B Drive / 06. Main construction / 08. Material',
    },
  ];

  const firstMerge = mergeDriveFilesIntoPortalData(initial, sampleFiles, {
    totalFolders: 8,
    extractedDailyReport: {
      fileId: 'drv_daily_001',
      fileName: 'CR5-1B-Daily Report 05-12-2026.pdf',
      fileUrl: 'https://drive.google.com/file/d/drv_daily_001/view',
      reportDate: '05/12/2026',
      manpowerTotal: 198,
      summaryVi: 'Thi công kết cấu tầng 12F và xây tường tầng 7F.',
      summaryEn: '12F structural works and 7F masonry.',
      zoneUpdates: [{ areaIndex: 0, actual: 90, workVi: 'Thi công sàn 12F' }],
    },
  });

  assert.equal(firstMerge.summary.newlyImportedCount, 2);
  assert.equal(firstMerge.updatedData.tables.daily.length, 116);
  assert.equal(firstMerge.updatedData.tables.submittals.length, 231);
  assert.equal(firstMerge.updatedData.stats.overallVerifiedDate, '06/12/2026');
  assert.equal(firstMerge.updatedData.stats.manpowerTotal, 198);
  assert.equal(firstMerge.updatedData.areaProgress[0].actual, 90);

  // Subsequent record edits must preserve the synced Drive date and manpower
  const afterAdd = addSubmittalRecord(firstMerge.updatedData, {
    maHoSo: 'CR5-1B-SD-998',
    loaiHoSo: 'Shopdrawing',
    tieuDe: 'Bản vẽ shopdrawing bổ sung tầng 12F',
  });
  assert.equal(afterAdd.stats.overallVerifiedDate, '06/12/2026');
  assert.equal(afterAdd.stats.manpowerTotal, 198);

  // Re-merging identical Drive files must not duplicate records
  const secondMerge = mergeDriveFilesIntoPortalData(firstMerge.updatedData, sampleFiles, {
    totalFolders: 8,
  });
  assert.equal(secondMerge.summary.newlyImportedCount, 0);
  assert.equal(secondMerge.updatedData.tables.daily.length, 116);
  assert.equal(secondMerge.updatedData.tables.submittals.length, 231);
});

test('Daily Report 10-12-2026 sync updates Elevation KT-MC01, 2D Zones, WBS Gantt, and Portal Stats without duplicating rows', async () => {
  const {
    normalizeFloorCode,
    applyLocalDailyReportToPortalData,
    mergeDriveFilesIntoPortalData,
  } = await import('./cr5DriveSyncEngine.ts');

  assert.equal(normalizeFloorCode('11F'), 'L11');
  assert.equal(normalizeFloorCode('GF'), 'L1');
  assert.equal(normalizeFloorCode('B1'), 'BF1');
  assert.equal(normalizeFloorCode('TUM'), 'RF');

  const initial = buildInitialPortalData();
  const report1012 = {
    fileId: 'drv_daily_1012',
    fileName: 'CR5-1B-Daily Report 10-12-2026.pdf',
    fileUrl: 'https://drive.google.com/file/d/drv_daily_1012/view',
    reportDate: '10/12/2026',
    manpowerTotal: 215,
    summaryVi: 'Hoàn thành đổ bê tông dầm sàn tầng 12F đạt 100%, xây tường 7F đạt 80%, chống thấm 8F đạt 75%.',
    summaryEn: 'Completed 12F slab 100%, 7F masonry at 80%, 8F waterproofing at 75%.',
    zoneUpdates: [
      { areaIndex: 0, actual: 92, workVi: 'Xong sàn 12F, lắp thép cột 13F' },
      { areaIndex: 1, actual: 64, workVi: 'Xây tô 7F đạt 80%' },
    ],
    floorUpdates: [
      {
        floorCode: '12F',
        structurePct: 100,
        fqmAcceptancePct: 100,
        statusTagVi: 'Xong kết cấu 12F (10/12/2026)',
      },
      {
        floorCode: '13F',
        structurePct: 35,
        statusTagVi: 'Đang dựng thép cột 13F (35%)',
      },
    ],
    zone2DUpdates: [
      {
        zoneId: 'Z-01',
        completionPct: 100,
        kanbanStatus: 'done' as const,
        itpLevel: 4 as const,
        noteVi: 'Nghiệm thu hoàn thành kết cấu 11F–12F.',
      },
    ],
    wbsUpdates: [
      {
        id: 'MS-05',
        actualPct: 24,
        status: 'active' as const,
      },
    ],
  };

  const localApplied = applyLocalDailyReportToPortalData(initial, report1012);
  assert.equal(localApplied.updatedFloorsCount >= 2, true);
  assert.equal(localApplied.updatedZonesCount >= 1, true);
  assert.equal(localApplied.updatedWbsCount >= 3, true); // MS-05 explicit + MS-04/MS-06 from zoneUpdates

  assert.equal(localApplied.updatedData.stats.overallVerifiedDate, '10/12/2026');
  assert.equal(localApplied.updatedData.stats.manpowerTotal, 215);
  assert.equal(localApplied.updatedData.areaProgress[0].actual, 92);
  assert.equal(localApplied.updatedData.elevationSyncedReport?.reportDate, '10/12/2026');

  const l12Floor = localApplied.updatedData.elevationFloors?.find((f) => f.code === 'L12');
  const l13Floor = localApplied.updatedData.elevationFloors?.find((f) => f.code === 'L13');
  assert.equal(l12Floor?.structurePct, 100);
  assert.equal(l13Floor?.structurePct, 35);

  const z01 = localApplied.updatedData.zones2D?.find((z) => z.id === 'Z-01');
  assert.equal(z01?.completionPct, 100);
  assert.equal(z01?.kanbanStatus, 'done');
  assert.equal(z01?.updatedAt, '10/12/2026');

  const ms05 = localApplied.updatedData.wbsItems?.find((w) => w.id === 'MS-05');
  const ms04 = localApplied.updatedData.wbsItems?.find((w) => w.id === 'MS-04');
  const ms06 = localApplied.updatedData.wbsItems?.find((w) => w.id === 'MS-06');
  assert.equal(ms05?.actualPct, 24);
  assert.equal(ms05?.status, 'active');
  assert.equal(ms04?.actualPct, 100);
  assert.equal(ms06?.actualPct, 64);

  // Applying same report twice must upsert in tables.daily without adding duplicate rows
  const reapplied = applyLocalDailyReportToPortalData(localApplied.updatedData, report1012);
  assert.equal(
    reapplied.updatedData.tables.daily.length,
    localApplied.updatedData.tables.daily.length
  );

  // Also test mergeDriveFilesIntoPortalData syncing Module 02 directly
  const driveMerged = mergeDriveFilesIntoPortalData(
    initial,
    [
      {
        id: 'drv_daily_1012',
        name: 'CR5-1B-Daily Report 10-12-2026.pdf',
        mimeType: 'application/pdf',
        modifiedDateVn: '10/12/2026',
        webViewLink: 'https://drive.google.com/file/d/drv_daily_1012/view',
        folderId: '1nGF_RZqVjrLjygW86i-uLqt5C9-oxUEL',
        folderPath: 'CR5-1B Drive / 05. Daily Reports',
      },
    ],
    {
      totalFolders: 3,
      extractedDailyReport: report1012,
    }
  );
  assert.equal(driveMerged.summary.newestDriveDate, '10/12/2026');
  assert.equal((driveMerged.summary.updatedFloorsCount || 0) >= 2, true);
  assert.equal(
    driveMerged.updatedData.elevationFloors?.find((f) => f.code === 'L12')?.structurePct,
    100
  );
});

test('Daily Report reaching 15F cascades lower RC floors (L11..L14=100%), updates Z-11, MS-04, MS-05, and handles YYMMDD & hyphenated dates', async () => {
  const {
    extractDateFromFileNameOrModified,
    normalizeVnDate,
    applyLocalDailyReportToPortalData,
  } = await import('./cr5DriveSyncEngine.ts');

  assert.equal(
    extractDateFromFileNameOrModified('261209-CR5-1B-Daily Report.pdf'),
    '09/12/2026'
  );
  assert.equal(normalizeVnDate('10-12-2026'), '10/12/2026');

  const initial = buildInitialPortalData();
  const report15f = {
    fileId: 'drv_daily_15f',
    fileName: 'CR5-1B-Daily Report 10-12-2026.pdf',
    fileUrl: 'https://drive.google.com/file/d/drv_daily_15f/view',
    reportDate: '10-12-2026',
    manpowerTotal: 240,
    summaryVi: 'Thi công kết cấu tầng 15F đạt 45%, hoàn thành tầng 14F 100%, xây tường tầng 10F đạt 60%.',
    summaryEn: '15F structure 45%, 14F structure 100%, 10F masonry 60%.',
    floorUpdates: [
      { floorCode: '15F', structurePct: 45, statusTagVi: 'Thép cột & dầm sàn 15F (45%)' },
      { floorCode: '10F', finishesPct: 60, statusTagVi: 'Xây tường ngăn 10F (60%)' },
    ],
  };

  const applied = applyLocalDailyReportToPortalData(initial, report15f);
  assert.equal(applied.updatedData.elevationSyncedReport?.reportDate, '10/12/2026');
  assert.equal(applied.updatedData.elevationSyncedReport?.highestUpdatedFloorCode, 'L15');

  const getFloor = (code: string) =>
    applied.updatedData.elevationFloors?.find((f) => f.code === code);
  assert.equal(getFloor('L11')?.structurePct, 100);
  assert.equal(getFloor('L12')?.structurePct, 100);
  assert.equal(getFloor('L13')?.structurePct, 100);
  assert.equal(getFloor('L14')?.structurePct, 100);
  assert.equal(getFloor('L15')?.structurePct, 45);
  assert.equal(getFloor('L10')?.structurePct, 100);
  assert.equal(getFloor('L10')?.finishesPct, 60);

  const z11 = applied.updatedData.zones2D?.find((z) => z.id === 'Z-11');
  const ms04 = applied.updatedData.wbsItems?.find((w) => w.id === 'MS-04');
  const ms05 = applied.updatedData.wbsItems?.find((w) => w.id === 'MS-05');
  assert.equal((z11?.completionPct || 0) > 20, true);
  assert.equal(ms04?.actualPct, 100);
  assert.equal(ms04?.status, 'done');
  assert.equal((ms05?.actualPct || 0) > 0, true);
  assert.equal(ms05?.status, 'active');
});


