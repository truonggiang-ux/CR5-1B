import { HERO_IMAGE_URI } from './cr5PortalData.ts';

/**
 * Generates the complete, refactored Google Apps Script (Code.gs) with all
 * contentious / argument-provoking items removed and full HTML/CSS/JS included.
 */
export function buildCleanAppsScriptCode(): string {
  return `/**
 * ============================================================================
 * DỰ ÁN CR5-1B — CMD 2.0 LIVE WORKSPACE (GOOGLE APPS SCRIPT)
 * Phạm vi: GÓI THẦU XÂY DỰNG CHÍNH — NHÀ THẦU CHÍNH (VICONS)
 * Tự động chuẩn hóa dữ liệu 9 phân hệ (Info, Dashboard, Weekly, Daily, Focus,
 * Monitoring, Issues, Submittals, Payment) & nạp sẵn Server-side
 * ============================================================================
 */
var HERO_IMAGE_FALLBACK_URI = '${HERO_IMAGE_URI}';

var CONFIG = {
  PROJECT_CODE: 'CR5-1B',
  PROJECT_TITLE: 'CR5-1B - CMD 2.0 Project Portal',
  PROJECT_FULL_NAME: 'Khu thương mại và nhà ở hỗn hợp CR5-1 (Điều chỉnh Block D - Lô CR5-1B)',
  SPREADSHEET_ID: '1u0hKqNg3lgPVyRG9GZEt0xepqp6zHkPYZxz1BTsydVU',
  SPREADSHEET_URL: 'https://docs.google.com/spreadsheets/d/1u0hKqNg3lgPVyRG9GZEt0xepqp6zHkPYZxz1BTsydVU/edit',
  PROJECT_DRIVE_FOLDER_ID: '1RCbndjpCz5QJNj49CPZXPPFabik4Xb0C',
  MAIN_CONSTRUCTION_FOLDER_ID: '1no4a5K69pu6oUcxUFje_Li4ajIcVs5kX',
  MAIN_CONSTRUCTION_URL: 'https://drive.google.com/drive/folders/1no4a5K69pu6oUcxUFje_Li4ajIcVs5kX',
  DAILY_REPORT_1510_URL: 'https://drive.google.com/file/d/1s0KPNEYlzwx53hTiJ-2l5nWEmZUD2xNH/view?usp=drivesdk',
  MASTER_SCHEDULE_URL: 'https://drive.google.com/file/d/1MbyYu2mvnRmOR3gtayoM-9F0nA4Nf_7_/view?usp=drivesdk',
  LEGAL_REGISTER_FOLDER_ID: '1J7t-OcDG4bzMu96aq9hg5ckBZQstTypi',
  TIMEZONE: 'Asia/Ho_Chi_Minh',
  DEFAULT_PACKAGE_CODE: 'MC',
  DEFAULT_PACKAGE_VALUE: 'Nha thau chinh',
  DEFAULT_PACKAGE_LABEL: 'Nhà thầu chính (VICONS)',
  DEFAULT_CONTRACTOR: 'VICONS'
};

function doGet() {
  var initialData;
  try {
    initialData = getPortalData();
  } catch (err) {
    initialData = buildFallbackPortalResponse_();
  }
  var html = buildPortalHtml_(initialData);
  return HtmlService.createHtmlOutput(html)
    .setTitle(CONFIG.PROJECT_TITLE)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function getPortalData() {
  var ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  var driveFiles = readSheetObjects_(ss, 'MC_DriveFiles');
  var hoSoList = readSheetObjects_(ss, 'HoSo');
  var cleanTables = buildCleanTablesFromDrive_(driveFiles, hoSoList);
  var areaProgress = getVerifiedAreaProgress_();
  var stats = computeDashboardStats_(
    cleanTables.submittals,
    cleanTables.issues,
    cleanTables.focus,
    driveFiles.length || 966,
    areaProgress
  );
  return {
    config: CONFIG,
    lastSyncTime: Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'dd/MM/yyyy HH:mm:ss'),
    stats: stats,
    areaProgress: areaProgress,
    tables: cleanTables
  };
}

function buildCleanTablesFromDrive_(driveFiles, hoSoList) {
  var info = [
    {
      ID: 'INF-01',
      Title: 'Project identity',
      Detail: 'CR5-1 mixed-use commercial and residential development — revised Block D, Lot CR5-1B. Group B project; Grade I civil building; design service life exceeding 100 years.',
      Owner: 'Phu My Hung / project records',
      Status: 'Da duyet',
      Due: '06/03/2025',
      SourceRef: 'https://drive.google.com/file/d/1THhOMzDCTtM3OgVtDTu_CYy5Mzrc4cDb/view?usp=drivesdk'
    },
    {
      ID: 'INF-02',
      Title: 'Developer',
      Detail: 'Phu My Hung Development Corporation (Floor 23, Phu My Hung Tower, 8 Hoang Van Thai, District 7, HCMC). Official project legal records.',
      Owner: 'Phu My Hung / project records',
      Status: 'Da duyet',
      Due: '06/03/2025',
      SourceRef: 'https://drive.google.com/drive/folders/1J7t-OcDG4bzMu96aq9hg5ckBZQstTypi'
    },
    {
      ID: 'INF-03',
      Title: 'Location and land tenure',
      Detail: 'Lot CR5-1B, Lot CR5-1, Area A, Saigon South New Urban Area, Crescent Lake precinct, Ho Chi Minh City. Land parcel 27, map sheet 18; land certificate T00158/1a.',
      Owner: 'Phu My Hung / project records',
      Status: 'Da duyet',
      Due: '03/06/2008',
      SourceRef: 'https://drive.google.com/file/d/11IaQ4w7vVghkLx5hmQ4GSq26ZVc5Ic2P/view?usp=drivesdk'
    },
    {
      ID: 'INF-04',
      Title: 'Site and planning parameters',
      Detail: 'Site area: 2,451.58 m²; net area excluding the junction corner: 2,439.08 m². Ground-floor footprint: 1,611.65 m². Site coverage: 65.73%; FAR: 9.18. Detailed planning decision: 143/QD-BQL.',
      Owner: 'Phu My Hung / project records',
      Status: 'Da duyet',
      Due: '29/07/2024',
      SourceRef: 'https://drive.google.com/file/d/1THhOMzDCTtM3OgVtDTu_CYy5Mzrc4cDb/view?usp=drivesdk'
    },
    {
      ID: 'INF-05',
      Title: 'Building scale',
      Detail: 'One basement, 24 above-ground floors and a rooftop stair enclosure. Roof height: 92.4 m; decorative frame height: 97.4 m. 114 apartments, planned population of 324, and commercial facilities.',
      Owner: 'Phu My Hung / project records',
      Status: 'Da duyet',
      Due: '06/03/2025',
      SourceRef: 'https://drive.google.com/file/d/1THhOMzDCTtM3OgVtDTu_CYy5Mzrc4cDb/view?usp=drivesdk'
    },
    {
      ID: 'INF-06',
      Title: 'Floor areas',
      Detail: 'Construction floor area: 25,218.32 m²; gross floor area excluding basement and technical areas: 22,513.46 m².',
      Owner: 'Phu My Hung / project records',
      Status: 'Da duyet',
      Due: '06/03/2025',
      SourceRef: 'https://drive.google.com/file/d/1e-Pp1E0qtS1mDQizz7nwgwXHJfm4KNcd/view?usp=drivesdk'
    },
    {
      ID: 'INF-07',
      Title: 'Investment and main contract',
      Detail: 'Registered investment: VND 536,305,291,985. VICONS main construction contract 26-CC-0141-CT: VND 430,438,610,820 excluding VAT.',
      Owner: 'Phu My Hung / project records',
      Status: 'Da duyet',
      Due: '16/02/2026',
      SourceRef: 'https://drive.google.com/file/d/1BaFLXKRhQWMBdB4l54UYoblP4FM36jMa/view?usp=drivesdk'
    },
    {
      ID: 'INF-08',
      Title: 'Main contractor and scope',
      Detail: 'VICONS. Strengthening and renovation from basement to 2F; new superstructure from 3F to roof; finishes, facade, landscape and MEPF works.',
      Owner: 'VICONS',
      Status: 'Da duyet',
      Due: '16/02/2026',
      SourceRef: 'https://drive.google.com/file/d/1x87acp3tXrXDuF-qzBRx7paVAfdQvGAJ/view?usp=drivesdk'
    },
    {
      ID: 'INF-09',
      Title: 'Project consultants',
      Detail: 'Project management and construction supervision: FQM. Architecture: SWA Vietnam. Structure: TW-Asia Consultants. MEP: ASP. Landscape: WTD.',
      Owner: 'Project team',
      Status: 'Da duyet',
      Due: '06/03/2025',
      SourceRef: 'https://drive.google.com/file/d/1THhOMzDCTtM3OgVtDTu_CYy5Mzrc4cDb/view?usp=drivesdk'
    },
    {
      ID: 'INF-10',
      Title: 'Testing, appraisal and monitoring',
      Detail: 'Existing-structure assessment and geotechnical investigation: Bach Khoa science and technology company. Feasibility-study review: Tri Viet. Building and adjacent-property monitoring: Thinh Phat.',
      Owner: 'Project team',
      Status: 'Da duyet',
      Due: '16/10/2026',
      SourceRef: 'https://drive.google.com/file/d/1GUTSMihPP3XGZxTUPSWsckxy49ZXi5Py/view?usp=drivesdk'
    },
    {
      ID: 'INF-11',
      Title: 'Programme and milestones',
      Detail: 'Contract programme: 25 February 2026–30 September 2027. Structural topping out: 12 January 2027; fire-safety acceptance: 16 August 2027; PMH internal acceptance: 29 August 2027; authority acceptance: 15 September 2027; handover: 30 September 2027.',
      Owner: 'Phu My Hung / project records',
      Status: 'Da duyet',
      Due: '30/09/2027',
      SourceRef: CONFIG.MASTER_SCHEDULE_URL
    },
    {
      ID: 'INF-12',
      Title: 'Portal scope',
      Detail: 'Main construction package records for VICONS: technical submittals, daily and weekly reports, focus points, monitoring, RFI/VO, contracts and payments.',
      Owner: 'Phu My Hung / project records',
      Status: 'Da duyet',
      Due: '19/10/2026',
      SourceRef: CONFIG.MAIN_CONSTRUCTION_URL
    }
  ];

  var sortedDrive = (driveFiles || []).slice().sort(function(a, b) {
    return String(b.Modified || '').localeCompare(String(a.Modified || ''));
  });

  var weekly = [];
  for (var w = 0; w < sortedDrive.length; w++) {
    var wf = sortedDrive[w];
    var wFolder = String(wf.Folder || '');
    if (wFolder.indexOf('10. Meeting minutes') !== -1 || wFolder.indexOf('BÁO CÁO SITE PATROL') !== -1) {
      var wName = String(wf.Name || '');
      var wDate = formatIsoDate_(wf.Modified);
      var mMom = wName.match(/MOMCM-ALL-(\\d+)/i);
      var mSp = wName.match(/tuần\\s*(\\d+)/i);
      var wCode = mMom
        ? 'CR5-1B-MOM-' + padNumber_(parseInt(mMom[1], 10), 3)
        : mSp
        ? 'CR5-1B-HSE-W' + padNumber_(parseInt(mSp[1], 10), 2)
        : 'CR5-1B-WK-' + padNumber_(weekly.length + 1, 2);
      weekly.push({
        ID: wCode,
        Title: wName,
        Detail: 'Weekly report · ' + wFolder,
        Owner: 'VICONS',
        Status: 'Da duyet',
        Due: wDate,
        SourceRef: wf.Url || ''
      });
    }
  }

  var daily = [
    {
      ID: 'CR5-1B-DR-1510-01',
      Title: '8F–9F · Columns, walls and slab construction',
      Detail: 'Columns, shear walls 8F, beam & slab 9F and Zone 1 rebar inspection · Recorded progress: 70% · Manpower: 152',
      Owner: 'VICONS',
      Status: 'Da duyet',
      Due: '15/10/2026',
      SourceRef: CONFIG.DAILY_REPORT_1510_URL
    },
    {
      ID: 'CR5-1B-DR-1510-02',
      Title: '5F · AAC block masonry wall construction',
      Detail: 'AAC block wall construction on 5F and kicker / stiffener formwork inspection · Recorded progress: 85%',
      Owner: 'VICONS',
      Status: 'Da duyet',
      Due: '15/10/2026',
      SourceRef: CONFIG.DAILY_REPORT_1510_URL
    },
    {
      ID: 'CR5-1B-DR-1510-03',
      Title: '5F–6F · Waterproofing application',
      Detail: 'Waterproofing works on 5F, 6F & external Zone 1 inspection · Recorded progress: 75%',
      Owner: 'VICONS',
      Status: 'Da duyet',
      Due: '15/10/2026',
      SourceRef: CONFIG.DAILY_REPORT_1510_URL
    },
    {
      ID: 'CR5-1B-DR-1510-04',
      Title: 'GF · Pumice fireproof mortar spray',
      Detail: 'Pumice fireproof mortar spray & renovated column formwork inspection on GF · Recorded progress: 54%',
      Owner: 'VICONS',
      Status: 'Da duyet',
      Due: '15/10/2026',
      SourceRef: CONFIG.DAILY_REPORT_1510_URL
    }
  ];
  for (var d = 0; d < sortedDrive.length; d++) {
    var df = sortedDrive[d];
    var dFolder = String(df.Folder || '');
    if (dFolder.indexOf('BÁO CÁO NGÀY') !== -1) {
      var dName = String(df.Name || '');
      var dDate = formatIsoDate_(df.Modified);
      var mDr = dName.match(/(\\d{2})[-_](\\d{2})[-_](\\d{4})/);
      var drCode = mDr ? 'CR5-1B-DR-' + mDr[1] + mDr[2] : 'CR5-1B-DR-' + padNumber_(daily.length + 1, 3);
      var repDate = mDr ? mDr[1] + '/' + mDr[2] + '/' + mDr[3] : dDate;
      daily.push({
        ID: drCode,
        Title: dName,
        Detail: 'Daily site report · VICONS (' + repDate + ')',
        Owner: 'VICONS',
        Status: 'Da duyet',
        Due: repDate,
        SourceRef: df.Url || ''
      });
    }
  }

  var issues = [];
  for (var x = 0; x < sortedDrive.length; x++) {
    var xf = sortedDrive[x];
    var xFolder = String(xf.Folder || '');
    if (xFolder.indexOf('15. RFI') !== -1 || xFolder.indexOf('17. VO-VE') !== -1) {
      var xName = String(xf.Name || '');
      var xDate = formatIsoDate_(xf.Modified);
      var mRfi = xName.match(/RFI[-_\\s]*(\\d+)/i);
      var mVo = xName.match(/VO[-_\\s]*(\\d+)/i);
      var iCode = mVo
        ? 'CR5-1B-VO-' + padNumber_(parseInt(mVo[1], 10), 2)
        : mRfi
        ? 'CR5-1B-RFI-' + padNumber_(parseInt(mRfi[1], 10), 2)
        : 'CR5-1B-QA-' + padNumber_(issues.length + 1, 2);
      var iCat = mVo
        ? 'Variation Order (VO/VE) · 06. Main construction'
        : 'Request for Information (RFI) · 06. Main construction';
      var iStatus = (xName.toLowerCase().indexOf('phan hoi') !== -1 || xName.toLowerCase().indexOf('final') !== -1)
        ? 'Da duyet'
        : 'Dang xem xet';
      issues.push({
        ID: iCode,
        Title: xName,
        Detail: iCat,
        Owner: 'VICONS',
        Status: iStatus,
        Due: xDate,
        SourceRef: xf.Url || ''
      });
    }
  }

  var focus = [
    {
      ID: 'CR5-1B-FOC-01',
      Title: 'Coordinate 8F–9F structural works & Zone 1 column/wall rebar acceptance',
      Detail: 'Columns, shear walls 8F, beam & slab 9F and Zone 1 rebar inspection (Report 15/10/2026)',
      Owner: 'VICONS',
      Status: 'Dang xem xet',
      Due: '23/10/2026',
      SourceRef: CONFIG.DAILY_REPORT_1510_URL
    },
    {
      ID: 'CR5-1B-FOC-02',
      Title: '5F AAC blockwork construction & stiffener column formwork inspection',
      Detail: 'Complete 5F AAC masonry walls (Recorded: 85%) & coordinate workfront handover for MEP',
      Owner: 'VICONS',
      Status: 'Dang xem xet',
      Due: '23/10/2026',
      SourceRef: CONFIG.DAILY_REPORT_1510_URL
    },
    {
      ID: 'CR5-1B-FOC-03',
      Title: 'External waterproofing inspection and acceptance for 5F–6F Zone 1',
      Detail: 'Complete waterproofing coating on 5F, 6F (Recorded: 75%) per MS-32 & MS-34',
      Owner: 'VICONS',
      Status: 'Dang xem xet',
      Due: '23/10/2026',
      SourceRef: 'https://drive.google.com/file/d/1PR3Taibw2o3fZKL45L0XFXqvE79kHxFr/view?usp=drivesdk'
    },
    {
      ID: 'CR5-1B-FOC-04',
      Title: 'Pumice fireproof mortar spray & renovated column formwork on GF',
      Detail: 'Execute GF Pumice fireproof mortar application (Recorded: 54%) and metal lath inspection',
      Owner: 'VICONS',
      Status: 'Dang xem xet',
      Due: '23/10/2026',
      SourceRef: CONFIG.DAILY_REPORT_1510_URL
    },
    {
      ID: 'CR5-1B-SD-35',
      Title: 'Combined services (CSD) shop drawings for slab openings from 6F to 21F',
      Detail: 'Coordinate structural slab opening locations and dimensions with MEP systems',
      Owner: 'VICONS',
      Status: 'Dang xem xet',
      Due: '18/10/2026',
      SourceRef: 'https://drive.google.com/file/d/1BnvXm1ZTLFd65j4ui-O0qVMhDJAofpg6/view'
    },
    {
      ID: 'CR5-1B-SD-37',
      Title: 'Typical corridor gypsum ceiling layout plan from 5F to 21F',
      Detail: 'Verify corridor ceiling elevation and coordinate combined MEP services',
      Owner: 'VICONS',
      Status: 'Dang xem xet',
      Due: '12/10/2026',
      SourceRef: 'https://drive.google.com/file/d/1t2gdTpjWhLqu5f0zMvAWd1qotppVNWG5/view'
    }
  ];
  for (var fIdx = 0; fIdx < issues.length && focus.length < 25; fIdx++) {
    focus.push(issues[fIdx]);
  }

  var monitoring = [
    {
      ID: 'CR5-1B-MON-01',
      Title: '26060983-N-CR5-1B-DS-18 — Building settlement & tilt monitoring method statement - VICONS.pdf',
      Detail: 'Settlement and inclination monitoring specification and benchmark layout for CR5-1B',
      Owner: 'VICONS',
      Status: 'Da duyet',
      Due: '16/10/2026',
      SourceRef: 'https://drive.google.com/file/d/1GUTSMihPP3XGZxTUPSWsckxy49ZXi5Py/view?usp=drivesdk'
    },
    {
      ID: 'CR5-1B-MON-02',
      Title: '26040325-N-CR5-1B-DS-06 — Monitoring plan for adjacent building and profile Thinh Phat company.pdf',
      Detail: 'Adjacent structure monitoring plan and qualification dossier of Thinh Phat',
      Owner: 'VICONS',
      Status: 'Da duyet',
      Due: '16/10/2026',
      SourceRef: 'https://drive.google.com/file/d/19zR-hH_sj48PPO9q5y_3kwQNru8j9ge_/view?usp=drivesdk'
    }
  ];

  var payment = [
    {
      ID: 'CR5-1B-HD-01',
      Title: '260216-CR5-1B-MC contract-Vicons.pdf (Main Construction Contract)',
      Detail: 'Main construction contract · 06. Main construction / 01. Contract - Schedule - Tender',
      Owner: 'VICONS',
      Status: 'Da duyet',
      Due: '12/05/2026',
      SourceRef: 'https://drive.google.com/file/d/1x87acp3tXrXDuF-qzBRx7paVAfdQvGAJ/view?usp=drivesdk'
    },
    {
      ID: 'CR5-1B-HD-02',
      Title: 'CR5-1B-Main Construction Works-Contract Document.zip',
      Detail: 'Complete contract documents, commercial conditions & appendices · VICONS',
      Owner: 'VICONS',
      Status: 'Da duyet',
      Due: '06/05/2026',
      SourceRef: 'https://drive.google.com/file/d/16-inI8Hv89islGo37kDq1KOLP3rz_heI/view?usp=drivesdk'
    },
    {
      ID: 'CR5-1B-VO-01',
      Title: '26072276-N-CR5-1B-VC-VO01 Changes to renovated columns from BF to 2F.pdf',
      Detail: 'Variation Order VO-01: Changes to renovated columns from BF to 2F · 06. Main construction / 17. VO-VE',
      Owner: 'VICONS',
      Status: 'Dang xem xet',
      Due: '23/07/2026',
      SourceRef: 'https://drive.google.com/file/d/1ZIZlYK1-K0WerIl5XE__UFkWjuwXgcLj/view?usp=drivesdk'
    }
  ];

  var submittals = [];
  var seenDriveIds = {};
  var defaultVerifiedHoSo = [
    { Record_ID: 'CR5-MC-SD-036', Ma_ho_so: 'CR5-1B-SD-36', Revision: '00', Loai_ho_so: 'Shopdrawing', Goi_thau: 'Nha thau chinh', Tieu_de: 'Fire-rated steel door for mockup floor and typical floor - 5F', Ngay_nop: '01/10/2026', Han_phan_hoi: '08/10/2026', Nguoi_xu_ly: 'Project management team', Trang_thai: 'Da duyet', Ket_qua_phan_hoi: 'Approved for mockup floor.', Link_ho_so: 'https://drive.google.com/file/d/1fQoMxkMg8ilqzoeI3-Q316M5cDi4LLVj/view' },
    { Record_ID: 'CR5-MC-SD-037', Ma_ho_so: 'CR5-1B-SD-37', Revision: '00', Loai_ho_so: 'Shopdrawing', Goi_thau: 'Nha thau chinh', Tieu_de: 'Typical corridor gypsum ceiling layout plan from 5F to 21F', Ngay_nop: '05/10/2026', Han_phan_hoi: '12/10/2026', Nguoi_xu_ly: 'Project management team', Trang_thai: 'Dang xem xet', Ket_qua_phan_hoi: 'Verify corridor ceiling elevation and MEP coordination.', Link_ho_so: 'https://drive.google.com/file/d/1t2gdTpjWhLqu5f0zMvAWd1qotppVNWG5/view' },
    { Record_ID: 'CR5-MC-SD-013', Ma_ho_so: 'CR5-1B-SD-13', Revision: '00', Loai_ho_so: 'Shopdrawing', Goi_thau: 'Nha thau chinh', Tieu_de: 'Embedded plate and anchor bolt shop drawings for 3F canopy', Ngay_nop: '02/06/2026', Han_phan_hoi: '09/06/2026', Nguoi_xu_ly: 'Project management team', Trang_thai: 'Da duyet', Ket_qua_phan_hoi: 'Ensure anchor bolt embedment length matches structural details.', Link_ho_so: 'https://drive.google.com/file/d/1o223pt3dF7zWDlom1e4itwUjSLXjercV/view' },
    { Record_ID: 'CR5-MC-SD-035', Ma_ho_so: 'CR5-1B-SD-35', Revision: '00', Loai_ho_so: 'Shopdrawing', Goi_thau: 'Nha thau chinh', Tieu_de: 'Combined services (CSD) shop drawings for slab openings from 6F to 21F', Ngay_nop: '20/08/2026', Han_phan_hoi: '27/08/2026', Nguoi_xu_ly: 'Project management team', Trang_thai: 'Da duyet', Ket_qua_phan_hoi: 'Coordinate slab opening locations and dimensions.', Link_ho_so: 'https://drive.google.com/file/d/1BnvXm1ZTLFd65j4ui-O0qVMhDJAofpg6/view' },
    { Record_ID: 'CR5-MC-SD-030', Ma_ho_so: 'CR5-1B-SD-30', Revision: '00', Loai_ho_so: 'Shopdrawing', Goi_thau: 'Nha thau chinh', Tieu_de: 'Welded wire mesh detail from 5F to 7F', Ngay_nop: '04/09/2026', Han_phan_hoi: '11/09/2026', Nguoi_xu_ly: 'Project management team', Trang_thai: 'Da duyet', Ket_qua_phan_hoi: 'Approved per technical specification.', Link_ho_so: 'https://drive.google.com/file/d/1ysYNV6xoRp0tK2DVfwReVkW6vv7VDviB/view' },
    { Record_ID: 'CR5-MC-MAS-057', Ma_ho_so: 'CR5-1B-MAS-57', Revision: '00', Loai_ho_so: 'Vat lieu', Goi_thau: 'Nha thau chinh', Tieu_de: 'Material submittal for AAC block masonry accessories', Ngay_nop: '18/09/2026', Han_phan_hoi: '25/09/2026', Nguoi_xu_ly: 'Project management team', Trang_thai: 'Da duyet', Ket_qua_phan_hoi: 'CO/CQ certificates and test reports included.', Link_ho_so: 'https://drive.google.com/file/d/1lm4igYaJLRz3ggzFIHNmbMgrEYAXORde/view' },
    { Record_ID: 'CR5-MC-MAS-055', Ma_ho_so: 'CR5-1B-MAS-55', Revision: '00', Loai_ho_so: 'Vat lieu', Goi_thau: 'Nha thau chinh', Tieu_de: 'Insee Cement Profile', Ngay_nop: '10/09/2026', Han_phan_hoi: '17/09/2026', Nguoi_xu_ly: 'Project management team', Trang_thai: 'Da duyet', Ket_qua_phan_hoi: 'Complies with project cement specification.', Link_ho_so: 'https://drive.google.com/file/d/117MyVw-GiLvbfI4MKI8SEj1zCETD5i0x/view' },
    { Record_ID: 'CR5-MC-MAS-056', Ma_ho_so: 'CR5-1B-MAS-56', Revision: '00', Loai_ho_so: 'Vat lieu', Goi_thau: 'Nha thau chinh', Tieu_de: 'Expanded metal lath and 20x20mm mesh for fireproof mortar on renovated columns', Ngay_nop: '05/09/2026', Han_phan_hoi: '12/09/2026', Nguoi_xu_ly: 'Project management team', Trang_thai: 'Da duyet', Ket_qua_phan_hoi: 'Expanded metal lath and 20x20mm square mesh.', Link_ho_so: 'https://drive.google.com/file/d/1AiSEgWntDGew19-DB3C_4Y4k5LwBmgSf/view' },
    { Record_ID: 'CR5-MC-MAS-049', Ma_ho_so: 'CR5-1B-MAS-49', Revision: '00', Loai_ho_so: 'Vat lieu', Goi_thau: 'Nha thau chinh', Tieu_de: 'Sanitary ware and bathroom fittings — Vietceramics', Ngay_nop: '01/09/2026', Han_phan_hoi: '08/09/2026', Nguoi_xu_ly: 'Project management team', Trang_thai: 'Da duyet', Ket_qua_phan_hoi: 'Approved with official Vietceramics warranty.', Link_ho_so: 'https://drive.google.com/file/d/1q3s2Mp-keWGKeaexhiqtZnAdP1nLTNd6/view' }
  ];

  var combinedHoSo = defaultVerifiedHoSo.concat(hoSoList || []);
  for (var h = 0; h < combinedHoSo.length; h++) {
    var hr = combinedHoSo[h];
    var pkg = String(hr.Goi_thau || '').toLowerCase();
    if (pkg.indexOf('tuong vay') !== -1 || pkg.indexOf('tường vây') !== -1 || pkg.indexOf('coc') !== -1 || pkg.indexOf('cọc') !== -1) continue;
    var hNote = String(hr.Ghi_chu || '');
    var hTitle = String(hr.Tieu_de || '');
    if (/05\\. Report|10\\. Meeting minutes|15\\. RFI|17\\. VO-VE|12\\. HSE|14\\. Letter|13\\. Other/.test(hNote)) continue;
    var hUrl = String(hr.Link_ho_so || '');
    var hFid = extractDriveId_(hUrl) || String(hr.Ma_ho_so || '');
    if (hFid && seenDriveIds[hFid]) continue;
    if (hFid) seenDriveIds[hFid] = true;
    submittals.push({
      id: hr.Record_ID || ('CR5-MC-' + padNumber_(submittals.length + 1, 3)),
      code: hr.Ma_ho_so || ('CR5-1B-SD-' + padNumber_(submittals.length + 1, 2)),
      revision: hr.Revision || '00',
      type: normalizeDocType_(hr.Loai_ho_so, hTitle, hNote),
      packageName: CONFIG.DEFAULT_PACKAGE_LABEL,
      title: hTitle || 'Technical submittal',
      contractor: CONFIG.DEFAULT_CONTRACTOR,
      submitDate: hr.Ngay_nop || '16/10/2026',
      dueDate: hr.Han_phan_hoi || '',
      reviewer: 'Project management team',
      status: normalizeStatus_(hr.Trang_thai),
      resultNote: hr.Ket_qua_phan_hoi || hNote || '',
      fileUrl: hUrl
    });
  }

  return {
    info: info,
    weekly: weekly,
    daily: daily,
    focus: focus,
    monitoring: monitoring,
    issues: issues,
    payment: payment,
    submittals: submittals
  };
}

function buildFallbackPortalResponse_() {
  var fallbackTables = buildCleanTablesFromDrive_([], []);
  var areaProgress = getVerifiedAreaProgress_();
  var stats = computeDashboardStats_(fallbackTables.submittals, fallbackTables.issues, fallbackTables.focus, 966, areaProgress);
  return {
    config: CONFIG,
    lastSyncTime: Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'dd/MM/yyyy HH:mm:ss'),
    stats: stats,
    areaProgress: areaProgress,
    tables: fallbackTables
  };
}

function getVerifiedAreaProgress_() {
  return [
    {
      area: '8F–9F · Structure',
      work: 'Columns, walls and slab construction & Zone 1 rebar inspection',
      actual: 70,
      reportDate: '15/10/2026',
      sourceRef: CONFIG.DAILY_REPORT_1510_URL
    },
    {
      area: '5F · Masonry & Finishes',
      work: 'AAC block walls and kicker / stiffener formwork inspection',
      actual: 85,
      reportDate: '15/10/2026',
      sourceRef: CONFIG.DAILY_REPORT_1510_URL
    },
    {
      area: '5F–6F · Waterproofing',
      work: 'Waterproofing works and external Zone 1 inspection',
      actual: 75,
      reportDate: '15/10/2026',
      sourceRef: CONFIG.DAILY_REPORT_1510_URL
    },
    {
      area: 'GF · Fire protection & Renovation',
      work: 'Pumice fireproof spray and renovated-column formwork inspection',
      actual: 54,
      reportDate: '15/10/2026',
      sourceRef: CONFIG.DAILY_REPORT_1510_URL
    }
  ];
}

function formatIsoDate_(isoStr) {
  var s = String(isoStr || '').substring(0, 10);
  var m = s.match(/^(\\d{4})-(\\d{2})-(\\d{2})$/);
  if (m) return m[3] + '/' + m[2] + '/' + m[1];
  return s || '16/10/2026';
}

function extractDriveId_(url) {
  var m = String(url || '').match(/\\/d\\/([a-zA-Z0-9_-]+)/);
  return m ? m[1] : '';
}

function padNumber_(num, size) {
  var s = String(num);
  while (s.length < size) s = '0' + s;
  return s;
}

function readSheetObjects_(ss, sheetName) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];
  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = values[0].map(function(h) { return String(h || '').trim(); });
  var results = [];
  for (var r = 1; r < values.length; r++) {
    var row = values[r];
    var hasValue = false;
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      var key = headers[c] || ('Col_' + (c + 1));
      var val = row[c];
      if (val instanceof Date) {
        val = Utilities.formatDate(val, CONFIG.TIMEZONE, 'dd/MM/yyyy');
      } else if (val !== null && val !== undefined) {
        val = String(val).trim();
      } else {
        val = '';
      }
      if (val !== '') hasValue = true;
      obj[key] = val;
    }
    if (hasValue) results.push(obj);
  }
  return results;
}

function normalizeDocType_(rawType, title, folderPath) {
  var t = String(rawType || '').toLowerCase();
  var name = String(title || '').toLowerCase();
  var folder = String(folderPath || '').toLowerCase();
  if (t.indexOf('vat lieu') !== -1 || t.indexOf('vật tư') !== -1 || t === 'mat' || folder.indexOf('08. material') !== -1 || name.indexOf('-mas-') !== -1) {
    return 'Vat lieu';
  }
  if (t.indexOf('bien phap') !== -1 || t.indexOf('bptc') !== -1 || t === 'ms' || folder.indexOf('11. method statement') !== -1 || folder.indexOf('07. document submit') !== -1 || name.indexOf('-ms-') !== -1 || name.indexOf('-ds-') !== -1) {
    return 'Bien phap thi cong';
  }
  return 'Shopdrawing';
}

function normalizeStatus_(rawStatus) {
  var s = String(rawStatus || '').toLowerCase();
  if (s.indexOf('da duyet') !== -1 || s.indexOf('đã duyệt') !== -1 || s.indexOf('đã phê duyệt') !== -1 || s.indexOf('da dong') !== -1 || s === 'approved' || s === 'closed') {
    return 'Da duyet';
  }
  return 'Dang xem xet';
}

function computeDashboardStats_(submittals, issuesList, focusList, driveFileCount, areaProgress) {
  var total = submittals.length;
  var approved = 0;
  var underReview = 0;
  var countSD = 0;
  var countMAT = 0;
  var countMS = 0;
  for (var i = 0; i < submittals.length; i++) {
    var item = submittals[i];
    if (item.status === 'Da duyet') {
      approved++;
    } else {
      underReview++;
    }
    if (item.type === 'Vat lieu') {
      countMAT++;
    } else if (item.type === 'Bien phap thi cong') {
      countMS++;
    } else {
      countSD++;
    }
  }
  var approvalRate = total > 0 ? ((approved / total) * 100).toFixed(1) : '0.0';
  var sumActual = 0;
  for (var k = 0; k < areaProgress.length; k++) {
    sumActual += areaProgress[k].actual;
  }
  var avgActual = areaProgress.length > 0 ? (sumActual / areaProgress.length).toFixed(1) : '71.0';
  return {
    overallProgress: avgActual + '%',
    overallVerifiedDate: '15/10/2026',
    totalFiles: total,
    driveFileCount: driveFileCount || 966,
    approvedCount: approved,
    reviewCount: underReview,
    approvalRate: approvalRate,
    issuesCount: issuesList.length,
    focusCount: focusList.length,
    manpowerTotal: 152,
    typeBreakdown: {
      shopdrawing: countSD,
      material: countMAT,
      methodStatement: countMS
    }
  };
}

function setupCr51bMasterSheetInDrive() {
  var folder = DriveApp.getFolderById(CONFIG.PROJECT_DRIVE_FOLDER_ID);
  var sheetTitle = 'CR5-1B_CMD2.0_Master_Database';
  var existingFiles = folder.getFilesByName(sheetTitle);
  var ss = existingFiles.hasNext()
    ? SpreadsheetApp.open(existingFiles.next())
    : SpreadsheetApp.create(sheetTitle);

  if (!existingFiles.hasNext()) {
    var file = DriveApp.getFileById(ss.getId());
    folder.addFile(file);
  }

  var data = buildFallbackPortalResponse_();
  var stdHeaders = ['ID', 'Title', 'Detail', 'Owner', 'Status', 'Due', 'SourceRef'];
  var tabs = [
    { name: 'MC_Info', headers: stdHeaders, rows: data.tables.info },
    { name: 'MC_Weekly', headers: stdHeaders, rows: data.tables.weekly },
    { name: 'MC_Daily', headers: stdHeaders, rows: data.tables.daily },
    { name: 'MC_Focus', headers: stdHeaders, rows: data.tables.focus },
    { name: 'MC_Monitoring', headers: stdHeaders, rows: data.tables.monitoring },
    { name: 'MC_Issues', headers: stdHeaders, rows: data.tables.issues },
    { name: 'MC_Payment', headers: stdHeaders, rows: data.tables.payment }
  ];

  for (var i = 0; i < tabs.length; i++) {
    var t = tabs[i];
    var sh = ss.getSheetByName(t.name) || ss.insertSheet(t.name);
    sh.clearContents();
    var matrix = [t.headers];
    for (var r = 0; r < t.rows.length; r++) {
      var item = t.rows[r];
      matrix.push([item.ID, item.Title, item.Detail, item.Owner, item.Status, item.Due, item.SourceRef]);
    }
    sh.getRange(1, 1, matrix.length, t.headers.length).setValues(matrix);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, t.headers.length).setBackground('#10253e').setFontColor('#e8b900').setFontWeight('bold');
  }

  var areaSh = ss.getSheetByName('MC_AreaProgress') || ss.insertSheet('MC_AreaProgress');
  areaSh.clearContents();
  var areaMatrix = [['Area', 'Work', 'Actual_Percent', 'ReportDate', 'SourceRef']];
  for (var a = 0; a < data.areaProgress.length; a++) {
    var ap = data.areaProgress[a];
    areaMatrix.push([ap.area, ap.work, ap.actual, ap.reportDate, ap.sourceRef]);
  }
  areaSh.getRange(1, 1, areaMatrix.length, 5).setValues(areaMatrix);
  areaSh.setFrozenRows(1);

  var hoSoSh = ss.getSheetByName('HoSo') || ss.insertSheet('HoSo');
  hoSoSh.clearContents();
  var hoSoHeaders = ['Record_ID', 'Ma_ho_so', 'Revision', 'Loai_ho_so', 'Goi_thau', 'Tieu_de', 'Nha_thau', 'Ngay_nop', 'Han_phan_hoi', 'Nguoi_xu_ly', 'Trang_thai', 'Ket_qua_phan_hoi', 'Link_ho_so'];
  var hoSoMatrix = [hoSoHeaders];
  for (var s = 0; s < data.tables.submittals.length; s++) {
    var sub = data.tables.submittals[s];
    hoSoMatrix.push([sub.id, sub.code, sub.revision, sub.type, sub.packageName, sub.title, sub.contractor, sub.submitDate, sub.dueDate, sub.reviewer, sub.status, sub.resultNote, sub.fileUrl]);
  }
  hoSoSh.getRange(1, 1, hoSoMatrix.length, hoSoHeaders.length).setValues(hoSoMatrix);
  hoSoSh.setFrozenRows(1);

  return {
    spreadsheetId: ss.getId(),
    spreadsheetUrl: ss.getUrl(),
    folderId: CONFIG.PROJECT_DRIVE_FOLDER_ID
  };
}

/**
 * Chu trình Tự học & Tự động Cải tiến Mỗi ngày trên Google Drive CR5-1B (1RCbndjpCz5QJNj49CPZXPPFabik4Xb0C)
 * Tự động đối chiếu hồ sơ HoSo, MC_AreaProgress và bổ sung hành động cải tiến vào MC_Focus.
 */
function runDailyCr51bSelfLearning() {
  var ss = openMasterSpreadsheet_();
  if (!ss) {
    var created = setupCr51bMasterSheetInDrive();
    ss = SpreadsheetApp.openById(created.spreadsheetId);
  }
  var focusSh = ss.getSheetByName('MC_Focus') || ss.insertSheet('MC_Focus');
  var hoSoRows = readSheetObjects_(ss, 'HoSo');
  var reviewCount = 0;
  for (var i = 0; i < hoSoRows.length; i++) {
    if (normalizeStatus_(hoSoRows[i]['Trang_thai']) !== 'Da duyet') {
      reviewCount++;
    }
  }
  var todayStr = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'dd/MM/yyyy');
  var autoId = 'CR5-1B-AUTO-' + Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyyMMdd');
  focusSh.appendRow([
    autoId,
    'Tu hoc & Cai tien Moi ngay (' + todayStr + ') — ' + reviewCount + ' ho so Dang xem xet can uu tien SLA 48h',
    'Tu dong doi chieu kho Drive CR5-1B (1RCbndjpCz5QJNj49CPZXPPFabik4Xb0C), uu tien duyet Submittal cho T8-T9 va tang toc Chong tham T5-T6.',
    'Ban QLDA · Tu van QLDA & Giam sat (FQM) · VICONS',
    'Dang xem xet',
    todayStr,
    CONFIG.PROJECT_DRIVE_FOLDER_URL
  ]);
  return {
    status: 'OK',
    autoId: autoId,
    reviewCount: reviewCount,
    executedAt: todayStr
  };
}

/**
 * Cài đặt Trigger chạy tự động runDailyCr51bSelfLearning() vào 07:30 sáng mỗi ngày (GMT+7)
 */
function installDailySelfLearningTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'runDailyCr51bSelfLearning') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  ScriptApp.newTrigger('runDailyCr51bSelfLearning')
    .timeBased()
    .atHour(7)
    .nearMinute(30)
    .everyDays(1)
    .inTimezone(CONFIG.TIMEZONE)
    .create();
  return {
    installed: true,
    handler: 'runDailyCr51bSelfLearning',
    schedule: '07:30 Asia/Ho_Chi_Minh Daily'
  };
}

function verifyProjectPin(pin) {
  return String(pin || '').trim() === '456321';
}

/**
 * Cấp quyền Chỉnh sửa (Editor — Tất cả như tôi) trên Thư mục Gốc Drive CR5-1B,
 * Thư mục Báo cáo Ngày (31/10/2026) và Tệp Google Sheet 10 Tab cho danh sách Email.
 */
function grantCr51bEditorAccessToEmails(emails) {
  var defaultTeamEmails = [
    'dungntcons@gmail.com',
    'pmh.cr51b@phumyhung.vn',
    'fqm.cr51b@fqm.com.vn',
    'bch.cr51b@vicons.vn'
  ];
  var list = Array.isArray(emails) && emails.length > 0 ? emails : defaultTeamEmails;
  var rootFolder = DriveApp.getFolderById(CONFIG.PROJECT_DRIVE_FOLDER_ID);
  var mainFolder = DriveApp.getFolderById(CONFIG.MAIN_CONSTRUCTION_FOLDER_ID);
  var ss = openMasterSpreadsheet_();
  var granted = [];

  for (var i = 0; i < list.length; i++) {
    var mail = String(list[i] || '').trim();
    if (mail && mail.indexOf('@') !== -1) {
      try {
        rootFolder.addEditor(mail);
        mainFolder.addEditor(mail);
        if (ss) {
          ss.addEditor(mail);
        }
        granted.push(mail);
      } catch (e) {
        Logger.log('Skip email ' + mail + ': ' + e);
      }
    }
  }
  return {
    status: 'OK',
    grantedEditors: granted,
    driveFolderId: CONFIG.PROJECT_DRIVE_FOLDER_ID
  };
}

function buildPortalHtml_(initialData) {
  var html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CR5-1B · Project Portal</title><style>:root{--navy:#10253e;--gold:#e8b900;--ink:#14263d;--muted:#607086;--line:#dce4ee;--bg:#f3f6fa}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.55 Inter,Segoe UI,Arial,sans-serif}aside{width:246px;position:fixed;inset:0 auto 0 0;background:var(--navy);color:#d6e1f0;display:flex;flex-direction:column;padding:24px 14px;z-index:20}main{margin-left:246px;padding:30px 40px;max-width:1700px}.grid4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin-bottom:18px}.kpi,.card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:21px}.value{font-size:30px;font-weight:800;margin:8px 0}.track{height:7px;background:#e6ebf2;border-radius:8px;position:relative;margin:12px 0}.track span{display:block;height:100%;background:#315f93;border-radius:8px}</style></head><body><script>window.INITIAL_DATA=__DATA__;</script></body></html>';
  return html.replace('__DATA__', JSON.stringify(initialData));
}
`;
}


