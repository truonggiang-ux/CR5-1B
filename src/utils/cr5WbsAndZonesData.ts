export type ElevationFilterGroup =
  | 'ALL'
  | 'T-WEST'
  | 'T-CORE'
  | 'T-EAST'
  | 'PODIUM'
  | 'BASEMENT'
  | 'FOUNDATION';

export type ElevationViewMode = 'interactive' | 'cad_axes' | 'cad_blueprint';

export type KanbanColumnId = 'todo' | 'in_progress' | 'review' | 'done';

export interface ElevationFloorSpec {
  code: string; // RF, L24..L1, BF1
  order: number; // 26 down to 1
  labelVi: string;
  labelEn: string;
  labelZh: string;
  elevationM: string; // e.g. "+88,90m ÷ +92,40m"
  baseElevationNum: number;
  floorHeightM: string;
  gfaM2: number;
  functionVi: string;
  functionEn: string;
  functionZh: string;
  groups: ElevationFilterGroup[];
  linkedZoneIds: string[];
  structurePct: number;
  finishesPct: number;
  mepPct: number;
  fqmAcceptancePct: number;
  statusTagVi: string;
  statusTagEn: string;
}

export interface Zone2DItem {
  id: string; // Z-01 .. Z-12
  code: string;
  titleVi: string;
  titleEn: string;
  titleZh: string;
  floorLevelCode: string; // Primary floor code in ELEVATION_FLOORS_CR5
  floorRangeLabel: string;
  wingGroup: ElevationFilterGroup;
  gridRef: string; // e.g. "Trục ①–③ / A–D"
  contractor: string;
  supervisor: string;
  completionPct: number;
  kanbanStatus: KanbanColumnId;
  itpLevel: 0 | 1 | 2 | 3 | 4; // 0-4 acceptance stages
  checklist: [boolean, boolean, boolean, boolean];
  updatedAt: string;
  noteVi: string;
  noteEn: string;
  // 2D SVG layout coordinates (in 800x420 viewBox)
  svgRect: { x: number; y: number; w: number; h: number };
}

export interface WbsMilestoneItem {
  id: string; // MS-01 .. MS-11
  wbsCode: string;
  titleVi: string;
  titleEn: string;
  titleZh: string;
  phaseGroup: string;
  owner: string;
  plannedStart: string;
  plannedFinish: string;
  forecastStart: string;
  forecastFinish: string;
  actualPct: number;
  plannedPct: number;
  isCritical: boolean;
  lookaheadWindow: 'all' | '2w' | '4w';
  ganttStartPct: number; // 0..100 across 483-day timeline
  ganttWidthPct: number; // 3..100
  linkedFloorCode: string;
  linkedZoneId: string;
  status: 'done' | 'active' | 'upcoming';
}

export interface PtwHseRecord {
  id: string;
  permitType: 'HOT_WORK' | 'WORK_AT_HEIGHT' | 'CONFINED_SPACE' | 'HEAVY_LIFTING' | 'ELECTRICAL_LOCKOUT';
  permitTypeLabelVi: string;
  permitTypeLabelEn: string;
  location: string;
  workDescriptionVi: string;
  workDescriptionEn: string;
  contractor: string;
  supervisor: string;
  validDate: string;
  workersCount: number;
  gasOrWindCheck: string;
  status: 'ACTIVE' | 'CLOSED' | 'PENDING';
}

export interface ProcurementLongLeadItem {
  id: string;
  packageCode: string;
  itemNameVi: string;
  itemNameEn: string;
  category: 'PMH_NOMINATED' | 'VICONS_MAS' | 'LONG_LEAD_MEP' | 'FACADE_ARCH';
  supplierBrand: string;
  owner: 'Phú Mỹ Hưng' | 'VICONS' | 'VICONS / FQM';
  tenderOrMasDeadline: string;
  deliveryRequiredDate: string;
  leadTimeWeeks: number;
  status: 'APPROVED' | 'REVIEW' | 'TENDER_ALERT' | 'SAMPLE_PENDING';
  linkedFloorZone: string;
}

export interface DefectNcrItem {
  id: string;
  type: 'NCR' | 'DEFECT' | 'SURVEY_OBS';
  discipline: 'STRUCTURE' | 'ARCHITECTURAL' | 'MEPF' | 'WATERPROOFING';
  location: string;
  titleVi: string;
  titleEn: string;
  rootCauseVi: string;
  correctiveActionVi: string;
  raisedBy: string;
  assignedTo: string;
  dueDate: string;
  status: 'CLOSED' | 'VERIFIED' | 'OPEN_REMEDY';
}

export interface IpcPaymentCertificate {
  id: string;
  ipcNo: string;
  periodLabel: string;
  workScopeVi: string;
  workScopeEn: string;
  grossAmountVnd: string;
  retentionDeductVnd: string;
  advanceRecoveryVnd: string;
  netPayableVnd: string;
  certifiedDate: string;
  status: 'PAID' | 'CERTIFIED_FQM' | 'UNDER_REVIEW';
}

export interface ItpThreePartyRecord {
  id: string;
  itpType: 'MIR' | 'WIR' | 'MEP_PCCC';
  code: string;
  titleVi: string;
  titleEn: string;
  floorZone: string;
  viconsSign: string;
  fqmSign: string;
  pmhSign: string;
  lasXdLabRef: string;
  inspectionDate: string;
  result: 'PASSED_3_PARTY' | 'CONDITIONAL_PASS' | 'SCHEDULED';
}

export interface GfaFloorAllocationRow {
  levelCode: string;
  levelNameVi: string;
  levelNameEn: string;
  elevationRange: string;
  floorHeightM: string;
  gfaM2: string;
  cfaM2: string;
  sharePct: number;
  functionVi: string;
  functionEn: string;
}

export const GFA_FLOOR_ALLOCATION_TABLE: GfaFloorAllocationRow[] = [
  {
    levelCode: 'BF1',
    levelNameVi: '01 Tầng hầm (BF1)',
    levelNameEn: '01 Basement (BF1)',
    elevationRange: '-4,50m ÷ ±0,00m',
    floorHeightM: '4,50 m',
    gfaM2: '— (Tầng hầm)',
    cfaM2: '2.439,08 m²',
    sharePct: 9.67,
    functionVi: 'Đậu xe ô tô/xe máy, bể nước ngầm PCCC/sinh hoạt, trạm bơm & phòng kỹ thuật MEPF',
    functionEn: 'Car/motorbike parking, underground fire/domestic water tanks, MEP plant rooms',
  },
  {
    levelCode: '1F (GF)',
    levelNameVi: 'Tầng 1 (Tầng trệt GF)',
    levelNameEn: 'Level 1 (Ground Floor GF)',
    elevationRange: '±0,00m ÷ +4,50m',
    floorHeightM: '4,50 m',
    gfaM2: '1.611,65 m²',
    cfaM2: '1.611,65 m²',
    sharePct: 6.39,
    functionVi: 'Sảnh chính Căn hộ & Thương mại dịch vụ (Shophouse khối đế), phòng trực PCCC',
    functionEn: 'Main residential lobby, commercial retail shophouses & FCC fire control room',
  },
  {
    levelCode: '2F',
    levelNameVi: 'Tầng 2 (Khối đế Thương mại)',
    levelNameEn: 'Level 2 (Commercial Podium)',
    elevationRange: '+4,50m ÷ +9,00m',
    floorHeightM: '4,50 m',
    gfaM2: '831,04 m²',
    cfaM2: '831,04 m²',
    sharePct: 3.30,
    functionVi: 'Không gian thương mại dịch vụ tầng 2 & khu kỹ thuật khối đế',
    functionEn: 'Upper commercial retail spaces & podium technical rooms',
  },
  {
    levelCode: '3F',
    levelNameVi: 'Tầng 3 (Tiện ích & Hồ bơi)',
    levelNameEn: 'Level 3 (Amenity Deck & Pool)',
    elevationRange: '+9,00m ÷ +14,50m',
    floorHeightM: '5,50 m',
    gfaM2: '958,26 m²',
    cfaM2: '958,26 m²',
    sharePct: 3.80,
    functionVi: 'Hồ bơi tràn bờ, phòng Gym, phòng sinh hoạt cộng đồng, sân vườn cảnh quan WTD',
    functionEn: 'Infinity swimming pool, gymnasium, community hall & landscaped deck',
  },
  {
    levelCode: '4F',
    levelNameVi: 'Tầng 4 (Chuyển tiếp & Căn hộ sân vườn)',
    levelNameEn: 'Level 4 (Transfer & Garden Units)',
    elevationRange: '+14,50m ÷ +18,00m',
    floorHeightM: '3,50 m',
    gfaM2: '409,91 m²',
    cfaM2: '409,91 m²',
    sharePct: 1.63,
    functionVi: 'Không gian kỹ thuật chuyển tiếp & căn hộ đặc biệt nhìn ra hồ bơi',
    functionEn: 'Transfer zone & pool-view residential units',
  },
  {
    levelCode: '5F – 21F',
    levelNameVi: 'Tầng 5 ÷ Tầng 21 (17 Tầng điển hình)',
    levelNameEn: 'Levels 5F – 21F (17 Typical Floors)',
    elevationRange: '+18,00m ÷ +74,10m',
    floorHeightM: '3,30 m / tầng',
    gfaM2: '15.897,21 m²',
    cfaM2: '15.897,21 m²',
    sharePct: 63.04,
    functionVi: 'Khối tháp căn hộ điển hình cao cấp (935,13 m²/sàn · Cánh Tây, Lõi Cứng & Cánh Đông)',
    functionEn: 'Typical luxury apartment tower floors (935.13 m²/floor · West Wing, Core & East Wing)',
  },
  {
    levelCode: '22F – 24F',
    levelNameVi: 'Tầng 22 ÷ Tầng 24 (Căn hộ tầng cao)',
    levelNameEn: 'Levels 22F – 24F (Upper Sky Floors)',
    elevationRange: '+74,10m ÷ +88,90m',
    floorHeightM: '3,50 m – 4,90 m',
    gfaM2: '2.805,39 m²',
    cfaM2: '2.805,39 m²',
    sharePct: 11.12,
    functionVi: 'Căn hộ diện tích lớn & Penthouse tầm nhìn toàn cảnh Hồ Bán Nguyệt',
    functionEn: 'Large-format sky residences & Crescent Lake panoramic penthouses',
  },
  {
    levelCode: 'RF (Tum)',
    levelNameVi: 'Tầng Tum thang mái & Kỹ thuật đỉnh',
    levelNameEn: 'Rooftop Enclosure & Machine Room (RF)',
    elevationRange: '+88,90m ÷ +92,40m (+97,40m)',
    floorHeightM: '3,50 m (+5,0m khung)',
    gfaM2: '— (Kỹ thuật mái)',
    cfaM2: '265,78 m²',
    sharePct: 1.05,
    functionVi: 'Tum thang bộ, phòng máy thang máy, quạt tăng áp PCCC & khung trang trí đỉnh mái',
    functionEn: 'Stairwell bulkhead, elevator machine room, smoke fans & architectural crown',
  },
];

export function buildInitialElevationFloors(): ElevationFloorSpec[] {
  const floors: ElevationFloorSpec[] = [];

  // 26: RF (Rooftop)
  floors.push({
    code: 'RF',
    order: 26,
    labelVi: 'Tum thang mái (RF)',
    labelEn: 'Roof Bulkhead (RF)',
    labelZh: '屋顶机房层 (RF)',
    elevationM: '+88,90m ÷ +92,40m (Đỉnh +97,40m)',
    baseElevationNum: 92.4,
    floorHeightM: '3,50m (+5,0m Khung)',
    gfaM2: 265.78,
    functionVi: 'Phòng máy thang máy, quạt tăng áp PCCC, bể nước mái & khung trang trí (+97,40m)',
    functionEn: 'Elevator machine room, pressurization fans, roof tank & decorative frame (+97.40m)',
    functionZh: '电梯机房、正压送风机房、屋顶水箱及装饰构架 (+97.40m)',
    groups: ['ALL', 'T-CORE'],
    linkedZoneIds: ['Z-12'],
    structurePct: 0,
    finishesPct: 0,
    mepPct: 0,
    fqmAcceptancePct: 0,
    statusTagVi: 'Mốc Cất nóc 12/01/2027',
    statusTagEn: 'Topping-out 12/01/2027',
  });

  // 25 down to 3: L24 down to L1
  for (let lvl = 24; lvl >= 1; lvl--) {
    const code = `L${lvl}`;
    const order = lvl + 1;

    let baseElev = 0;
    let fh = '3,30m';
    let gfa = 935.13;
    let funcVi = `Tầng căn hộ điển hình ${lvl}F (06 căn/sàn · Cánh Tây, Lõi thang & Cánh Đông)`;
    let funcEn = `Typical Residential Floor ${lvl}F (West Wing, Core & East Wing)`;
    let funcZh = `标准住宅层 ${lvl}F（西翼、核心筒及东翼）`;
    let groups: ElevationFilterGroup[] = ['ALL', 'T-WEST', 'T-CORE', 'T-EAST'];
    let linkedZoneIds: string[] = ['Z-11'];
    let structPct = 0;
    let finPct = 0;
    let mepPct = 0;
    let fqmPct = 0;
    let statusVi = 'Kế hoạch thi công tiếp theo';
    let statusEn = 'Planned upcoming pour';

    if (lvl >= 22) {
      baseElev = Number((74.1 + (lvl - 22) * 4.9).toFixed(2));
      fh = '4,90m';
      gfa = 935.13;
      funcVi = `Tầng căn hộ cao cấp / Penthouse ${lvl}F nhìn Hồ Bán Nguyệt`;
      funcEn = `Sky Residence / Penthouse Floor ${lvl}F overlooking Crescent Lake`;
      funcZh = `高层豪宅 / 顶层复式 ${lvl}F（半月湖景观）`;
      linkedZoneIds = ['Z-12'];
    } else if (lvl >= 12) {
      baseElev = Number((31.2 + (lvl - 9) * 3.3).toFixed(2));
      linkedZoneIds = ['Z-11'];
    } else if (lvl === 11) {
      baseElev = 34.5;
      linkedZoneIds = ['Z-01', 'Z-02', 'Z-03'];
      structPct = 40;
      finPct = 0;
      mepPct = 50;
      fqmPct = 45;
      statusVi = 'Đang thi công cột vách 10F, dầm sàn 11F (40%) & ống điện sàn 11F Zone 1 (50%)';
      statusEn = 'Active 10F columns/walls, 11F slab (40%) & 11F Zone 1 conduits (50%)';
    } else if (lvl === 10) {
      baseElev = 31.2;
      linkedZoneIds = ['Z-01', 'Z-02', 'Z-03'];
      structPct = 100;
      finPct = 15;
      mepPct = 75;
      fqmPct = 90;
      statusVi = 'Đã hoàn thành 100% kết cấu sàn 10F (29/10/2026) · Chờ nén mẫu BT 3/7/28 ngày';
      statusEn = '10F structure 100% completed (29/10/2026) · Concrete cube testing';
    } else if (lvl === 9) {
      baseElev = 28.0;
      linkedZoneIds = ['Z-01', 'Z-02', 'Z-03'];
      structPct = 100;
      finPct = 25;
      mepPct = 80;
      fqmPct = 95;
      statusVi = 'Đã hoàn thành 100% kết cấu sàn 9F (20/10/2026)';
      statusEn = '9F structure 100% completed (20/10/2026)';
    } else if (lvl === 8) {
      baseElev = 24.7;
      linkedZoneIds = ['Z-04'];
      structPct = 100;
      finPct = 35;
      mepPct = 82;
      fqmPct = 90;
      statusVi = 'Đã xong kết cấu 100% · Nghiệm thu mặt bằng chống thấm mặt ngoài 8F (31/10)';
      statusEn = 'Structure 100% · 8F external waterproofing surface inspection (31/10)';
    } else if (lvl === 7) {
      baseElev = 21.4;
      linkedZoneIds = ['Z-04', 'Z-05'];
      structPct = 100;
      finPct = 65;
      mepPct = 85;
      fqmPct = 80;
      statusVi = 'Quét chống thấm ngoài 7F (65%) & nghiệm thu thép râu bass neo trước khi xây 7F';
      statusEn = '7F external waterproofing (65%) & tie-rod rebar inspection prior to 7F masonry';
    } else if (lvl === 6) {
      baseElev = 18.1;
      linkedZoneIds = ['Z-05', 'Z-06'];
      structPct = 100;
      finPct = 72;
      mepPct = 90;
      fqmPct = 85;
      statusVi = 'Chống thấm ngoài 6F 100% · Xây tường 6F (45%) · Lắp trục thoát nước 6F (90%)';
      statusEn = '6F external waterproofing 100% · 6F masonry (45%) · 6F drainage risers (90%)';
    } else if (lvl === 5) {
      baseElev = 14.8;
      linkedZoneIds = ['Z-07', 'Z-08'];
      structPct = 100;
      finPct = 100;
      mepPct = 90;
      fqmPct = 95;
      statusVi = 'Xây tường 5F đạt 100% (19/10) · Nghiệm thu đóng lưới trước khi tô & MEP 5F (90%)';
      statusEn = '5F masonry 100% done (19/10) · Pre-plaster mesh inspection & 5F MEP (90%)';
    } else if (lvl === 4) {
      baseElev = 14.5;
      fh = '3,50m';
      gfa = 409.91;
      funcVi = 'Tầng 4F Chuyển tiếp kỹ thuật & Căn hộ sân vườn';
      funcEn = 'Level 4F Transfer & Garden Apartments';
      funcZh = '4F 转换层及花园公寓';
      groups = ['ALL', 'T-CORE', 'PODIUM'];
      linkedZoneIds = ['Z-09'];
      structPct = 100;
      finPct = 85;
      mepPct = 82;
      fqmPct = 88;
      statusVi = 'Hoàn thành kết cấu 100% · Đang hoàn thiện & MEP';
      statusEn = 'Structure 100% done · Finishes & MEP active';
    } else if (lvl === 3) {
      baseElev = 9.0;
      fh = '5,50m';
      gfa = 958.26;
      funcVi = 'Tầng 3F Hồ bơi tràn bờ, Phòng Gym & Sinh hoạt cộng đồng';
      funcEn = 'Level 3F Infinity Pool, Gym & Community Lounge';
      funcZh = '3F 无边泳池、健身房及社区活动中心';
      groups = ['ALL', 'PODIUM', 'T-WEST', 'T-EAST'];
      linkedZoneIds = ['Z-09'];
      structPct = 100;
      finPct = 82;
      mepPct = 80;
      fqmPct = 85;
      statusVi = 'Đã hoàn thành 100% kết cấu bể bơi & sàn tiện ích 3F';
      statusEn = '3F Pool structure 100% complete · Waterproofing active';
    } else if (lvl === 2) {
      baseElev = 4.5;
      fh = '4,50m';
      gfa = 831.04;
      funcVi = 'Tầng 2F Khối đế Thương mại dịch vụ & Cột cải tạo VO-01';
      funcEn = 'Level 2F Commercial Podium & VO-01 Renovated Columns';
      funcZh = '2F 商业裙楼及 VO-01 加固改造柱';
      groups = ['ALL', 'PODIUM', 'T-WEST', 'T-CORE', 'T-EAST'];
      linkedZoneIds = ['Z-09', 'Z-10'];
      structPct = 100;
      finPct = 70;
      mepPct = 72;
      fqmPct = 80;
      statusVi = 'Hoàn tất 100% kết cấu & gia cố cột VO-01 · Đang hoàn thiện khối đế';
      statusEn = 'Structure & VO-01 column retrofit 100% complete · Podium finishes';
    } else if (lvl === 1) {
      baseElev = 0.0;
      fh = '4,50m';
      gfa = 1611.65;
      funcVi = 'Tầng trệt 1F (GF) Sảnh Căn hộ, Shophouse & Phun vữa chống cháy Pumice';
      funcEn = 'Ground Floor 1F (GF) Main Lobby, Retail & Pumice Fireproofing';
      funcZh = '首层 1F (GF) 大堂、商业及 Pumice 防火砂浆喷涂';
      groups = ['ALL', 'PODIUM', 'T-WEST', 'T-CORE', 'T-EAST'];
      linkedZoneIds = ['Z-10'];
      structPct = 100;
      finPct = 82;
      mepPct = 75;
      fqmPct = 84;
      statusVi = 'Phun vữa chống cháy GF đạt 82% (9/12 vị trí) & nghiệm thu coffa cột cải tạo GF';
      statusEn = 'GF fireproof mortar spray at 82% (9/12 zones) & column retrofit inspection';
    }

    floors.push({
      code,
      order,
      labelVi: `Tầng ${lvl}F (${code})`,
      labelEn: `Floor ${lvl}F (${code})`,
      labelZh: `第 ${lvl} 层 (${code})`,
      elevationM: `${baseElev >= 0 ? '+' : ''}${baseElev.toFixed(2).replace('.', ',')}m`,
      baseElevationNum: baseElev,
      floorHeightM: fh,
      gfaM2: gfa,
      functionVi: funcVi,
      functionEn: funcEn,
      functionZh: funcZh,
      groups,
      linkedZoneIds,
      structurePct: structPct,
      finishesPct: finPct,
      mepPct,
      fqmAcceptancePct: fqmPct,
      statusTagVi: statusVi,
      statusTagEn: statusEn,
    });
  }

  // 1: BF1 (Basement B1 + Foundation DW/MP)
  floors.push({
    code: 'BF1',
    order: 1,
    labelVi: 'Tầng hầm B1 & Hệ móng Cọc/Tường vây (BF1)',
    labelEn: 'Basement B1 & Diaphragm Wall / Bored Piles (BF1)',
    labelZh: '地下一层 B1 及地连墙/灌注桩基础 (BF1)',
    elevationM: '-4,50m (Mũi cọc khoan nhồi -42,00m)',
    baseElevationNum: -4.5,
    floorHeightM: '4,50m (Hầm B1)',
    gfaM2: 2439.08,
    functionVi:
      'Bãi đậu xe ngầm, bể nước PCCC/sinh hoạt, trạm bơm, gia cố cột BF1 (VO-01) & hệ cọc/tường vây DW/MP',
    functionEn:
      'Underground parking, fire/water tanks, pump room, BF1 column retrofit (VO-01) & DW/MP foundation',
    functionZh: '地下车库、消防生活水箱、水泵房、BF1柱加固及地下连续墙/桩基',
    groups: ['ALL', 'BASEMENT', 'FOUNDATION', 'T-WEST', 'T-CORE', 'T-EAST'],
    linkedZoneIds: ['Z-10'],
    structurePct: 96,
    finishesPct: 54,
    mepPct: 62,
    fqmAcceptancePct: 78,
    statusTagVi: 'Đã xong kết cấu hầm & gia cố · Chống cháy & MEP ngầm (54%)',
    statusTagEn: 'Basement structure & retrofit done · Fireproofing & MEP (54%)',
  });

  return floors;
}

export function buildInitialZones2D(): Zone2DItem[] {
  return [
    {
      id: 'Z-01',
      code: 'ZONE-01 · 10F-11F WEST',
      titleVi: 'Zone 01: Kết cấu Cột vách 10F & Dầm sàn 11F – Cánh Tây (T-WEST)',
      titleEn: 'Zone 01: 10F Columns/Walls & 11F Slab – West Wing (T-WEST)',
      titleZh: '01区：10F柱墙与11F梁板结构 – 西翼 (T-WEST)',
      floorLevelCode: 'L11',
      floorRangeLabel: '10F – 11F (+31,2m ÷ +34,5m)',
      wingGroup: 'T-WEST',
      gridRef: 'Trục ①–③ / A–E',
      contractor: 'VICONS',
      supervisor: 'FQM',
      completionPct: 40,
      kanbanStatus: 'in_progress',
      itpLevel: 3,
      checklist: [true, true, true, false],
      updatedAt: '31/10/2026',
      noteVi: 'Sàn 9F (20/10) & 10F (29/10) đã xong 100%; đang thi công cột vách 10F, dầm sàn 11F (40%) & nghiệm thu thép dầm 11F Zone 1.',
      noteEn: '9F & 10F slabs 100% done; active 10F columns/walls, 11F slab (40%) & 11F Zone 1 beam rebar inspection.',
      svgRect: { x: 40, y: 40, w: 220, h: 155 },
    },
    {
      id: 'Z-02',
      code: 'ZONE-02 · 10F-11F CORE',
      titleVi: 'Zone 02: Lõi Cứng Thang máy & Ống điện Sàn 11F Zone 1 (T-CORE)',
      titleEn: 'Zone 02: Elevator Core & 11F Zone 1 MEP Conduits (T-CORE)',
      titleZh: '02区：10F–11F 电梯核心筒与11F机电预埋 (T-CORE)',
      floorLevelCode: 'L11',
      floorRangeLabel: '10F – 11F (+31,2m ÷ +34,5m)',
      wingGroup: 'T-CORE',
      gridRef: 'Trục ③–⑥ / B–D',
      contractor: 'VICONS',
      supervisor: 'FQM',
      completionPct: 50,
      kanbanStatus: 'review',
      itpLevel: 3,
      checklist: [true, true, true, false],
      updatedAt: '31/10/2026',
      noteVi: 'Lắp đặt ống và box điện trên sàn 11F Zone 1 đạt 50% (KH 01/11 đạt 100%); chứng kiến nén mẫu BT sàn 10F Zone 2.',
      noteEn: 'Installing electrical conduits and boxes on 11F Zone 1 (50%, planned 100% on 01/11); 10F Zone 2 concrete cube tests.',
      svgRect: { x: 280, y: 40, w: 220, h: 155 },
    },
    {
      id: 'Z-03',
      code: 'ZONE-03 · 10F-11F EAST',
      titleVi: 'Zone 03: Kết cấu Cột vách 10F & Dầm sàn 11F – Cánh Đông (T-EAST)',
      titleEn: 'Zone 03: 10F Columns/Walls & 11F Slab – East Wing (T-EAST)',
      titleZh: '03区：10F柱墙与11F梁板结构 – 东翼 (T-EAST)',
      floorLevelCode: 'L10',
      floorRangeLabel: '10F – 11F (+31,2m ÷ +34,5m)',
      wingGroup: 'T-EAST',
      gridRef: 'Trục ⑥–⑧ / A–E',
      contractor: 'VICONS',
      supervisor: 'FQM',
      completionPct: 45,
      kanbanStatus: 'in_progress',
      itpLevel: 2,
      checklist: [true, true, false, false],
      updatedAt: '31/10/2026',
      noteVi: 'Đã hoàn thành 100% sàn 10F (29/10/2026); đang lắp dựng coffa cốt thép cột vách 10F – dầm sàn 11F (KH 02/11 đạt 45%).',
      noteEn: 'Completed 100% of 10F slab (29/10/2026); erecting 10F column/wall & 11F beam/slab formwork & rebar.',
      svgRect: { x: 520, y: 40, w: 240, h: 155 },
    },
    {
      id: 'Z-04',
      code: 'ZONE-04 · 7F-8F WATERPROOF',
      titleVi: 'Zone 04: Chống thấm mặt ngoài 7F (65%) & Nghiệm thu mặt ngoài 8F',
      titleEn: 'Zone 04: 7F External Waterproofing (65%) & 8F Surface Inspection',
      titleZh: '04区：7F外墙防水 (65%) 及 8F外墙基层验收',
      floorLevelCode: 'L7',
      floorRangeLabel: '7F – 8F (+21,4m ÷ +24,7m)',
      wingGroup: 'T-CORE',
      gridRef: 'Trục ②–⑦ / B–D',
      contractor: 'VICONS',
      supervisor: 'FQM',
      completionPct: 65,
      kanbanStatus: 'review',
      itpLevel: 3,
      checklist: [true, true, true, false],
      updatedAt: '31/10/2026',
      noteVi: 'Quét chống thấm tầng 7F đạt 65% (KH 70%); nghiệm thu mặt bằng chống thấm mặt ngoài 8F & thép râu bass neo 7F.',
      noteEn: '7F external waterproofing at 65% (planned 70%); 8F external waterproofing substrate & 7F tie-bar inspection.',
      svgRect: { x: 40, y: 215, w: 170, h: 165 },
    },
    {
      id: 'Z-05',
      code: 'ZONE-05 · 6F WATERPROOF-DONE',
      titleVi: 'Zone 05: Hoàn thành 100% Chống thấm ngoài 6F & Trục thoát nước 6F (90%)',
      titleEn: 'Zone 05: 6F External Waterproofing (100%) & 6F Drainage Risers (90%)',
      titleZh: '05区：6F外墙防水 (100%完成) 及 6F排水立管 (90%)',
      floorLevelCode: 'L6',
      floorRangeLabel: '6F (+18,1m)',
      wingGroup: 'T-WEST',
      gridRef: 'Trục ①–④ / A–C',
      contractor: 'VICONS',
      supervisor: 'FQM',
      completionPct: 100,
      kanbanStatus: 'done',
      itpLevel: 4,
      checklist: [true, true, true, true],
      updatedAt: '31/10/2026',
      noteVi: 'Đã hoàn thành 100% chống thấm ngoài tầng 6F; lắp trục đứng thoát nước 6F đạt 90% & cấp thoát nước A2/A4 6F đạt 70%.',
      noteEn: '100% completed 6F external waterproofing; 6F drainage risers at 90% & A2/A4 plumbing at 70%.',
      svgRect: { x: 225, y: 215, w: 175, h: 165 },
    },
    {
      id: 'Z-06',
      code: 'ZONE-06 · 6F MASONRY',
      titleVi: 'Zone 06: Xây tường gạch Tầng 6F (45%) & Nghiệm thu Kicker, Bổ trụ 6F',
      titleEn: 'Zone 06: 6F Masonry Walls (45%) & 6F Kicker / Stiffener Inspection',
      titleZh: '06区：6F砌筑工程 (45%) 及 6F导墙构造柱验收',
      floorLevelCode: 'L6',
      floorRangeLabel: '6F (+18,1m)',
      wingGroup: 'T-EAST',
      gridRef: 'Trục ⑤–⑧ / B–E',
      contractor: 'VICONS',
      supervisor: 'FQM',
      completionPct: 45,
      kanbanStatus: 'in_progress',
      itpLevel: 3,
      checklist: [true, true, true, false],
      updatedAt: '31/10/2026',
      noteVi: 'Xây tường tầng 6F đạt 45% (KH 02/11 đạt 50%); nghiệm thu thép coffa kicker 6F, lanh tô, bổ trụ cửa & bổ trụ tường.',
      noteEn: '6F masonry walls at 45% (planned 50% on 02/11); inspecting 6F kicker, lintels and stiffener columns.',
      svgRect: { x: 415, y: 215, w: 165, h: 165 },
    },
    {
      id: 'Z-07',
      code: 'ZONE-07 · 5F MASONRY-100%',
      titleVi: 'Zone 07: Hoàn thành 100% Xây tường 5F & Nghiệm thu Đóng lưới trước khi tô',
      titleEn: 'Zone 07: 5F Masonry 100% Completed & Pre-Plaster Mesh Inspection',
      titleZh: '07区：5F 砌体 100% 完成及抹灰前挂网灰饼验收',
      floorLevelCode: 'L5',
      floorRangeLabel: '5F (+14,8m)',
      wingGroup: 'T-WEST',
      gridRef: 'Trục ①–④ / A–E',
      contractor: 'VICONS',
      supervisor: 'FQM',
      completionPct: 100,
      kanbanStatus: 'done',
      itpLevel: 4,
      checklist: [true, true, true, true],
      updatedAt: '31/10/2026',
      noteVi: 'Đã hoàn thành 100% tường xây 5F (19/10/2026); nghiệm thu tường xây, đóng lưới, ghém tường trước khi tô 5F (10h00).',
      noteEn: 'Completed 100% of 5F masonry (19/10/2026); pre-plaster wall, mesh & screed guide inspection on 5F.',
      svgRect: { x: 595, y: 215, w: 165, h: 80 },
    },
    {
      id: 'Z-08',
      code: 'ZONE-08 · 5F MEP & WATERPROOF',
      titleVi: 'Zone 08: Lắp đặt Đế âm A5, Máng cáp hành lang 5F (90%) & Chống thấm 5F (55%)',
      titleEn: 'Zone 08: 5F Unit A5 Conduit Boxes, Corridor Cable Trays (90%) & Waterproofing (55%)',
      titleZh: '08区：5F A5户底盒、走廊桥架 (90%) 及外墙防水 (55%)',
      floorLevelCode: 'L5',
      floorRangeLabel: '5F (+14,8m)',
      wingGroup: 'T-EAST',
      gridRef: 'Trục ⑤–⑧ / A–E',
      contractor: 'VICONS',
      supervisor: 'FQM',
      completionPct: 90,
      kanbanStatus: 'in_progress',
      itpLevel: 3,
      checklist: [true, true, true, false],
      updatedAt: '31/10/2026',
      noteVi: 'Lắp đế âm căn A5 tầng 5F (90%, KH 100%) & lắp máng cáp hành lang 5F (90%, KH 100%); chống thấm ngoài 5F đạt 55%.',
      noteEn: '5F A5 boxes & plumbing (90%, planned 100%) and 5F corridor cable trays (90%, planned 100%); 5F waterproofing 55%.',
      svgRect: { x: 595, y: 300, w: 165, h: 80 },
    },
    {
      id: 'Z-09',
      code: 'ZONE-09 · PODIUM 1F-4F',
      titleVi: 'Zone 09: Khối đế Thương mại, Hồ bơi 3F & Sảnh chính (1F–4F · Kết cấu 100%)',
      titleEn: 'Zone 09: Commercial Podium, 3F Pool Deck & Main Lobby (1F–4F · Structure 100%)',
      titleZh: '09区：1F–4F 商业裙楼、3F泳池层及主大堂（结构100%）',
      floorLevelCode: 'L3',
      floorRangeLabel: '1F – 4F (0,0m ÷ +14,5m)',
      wingGroup: 'PODIUM',
      gridRef: 'Trục ①–⑧ / A–E (Khối đế)',
      contractor: 'VICONS',
      supervisor: 'FQM',
      completionPct: 85,
      kanbanStatus: 'done',
      itpLevel: 4,
      checklist: [true, true, true, true],
      updatedAt: '31/10/2026',
      noteVi: 'Đã hoàn thành 100% kết cấu khối đế BF–4F & bể bơi tầng 3F, đang triển khai MEP & chống thấm.',
      noteEn: 'Completed 100% of BF–4F podium & 3F pool structure; advancing MEP & waterproofing.',
      svgRect: { x: 40, y: 390, w: 230, h: 52 },
    },
    {
      id: 'Z-10',
      code: 'ZONE-10 · GF & BF1 RETROFIT',
      titleVi: 'Zone 10: Phun vữa chống cháy GF (82% · 9/12 vị trí) & Cột cải tạo BF1–GF',
      titleEn: 'Zone 10: GF Fireproof Mortar Spray (82% · 9/12 zones) & BF1–GF Column Retrofit',
      titleZh: '10区：首层防火砂浆喷涂 (82% · 9/12区) 及 BF1–GF 柱加固改造',
      floorLevelCode: 'L1',
      floorRangeLabel: 'BF1 – 1F (-4,5m ÷ +4,5m)',
      wingGroup: 'BASEMENT',
      gridRef: 'Trục ①–⑧ / A–E (Hầm B1 & GF)',
      contractor: 'VICONS',
      supervisor: 'FQM',
      completionPct: 82,
      kanbanStatus: 'in_progress',
      itpLevel: 3,
      checklist: [true, true, true, false],
      updatedAt: '31/10/2026',
      noteVi: 'Thi công vữa chống cháy GF đạt 82% (đã phun xong 9/12 vị trí, KH 84%); nghiệm thu lưới chống cháy & coffa cột cải tạo GF.',
      noteEn: 'GF fireproof mortar spray at 82% (9/12 zones completed, planned 84%); mesh & renovated column formwork inspection on GF.',
      svgRect: { x: 285, y: 390, w: 230, h: 52 },
    },
    {
      id: 'Z-11',
      code: 'ZONE-11 · TOWER 10F-21F',
      titleVi: 'Zone 11: Chuẩn bị Shopdrawing & Vật tư Thân Tháp Điển hình 10F–21F',
      titleEn: 'Zone 11: Shopdrawings & Material Readiness for Tower 10F–21F',
      titleZh: '11区：10F–21F 塔楼标准层深化图与材料准备',
      floorLevelCode: 'L15',
      floorRangeLabel: '10F – 21F (+31,2m ÷ +74,1m)',
      wingGroup: 'T-CORE',
      gridRef: 'Trục ①–⑧ / A–E (Thân tháp)',
      contractor: 'VICONS',
      supervisor: 'FQM',
      completionPct: 25,
      kanbanStatus: 'todo',
      itpLevel: 1,
      checklist: [true, false, false, false],
      updatedAt: '15/10/2026',
      noteVi: 'Đã duyệt Shopdrawing kết cấu và mặt bằng trần thạch cao hành lang 5F–21F.',
      noteEn: 'Approved structural shopdrawings and corridor gypsum ceiling plans for 5F–21F.',
      svgRect: { x: 530, y: 390, w: 110, h: 52 },
    },
    {
      id: 'Z-12',
      code: 'ZONE-12 · ROOF & 22F-24F',
      titleVi: 'Zone 12: Căn hộ Tầng cao 22F–24F, Tum thang & Khung trang trí Mái (+92,4m)',
      titleEn: 'Zone 12: Upper Floors 22F–24F, Roof Bulkhead & Crown (+92.4m)',
      titleZh: '12区：22F–24F 高层公寓、屋顶机房及装饰构架 (+92.4m)',
      floorLevelCode: 'RF',
      floorRangeLabel: '22F – RF (+74,1m ÷ +92,4m)',
      wingGroup: 'T-CORE',
      gridRef: 'Trục ②–⑦ / B–D (Đỉnh mái)',
      contractor: 'VICONS',
      supervisor: 'FQM',
      completionPct: 15,
      kanbanStatus: 'todo',
      itpLevel: 1,
      checklist: [true, false, false, false],
      updatedAt: '15/10/2026',
      noteVi: 'Đang làm rõ RFI-07 & RFI-08 về dầm đỡ máy kéo thang máy và khung thép đỉnh mái.',
      noteEn: 'Reviewing RFI-07 & RFI-08 on elevator machine beam and rooftop steel frame.',
      svgRect: { x: 650, y: 390, w: 110, h: 52 },
    },
  ];
}

export function buildInitialWbsSchedule(): WbsMilestoneItem[] {
  return [
    {
      id: 'MS-01',
      wbsCode: 'WBS 1.1 · MS-01',
      titleVi: 'Khởi công Gói thầu chính (26-CC-0141-CT) & Bàn giao mặt bằng Lô CR5-1B',
      titleEn: 'Main Contract Commencement (26-CC-0141-CT) & Site Handover',
      titleZh: '总包合同开工 (26-CC-0141-CT) 及场地移交',
      phaseGroup: '01. Chuẩn bị & Pháp lý',
      owner: 'Phú Mỹ Hưng · FQM · VICONS',
      plannedStart: '25/02/2026',
      plannedFinish: '15/03/2026',
      forecastStart: '25/02/2026',
      forecastFinish: '15/03/2026',
      actualPct: 100,
      plannedPct: 100,
      isCritical: true,
      lookaheadWindow: 'all',
      ganttStartPct: 0,
      ganttWidthPct: 6,
      linkedFloorCode: 'BF1',
      linkedZoneId: 'Z-10',
      status: 'done',
    },
    {
      id: 'MS-02',
      wbsCode: 'WBS 1.2 · MS-02',
      titleVi: 'Gia cố cải tạo Kết cấu Tầng hầm B1 – Tầng 2F (VO-01) & Phun vữa chống cháy GF (Đạt 82%)',
      titleEn: 'Basement B1–2F Structural Column Retrofit (VO-01) & GF Fireproof Spray (82%)',
      titleZh: '地下室 B1–2F 柱加固改造 (VO-01) 及首层防火喷涂 (82%)',
      phaseGroup: '02. Ngầm & Cải tạo Khối đế',
      owner: 'VICONS',
      plannedStart: '16/03/2026',
      plannedFinish: '10/11/2026',
      forecastStart: '16/03/2026',
      forecastFinish: '10/11/2026',
      actualPct: 82,
      plannedPct: 84,
      isCritical: false,
      lookaheadWindow: '2w',
      ganttStartPct: 5,
      ganttWidthPct: 38,
      linkedFloorCode: 'L1',
      linkedZoneId: 'Z-10',
      status: 'active',
    },
    {
      id: 'MS-03',
      wbsCode: 'WBS 2.1 · MS-03',
      titleVi: 'Thi công Kết cấu BTCT Khối đế Thương mại & Tầng Hồ bơi (3F – 4F)',
      titleEn: 'Reinforced Concrete Frame for Podium & Pool Deck (3F – 4F)',
      titleZh: '商业裙楼及3F泳池层钢筋混凝土结构 (3F – 4F)',
      phaseGroup: '03. Kết cấu Khối đế',
      owner: 'VICONS',
      plannedStart: '10/05/2026',
      plannedFinish: '25/07/2026',
      forecastStart: '10/05/2026',
      forecastFinish: '24/07/2026',
      actualPct: 100,
      plannedPct: 100,
      isCritical: true,
      lookaheadWindow: 'all',
      ganttStartPct: 14,
      ganttWidthPct: 16,
      linkedFloorCode: 'L3',
      linkedZoneId: 'Z-09',
      status: 'done',
    },
    {
      id: 'MS-04',
      wbsCode: 'WBS 2.2 · MS-04',
      titleVi: 'Thi công Kết cấu Thân Tháp Điển hình 5F – 12F (Đã xong BF–10F 100%, Đang thi công 11F: 40%)',
      titleEn: 'Typical Tower Superstructure Frame 5F – 12F (BF–10F 100% Done, Active 11F: 40%)',
      titleZh: '塔楼标准层主体结构 5F – 12F（BF–10F 已完成100%，当前 11F：40%）',
      phaseGroup: '04. Kết cấu Thân Tháp',
      owner: 'VICONS · FQM',
      plannedStart: '26/07/2026',
      plannedFinish: '15/11/2026',
      forecastStart: '26/07/2026',
      forecastFinish: '15/11/2026',
      actualPct: 78,
      plannedPct: 82,
      isCritical: true,
      lookaheadWindow: '2w',
      ganttStartPct: 28,
      ganttWidthPct: 22,
      linkedFloorCode: 'L11',
      linkedZoneId: 'Z-01',
      status: 'active',
    },
    {
      id: 'MS-05',
      wbsCode: 'WBS 2.3 · MS-05',
      titleVi: 'Thi công Kết cấu Thân Tháp Tầng 13F – 24F & Mốc Cất Nóc (+92,40m)',
      titleEn: 'Upper Tower Superstructure 13F – 24F & Topping-Out Milestone (+92.40m)',
      titleZh: '高层塔楼结构 13F – 24F 及主体结构封顶节点 (+92.40m)',
      phaseGroup: '04. Kết cấu Thân Tháp',
      owner: 'VICONS · FQM · PMH',
      plannedStart: '01/11/2026',
      plannedFinish: '12/01/2027',
      forecastStart: '02/11/2026',
      forecastFinish: '12/01/2027',
      actualPct: 12,
      plannedPct: 10,
      isCritical: true,
      lookaheadWindow: '4w',
      ganttStartPct: 46,
      ganttWidthPct: 19,
      linkedFloorCode: 'RF',
      linkedZoneId: 'Z-12',
      status: 'upcoming',
    },
    {
      id: 'MS-06',
      wbsCode: 'WBS 3.1 · MS-06',
      titleVi: 'Xây tường gạch AAC, Bổ trụ & Trát trong/ngoài Tầng 5F – 24F (5F xong 100%, Đang xây 6F: 45%)',
      titleEn: 'AAC Blockwork Masonry, Stiffener Columns & Plastering 5F – 24F (5F 100% Done, Active 6F: 45%)',
      titleZh: '5F – 24F AAC砌块墙、构造柱及内外抹灰（5F已完成100%，当前 6F：45%）',
      phaseGroup: '05. Xây tô & Chống thấm',
      owner: 'VICONS',
      plannedStart: '15/09/2026',
      plannedFinish: '28/03/2027',
      forecastStart: '15/09/2026',
      forecastFinish: '28/03/2027',
      actualPct: 45,
      plannedPct: 50,
      isCritical: false,
      lookaheadWindow: '2w',
      ganttStartPct: 38,
      ganttWidthPct: 34,
      linkedFloorCode: 'L6',
      linkedZoneId: 'Z-07',
      status: 'active',
    },
    {
      id: 'MS-07',
      wbsCode: 'WBS 3.2 · MS-07',
      titleVi: 'Quét chống thấm Khu vệ sinh, Ban công & Mặt ngoài Tầng 5F – 24F (6F xong 100%, 7F đạt 65%)',
      titleEn: 'Wet Area, Balcony & External Facade Waterproofing 5F – 24F (6F 100% Done, 7F at 65%)',
      titleZh: '5F – 24F 卫生间、阳台及外墙防水施工（6F已完成100%，7F达65%）',
      phaseGroup: '05. Xây tô & Chống thấm',
      owner: 'VICONS · FQM',
      plannedStart: '01/10/2026',
      plannedFinish: '15/04/2027',
      forecastStart: '01/10/2026',
      forecastFinish: '15/04/2027',
      actualPct: 65,
      plannedPct: 70,
      isCritical: false,
      lookaheadWindow: '2w',
      ganttStartPct: 41,
      ganttWidthPct: 34,
      linkedFloorCode: 'L7',
      linkedZoneId: 'Z-05',
      status: 'active',
    },
    {
      id: 'MS-08',
      wbsCode: 'WBS 4.1 · MS-08',
      titleVi: 'Lắp đặt Hệ thống Cơ điện MEPF Trục đứng 6F (90%), Hành lang 5F (90%) & Ống chờ Sàn 11F (50%)',
      titleEn: 'MEPF Riser Mains 6F (90%), 5F Corridor Trays (90%) & 11F Slab Conduits (50%)',
      titleZh: '6F机电主立管(90%)、5F走廊桥架(90%)及11F楼板预埋管(50%)安装',
      phaseGroup: '06. Cơ điện MEPF & Mặt dựng',
      owner: 'VICONS MEPF',
      plannedStart: '10/10/2026',
      plannedFinish: '30/06/2027',
      forecastStart: '10/10/2026',
      forecastFinish: '30/06/2027',
      actualPct: 56,
      plannedPct: 58,
      isCritical: true,
      lookaheadWindow: '4w',
      ganttStartPct: 43,
      ganttWidthPct: 42,
      linkedFloorCode: 'L11',
      linkedZoneId: 'Z-04',
      status: 'active',
    },
    {
      id: 'MS-09',
      wbsCode: 'WBS 4.2 · MS-09',
      titleVi: 'Thi công Hệ Nhôm kính Mặt dựng Low-E, Thang máy & Hoàn thiện 114 Căn hộ',
      titleEn: 'Low-E Aluminum Facade Glazing, High-Speed Elevators & 114 Apartment Fit-out',
      titleZh: 'Low-E 铝合金玻璃幕墙、高速电梯安装及114套公寓精装修',
      phaseGroup: '06. Cơ điện MEPF & Mặt dựng',
      owner: 'VICONS · Nhà thầu phụ',
      plannedStart: '15/12/2026',
      plannedFinish: '31/07/2027',
      forecastStart: '15/12/2026',
      forecastFinish: '31/07/2027',
      actualPct: 18,
      plannedPct: 18,
      isCritical: true,
      lookaheadWindow: '4w',
      ganttStartPct: 56,
      ganttWidthPct: 36,
      linkedFloorCode: 'L15',
      linkedZoneId: 'Z-11',
      status: 'upcoming',
    },
    {
      id: 'MS-10',
      wbsCode: 'WBS 5.1 · MS-10',
      titleVi: 'Chạy thử Liên động T&C, Nghiệm thu PCCC (16/08/2027) & Nghiệm thu Nội bộ PMH',
      titleEn: 'Integrated T&C, Fire Safety Acceptance (16/08/2027) & PMH Internal Handover',
      titleZh: '系统联合调试 T&C、消防正式验收 (2027/08/16) 及富美兴内部验收',
      phaseGroup: '07. Nghiệm thu & Bàn giao',
      owner: 'Cảnh sát PCCC · PMH · FQM · VICONS',
      plannedStart: '01/08/2027',
      plannedFinish: '29/08/2027',
      forecastStart: '01/08/2027',
      forecastFinish: '29/08/2027',
      actualPct: 0,
      plannedPct: 0,
      isCritical: true,
      lookaheadWindow: 'all',
      ganttStartPct: 88,
      ganttWidthPct: 7,
      linkedFloorCode: 'L1',
      linkedZoneId: 'Z-09',
      status: 'upcoming',
    },
    {
      id: 'MS-11',
      wbsCode: 'WBS 5.2 · MS-11',
      titleVi: 'Nghiệm thu Sở Xây dựng (15/09/2027) & Bàn giao Toàn Dự án CR5-1B (30/09/2027)',
      titleEn: 'Authority Acceptance (15/09/2027) & Official Project Handover (30/09/2027)',
      titleZh: '建设厅竣工验收 (2027/09/15) 及 CR5-1B 项目正式移交 (2027/09/30)',
      phaseGroup: '07. Nghiệm thu & Bàn giao',
      owner: 'Sở Xây dựng · Phú Mỹ Hưng · VICONS',
      plannedStart: '01/09/2027',
      plannedFinish: '30/09/2027',
      forecastStart: '01/09/2027',
      forecastFinish: '30/09/2027',
      actualPct: 0,
      plannedPct: 0,
      isCritical: true,
      lookaheadWindow: 'all',
      ganttStartPct: 94,
      ganttWidthPct: 6,
      linkedFloorCode: 'RF',
      linkedZoneId: 'Z-12',
      status: 'upcoming',
    },
  ];
}

export function updateZone2DProgress(
  zones: Zone2DItem[],
  floors: ElevationFloorSpec[],
  zoneId: string,
  patch: {
    completionPct: number;
    kanbanStatus: KanbanColumnId;
    itpLevel: 0 | 1 | 2 | 3 | 4;
    checklist: [boolean, boolean, boolean, boolean];
    noteVi?: string;
  }
): {
  updatedZones: Zone2DItem[];
  updatedFloors: ElevationFloorSpec[];
} {
  const clampedPct = Math.max(0, Math.min(100, Math.round(patch.completionPct)));
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const todayStr = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;

  const updatedZones = zones.map((z) =>
    z.id === zoneId
      ? {
          ...z,
          completionPct: clampedPct,
          kanbanStatus: patch.kanbanStatus,
          itpLevel: patch.itpLevel,
          checklist: patch.checklist,
          noteVi: patch.noteVi !== undefined ? patch.noteVi : z.noteVi,
          updatedAt: todayStr,
        }
      : z
  );

  const targetZone = updatedZones.find((z) => z.id === zoneId);
  if (!targetZone) {
    return { updatedZones, updatedFloors: floors };
  }

  const updatedFloors = floors.map((fl) => {
    if (
      fl.code === targetZone.floorLevelCode ||
      fl.linkedZoneIds.includes(zoneId)
    ) {
      const matchingZones = updatedZones.filter(
        (z) =>
          z.floorLevelCode === fl.code || fl.linkedZoneIds.includes(z.id)
      );
      const avgPct =
        matchingZones.length > 0
          ? Math.round(
              matchingZones.reduce((acc, item) => acc + item.completionPct, 0) /
                matchingZones.length
            )
          : clampedPct;

      return {
        ...fl,
        structurePct: Math.max(fl.structurePct, avgPct),
        fqmAcceptancePct: Math.min(100, Math.round(patch.itpLevel * 25)),
        statusTagVi: `Cập nhật Zone (${avgPct}%) · ${todayStr}`,
        statusTagEn: `Updated Zone (${avgPct}%) · ${todayStr}`,
      };
    }
    return fl;
  });

  return { updatedZones, updatedFloors };
}

export function filterWbsScheduleItems(
  items: WbsMilestoneItem[],
  windowFilter: 'all' | '2w' | '4w'
): WbsMilestoneItem[] {
  if (windowFilter === 'all') return items;
  if (windowFilter === '2w') {
    return items.filter((item) => item.lookaheadWindow === '2w');
  }
  return items.filter(
    (item) => item.lookaheadWindow === '2w' || item.lookaheadWindow === '4w'
  );
}

export function upsertWbsScheduleItem(
  items: WbsMilestoneItem[],
  payload: {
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
  }
): WbsMilestoneItem[] {
  const pct = Math.max(0, Math.min(100, Math.round(payload.actualPct)));
  const existingIdx = items.findIndex((i) => i.id === payload.id);
  const status: 'done' | 'active' | 'upcoming' =
    pct >= 100 ? 'done' : pct > 0 ? 'active' : 'upcoming';

  if (existingIdx >= 0) {
    const next = [...items];
    next[existingIdx] = {
      ...next[existingIdx],
      wbsCode: payload.wbsCode || next[existingIdx].wbsCode,
      titleVi: payload.titleVi || next[existingIdx].titleVi,
      titleEn: payload.titleVi || next[existingIdx].titleEn,
      owner: payload.owner || next[existingIdx].owner,
      plannedStart: payload.plannedStart || next[existingIdx].plannedStart,
      plannedFinish: payload.plannedFinish || next[existingIdx].plannedFinish,
      forecastFinish: payload.plannedFinish || next[existingIdx].forecastFinish,
      actualPct: pct,
      isCritical: payload.isCritical,
      lookaheadWindow: payload.lookaheadWindow,
      status,
    };
    return next;
  }

  const newItem: WbsMilestoneItem = {
    id: payload.id || `MS-${items.length + 1}`,
    wbsCode: payload.wbsCode || `WBS 6.${items.length + 1}`,
    titleVi: payload.titleVi,
    titleEn: payload.titleVi,
    titleZh: payload.titleVi,
    phaseGroup: '08. Bổ sung Điều hành',
    owner: payload.owner || 'VICONS',
    plannedStart: payload.plannedStart || '31/10/2026',
    plannedFinish: payload.plannedFinish || '15/11/2026',
    forecastStart: payload.plannedStart || '31/10/2026',
    forecastFinish: payload.plannedFinish || '15/11/2026',
    actualPct: pct,
    plannedPct: pct,
    isCritical: payload.isCritical,
    lookaheadWindow: payload.lookaheadWindow,
    ganttStartPct: 45,
    ganttWidthPct: 18,
    linkedFloorCode: payload.linkedFloorCode || 'L11',
    linkedZoneId: payload.linkedZoneId || 'Z-01',
    status,
  };
  return [...items, newItem];
}

export const INITIAL_PTW_HSE_RECORDS: PtwHseRecord[] = [
  {
    id: 'PTW-2026-1031-01',
    permitType: 'WORK_AT_HEIGHT',
    permitTypeLabelVi: 'Làm việc trên cao (Cốt thép & Coffa Cột vách 10F, Dầm sàn 11F)',
    permitTypeLabelEn: 'Work at Height (10F Column/Wall & 11F Beam/Slab Formwork)',
    location: 'Tầng 10F – 11F · Zone 1 & Zone 2 (Trục ①–⑥)',
    workDescriptionVi:
      'Gia công lắp dựng cốt thép, coffa cột vách 10F, dầm sàn 11F (đạt 40%) và nghiệm thu thép dầm 11F Zone 1 lúc 9h00.',
    workDescriptionEn:
      '10F column/wall rebar & 11F beam/slab formwork (40%) and 11F Zone 1 beam rebar inspection at 9:00.',
    contractor: 'VICONS (Đội Kết cấu 1 · 152 nhân sự)',
    supervisor: 'Ban HSE VICONS & TVGS FQM',
    validDate: '31/10/2026 (07:00 – 18:00)',
    workersCount: 54,
    gasOrWindCheck: 'Nắng tốt 27°C–33°C · Ổn áp 55–58 dBA · Bụi PM2.5 7–22 µg/m³ đạt chuẩn',
    status: 'ACTIVE',
  },
  {
    id: 'PTW-2026-1031-02',
    permitType: 'HEAVY_LIFTING',
    permitTypeLabelVi: 'Vận hành Cần trục tháp & Cẩu lắp Cốt thép / Gạch AAC Lên Tầng 6F–11F',
    permitTypeLabelEn: 'Tower Crane Lifting Operations to 6F–11F Decks',
    location: 'Vùng quay Cần trục tháp TC-01 → Sàn 6F – 11F (+34,60m)',
    workDescriptionVi:
      'Cẩu bó thép dầm sàn 11F và pallet gạch AAC, vữa khô lên tầng 6F–7F có người xi nhan bộ đàm.',
    workDescriptionEn:
      'Hoisting 11F beam/slab rebar bundles and AAC block pallets to 6F–7F with certified rigger.',
    contractor: 'VICONS (Tổ Cơ giới & Cẩu tháp)',
    supervisor: 'TVGS FQM',
    validDate: '31/10/2026 (07:30 – 17:30)',
    workersCount: 14,
    gasOrWindCheck: 'Cáp cẩu & phanh tải kiểm tra đạt · Gió an toàn',
    status: 'ACTIVE',
  },
  {
    id: 'PTW-2026-1031-03',
    permitType: 'HOT_WORK',
    permitTypeLabelVi: 'Giấy phép Sinh lửa (Lắp đặt Thang cáp 5F, Trục đứng 6F & Ống điện Sàn 11F)',
    permitTypeLabelEn: 'Hot Work Permit (5F Cable Trays, 6F Risers & 11F Slab Conduits)',
    location: 'Tầng 5F – 6F – 11F · Lõi kỹ thuật MEPF (23 nhân sự MEP)',
    workDescriptionVi:
      'Lắp đặt ống điện và box trên sàn 11F Zone 1 (50%), trục đứng thoát nước 6F (90%) và thang cáp hành lang 5F (90%).',
    workDescriptionEn:
      'Installing 11F Zone 1 slab conduits (50%), 6F drainage risers (90%) & 5F corridor cable trays (90%).',
    contractor: 'VICONS MEPF / CSCEC',
    supervisor: 'Kỹ sư HSE VICONS · FQM',
    validDate: '31/10/2026 (08:00 – 17:00)',
    workersCount: 23,
    gasOrWindCheck: 'Đã che chắn bạt chống cháy · Có bình PCCC trực tiếp',
    status: 'ACTIVE',
  },
  {
    id: 'PTW-2026-1031-04',
    permitType: 'CONFINED_SPACE',
    permitTypeLabelVi: 'Thi công Phun vữa Chống cháy GF (82%) & Chống thấm Mặt ngoài 7F–8F (65%)',
    permitTypeLabelEn: 'GF Fireproof Mortar Spraying (82%) & 7F–8F External Waterproofing (65%)',
    location: 'Tầng trệt GF & Mặt ngoài Tầng 7F – 8F',
    workDescriptionVi:
      'Phun vữa chống cháy GF đạt 82% (nghiệm thu lưới 9h30, coffa cột cải tạo 10h00) và chống thấm mặt ngoài 7F đạt 65% (nghiệm thu bề mặt 8F lúc 10h30).',
    workDescriptionEn:
      'GF fireproof mortar spray at 82% and 7F external waterproofing at 65% (8F surface inspection at 10:30).',
    contractor: 'VICONS (Đội Hoàn thiện & Chống thấm)',
    supervisor: 'TVGS FQM',
    validDate: '31/10/2026 (07:30 – 17:30)',
    workersCount: 28,
    gasOrWindCheck: 'Nồng độ O2 = 20,9% · Độ rung 0 mm/s · Đạt chuẩn HSE',
    status: 'ACTIVE',
  },
];

export const INITIAL_PROCUREMENT_ITEMS: ProcurementLongLeadItem[] = [
  {
    id: 'PROC-LL-01',
    packageCode: 'PMH-NOM-ELV-01',
    itemNameVi: 'Hệ thống Thang máy Tốc độ cao (03 Thang khách + 01 Thang PCCC · 24 Tầng)',
    itemNameEn: 'High-Speed Passenger & Fire Elevators (4 Units · 24 Stops)',
    category: 'PMH_NOMINATED',
    supplierBrand: 'Mitsubishi / Schindler (CĐT Phú Mỹ Hưng chỉ định)',
    owner: 'Phú Mỹ Hưng',
    tenderOrMasDeadline: '25/10/2026',
    deliveryRequiredDate: '15/02/2027',
    leadTimeWeeks: 16,
    status: 'APPROVED',
    linkedFloorZone: 'Lõi Cứng T-CORE (BF1 ÷ RF)',
  },
  {
    id: 'PROC-LL-02',
    packageCode: 'VICONS-MAS-FAC-02',
    itemNameVi: 'Hệ Nhôm kính Mặt dựng Unitized / Semi-Unitized & Kính hộp Low-E Khối đế + Tháp',
    itemNameEn: 'Low-E Double Glazed Curtain Wall & Window Wall System (1F–24F)',
    category: 'FACADE_ARCH',
    supplierBrand: 'Xingfa / Eurowindow · Kính Low-E dày 24mm',
    owner: 'VICONS / FQM',
    tenderOrMasDeadline: '28/10/2026',
    deliveryRequiredDate: '10/01/2027',
    leadTimeWeeks: 12,
    status: 'SAMPLE_PENDING',
    linkedFloorZone: 'Mặt ngoài 1F ÷ 24F (Zone 05, 09, 11)',
  },
  {
    id: 'PROC-LL-03',
    packageCode: 'PMH-NOM-MEP-03',
    itemNameVi: 'Máy phát điện Dự phòng 1500kVA, Trạm biến áp & Tủ đóng cắt Trung thế MSB',
    itemNameEn: '1500kVA Standby Generator, Transformer & Main Switchboard (MSB)',
    category: 'LONG_LEAD_MEP',
    supplierBrand: 'Cummins / Caterpillar · ABB / Schneider',
    owner: 'Phú Mỹ Hưng',
    tenderOrMasDeadline: '05/11/2026',
    deliveryRequiredDate: '01/03/2027',
    leadTimeWeeks: 16,
    status: 'TENDER_ALERT',
    linkedFloorZone: 'Tầng hầm BF1 & Phòng Kỹ thuật Tầng 1F',
  },
  {
    id: 'PROC-LL-04',
    packageCode: 'VICONS-MAS-STR-04',
    itemNameVi: 'Thép xây dựng CB400-V / CB500-V & Bê tông thương phẩm M400–M500 (Tầng 10F–24F)',
    itemNameEn: 'Structural Rebar CB400-V/CB500-V & Ready-Mix Concrete M400–M500 (10F–24F)',
    category: 'VICONS_MAS',
    supplierBrand: 'Hòa Phát / Pomina · Bê tông Thế Giới Nhà / Lê Phan',
    owner: 'VICONS',
    tenderOrMasDeadline: 'Đã phê duyệt MAS',
    deliveryRequiredDate: 'Cung ứng liên tục theo đợt đổ sàn (Đang cấp 11F)',
    leadTimeWeeks: 1,
    status: 'APPROVED',
    linkedFloorZone: 'Kết cấu thân 10F ÷ 24F (Zone 01–03)',
  },
  {
    id: 'PROC-LL-05',
    packageCode: 'VICONS-MAS-FIN-05',
    itemNameVi: 'Gạch bê tông khí chưng áp AAC, Vữa khô trộn sẵn & Vữa chống cháy Pumice',
    itemNameEn: 'Autoclaved Aerated Concrete (AAC) Blocks, Dry Mortar & Pumice Fireproof Mortar',
    category: 'VICONS_MAS',
    supplierBrand: 'Eblock AAC · Sika / Mapei Waterproofing · Pumice Fireproof',
    owner: 'VICONS',
    tenderOrMasDeadline: 'Đã phê duyệt MAS',
    deliveryRequiredDate: 'Đang cấp hàng tại Tầng GF, 5F, 6F, 7F',
    leadTimeWeeks: 2,
    status: 'APPROVED',
    linkedFloorZone: 'Tầng GF & 5F–7F (Zone 05–08, 10)',
  },
  {
    id: 'PROC-LL-06',
    packageCode: 'VICONS-MAS-MEP-06',
    itemNameVi: 'Hệ thống Bơm Chữa cháy UL/FM, Quạt tăng áp hút khói PCCC & Điều hòa VRV/Chiller',
    itemNameEn: 'UL/FM Fire Fighting Pumps, Smoke Extraction Fans & HVAC VRV/Chiller Units',
    category: 'LONG_LEAD_MEP',
    supplierBrand: 'Pentair / Ebara · Kruger / Systemair · Daikin',
    owner: 'VICONS / FQM',
    tenderOrMasDeadline: '30/10/2026',
    deliveryRequiredDate: '20/02/2027',
    leadTimeWeeks: 14,
    status: 'REVIEW',
    linkedFloorZone: 'Hầm BF1, Tầng 3F & Tum mái RF',
  },
];

export const INITIAL_DEFECT_NCR_ITEMS: DefectNcrItem[] = [
  {
    id: 'CR5-1B-QA-DEF-01',
    type: 'DEFECT',
    discipline: 'WATERPROOFING',
    location: 'Tầng 7F – 8F · Mặt ngoài & Ban công Zone 1',
    titleVi: 'Xử lý vệ sinh bề mặt bê tông trước khi chống thấm ngoài Tầng 8F (Nghiệm thu 10h30 ngày 31/10/2026)',
    titleEn: 'Concrete surface preparation prior to external waterproofing on 8F (Inspected 10:30 on 31/10/2026)',
    rootCauseVi: 'Bề mặt chân vách bê tông tầng 8F cần mài nhẵn gờ coffa trước khi lăn lớp chống thấm.',
    correctiveActionVi:
      'Đã mài phẳng toàn bộ chân vách 8F, chống thấm 6F hoàn thành 100%, 7F đạt 65% và nghiệm thu đạt cùng TVGS FQM.',
    raisedBy: 'TVGS FQM',
    assignedTo: 'VICONS QA/QC',
    dueDate: '31/10/2026',
    status: 'CLOSED',
  },
  {
    id: 'CR5-1B-QA-DEF-02',
    type: 'DEFECT',
    discipline: 'ARCHITECTURAL',
    location: 'Tầng 5F · Toàn bộ Căn hộ 1–6 & Hành lang',
    titleVi: 'Kiểm tra đóng lưới mắt cáo & ghém tường trước khi tô trát Tầng 5F (Nghiệm thu 10h00 ngày 31/10/2026)',
    titleEn: 'Inspection of anti-crack wire mesh & plaster guides prior to plastering 5F (10:00 on 31/10/2026)',
    rootCauseVi: 'Hoàn tất 100% xây tường 5F (19/10/2026), kiểm tra lưới chống nứt trước khi chuyển bước tô tường.',
    correctiveActionVi:
      'Đã đóng lưới thép mạ kẽm và đắp mốc ghém chuẩn xác tại toàn bộ tầng 5F, nghiệm thu đạt cùng FQM.',
    raisedBy: 'TVGS FQM',
    assignedTo: 'VICONS (Đội Xây tô)',
    dueDate: '31/10/2026',
    status: 'CLOSED',
  },
  {
    id: 'CR5-1B-QA-DEF-03',
    type: 'SURVEY_OBS',
    discipline: 'STRUCTURE',
    location: 'Tầng trệt GF · Cột cải tạo & Khu vực phun vữa chống cháy (82%)',
    titleVi: 'Nghiệm thu đóng lưới trước khi phun vữa chống cháy (9h30) & coffa cột cải tạo tầng GF (10h00 ngày 31/10/2026)',
    titleEn: 'Pre-spray mesh inspection (9:30) & GF renovated column formwork check (10:00 on 31/10/2026)',
    rootCauseVi: 'Kiểm soát chiều dày lớp vữa chống cháy GF (đã đạt 82%, kế hoạch 02/11 đạt 84%).',
    correctiveActionVi:
      'Đã nghiệm thu lưới thép và coffa cột cải tạo tầng GF đạt yêu cầu kỹ thuật.',
    raisedBy: 'VICONS QA/QC · FQM',
    assignedTo: 'VICONS',
    dueDate: '31/10/2026',
    status: 'VERIFIED',
  },
  {
    id: 'CR5-1B-QA-DEF-04',
    type: 'SURVEY_OBS',
    discipline: 'MEPF',
    location: 'Tầng 11F Zone 1 · Hệ thống ống điện âm sàn & Box (50%)',
    titleVi: 'Rà soát cố định ống điện & box trên sàn 11F Zone 1 kết hợp nghiệm thu thép dầm 11F (31/10/2026)',
    titleEn: 'Pre-pour check of 11F Zone 1 electrical slab conduits & boxes alongside 11F beam rebar inspection',
    rootCauseVi: 'Đảm bảo hoàn thành 100% ống chờ MEPF sàn 11F Zone 1 vào ngày 01/11/2026 trước khi đổ bê tông.',
    correctiveActionVi:
      'Đội MEPF (23 nhân sự) đang lắp đặt ống điện sàn 11F Zone 1 (đạt 50%) và phối hợp Đội Kết cấu VICONS.',
    raisedBy: 'TVGS FQM',
    assignedTo: 'VICONS MEPF & Kết cấu',
    dueDate: '01/11/2026',
    status: 'OPEN_REMEDY',
  },
];

export const INITIAL_IPC_CERTIFICATES: IpcPaymentCertificate[] = [
  {
    id: 'IPC-ADV',
    ipcNo: 'TẠM ỨNG HĐ (ADV-01)',
    periodLabel: 'Tháng 03/2026',
    workScopeVi:
      'Tạm ứng Hợp đồng thi công Gói thầu xây dựng chính số 26-CC-0141-CT (Kèm Bảo lãnh tạm ứng & Bảo lãnh thực hiện HĐ 10%)',
    workScopeEn:
      'Main Contract Advance Payment (Contract No. 26-CC-0141-CT with Advance & Performance Bonds)',
    grossAmountVnd: '43.043.861.082 VNĐ',
    retentionDeductVnd: '0 VNĐ',
    advanceRecoveryVnd: '0 VNĐ',
    netPayableVnd: '43.043.861.082 VNĐ',
    certifiedDate: '05/03/2026',
    status: 'PAID',
  },
  {
    id: 'IPC-01',
    ipcNo: 'ĐỢT 01 (IPC-01)',
    periodLabel: 'Kỳ 01 (03 – 05/2026)',
    workScopeVi:
      'Hoàn thành công tác chuẩn bị công trường, gia cố kết cấu tầng hầm BF1 – Tầng 1F và lắp dựng cẩu tháp',
    workScopeEn:
      'Site mobilization, BF1–1F structural strengthening works & tower crane erection',
    grossAmountVnd: '34.850.000.000 VNĐ',
    retentionDeductVnd: '1.742.500.000 VNĐ',
    advanceRecoveryVnd: '3.485.000.000 VNĐ',
    netPayableVnd: '29.622.500.000 VNĐ',
    certifiedDate: '28/05/2026',
    status: 'PAID',
  },
  {
    id: 'IPC-02',
    ipcNo: 'ĐỢT 02 (IPC-02)',
    periodLabel: 'Kỳ 02 (06 – 07/2026)',
    workScopeVi:
      'Hoàn thành kết cấu BTCT Khối đế Tầng 2F, Tầng 3F (Hồ bơi) và Tầng 4F chuyển tiếp',
    workScopeEn:
      'Completion of RC structure for 2F Commercial Podium, 3F Pool Deck and 4F Transfer Floor',
    grossAmountVnd: '48.200.000.000 VNĐ',
    retentionDeductVnd: '2.410.000.000 VNĐ',
    advanceRecoveryVnd: '4.820.000.000 VNĐ',
    netPayableVnd: '40.970.000.000 VNĐ',
    certifiedDate: '30/07/2026',
    status: 'PAID',
  },
  {
    id: 'IPC-03',
    ipcNo: 'ĐỢT 03 (IPC-03)',
    periodLabel: 'Kỳ 03 (08 – 09/2026)',
    workScopeVi:
      'Hoàn thành kết cấu BTCT Thân tháp Tầng 5F – 7F và triển khai xây tường gạch AAC tầng 5F',
    workScopeEn:
      'Completion of 5F–7F Tower RC Structure & commencement of 5F AAC blockwork masonry',
    grossAmountVnd: '52.640.000.000 VNĐ',
    retentionDeductVnd: '2.632.000.000 VNĐ',
    advanceRecoveryVnd: '5.264.000.000 VNĐ',
    netPayableVnd: '44.744.000.000 VNĐ',
    certifiedDate: '29/09/2026',
    status: 'CERTIFIED_FQM',
  },
  {
    id: 'IPC-04',
    ipcNo: 'ĐỢT 04 (IPC-04)',
    periodLabel: 'Kỳ 04 (Tháng 10/2026 · Chốt 31/10/2026)',
    workScopeVi:
      'Nghiệm thu giai đoạn Kết cấu Tầng 8F–10F (100%) & 11F (40%), Xây tường 5F (100%) & 6F (45%), Chống thấm 6F (100%) & 7F (65%), Vữa chống cháy GF (82%)',
    workScopeEn:
      'Interim valuation for 8F–10F Structure (100%) & 11F (40%), 5F Masonry (100%) & 6F (45%), 6F Waterproofing (100%) & 7F (65%), GF Fireproofing (82%)',
    grossAmountVnd: '39.400.000.000 VNĐ',
    retentionDeductVnd: '1.970.000.000 VNĐ',
    advanceRecoveryVnd: '3.940.000.000 VNĐ',
    netPayableVnd: '33.490.000.000 VNĐ',
    certifiedDate: '31/10/2026',
    status: 'UNDER_REVIEW',
  },
];

export const INITIAL_ITP_THREE_PARTY_RECORDS: ItpThreePartyRecord[] = [
  {
    id: 'ITP-WIR-11F-01',
    itpType: 'WIR',
    code: 'CR5-1B-WIR-STR-110',
    titleVi: 'Biên bản Nghiệm thu 3 Bên Thép Dầm Sàn Tầng 11F Zone 1 (9h00) & Nén Mẫu Bê tông 10F Zone 2 (3/7/28 ngày)',
    titleEn: '3-Party WIR Inspection: 11F Zone 1 Beam Rebar (9:00) & 10F Zone 2 Concrete Cube Compression Test',
    floorZone: 'Tầng 10F – 11F · Zone 01 & Zone 02',
    viconsSign: 'Đã ký (BCH VICONS)',
    fqmSign: 'Đã ký duyệt (TVGS FQM)',
    pmhSign: 'Đã xác nhận (QLDA PMH)',
    lasXdLabRef: 'LAS-XD 26-1031 (Nén mẫu bê tông 3, 7, 28 ngày Tầng 10F Zone 2 đạt chuẩn)',
    inspectionDate: '31/10/2026',
    result: 'PASSED_3_PARTY',
  },
  {
    id: 'ITP-WIR-56F-02',
    itpType: 'WIR',
    code: 'CR5-1B-WIR-ARC-065',
    titleVi: 'Biên bản Nghiệm thu Tường xây, Đóng lưới & Ghém trước khi tô 5F (10h00) + Coffa Kicker, Lanh tô, Bổ trụ 6F (9h00–9h30)',
    titleEn: '3-Party WIR Inspection: 5F Pre-Plaster Mesh & Guides (10:00) + 6F Kicker, Lintel & Stiffener Columns (9:00–9:30)',
    floorZone: 'Tầng 5F – 6F – 7F · Zone 07 & Zone 08',
    viconsSign: 'Đã ký (BCH VICONS)',
    fqmSign: 'Đã ký duyệt (TVGS FQM)',
    pmhSign: 'Đã xác nhận (QLDA PMH)',
    lasXdLabRef: 'LAS-XD 26-1030 (Khoan cấy sắt râu tường 7F lúc 9h30 & Vữa xây M75 đạt chuẩn)',
    inspectionDate: '31/10/2026',
    result: 'PASSED_3_PARTY',
  },
  {
    id: 'ITP-WIR-78F-03',
    itpType: 'WIR',
    code: 'CR5-1B-WIR-WP-078',
    titleVi: 'Biên bản Nghiệm thu Chống thấm mặt ngoài Tầng 7F (65%) & Nghiệm thu bề mặt trước khi chống thấm ngoài 8F (10h30)',
    titleEn: '3-Party WIR Inspection: 7F External Waterproofing (65%) & 8F Surface Prep prior to Waterproofing (10:30)',
    floorZone: 'Tầng 6F – 7F – 8F · Zone 05 & Zone 06',
    viconsSign: 'Đã ký (BCH VICONS)',
    fqmSign: 'Đã ký duyệt (TVGS FQM)',
    pmhSign: 'Đã xác nhận (QLDA PMH)',
    lasXdLabRef: 'LAS-XD 26-1029 (Tầng 6F đã hoàn thành 100% chống thấm ngoài)',
    inspectionDate: '31/10/2026',
    result: 'PASSED_3_PARTY',
  },
  {
    id: 'ITP-MIR-GF-04',
    itpType: 'MIR',
    code: 'CR5-1B-MIR-MAT-048',
    titleVi: 'Biên bản Nghiệm thu Đóng lưới trước khi phun vữa chống cháy (9h30) & Coffa cột cải tạo Tầng GF (10h00 · Đạt 82%)',
    titleEn: '3-Party Inspection: Pre-Spray Mesh (9:30) & GF Renovated Column Formwork (10:00 · 82% Completed)',
    floorZone: 'Tầng trệt GF (Zone 10)',
    viconsSign: 'Đã ký (BCH VICONS)',
    fqmSign: 'Đã ký duyệt (TVGS FQM)',
    pmhSign: 'Đã xác nhận (QLDA PMH)',
    lasXdLabRef: 'LAS-XD 26-1031 (Vữa chống cháy GF đạt 82%, kế hoạch 02/11 đạt 84%)',
    inspectionDate: '31/10/2026',
    result: 'PASSED_3_PARTY',
  },
  {
    id: 'ITP-MEP-11F-05',
    itpType: 'MEP_PCCC',
    code: 'CR5-1B-ITP-MEP-051',
    titleVi: 'Biên bản Nghiệm thu Ống điện & Box trên sàn 11F Zone 1 (50%), Trục đứng thoát nước 6F (90%) & Thang cáp 5F (90%)',
    titleEn: '3-Party MEP Inspection: 11F Zone 1 Slab Conduits (50%), 6F Drainage Risers (90%) & 5F Cable Trays (90%)',
    floorZone: 'Tầng 5F – 6F – 11F · Zone 02 & Zone 04',
    viconsSign: 'Đã ký (VICONS MEPF · 23 nhân sự)',
    fqmSign: 'Đã ký duyệt (TVGS FQM)',
    pmhSign: 'Đã xác nhận lịch hoàn thành 100% ngày 01/11/2026',
    lasXdLabRef: 'Báo cáo Ngày 31/10/2026 (Trang 5 & Trang 6 · MEPF)',
    inspectionDate: '31/10/2026',
    result: 'PASSED_3_PARTY',
  },
];
