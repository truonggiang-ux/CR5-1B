import { type AppLanguage } from './projectAiAssistantLogic';
import { type UnifiedRow } from './cr5PortalData';

/**
 * Trilingual selector for Vietnamese ('vi'), English ('en'), and Simplified Chinese ('zh').
 * Falls back to deterministic construction-domain Chinese translation when `zh` is omitted.
 */
export function tr(
  lang: AppLanguage,
  vi: string,
  en: string,
  zh?: string
): string {
  if (lang === 'en') return en;
  if (lang === 'zh') return zh !== undefined ? zh : toZhText(en, vi);
  return vi;
}

const EXACT_ZH_MAP: Record<string, string> = {
  // Owners & Organizations
  'Phú Mỹ Hưng': '富美兴业主 (PMH)',
  'Phu My Hung': '富美兴业主 (PMH)',
  'Phu My Hung / project records': '富美兴业主 / 项目档案',
  'Phu My Hung Development Corp.': '富美兴发展责任有限公司 (PMH)',
  'Công ty TNHH Phát triển Phú Mỹ Hưng': '富美兴发展责任有限公司 (PMH)',
  'Tư vấn FQM': 'FQM监理与项目管理',
  'FQM': 'FQM监理顾问',
  'PM/CS Consultant FQM': 'FQM项目管理与监理顾问',
  'VICONS': '总包 VICONS',
  'VICONS / FQM': '总包 VICONS / 监理 FQM',
  'VICONS / MEP': '总包 VICONS / 机电部',
  'VICONS / MEP Coordinator': '总包 VICONS / 机电协调',
  'VICONS / Phu My Hung': '总包 VICONS / 富美兴业主',
  'VICONS / Thinh Phat': '总包 VICONS / 盛发监测',
  'VICONS HSE Team': 'VICONS 安全环保部 (HSE)',
  'VICONS Site Team': 'VICONS 现场工程部',
  'VICONS QA/QC': 'VICONS 质量控制部 (QA/QC)',
  'VICONS Technical Team': 'VICONS 技术报审部',
  'Ban QLDA CR5-1B': 'CR5-1B 项目管理部',
  'Project management team': 'CR5-1B 项目管理部',
  'Project team': 'CR5-1B 项目管理团队',
  'Sở Xây dựng': '建设厅 / 富美兴',
  'Sở TN&MT / PMH': '自然资源与环境厅 / 富美兴',
  'BQL Khu Nam': '南西贡管委会 / 富美兴',

  // Categories & Submittal Types
  'Shop drawings': '施工图报审 (SD)',
  'Bản vẽ thi công (Shopdrawing)': '施工图报审 (SD)',
  'Materials': '材料设备报审 (MAS)',
  'Vật tư (MAS)': '材料设备报审 (MAS)',
  'Methods / procedures': '施工方案报审 (MS/DS)',
  'Biện pháp thi công (MS/DS)': '施工方案报审 (MS/DS)',
  'Variation': '合同变更 (VO)',
  'Phát sinh (VO)': '合同变更 (VO)',
  'QA/QC Inspection': '现场质量验收 (QA/QC)',
  'Nghiệm thu hiện trường (QA/QC)': '现场质量验收 (QA/QC)',
  'RFI': '技术澄清 (RFI)',
  'Làm rõ kỹ thuật (RFI)': '技术澄清 (RFI)',
  'Meeting Minutes (MOM)': '周例会纪要 (MOM)',
  'Biên bản họp giao ban (MOM)': '周例会纪要 (MOM)',
  'HSE Site Patrol': '安全文明巡检 (HSE)',
  'An toàn HSE (Site Patrol)': '安全文明巡检 (HSE)',
  'Daily Reports': '施工现场日报',
  'Báo cáo ngày': '施工现场日报',
  'Weekly Reports': '周报与例会记录',
  'Báo cáo tuần': '周报与例会记录',
  'Monitoring': '第三方沉降与结构监测',
  'Quan trắc công trình': '第三方沉降与结构监测',
  'Contracts & Payments': '合同与工程款支付',
  'Hợp đồng & Thanh toán': '合同与工程款支付',
  'General Information': '项目总体概况',
  'Thông tin chung': '项目总体概况',

  // Date Labels
  'Response due': '回复期限',
  'Hạn phản hồi': '回复期限',
  'Submitted': '提交日期',
  'Ngày nộp': '提交日期',
  'File modified': '更新日期',
  'Ngày cập nhật': '更新日期',
  'Target date': '目标期限',
  'Hạn mục tiêu': '目标期限',
  'Record date': '记录日期',
  'Ngày ghi nhận': '记录日期',

  // Drive Contractor Packages & Subfolders
  '06. Nhà thầu chính (VICONS)': '06. 总承包商 (VICONS)',
  '06. Main Contractor (VICONS)': '06. 总承包商 (VICONS)',
  '06. Nhà thầu chính (06. Main construction — VICONS)': '06. 总承包商 (VICONS)',
  '06. Main Contractor (06. Main construction — VICONS)': '06. 总承包商 (VICONS)',
  '01. Chủ đầu tư (PMH)': '01. 业主与法务 (富美兴 PMH)',
  '01. Employer & Legal (PMH)': '01. 业主与法务 (富美兴 PMH)',
  '01. Chủ đầu tư & Pháp lý (01. Employer & Legal — PMH)': '01. 业主与法务 (富美兴 PMH)',
  '01. Employer & Legal Dossiers (Phu My Hung)': '01. 业主与法务 (富美兴 PMH)',
  '04. Tư vấn Giám sát (FQM)': '04. 项目管理与监理 (FQM)',
  '04. PM/CS Consultant (FQM)': '04. 项目管理与监理 (FQM)',
  '04. Tư vấn QLDA & Giám sát (04. PM/CS Consultant — FQM)': '04. 项目管理与监理 (FQM)',
  '04. PM/CS Supervision Consultant (FQM)': '04. 项目管理与监理 (FQM)',
  '07. Quan trắc (Thịnh Phát)': '07. 独立监测与检测 (盛发 / LAS-XD)',
  '07. Monitoring & LAS-XD (Thinh Phat)': '07. 独立监测与检测 (盛发 / LAS-XD)',
  '07. Quan trắc & Thí nghiệm độc lập (Thịnh Phát / LAS-XD)': '07. 独立监测与检测 (盛发 / LAS-XD)',
  '07. Independent Monitoring & LAS-XD Lab (Thinh Phat)': '07. 独立监测与检测 (盛发 / LAS-XD)',

  '09. Bản vẽ Shopdrawing (SD)': '09. 施工深化图报审 (SD)',
  '09. Shopdrawing (SD)': '09. 施工深化图报审 (SD)',
  '09. Đệ trình Bản vẽ Shopdrawing (SD)': '09. 施工深化图报审 (SD)',
  '09. Shopdrawing Submittal (SD)': '09. 施工深化图报审 (SD)',
  '06. VICONS / 09. Shopdrawing (SD)': '06. 总包VICONS / 09. 施工深化图 (SD)',
  '06. Nhà thầu chính (VICONS) / 09. Đệ trình Bản vẽ Thi công (Shopdrawing - SD)': '06. 总包VICONS / 09. 施工深化图报审 (SD)',
  '06. Main construction (VICONS) / 09. Shopdrawing Submittal (SD)': '06. 总包VICONS / 09. 施工深化图报审 (SD)',

  '08. Đệ trình Vật tư (MAS)': '08. 材料与样品报审 (MAS)',
  '08. Material Submit (MAS)': '08. 材料与样品报审 (MAS)',
  '08. Đệ trình Vật tư & Mẫu (MAS)': '08. 材料与样品报审 (MAS)',
  '06. VICONS / 08. Vật tư (MAS)': '06. 总包VICONS / 08. 材料报审 (MAS)',
  '06. VICONS / 08. Material (MAS)': '06. 总包VICONS / 08. 材料报审 (MAS)',
  '06. Nhà thầu chính (VICONS) / 08. Đệ trình Vật tư & Trình mẫu (Material Submit - MAS)': '06. 总包VICONS / 08. 材料与样品报审 (MAS)',
  '06. Main construction (VICONS) / 08. Material Approval Submittal (MAS)': '06. 总包VICONS / 08. 材料与样品报审 (MAS)',

  '11. Biện pháp thi công (MS)': '11. 施工组织与方案报审 (MS)',
  '11. Method Statement (MS)': '11. 施工组织与方案报审 (MS)',
  '11. Đệ trình Biện pháp Thi công (MS)': '11. 施工组织与方案报审 (MS)',
  '06. VICONS / 11. Biện pháp (MS)': '06. 总包VICONS / 11. 施工方案 (MS)',
  '06. VICONS / 11. Method (MS)': '06. 总包VICONS / 11. 施工方案 (MS)',
  '06. Nhà thầu chính (VICONS) / 11. Đệ trình Biện pháp Thi công (Method Statement - MS)': '06. 总包VICONS / 11. 施工方案报审 (MS)',
  '06. Main construction (VICONS) / 11. Method Statement Submittal (MS)': '06. 总包VICONS / 11. 施工方案报审 (MS)',

  '15. RFI & Nghiệm thu (QA/QC)': '15. 技术澄清与现场验收 (RFI/QA)',
  '15. RFI & QA/QC': '15. 技术澄清与现场验收 (RFI/QA)',
  '15. Đệ trình Làm rõ Kỹ thuật & Nghiệm thu (RFI/QA)': '15. 技术澄清与现场验收 (RFI/QA)',
  '15. Technical RFI & QA/QC Submittal': '15. 技术澄清与现场验收 (RFI/QA)',
  '06. VICONS / 15. RFI & QA/QC': '06. 总包VICONS / 15. 技术澄清与验收 (RFI)',
  '06. Nhà thầu chính (VICONS) / 15. Đệ trình Làm rõ Kỹ thuật & Nghiệm thu (RFI & QA/QC)': '06. 总包VICONS / 15. 技术澄清与质量验收 (RFI/QA)',
  '06. Main construction (VICONS) / 15. Technical RFI & QA/QC Submittal': '06. 总包VICONS / 15. 技术澄清与质量验收 (RFI/QA)',

  '17. Phát sinh (VO-VE)': '17. 合同变更与工程签证 (VO-VE)',
  '17. Variation Order (VO-VE)': '17. 合同变更与工程签证 (VO-VE)',
  '17. Đệ trình Phát sinh Hợp đồng (VO-VE)': '17. 合同变更与工程签证 (VO-VE)',
  '17. Variation Order Submittal (VO-VE)': '17. 合同变更与工程签证 (VO-VE)',
  '06. VICONS / 17. Phát sinh (VO-VE)': '06. 总包VICONS / 17. 合同变更 (VO-VE)',
  '06. VICONS / 17. Variation (VO-VE)': '06. 总包VICONS / 17. 合同变更 (VO-VE)',
  '06. Nhà thầu chính (VICONS) / 17. Đệ trình Hồ sơ Phát sinh Hợp đồng (VO - VE)': '06. 总包VICONS / 17. 合同变更报审 (VO-VE)',
  '06. Main construction (VICONS) / 17. Variation Order Submittal (VO-VE)': '06. 总包VICONS / 17. 合同变更报审 (VO-VE)',

  '01. Hợp đồng & Tiến độ': '01. 合同 · 总进度 · 支付',
  '01. Contract & Schedule': '01. 合同 · 总进度 · 支付',
  '01. Đệ trình Hợp đồng · Tiến độ · Thanh toán': '01. 合同 · 总进度 · 支付报审',
  '01. Contract · Schedule · Payment Submittal': '01. 合同 · 总进度 · 支付报审',
  '06. VICONS / 01. Hợp đồng & Tiến độ': '06. 总包VICONS / 01. 合同与进度',
  '06. VICONS / 01. Contract & Schedule': '06. 总包VICONS / 01. 合同与进度',
  '06. Nhà thầu chính (VICONS) / 01. Hợp đồng - Tiến độ - Đấu thầu (Contract - Schedule - Tender)': '06. 总包VICONS / 01. 合同-进度-招投标',
  '06. Main construction (VICONS) / 01. Contract - Schedule - Tender': '06. 总包VICONS / 01. 合同-进度-招投标',

  '05. Báo cáo ngày': '05. 施工现场日报 (Daily Report)',
  '05. Daily Reports': '05. 施工现场日报 (Daily Report)',
  '05. Đệ trình Báo cáo Ngày Hiện trường (Daily Report)': '05. 施工现场日报 (Daily Report)',
  '05. Daily Site Report Submittal': '05. 施工现场日报 (Daily Report)',
  '06. VICONS / 05. Báo cáo ngày': '06. 总包VICONS / 05. 施工日报',
  '06. VICONS / 05. Daily Reports': '06. 总包VICONS / 05. 施工日报',
  '06. Nhà thầu chính (VICONS) / 05. Báo cáo Ngày & Nhật ký Công trường (05. Report / BÁO CÁO NGÀY)': '06. 总包VICONS / 05. 施工现场日报',
  '06. Main construction (VICONS) / 05. Report / Daily Site Construction Reports': '06. 总包VICONS / 05. 施工现场日报',

  '10. Họp tuần & HSE': '10. 周协调例会与HSE巡检',
  '10. Weekly MOM & HSE': '10. 周协调例会与HSE巡检',
  '10. Đệ trình Họp Tuần MOM & An toàn HSE': '10. 周协调例会与HSE巡检',
  '10. Weekly MOM & HSE Patrol Submittal': '10. 周协调例会与HSE巡检',
  '06. VICONS / 10. Họp tuần & HSE': '06. 总包VICONS / 10. 周报与HSE安全',
  '06. VICONS / 10. Weekly & HSE': '06. 总包VICONS / 10. 周报与HSE安全',
  '06. Nhà thầu chính (VICONS) / 10. Biên bản Họp Tuần & Tuần tra An toàn HSE (MOM & HSE)': '06. 总包VICONS / 10. 周例会纪要与安全巡检',
  '06. Main construction (VICONS) / 10. Weekly Coordination Minutes & HSE Site Patrol': '06. 总包VICONS / 10. 周例会纪要与安全巡检',

  '07. Hồ sơ Quan trắc (DS)': '07. 沉降与变形监测档案 (DS)',
  '07. Monitoring & DS': '07. 沉降与变形监测档案 (DS)',
  '07. Đệ trình Hồ sơ Quản lý & Quan trắc (DS)': '07. 沉降与变形监测档案 (DS)',
  '07. Document & Monitoring Submittal (DS)': '07. 沉降与变形监测档案 (DS)',
  '06. VICONS / 07. Quan trắc (DS)': '06. 总包VICONS / 07. 监测档案 (DS)',
  '06. VICONS / 07. Monitoring (DS)': '06. 总包VICONS / 07. 监测档案 (DS)',
  '06. Nhà thầu chính (VICONS) / 07. Đệ trình Hồ sơ Quản lý & Quan trắc (07. Document Submit - DS)': '06. 总包VICONS / 07. 管理与监测报审 (DS)',
  '06. Main construction (VICONS) / 07. Document Submit & Building Monitoring (DS)': '06. 总包VICONS / 07. 管理与监测报审 (DS)',

  // 4 Area Progress Zones (Dashboard 2.1)
  'Tầng 10F – 11F (Kết cấu · Đã xong BF–10F)': '10F–11F 标准层结构（地下室BF至10F已完成100%）',
  '10F–11F · Structure (BF–10F 100% Done)': '10F–11F 标准层结构（地下室BF至10F已完成100%）',
  'Thi công cột vách 10F, dầm sàn 11F (40%) & nghiệm thu thép dầm 11F Zone 1 (Kết cấu BF–10F đạt 100%, tổng kết cấu 40,71%)':
    '施工10F柱剪力墙、11F梁板结构（达40%）及验收11F 1区梁钢筋（BF–10F结构完成100%，总结构进度40.71%）',
  'Columns/walls 10F, beam/slab 11F (40%) & 11F Zone 1 beam rebar inspection (BF–10F 100% done, overall structure 40.71%)':
    '施工10F柱剪力墙、11F梁板结构（达40%）及验收11F 1区梁钢筋（BF–10F结构完成100%，总结构进度40.71%）',

  'Tầng 5F – 6F (Xây tường · Tầng 5F đạt 100%)': '5F–6F 砌体与粗装修（5F砌墙已完成100%）',
  '5F–6F · Masonry (5F 100% Completed)': '5F–6F 砌体与粗装修（5F砌墙已完成100%）',
  'Xây tường 6F (45%), nghiệm thu kicker/bổ trụ 6F, thép râu 7F & nghiệm thu đóng lưới ghém tường trước khi tô 5F (Tường 5F đạt 100%)':
    '6F砌体施工（45%）、验收6F导墙/构造柱、7F拉结筋及5F抹灰前挂网灰饼验收（5F砌体完成100%）',
  '6F masonry wall (45%), 6F kicker/stiffener inspection, 7F tie-bars & 5F mesh/plaster prep inspection (5F masonry 100% done)':
    '6F砌体施工（45%）、验收6F导墙/构造柱、7F拉结筋及5F抹灰前挂网灰饼验收（5F砌体完成100%）',

  'Tầng 5F – 8F (Chống thấm ngoài · Tầng 6F đạt 100%)': '5F–8F 外墙与湿区防水（6F防水已完成100%）',
  '5F–8F · External Waterproofing (6F 100% Done)': '5F–8F 外墙与湿区防水（6F防水已完成100%）',
  'Quét chống thấm 7F (65%), 5F (55%), hoàn thành 100% tầng 6F & nghiệm thu mặt bằng chống thấm mặt ngoài 8F':
    '7F涂刷防水（65%）、5F（55%）、6F防水完成100%，并验收8F外立面防水基层',
  'External waterproofing on 7F (65%), 5F (55%), 6F 100% completed & 8F external waterproofing surface inspection':
    '7F涂刷防水（65%）、5F（55%）、6F防水完成100%，并验收8F外立面防水基层',

  'Tầng trệt GF (Vữa chống cháy & Cột cải tạo)': '首层 GF 防火砂浆喷涂与加固改造柱',
  'GF · Fireproof Mortar & Column Retrofit': '首层 GF 防火砂浆喷涂与加固改造柱',
  'Thi công vữa chống cháy GF đạt 82% (đã phun xong 9/12 vị trí), nghiệm thu lưới chống cháy & coffa cột cải tạo GF':
    '首层GF防火砂浆施工达82%（已完成9/12轴位喷涂），完成防裂网及GF加固改造柱模板验收',
  'GF fireproof mortar spray at 82% (9/12 zones completed), mesh pre-spray inspection & GF renovated column formwork acceptance':
    '首层GF防火砂浆施工达82%（已完成9/12轴位喷涂），完成防裂网及GF加固改造柱模板验收',

  // 12 General Info Records (INF-01 .. INF-12)
  'Project identity': '项目名称与工程等级分类',
  'Tên dự án & Phân loại công trình': '项目名称与工程等级分类',
  'CR5-1 mixed-use commercial and residential development — revised Block D, Lot CR5-1B. Group B project; Grade I civil building; design service life exceeding 100 years.':
    'CR5-1商住综合体（Block D调整 — CR5-1B地块）· B类工程项目，一级民用建筑，设计使用年限 > 100年。',

  'Developer': '项目开发商（业主单位）',
  'Chủ đầu tư dự án': '项目开发商（业主单位）',
  'Phu My Hung Development Corporation. Registered project information and authorized representatives are available in the source documents.':
    '富美兴发展责任有限公司（胡志明市第七郡新美坊黄文太路8号富美兴大厦23楼）· 具备完整项目法人资格与法定授权文件。',

  'Location and land tenure': '项目地理位置与土地使用权法务',
  'Vị trí & Pháp lý Quyền sử dụng đất': '项目地理位置与土地使用权法务',
  'Lot CR5-1B, Lot CR5-1, Area A, Saigon South New Urban Area, Crescent Lake precinct, District 7, Ho Chi Minh City. Land parcel 27, map sheet 18; land certificate T00158/1a.':
    '胡志明市第七郡新富坊半月湖片区（The Crescent）CR5-1地块之CR5-1B分块（第18号地籍图第27号宗地）· 紧邻范韶路(21m)与内区道路(15m) · 土地使用权证号 T00158/1a。',

  'Site and planning parameters': '用地面积与城市规划指标',
  'Diện tích khu đất & Chỉ tiêu quy hoạch': '用地面积与城市规划指标',
  'Site area: 2,451.58 m²; net area excluding the junction corner: 2,439.08 m². Ground-floor footprint: 1,611.65 m². Site coverage: 65.73%; FAR: 9.18. Detailed planning decision: 143/QD-BQL.':
    '用地总面积：2,451.58 m²（扣除街角退让后净面积 2,439.08 m²）· 首层占地面积：1,611.65 m² · 建筑密度：65.73% · 容积率 (FAR)：9.18 · 1/500规划批文号 143/QĐ-BQL。',

  'Building scale': '建筑层数、高度与住宅户数规模',
  'Quy mô tầng cao, chiều cao & căn hộ': '建筑层数、高度与住宅户数规模',
  'One basement, 24 above-ground floors and a rooftop stair enclosure. Roof height: 92.4 m; decorative frame height: 97.4 m. 114 apartments, planned population of 324, and commercial facilities.':
    '地下1层 (BF) + 地上24层 (1F÷24F) + 屋顶机房层 · 屋面结构高度 92.4m（含顶冠装饰架总高 97.4m，航空限高 105m）· 共114套高端公寓（规划人口324人）及商业裙房。',

  'Floor areas': '总建筑面积指标 (CFA / GFA)',
  'Tổng diện tích sàn xây dựng (CFA / GFA)': '总建筑面积指标 (CFA / GFA)',
  'Construction floor area: 25,218.32 m²; gross floor area excluding basement and technical areas: 22,513.46 m². BF: 2,439.08 m² | 1F: 1,611.65 m² | 2F: 831.04 m² | 3F (Pool): 958.26 m² | 4F: 409.91 m² | 5F–21F: 15,897.21 m² | 22F–24F: 2,805.39 m² | Roof: 265.78 m².':
    '总建筑面积 CFA（含地下室与技术层）：25,218.32 m²（计容建筑面积 GFA：22,513.46 m²）· 地下室BF：2,439.08m² | 1F：1,611.65m² | 2F：831.04m² | 3F(泳池层)：958.26m² | 4F：409.91m² | 5F–21F：15,897.21m² | 22F–24F：2,805.39m² | 屋顶层：265.78m²。',

  'Investment and main contract': '总投资额与总承包主合同金额',
  'Tổng mức đầu tư & Giá trị Hợp đồng chính': '总投资额与总承包主合同金额',
  'Registered investment: VND 536,305,291,985 (~USD 21.07M per confirmation 02/XN-BQLKN). VICONS main construction contract 26-CC-0141-CT: VND 430,438,610,820 excluding VAT.':
    '核准注册总投资：536,305,291,985 越南盾（约 2,107 万美元，批文号 02/XN-BQLKN）· 总包主施工合同（VICONS 合同号 26-CC-0141-CT）：430,438,610,820 越南盾（不含增值税）。',

  'Main contractor and scope': '施工总承包商 (VICONS) 与承包范围',
  'Nhà thầu thi công chính (Main Contractor)': '施工总承包商 (VICONS) 与承包范围',
  'VICONS. Strengthening and renovation from basement to 2F; new superstructure from 3F to roof; finishes, facade, landscape and MEPF works.':
    '远东建筑与技术服务责任有限公司 (VICONS) · 承包范围：地下室BF至2F结构加固改造、3F至屋顶主体结构、建筑精装修、玻璃幕墙、景观及机电消防 (MEPF) 总承包。',

  'Project consultants': '项目管理、施工监理与设计顾问联合体',
  'Tư vấn Quản lý dự án, Giám sát & Thiết kế': '项目管理、施工监理与设计顾问联合体',
  'Project management and construction supervision: FQM. Architecture: SWA Vietnam. Structure: TW-Asia Consultants. MEP: ASP. Landscape: WTD.':
    '项目管理与施工监理 (PM/CS)：FQM Corporation | 建筑设计：SWA Vietnam | 结构设计：TW-Asia | 机电设计：ASP | 景观设计：WTD。',

  'Testing, appraisal and monitoring': '结构鉴定、审图与第三方沉降监测单位',
  'Đơn vị Kiểm định, Thẩm tra & Quan trắc': '结构鉴定、审图与第三方沉降监测单位',
  'Existing-structure assessment and geotechnical investigation: Bach Khoa science and technology company. Feasibility-study review: Tri Viet. Building and adjacent-property monitoring: Thinh Phat.':
    '地质勘察与既有结构鉴定：胡志明市百科科技股份公司 | 可研与施工图审查：智越顾问公司 | 主体及周边建筑沉降倾斜监测：盛发监测公司 (Thịnh Phát)。',

  'Programme and milestones': '合同总工期与关键节点里程碑',
  'Tiến độ tổng thể & Các mốc hoàn thành cố định': '合同总工期与关键节点里程碑',
  'Contract programme: 25 February 2026–30 September 2027. Structural topping out: 12 January 2027; fire-safety acceptance: 16 August 2027; PMH internal acceptance: 29 August 2027; authority acceptance: 15 September 2027; handover: 30 September 2027.':
    '合同总工期：483日历天（2026/02/25 – 2027/09/30）· 主体结构封顶：2027/01/12 · 消防验收：2027/08/16 · 富美兴内部预验收：2027/08/29 · 建设厅竣工验收：2027/09/15 · 正式移交：2027/09/30。',

  'Portal scope': 'CDE通用数据环境管理范围 (ISO 19650)',
  'Phạm vi Không gian Quản lý Hồ sơ CDE (CMD 2.0)': 'CDE通用数据环境管理范围 (ISO 19650)',
  'Main construction package records for VICONS: technical submittals, daily and weekly reports, focus points, monitoring, RFI/VO, contracts and payments.':
    '集中管理总承包标段（06. Main construction — 总包VICONS）全过程工程档案：230份技术报审（施工图SD、材料MAS、方案MS/DS）、38份技术澄清RFI与变更VO、55份周报及115份现场日报。',

  // Primary Focus, Submittals, Monitoring, Contracts
  'Coordinate 8F–9F structural works & Zone 1 column/wall rebar acceptance':
    '协调8F–9F主体结构施工及1区柱剪力墙钢筋隐蔽验收',
  'Coordinate 8F column/wall and 9F slab construction and Zone 1 rebar inspection (Report 15/10/2026) · 06. Main construction / 11. Method Statement.':
    '跟踪8F柱墙、9F梁板结构施工及9F 1区墙柱钢筋验收 · 归档：06. 总包VICONS / 11. 施工方案报审 (MS)。',

  '5F AAC blockwork construction & stiffener column formwork inspection':
    '推进5F加气混凝土砌块(AAC)砌筑及构造柱模板验收',
  'Complete 5F AAC masonry walls (Recorded: 85%) and material submittal MAS-57 · 06. Main construction / 08. Material Submit.':
    '完成5F AAC轻质砖墙砌筑（记录工程量85%）及AAC辅材报审 MAS-57 · 归档：06. 总包VICONS / 08. 材料报审 (MAS)。',

  'External waterproofing inspection and acceptance for 5F–6F Zone 1':
    '5F–6F 1区外立面及湿区防水工程检验与验收',
  'Complete waterproofing coating on 5F–6F (Recorded: 75%) in accordance with approved method statements MS-32 & MS-34 · 06. Main construction / 11. Method Statement.':
    '按已批准方案 MS-32 及 MS-34 完成5F–6F防水涂刷施工（已完75%）· 归档：06. 总包VICONS / 11. 施工方案报审 (MS)。',

  'Pumice fireproof mortar spray & renovated column formwork on GF':
    '首层GF浮石(Pumice)防火砂浆喷涂及加固改造柱模板施工',
  'Execute GF Pumice fireproof mortar application (Recorded: 54%) and expanded metal lath MAS-56 · 06. Main construction / 08. Material Submit.':
    '实施首层GF Pumice防火砂浆喷涂及钢板网材料报审 MAS-56 · 归档：06. 总包VICONS / 08. 材料报审 (MAS)。',

  'Coordinate combined MEP services (CSD) shop drawings for slab openings 6F–21F':
    '协调6F至21F标准层楼板机电综合预留洞口图 (CSD SD-35)',
  'Technical coordination between Structural and MEP teams on slab opening locations and dimensions from 6F to 21F · 06. Main construction / 09. Shopdrawing.':
    '结构与机电(MEP)跨专业综合复核6F–21F标准层楼板预留洞口位置与尺寸 · 归档：06. 总包VICONS / 09. 施工图报审 (SD)。',

  'Typical corridor gypsum ceiling layout plan from 5F to 21F (SD-37)':
    '5F至21F标准层公共走道石膏板吊顶深化平面图 (SD-37)',
  'Typical corridor gypsum ceiling layout plan from 5F to 21F':
    '5F至21F标准层公共走道石膏板吊顶深化平面图 (SD-37)',
  'Verify corridor ceiling soffit elevation and coordinate combined MEP services prior to ceiling closure · 06. Main construction / 09. Shopdrawing.':
    '封板前复核走道吊顶标高并与走廊综合管线(MEP)叠图协调 · 归档：06. 总包VICONS / 09. 施工图报审 (SD)。',
  'Under review: Verify corridor ceiling height and combined MEP services.':
    '审核中：需复核走道吊顶净高及机电管线综合排布。',

  'Fire-rated steel door for mockup floor and typical floor - 5F (Cửa thép chống cháy)':
    '5F样板层及标准层钢质防火门深化施工图报审 (SD-36)',
  'Fire-rated steel door shop drawings for mockup floor and typical floor 5F':
    '5F样板层及标准层钢质防火门深化施工图报审 (SD-36)',
  'Approved with comment: Applicable to mockup unit; clarify decorative film finish.':
    '已批准（附意见）：先用于样板间，请总包补充确认饰面覆膜细节。',

  'Embedded plate and anchor bolt shop drawings for 3F canopy':
    '3F雨棚预埋钢板与化学锚栓节点施工图报审 (SD-13)',
  'Approved: Ensure anchor bolt embedment length matches structural details.':
    '已批准：现场施工须确保锚栓锚固长度符合结构节点大样。',

  'Combined services (CSD) shop drawings for slab openings from 6F to 21F':
    '6F至21F楼板机电管线综合预留洞口深化图 (CSD SD-35)',
  'Approved: Coordinate structural slab opening dimensions with civil works.':
    '已批准：请总包机电与土建班组现场联合核对预留洞口定位尺寸。',

  'Welded wire mesh reinforcement details for masonry walls from 5F to 7F':
    '5F至7F砌体墙防裂电焊钢丝网节点深化图 (SD-30)',
  'Approved: Single-side groove for external walls; double-side groove for internal partitions.':
    '已批准：外墙采用单侧企口挂网，户内隔墙采用双侧企口挂网。',

  'Material submittal for AAC block masonry accessories and tie bars':
    'AAC加气块砌筑专用辅材及拉结连接件样品报审 (MAS-57)',
  'Approved: Submit full CO/CQ certificates and compressive strength test reports.':
    '已批准：进场时同步提交完整CO/CQ原厂合格证及抗压试验报告。',

  'Material approval submittal: Insee Cement technical dossier':
    'Insee水泥材料技术资料与合格证报审 (MAS-55)',
  'Approved: Complies with project technical specifications for cement.':
    '已批准：各项物理力学指标符合本项目水泥技术规范要求。',

  'Material submittal: Expanded metal lath and 20x20mm wire mesh for fireproof mortar on renovated columns':
    '加固改造柱防火砂浆施工用钢板扩张网及20x20mm方格镀锌网报审 (MAS-56)',
  'Approved: Expanded metal lath and 20x20mm square galvanized mesh.':
    '已批准：钢板扩张网与20x20mm热镀锌方格网符合规范。',

  'Material submittal: Sanitary ware and bathroom fittings for apartments — Vietceramics':
    '公寓卫生间洁具及五金配件材料报审 — Vietceramics (MAS-49)',
  'Approved: Verify fitting connections and official Vietceramics warranty.':
    '已批准：请核对给水接口尺寸并附上Vietceramics原厂质保函。',

  // Daily report 31/10 & 15/10 verified items
  'Columns & shear walls 10F, beam & slab 11F construction (Structure · BF–10F 100% done)':
    '10F柱剪力墙、11F梁板结构施工（主体结构 · BF–10F已完成100%）',
  'Daily Report 31/10/2026: Construction of 10F columns/walls, 11F beam/slab (40%, planned 45% on 02/11) & 11F Zone 1 beam rebar inspection · BF–10F structure 100% completed (overall structure 40.71%) · VICONS Manpower: 152.':
    '2026/10/31现场日报：施工10F柱墙、11F梁板结构（达40%，计划11/02达45%）及11F 1区梁钢筋验收 · BF–10F结构已完成100%（总结构进度40.71%）· VICONS现场人力：152人。',

  'Ground Floor (GF) Fireproof Mortar Spray (82% · 9/12 zones) & Renovated Column Formwork':
    '首层(GF)防火砂浆喷涂（达82% · 已完9/12区）及加固改造柱支模',
  'Daily Report 31/10/2026: GF fireproof mortar spraying reached 82% (9/12 zones completed, planned 84% on 02/11) · Wire mesh pre-spray inspection & GF renovated column formwork acceptance.':
    '2026/10/31现场日报：首层GF防火砂浆喷涂达82%（已完成9/12轴位，计划11/02达84%）· 喷涂前挂网验收及GF加固改造柱模板验收通过。',

  'External Waterproofing on 7F (65%), 6F 100% Completed & 8F Surface Inspection':
    '7F外立面防水涂刷（65%）、6F防水完成100%及8F防水基层验收',
  'Daily Report 31/10/2026: 7F external waterproofing at 65% (planned 70%), 6F 100% completed, 5F at 55% (overall external waterproofing 7.86%) · 8F external waterproofing surface acceptance.':
    '2026/10/31现场日报：7F外墙防水达65%（计划70%），6F已完成100%，5F达55%（外墙防水总进度7.86%）· 8F外立面防水基层验收通过。',

  '6F Masonry Wall Construction (45%), 5F Masonry 100% Done & 5F Pre-Plaster Inspection':
    '6F砌体墙施工（45%）、5F砌体完成100%及5F抹灰前挂网验收',
  'Daily Report 31/10/2026: 6F masonry wall at 45% (planned 50%), 5F masonry 100% completed (19/10/2026, overall masonry 5.18%) · Inspection of 6F kicker/stiffeners, 7F tie-bars & 5F mesh/plaster preparation.':
    '2026/10/31现场日报：6F砖墙砌筑达45%（计划50%），5F砌筑已完成100%（总砌体进度5.18%）· 完成6F导墙/构造柱、7F拉结筋及5F抹灰前挂网灰饼验收。',

  'MEPF Installation on 5F, 6F, 11F (50%–90%) & ENVINOISE Environmental Monitoring':
    '5F、6F、11F机电管线安装（50%–90%）及ENVINOISE现场环境噪声监测',
  'Daily Report 31/10/2026: 11F Zone 1 electrical conduits/boxes (50%), 6F drainage risers (90%), 6F A2/A4 plumbing (70%), 5F boxes & corridor cable trays (90%) · MEP Manpower: 23 · Noise 55–58 dBA, PM2.5 7–22 µg/m³.':
    '2026/10/31现场日报：11F 1区楼板电管线盒预埋（50%）、6F排水立管（90%）、6F A2/A4给排水管（70%）、5F底盒与走道桥架（90%）· 机电人力：23人 · 现场噪声55–58 dBA，PM2.5为7–22 µg/m³。',

  'Columns & shear walls 8F, beam & slab 9F construction (Structure · 15/10/2026)':
    '8F柱剪力墙、9F梁板结构施工（2026/10/15节点记录）',
  'Construction of 8F columns/walls, 9F beam/slab & inspection of 9F Zone 1 wall reinforcement · Recorded progress: 70% · Manpower: 152 workers.':
    '施工8F柱剪力墙、9F梁板及验收9F 1区墙柱钢筋 · 记录进度：70% · 现场人力：152人。',

  'AAC block masonry wall construction on 5F (Finishes · 15/10/2026)':
    '5F加气混凝土砌块(AAC)墙体砌筑（2026/10/15节点记录）',
  '5F AAC block wall masonry & inspection of 5F kicker and stiffener column formwork/rebar · Recorded progress: 85%.':
    '5F AAC砌块墙施工及5F导墙、构造柱钢筋模板验收 · 记录进度：85%。',

  'Waterproofing application on 5F & 6F (15/10/2026)':
    '5F及6F防水涂刷施工（2026/10/15节点记录）',
  'Waterproofing coating on 5F, 6F & external waterproofing acceptance at 6F Zone 1 · Recorded progress: 75%.':
    '5F、6F防水涂刷施工及6F 1区外墙防水验收 · 记录进度：75%。',

  'Pumice fireproof mortar spray on Ground Floor (GF · 15/10/2026)':
    '首层GF Pumice防火砂浆喷涂施工（2026/10/15节点记录）',
  'Pumice fireproof mortar spraying & inspection of renovated column formwork on GF · Recorded progress: 54%.':
    '首层GF喷涂Pumice防火砂浆及加固改造柱模板验收 · 记录进度：54%。',

  // Monitoring & Contracts
  '26060983-N-CR5-1B-DS-18 — Building Settlement & Tilt Monitoring Method Statement — VICONS.pdf':
    '26060983-N-CR5-1B-DS-18 — 主体建筑沉降与倾斜观测技术方案 — VICONS.pdf',
  'Settlement and inclination monitoring specification and benchmark layout for CR5-1B tower.':
    'CR5-1B高层塔楼沉降与倾斜变形监测技术大纲及基准点布置图。',
  '26040325-N-CR5-1B-DS-06 — Monitoring Plan for Adjacent Buildings & Thinh Phat Competency Profile.pdf':
    '26040325-N-CR5-1B-DS-06 — 周边既有建筑监测方案及盛发监测公司资质档案.pdf',
  'Adjacent structure monitoring plan and qualification dossier of Thinh Phat Monitoring Co.':
    '半月湖片区毗邻建筑变形监测计划及第三方盛发监测公司(Thịnh Phát)资质文件。',

  '260216-CR5-1B-MC contract-Vicons.pdf (Main Construction Package Contract — 26-CC-0141-CT)':
    '260216-CR5-1B-MC contract-Vicons.pdf（总承包施工主合同 — 合同号 26-CC-0141-CT）',
  'Main construction contract with VICONS (VND 430,438,610,820 excl. VAT) · 06. Main construction / 01. Contract - Schedule - Tender.':
    'VICONS施工总承包主合同（不含税合同额 430,438,610,820 越南盾）· 归档：06. 总包VICONS / 01. 合同-进度-招投标。',
  'CR5-1B-Main Construction Works-Contract Document.zip (Full Contract Dossier & Appendices)':
    'CR5-1B-Main Construction Works-Contract Document.zip（总承包完整合同文件与工程量清单附件）',
  'Complete contract documents, commercial conditions, BOQ and schedules for Main Contractor VICONS.':
    '总包VICONS完整合同文本、商务条款、工程量清单(BOQ)及合同附件全集。',
  '26072276-N-CR5-1B-VC-VO01 — Variation Order 01: Changes to Renovated Columns (BF to 2F).pdf':
    '26072276-N-CR5-1B-VC-VO01 — 第01号合同变更(VO-01)：地下室BF至2F加固改造柱方案调整.pdf',
  '26072276-N-CR5-1B-VC-VO01 — Changes to renovated columns from BF to 2F.pdf':
    '26072276-N-CR5-1B-VC-VO01 — 第01号合同变更(VO-01)：地下室BF至2F加固改造柱方案调整.pdf',
  'Variation claim and cost/method adjustment for column strengthening from Basement BF to 2F.':
    '地下室BF至2F结构柱加固改造工艺及造价变更申请档案 (VO-01)。',
  'Variation Order (VO-01) · Modification to strengthening and renovation method for columns from Basement BF to 2F.':
    '合同变更令 (VO-01) · 调整地下室BF至地上2F既有结构柱加固改造方案。',

  // QA/QC reports
  'Site QA/QC Inspection Report — Concrete surface finish on 5F–6F walls.pdf':
    '现场QA/QC质量验收报告 — 5F–6F剪力墙混凝土表面观感与基层处理.pdf',
  'Site QA/QC Inspection Report · Concrete surface finish and waterproofing preparation on 5F–6F.':
    '现场QA/QC质量检验报告 · 5F–6F混凝土外墙表面修整及防水施工前基层验收。',
  'Site QA/QC Inspection Report — 5F AAC blockwork alignment & mortar joints.pdf':
    '现场QA/QC质量验收报告 — 5F AAC砌块墙体垂直度与灰缝饱满度检验.pdf',
  'Site QA/QC Inspection Report · Mortar joint fullness and tie mesh verification on 5F AAC walls.':
    '现场QA/QC质量检验报告 · 5F AAC轻质砖墙灰缝饱满度及拉结网片固定验收。',
  'Site QA/QC Inspection Report — GF Pumice fireproof coating thickness.pdf':
    '现场QA/QC质量验收报告 — 首层GF Pumice防火砂浆喷涂厚度检测.pdf',
  'Site QA/QC Inspection Report · Thickness verification of Pumice fireproof mortar on GF columns.':
    '现场QA/QC质量检验报告 · 首层GF加固改造柱Pumice防火砂浆涂层厚度实测实量验收。',
};

const RFI_TOPIC_EN_TO_ZH: Record<string, string> = {
  'Clarification of opening reinforcement details for 8F–9F floor beams along Grid B-D/2-5':
    '澄清8F–9F层B-D/2-5轴梁上预留洞口附加钢筋构造详图',
  'Confirmation of clear headroom and MEP sleeve penetrations through typical 6F–21F beams':
    '确认6F–21F标准层走廊净高及机电套管穿梁标高定位',
  'Construction joint treatment detail for 8F shear walls and columns in Zone 1 & Zone 2':
    '8F 1区与2区剪力墙及柱混凝土施工缝处理节点澄清',
  'Connection detail between AAC block masonry walls, RC shear walls and stiffener columns on 5F':
    '5F AAC加气块砌体墙与钢筋混凝土剪力墙及构造柱拉结节点澄清',
  'Specification and coating thickness clarification for Pumice fireproof mortar on GF renovated columns':
    '首层GF加固改造柱Pumice防火砂浆配比与喷涂厚度技术澄清',
  'Waterproofing detail confirmation for pipe penetrations in wet areas and balconies on 5F–6F':
    '确认5F–6F卫生间湿区及阳台穿楼板管根防水节点做法',
  'Elevator shaft tolerance adjustment and machine-room support beam detail at roof level':
    '电梯井道施工偏差调整及屋顶机房承重钢梁节点澄清',
  'Structural steel connection detail for rooftop decorative frame from +92.4m to +97.4m':
    '屋顶+92.4m至+97.4m装饰钢结构框架连接节点技术澄清',
};

/**
 * Deterministic translator for CR5-1B project strings and generated dataset records into Simplified Chinese.
 */
export function toZhText(enText?: string, viText?: string): string {
  const en = String(enText || '').trim();
  const vi = String(viText || '').trim();

  if (en && EXACT_ZH_MAP[en]) return EXACT_ZH_MAP[en];
  if (vi && EXACT_ZH_MAP[vi]) return EXACT_ZH_MAP[vi];

  // Pattern 1: Generated Shopdrawings CR5-1B-SD-xxx
  const sdMatch = en.match(
    /^Reinforcement & formwork shop drawings for (\d+F) beam and slab — Zone (\d+)$/i
  );
  if (sdMatch) {
    return `${sdMatch[1]}层梁板钢筋与模板结构深化施工图 — 第${sdMatch[2]}施工区 (Zone ${sdMatch[2]})`;
  }
  if (en.includes('Main construction package shop drawing register (VICONS)')) {
    return '09. 施工深化图 (Shopdrawing) · 总承包标段VICONS结构与建筑深化图台账';
  }

  // Pattern 2: Generated Materials CR5-1B-MAS-xxx
  const masMatch = en.match(
    /^Material approval submittal batch #(\d+): Finishing & MEPF materials \(CO\/CQ & lab test results\)$/i
  );
  if (masMatch) {
    return `第${masMatch[1]}批次精装修与机电(MEPF)材料设备报审档案（含CO/CQ原厂合格证与检测报告）`;
  }
  if (en.includes('Main construction material approval register (VICONS)')) {
    return '08. 材料设备报审 (MAS) · 总承包标段VICONS工程材料与样品报审台账';
  }

  // Pattern 3: Generated Method Statements CR5-1B-MS-xxx
  const msMatch = en.match(
    /^Construction Method Statement & QA\/QC Inspection Plan \((MS-\d+)\) — VICONS$/i
  );
  if (msMatch) {
    return `专项施工方案与QA/QC质量验收控制计划 (${msMatch[1]}) — 总包 VICONS`;
  }
  if (en.includes('Main construction method statement register (VICONS)')) {
    return '11. 施工方案 (Method Statement) · 总承包标段VICONS专项施工方案与安全技术措施';
  }

  // Pattern 4: Weekly MOMCM-ALL-xxx
  const momTitleMatch = en.match(
    /^MOMCM-ALL-(\d+) — Weekly Construction Coordination Meeting Minutes No\. (\d+)\.pdf$/i
  );
  if (momTitleMatch) {
    return `MOMCM-ALL-${momTitleMatch[1]} — CR5-1B项目第${momTitleMatch[2]}周工程协调例会纪要.pdf`;
  }
  const momDetailMatch = en.match(
    /^Weekly construction coordination meeting minutes No\. (\d+)/i
  );
  if (momDetailMatch) {
    return `第${momDetailMatch[1]}周工程协调例会纪要 · FQM项目管理与总包VICONS · 施工进度、HSE安全与技术报审复核`;
  }

  // Pattern 5: Weekly HSE Site Patrol
  const hseTitleMatch = en.match(
    /^Weekly Site Safety Patrol Report \(Week (\d+)\) — VICONS\.pdf$/i
  );
  if (hseTitleMatch) {
    return `施工现场安全文明巡检周报（第${hseTitleMatch[1]}周 Site Patrol）— VICONS.pdf`;
  }
  const hseDetailMatch = en.match(
    /^Weekly site safety inspection report \(Site Patrol Week (\d+)\)/i
  );
  if (hseDetailMatch) {
    return `施工现场安全文明巡检报告（第${hseDetailMatch[1]}周）· 脚手架、临边防护网、施工用电及现场文明施工检查 · VICONS`;
  }

  // Pattern 6: Daily Site Reports
  const drTitleMatch = en.match(
    /^CR5-1B Daily Site Construction Report \(([\d/]+)\) — Main Contractor VICONS\.pdf$/i
  );
  if (drTitleMatch) {
    return `CR5-1B 施工现场日报 (${drTitleMatch[1]}) — 总承包商 VICONS.pdf`;
  }
  const drDetailMatch = en.match(
    /^Daily construction site report by Main Contractor VICONS \(([\d/]+)\)/i
  );
  if (drDetailMatch) {
    return `总承包商VICONS施工现场日报 (${drDetailMatch[1]}) · 现场施工人力、主体结构、砌筑装修及机电安装实况记录`;
  }

  // Pattern 7: RFI Records
  const rfiTitleMatch = en.match(/^CR5-1B-RFI-(\d+) — (.+)\.pdf$/i);
  if (rfiTitleMatch) {
    const topicZh = RFI_TOPIC_EN_TO_ZH[rfiTitleMatch[2]] || rfiTitleMatch[2];
    return `CR5-1B-RFI-${rfiTitleMatch[1]} — ${topicZh}.pdf`;
  }
  const rfiDetailMatch = en.match(
    /^Request for Information \(RFI-(\d+)\) · (.+) · 06\. Main construction \/ 15\. RFI\.?$/i
  );
  if (rfiDetailMatch) {
    const topicZh = RFI_TOPIC_EN_TO_ZH[rfiDetailMatch[2]] || rfiDetailMatch[2];
    return `技术澄清申请单 (RFI-${rfiDetailMatch[1]}) · ${topicZh} · 归档：06. 总包VICONS / 15. 技术澄清 (RFI)`;
  }

  // Fallback phrase replacements for any remaining dynamic text
  if (en) {
    return en
      .replace(/Main Contractor VICONS/gi, '总包 VICONS')
      .replace(/Main construction/gi, '主体施工总承包')
      .replace(/Phu My Hung/gi, '富美兴 (PMH)')
      .replace(/Project management team/gi, '项目管理部')
      .replace(/Shopdrawing/gi, '施工图 (SD)')
      .replace(/Material Submit/gi, '材料报审 (MAS)')
      .replace(/Method Statement/gi, '施工方案 (MS)')
      .replace(/Approved/gi, '已批准')
      .replace(/Under review/gi, '审核中');
  }

  return vi;
}

export function rowTitle(row: UnifiedRow, lang: AppLanguage): string {
  if (lang === 'en') return row.title;
  if (lang === 'zh') return toZhText(row.title, row.titleVi);
  return row.titleVi;
}

export function rowDetail(row: UnifiedRow, lang: AppLanguage): string {
  if (lang === 'en') return row.detail;
  if (lang === 'zh') return toZhText(row.detail, row.detailVi);
  return row.detailVi;
}

export function rowType(row: UnifiedRow, lang: AppLanguage): string {
  if (lang === 'en') return row.type;
  if (lang === 'zh') return toZhText(row.type, row.typeVi);
  return row.typeVi;
}

export function rowOwner(row: UnifiedRow, lang: AppLanguage): string {
  if (lang === 'en') return row.owner;
  if (lang === 'zh') return toZhText(row.owner, row.ownerVi);
  return row.ownerVi;
}

export function rowDateLabel(row: UnifiedRow, lang: AppLanguage): string {
  if (lang === 'en') return row.dateLabel;
  if (lang === 'zh') return toZhText(row.dateLabel, row.dateLabelVi);
  return row.dateLabelVi;
}

export function rowSubmittalCategory(row: UnifiedRow, lang: AppLanguage): string {
  if (lang === 'en') return row.submittalCategoryEn || row.type;
  if (lang === 'zh') {
    return toZhText(
      row.submittalCategoryEn || row.type,
      row.submittalCategoryVi || row.typeVi
    );
  }
  return row.submittalCategoryVi || row.typeVi;
}

export function rowDriveSubfolder(row: UnifiedRow, lang: AppLanguage): string {
  if (lang === 'en') return row.driveSubfolderEn || '06. Main Contractor (VICONS)';
  if (lang === 'zh') {
    return toZhText(
      row.driveSubfolderEn || '06. Main Contractor (VICONS)',
      row.driveSubfolderVi || '06. Nhà thầu chính (VICONS)'
    );
  }
  return row.driveSubfolderVi || '06. Nhà thầu chính (VICONS)';
}
