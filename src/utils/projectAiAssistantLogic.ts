import {
  type PortalData,
  DAILY_SELF_LEARNING_SLOTS,
  PM_IMPROVEMENT_PROPOSALS,
} from './cr5PortalData.ts';

export type AppLanguage = 'vi' | 'en' | 'zh';

export type AiTopicId =
  | 'basement'
  | 'duration_schedule'
  | 'scale_height'
  | 'sla_submittals'
  | 'weekly_draft'
  | 'contractors_stakeholders'
  | 'contract_payment'
  | 'zone_progress'
  | 'monitoring_hse'
  | 'procurement_materials'
  | 'rfi_ncr_itp'
  | 'sheets_drive'
  | 'self_learning'
  | 'general';

export interface AiChatTurn {
  role: 'user' | 'assistant';
  content: string;
  topic?: AiTopicId;
  timestamp?: string;
}

export interface QuickAiPromptItem {
  id: string;
  topic: AiTopicId;
  labelVi: string;
  labelEn: string;
  labelZh: string;
  promptVi: string;
  promptEn: string;
  promptZh: string;
}

export const QUICK_AI_PROMPTS: QuickAiPromptItem[] = [
  {
    id: 'q-basement',
    topic: 'basement',
    labelVi: 'Dự án mấy tầng hầm?',
    labelEn: 'How many basements?',
    labelZh: '项目有几层地下室？',
    promptVi: 'Dự án mấy tầng hầm?',
    promptEn: 'How many basement levels does the CR5-1B project have?',
    promptZh: 'CR5-1B项目有几层地下室？深度和面积是多少？',
  },
  {
    id: 'q-duration',
    topic: 'duration_schedule',
    labelVi: 'Làm trong bao lâu?',
    labelEn: 'How long is the schedule?',
    labelZh: '施工工期多久？',
    promptVi: 'Làm trong bao lâu?',
    promptEn: 'How long does construction take and what are the key milestones?',
    promptZh: '施工周期是多久？关键节点有哪些？',
  },
  {
    id: 'q-scale',
    topic: 'scale_height',
    labelVi: 'Quy mô & Chiều cao',
    labelEn: 'Scale & Building Height',
    labelZh: '建筑规模与高度',
    promptVi: 'Quy mô & Chiều cao dự án CR5-1B như thế nào?',
    promptEn: 'What is the building scale, floor area and height of CR5-1B?',
    promptZh: 'CR5-1B项目的建筑规模、建筑面积和高度是多少？',
  },
  {
    id: 'q-sla',
    topic: 'sla_submittals',
    labelVi: 'Hồ sơ quá hạn SLA',
    labelEn: 'SLA & Priority Submittals',
    labelZh: 'SLA预警与优先报审',
    promptVi: 'Tình trạng Hồ sơ quá hạn SLA & các đệ trình CDE cần ưu tiên duyệt?',
    promptEn: 'What is the status of SLA priority submittals and critical blockers in CDE?',
    promptZh: 'CDE报审档案的SLA状态及优先审批项有哪些？',
  },
  {
    id: 'q-weekly-draft',
    topic: 'weekly_draft',
    labelVi: 'Dự thảo báo cáo tuần',
    labelEn: 'Draft Weekly Report',
    labelZh: '起草周报摘要',
    promptVi: 'Hãy lập Dự thảo báo cáo tuần dự án CR5-1B mới nhất.',
    promptEn: 'Generate an executive draft weekly report for the CR5-1B project.',
    promptZh: '请生成CR5-1B项目最新周报执行摘要草稿。',
  },
];

function normalizeVi(text: string): string {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
}

/**
 * Detects whether a user question is a follow-up question relying on previous turn context
 * (e.g., "Làm trong bao lâu?", "Ai thi công?", "Sâu bao nhiêu?", "Diện tích bao nhiêu?", "Chi phí thế nào?")
 */
export function isFollowUpQuestion(question: string): {
  isFollowUp: boolean;
  aspect:
    | 'duration'
    | 'contractor'
    | 'depth_dimension'
    | 'area'
    | 'progress'
    | 'cost'
    | 'none';
} {
  const q = normalizeVi(question);

  if (
    /^(lam trong bao lau|bao lau|mat bao lau|thoi gian bao lau|khi nao xong|how long|duration|when complete|多久|多长时间)\??$/.test(
      q
    ) ||
    (q.length < 36 &&
      (q.includes('bao lau') ||
        q.includes('khi nao xong') ||
        q.includes('how long') ||
        q.includes('多久')))
  ) {
    return { isFollowUp: true, aspect: 'duration' };
  }

  if (
    q.length < 40 &&
    (q.includes('ai thi cong') ||
      q.includes('nha thau nao') ||
      q.includes('don vi nao') ||
      q.includes('ai giam sat') ||
      q.includes('who builds') ||
      q.includes('which contractor') ||
      q.includes('谁施工') ||
      q.includes('哪个承包商'))
  ) {
    return { isFollowUp: true, aspect: 'contractor' };
  }

  if (
    q.length < 40 &&
    (q.includes('sau bao nhieu') ||
      q.includes('cao bao nhieu') ||
      q.includes('day bao nhieu') ||
      q.includes('how deep') ||
      q.includes('how high') ||
      q.includes('多深') ||
      q.includes('多高'))
  ) {
    return { isFollowUp: true, aspect: 'depth_dimension' };
  }

  if (
    q.length < 40 &&
    (q.includes('dien tich bao nhieu') ||
      q.includes('rong bao nhieu') ||
      q.includes('bao nhieu m2') ||
      q.includes('what area') ||
      q.includes('how many m2') ||
      q.includes('多少平米') ||
      q.includes('面积多少'))
  ) {
    return { isFollowUp: true, aspect: 'area' };
  }

  if (
    q.length < 40 &&
    (q.includes('tien do the nao') ||
      q.includes('dat bao nhieu phan tram') ||
      q.includes('bao nhieu %') ||
      q.includes('what progress') ||
      q.includes('进度如何'))
  ) {
    return { isFollowUp: true, aspect: 'progress' };
  }

  return { isFollowUp: false, aspect: 'none' };
}

export function detectTopicFromText(question: string): AiTopicId | null {
  const q = normalizeVi(question);

  if (
    q.includes('tang ham') ||
    q.includes('may ham') ||
    q.includes('ham b1') ||
    q.includes('ham bf') ||
    q.includes('basement') ||
    q.includes('tuong vay') ||
    q.includes('pumice') ||
    q.includes('地下室') ||
    q.includes('基坑')
  ) {
    return 'basement';
  }

  if (
    q.includes('du thao bao cao tuan') ||
    q.includes('bao cao tuan') ||
    q.includes('draft weekly') ||
    q.includes('weekly report') ||
    q.includes('giao ban tuan') ||
    q.includes('周报')
  ) {
    return 'weekly_draft';
  }

  if (
    q.includes('sla') ||
    q.includes('qua han') ||
    q.includes('blocker') ||
    q.includes('duong gang') ||
    q.includes('de trinh') ||
    q.includes('submittal') ||
    q.includes('shopdrawing') ||
    q.includes('cde') ||
    q.includes('报审') ||
    q.includes('逾期')
  ) {
    return 'sla_submittals';
  }

  if (
    q.includes('quy mo') ||
    q.includes('chieu cao') ||
    q.includes('bao nhieu tang') ||
    q.includes('may tang noi') ||
    q.includes('dien tich san') ||
    q.includes('gfa') ||
    q.includes('cfa') ||
    q.includes('can ho') ||
    q.includes('92,4') ||
    q.includes('92.4') ||
    q.includes('kt-mc01') ||
    q.includes('mat cat') ||
    q.includes('scale') ||
    q.includes('height') ||
    q.includes('规模') ||
    q.includes('高度')
  ) {
    return 'scale_height';
  }

  if (
    q.includes('bao lau') ||
    q.includes('thoi gian thi cong') ||
    q.includes('483 ngay') ||
    q.includes('cat noc') ||
    q.includes('ban giao') ||
    q.includes('khoi cong') ||
    q.includes('wbs') ||
    q.includes('gantt') ||
    q.includes('milestone') ||
    q.includes('schedule') ||
    q.includes('duration') ||
    q.includes('工期') ||
    q.includes('进度计划') ||
    q.includes('封顶')
  ) {
    return 'duration_schedule';
  }

  if (
    q.includes('hop dong') ||
    q.includes('thanh toan') ||
    q.includes('ipc') ||
    q.includes('gia tri') ||
    q.includes('dau tu') ||
    q.includes('430') ||
    q.includes('536') ||
    q.includes('tam ung') ||
    q.includes('bao lanh') ||
    q.includes('payment') ||
    q.includes('contract') ||
    q.includes('合同') ||
    q.includes('付款')
  ) {
    return 'contract_payment';
  }

  if (
    q.includes('nha thau') ||
    q.includes('chu dau tu') ||
    q.includes('tu van') ||
    q.includes('giam sat') ||
    q.includes('vicons') ||
    q.includes('fqm') ||
    q.includes('phu my hung') ||
    q.includes('ai thi cong') ||
    q.includes('stakeholder') ||
    q.includes('contractor') ||
    q.includes('承包商') ||
    q.includes('业主') ||
    q.includes('监理')
  ) {
    return 'contractors_stakeholders';
  }

  if (
    q.includes('quan trac') ||
    q.includes('an toan') ||
    q.includes('hse') ||
    q.includes('ptw') ||
    q.includes('lti') ||
    q.includes('nhan luc') ||
    q.includes('thiet bi') ||
    q.includes('monitoring') ||
    q.includes('safety') ||
    q.includes('安全') ||
    q.includes('监测')
  ) {
    return 'monitoring_hse';
  }

  if (
    q.includes('mua hang') ||
    q.includes('vat tu') ||
    q.includes('long-lead') ||
    q.includes('long lead') ||
    q.includes('procurement') ||
    q.includes('trinh mau') ||
    q.includes('采购') ||
    q.includes('材料')
  ) {
    return 'procurement_materials';
  }

  if (
    q.includes('rfi') ||
    q.includes('ncr') ||
    q.includes('defect') ||
    q.includes('itp') ||
    q.includes('nghiem thu') ||
    q.includes('mir') ||
    q.includes('wir') ||
    q.includes('las-xd') ||
    q.includes('验收') ||
    q.includes('缺陷')
  ) {
    return 'rfi_ncr_itp';
  }

  if (
    q.includes('8f') ||
    q.includes('9f') ||
    q.includes('5f') ||
    q.includes('6f') ||
    q.includes('gf') ||
    q.includes('zone') ||
    q.includes('kanban') ||
    q.includes('khoi luong') ||
    q.includes('tien do')
  ) {
    return 'zone_progress';
  }

  if (
    q.includes('sheet') ||
    q.includes('drive') ||
    q.includes('10 tab') ||
    q.includes('code.gs')
  ) {
    return 'sheets_drive';
  }

  if (
    q.includes('tu hoc') ||
    q.includes('cai tien') ||
    q.includes('de xuat') ||
    q.includes('self-learn')
  ) {
    return 'self_learning';
  }

  return null;
}

export function resolveConversationTopic(
  question: string,
  history: AiChatTurn[] = []
): {
  topic: AiTopicId;
  previousTopic: AiTopicId | null;
  followUpAspect: ReturnType<typeof isFollowUpQuestion>['aspect'];
} {
  let previousTopic: AiTopicId | null = null;
  for (let i = history.length - 1; i >= 0; i--) {
    const turn = history[i];
    if (turn.topic && turn.topic !== 'general') {
      previousTopic = turn.topic;
      break;
    }
    const inferred = detectTopicFromText(turn.content);
    if (inferred && inferred !== 'general') {
      previousTopic = inferred;
      break;
    }
  }

  const followUp = isFollowUpQuestion(question);
  const explicitTopic = detectTopicFromText(question);

  // If the user asks a short contextual follow-up like "Làm trong bao lâu?" or "Sâu bao nhiêu?"
  // right after asking about Basement, keep the context linked!
  if (followUp.isFollowUp && previousTopic) {
    return {
      topic: previousTopic,
      previousTopic,
      followUpAspect: followUp.aspect,
    };
  }

  return {
    topic: explicitTopic || previousTopic || 'general',
    previousTopic,
    followUpAspect: followUp.aspect,
  };
}

export function generateProjectAiResponse(
  question: string,
  state: PortalData,
  history: AiChatTurn[] = [],
  lang: AppLanguage = 'vi'
): {
  answer: string;
  topic: AiTopicId;
  contextUsed: boolean;
  modelBadge: string;
} {
  const { topic, previousTopic, followUpAspect } = resolveConversationTopic(
    question,
    history
  );
  const contextUsed = Boolean(previousTopic && followUpAspect !== 'none');

  const z89 = state.areaProgress[0]?.actual ?? 70;
  const z5 = state.areaProgress[1]?.actual ?? 85;
  const z56 = state.areaProgress[2]?.actual ?? 75;
  const zGf = state.areaProgress[3]?.actual ?? 54;

  // Handle contextual follow-ups on Basement
  if (topic === 'basement') {
    if (followUpAspect === 'duration') {
      return {
        topic: 'basement',
        contextUsed: true,
        modelBadge: 'gemini-3.8-flash',
        answer:
          lang === 'en'
            ? [
                `🎯 **Direct Answer (Context: Basement B1 & Substructure):** The Basement B1 & Podium strengthening/fireproofing package runs for **135 calendar days** (from **25/02/2026 to 10/07/2026** for structural strengthening, and through **30/10/2026** for Pumice fireproof mortar & MEP underground works).`,
                ``,
                `• **Substructure & Column Strengthening (BF1 – 2F):** Completed core structural jacket & VO-01 column modifications.`,
                `• **Pumice Fireproof Spray & Waterproofing (GF & BF1):** Currently at **${zGf}%** recorded completion (Target 100% by 30/10/2026).`,
                `• **Overall Main Contract Duration:** **483 days** (25/02/2026 – 30/09/2027) executed by Main Contractor **VICONS** under **FQM** supervision.`,
              ].join('\n')
            : lang === 'zh'
            ? [
                `🎯 **核心回答（上下文：地下室 B1 施工周期）：** CR5-1B 项目 **1层地下室 (BF1) 及裙楼结构加固与防火喷涂** 阶段工期约为 **135个日历天**（结构加固：2026年2月25日至2026年7月10日；Pumice防火砂浆及地下机电配合至2026年10月30日）。`,
                ``,
                `• **地下室及首层防火/加固当前进度：** 实测完成 **${zGf}%**（总包单位：**VICONS**，监理：**FQM**）。`,
                `• **项目总合同工期：** **483天**（2026/02/25 – 2027/09/30）。`,
              ].join('\n')
            : [
                `🎯 **Trả lời trọng tâm (Ngữ cảnh: Tầng hầm B1 & Khối đế):** Công tác gia cố cải tạo kết cấu, chống thấm và phun vữa chống cháy tầng hầm B1 – tầng 2F thực hiện trong **135 ngày** (từ **25/02/2026 đến 10/07/2026** cho phần kết cấu cải tạo chính, và hoàn tất phun vữa chống cháy Pumice / MEP ngầm vào **30/10/2026**).`,
                ``,
                `• **Giai đoạn 1 (Gia cố cột vách BF1 – 2F theo VO-01):** Đã hoàn thành gia cố kết cấu chịu lực chính.`,
                `• **Giai đoạn 2 (Phun vữa chống cháy Pumice & Chống thấm GF/BF1):** Hiện đạt **${zGf}%** khối lượng ghi nhận (mục tiêu hoàn tất 100% trong tháng 10/2026).`,
                `• **Tổng thời gian toàn dự án CR5-1B:** **483 ngày** (25/02/2026 – 30/09/2027) do Nhà thầu chính **VICONS** thi công, **FQM** tư vấn giám sát.`,
              ].join('\n'),
      };
    }

    if (followUpAspect === 'contractor') {
      return {
        topic: 'basement',
        contextUsed: true,
        modelBadge: 'gemini-3.8-flash',
        answer: [
          `🎯 **Trả lời trọng tâm (Ngữ cảnh: Đơn vị thi công Tầng hầm B1):** Toàn bộ hạng mục gia cố cải tạo Tầng hầm B1, chống thấm và phun vữa chống cháy Pumice do **Nhà thầu chính VICONS** (Công ty TNHH XD – DVKT Viễn Đông) trực tiếp thi công.`,
          ``,
          `• **Tư vấn QLDA & Giám sát (PM/CS):** Tư vấn **FQM Corporation**.`,
          `• **Kiểm định kết cấu hiện hữu & Địa chất:** Công ty CP KHCN **Bách Khoa TP.HCM**.`,
          `• **Quan trắc lún & Nghiêng vách hầm B1:** Công ty **Thịnh Phát** (các chu kỳ quan trắc đều nằm trong ngưỡng an toàn TCVN 9360).`,
        ].join('\n'),
      };
    }

    return {
      topic: 'basement',
      contextUsed,
      modelBadge: 'gemini-3.8-flash',
      answer:
        lang === 'en'
          ? [
              `🎯 **Direct Answer:** The CR5-1B project has **01 Basement level (BF1)** with a depth of **-4.50m** below finished ground level (±0.00m) and a floor area of **2,439.08 m²**.`,
              ``,
              `• **Architectural & MEP Function:** Car and motorbike parking, domestic & fire-fighting water tanks, pump room, substation, and basement technical shafts.`,
              `• **Foundation System:** Bored piles (D800–D1200mm, depth **-42.00m**) and perimeter diaphragm/retaining wall system.`,
              `• **Current Field Status (VICONS · FQM):** Structural column renovation (VO-01) from BF1 to 2F and Pumice fireproof mortar application on GF/BF1 currently at **${zGf}%**.`,
            ].join('\n')
          : lang === 'zh'
          ? [
              `🎯 **核心回答：** CR5-1B 项目设有 **01 层地下室 (BF1)**，底板标高为 **-4.50m**，地下室建筑面积为 **2,439.08 m²**。`,
              ``,
              `• **建筑功能：** 机动车与非机动车停车场、消防与生活水池、水泵房及地下机电设备房。`,
              `• **基础与围护结构：** 钻孔灌注桩（桩底标高 **-42.00m**）及地下连续墙围护体系。`,
              `• **现场施工进度（VICONS）：** BF1至2F柱加固改造 (VO-01) 及首层/地下室 Pumice 防火砂浆喷涂当前完成 **${zGf}%**。`,
            ].join('\n')
          : [
              `🎯 **Trả lời trọng tâm:** Dự án CR5-1B có **01 Tầng hầm (ký hiệu BF / B1)**, chiều sâu đáy hầm **-4,50m** so với cốt vỉa hè (±0,00m), diện tích sàn hầm **2.439,08 m²**.`,
              ``,
              `• **Công năng tầng hầm B1:** Bãi đỗ xe ô tô & xe máy cư dân/thương mại, bể nước ngầm sinh hoạt & PCCC, phòng bơm, trạm kỹ thuật MEPF và sảnh thang máy hầm.`,
              `• **Hệ móng & Tường vây (KT-MC01):** Cọc khoan nhồi BTCT đại trà (mũi cọc sâu **-42,00m**) kết hợp hệ tường vây và đài giằng móng chịu lực Cấp I.`,
              `• **Tiến độ thực tế tại hiện trường:** Nhà thầu chính **VICONS** đang thi công gia cố cải tạo cột BF–2F (theo hồ sơ ` +
                '`CR5-1B-VO-01`' +
                `) và phun vữa chống cháy Pumice đạt **${zGf}%** khối lượng.`,
            ].join('\n'),
    };
  }

  // Topic: Duration & Schedule
  if (topic === 'duration_schedule') {
    return {
      topic: 'duration_schedule',
      contextUsed,
      modelBadge: 'gemini-3.8-flash',
      answer:
        lang === 'en'
          ? [
              `🎯 **Direct Answer:** Total contract duration for CR5-1B is **483 calendar days** (**16 months**), starting **25/02/2026** and completing on **30/09/2027** (Main Contract No. 26-CC-0141-CT with **VICONS**).`,
              ``,
              `• **Phase 1 — Substructure & Podium Retrofit (BF1 – 4F):** 25/02/2026 – 10/07/2026 (Completed core frame).`,
              `• **Phase 2 — Superstructure Tower Frame (5F – 24F & Roof):** Currently pouring **8F–9F (${z89}%)** · **Topping-Out Milestone (+92.40m): 12/01/2027**.`,
              `• **Phase 3 — AAC Masonry, Waterproofing, Facade & MEPF:** Ongoing from 5F–6F (Masonry **${z5}%**, Waterproofing **${z56}%**) through **31/07/2027**.`,
              `• **Phase 4 — Fire Safety (PCCC), Authority Acceptance & Handover:** PCCC Acceptance **16/08/2027** · PMH Internal Acceptance **29/08/2027** · Construction Dept Acceptance **15/09/2027** · Official Handover **30/09/2027**.`,
            ].join('\n')
          : lang === 'zh'
          ? [
              `🎯 **核心回答：** CR5-1B 总承包合同工期为 **483 个日历天**（约16个月），自 **2026年02月25日** 开工至 **2027年09月30日** 竣工交付（总包合同号：` +
                '`26-CC-0141-CT`' +
                `，由 **VICONS** 承建）。`,
              ``,
              `• **阶段一（地下室BF1及裙楼1F–4F加固与结构）：** 2026/02/25 – 2026/07/10。`,
              `• **阶段二（塔楼标准层5F–24F主体结构）：** 当前施工至 **8F–9F (${z89}%)** · **主体结构封顶节点 (+92.40m)：2027年01月12日**。`,
              `• **阶段三（AAC砌筑、防水、幕墙与机电安装）：** 5F砌筑已完成 **${z5}%**，5F–6F防水完成 **${z56}%**。`,
              `• **阶段四（消防验收与竣工移交）：** 消防验收 **2027/08/16** · 富美兴内部验收 **2027/08/29** · 正式移交 **2027/09/30**。`,
            ].join('\n')
          : [
              `🎯 **Trả lời trọng tâm:** Tổng thời gian thi công dự án CR5-1B là **483 ngày lịch** (~16 tháng), khởi công ngày **25/02/2026** và bàn giao ngày **30/09/2027** theo Hợp đồng chính số ` +
                '`26-CC-0141-CT`' +
                ` (Nhà thầu chính **VICONS**).`,
              ``,
              `• **Giai đoạn 1 — Gia cố Hầm B1 & Kết cấu Khối đế (BF1 – 4F):** 25/02/2026 – 10/07/2026 (Đã hoàn thành khung kết cấu khối đế, đang hoàn thiện chống cháy GF đạt **${zGf}%**).`,
              `• **Giai đoạn 2 — Kết cấu Thân Tháp Điển hình (5F – 24F & Tum mái):** Đang thi công cột vách **8F**, dầm sàn **9F** (đạt **${z89}%**) · **Mốc Cất nóc (+92,40m): 12/01/2027**.`,
              `• **Giai đoạn 3 — Xây tô AAC, Chống thấm, Mặt dựng & MEPF:** Đang triển khai cuốn chiếu từ tầng **5F–6F** (Xây tường AAC 5F đạt **${z5}%**, Chống thấm 5F–6F đạt **${z56}%**) đến **31/07/2027**.`,
              `• **Giai đoạn 4 — Nghiệm thu PCCC, Sở Xây dựng & Bàn giao:** Nghiệm thu PCCC **16/08/2027** · Nghiệm thu nội bộ PMH **29/08/2027** · Nghiệm thu Sở Xây dựng **15/09/2027** · Bàn giao đưa vào sử dụng **30/09/2027**.`,
            ].join('\n'),
    };
  }

  // Topic: Scale & Height
  if (topic === 'scale_height') {
    return {
      topic: 'scale_height',
      contextUsed,
      modelBadge: 'gemini-3.8-flash',
      answer:
        lang === 'en'
          ? [
              `🎯 **Direct Answer:** CR5-1B is a Grade I mixed-use tower with **01 Basement (BF1) + 24 Above-Ground Floors (1F–24F) + Rooftop Stair Enclosure (RF)**, reaching **+92.40m** to roof level (**+97.40m** including architectural crown) with **25,218.32 m²** total CFA.`,
              ``,
              `• **Site Area & Planning:** Land area **2,451.58 m²** (net **2,439.08 m²**) · Site coverage **65.73%** · FAR **9.18** · **114 luxury apartments** (324 residents) + commercial podium.`,
              `• **GFA Breakdown by Level (CAD KT-MC01):**`,
              `  - Basement BF1 (-4.50m): **2,439.08 m²** (Parking & MEP plant)`,
              `  - Podium 1F–4F (0.00m to +14.50m): **1F:** 1,611.65 m² | **2F:** 831.04 m² | **3F (Pool & Amenities):** 958.26 m² | **4F:** 409.91 m²`,
              `  - Typical Residential 5F–21F (+14.50m to +74.00m): **15,897.21 m²** (935.13 m²/floor)`,
              `  - Upper Duplex/Penthouse 22F–24F (+74.00m to +88.90m): **2,805.39 m²** (935.13 m²/floor)`,
              `  - Roof Tum RF (+88.90m to +92.40m): **265.78 m²**`,
            ].join('\n')
          : [
              `🎯 **Trả lời trọng tâm:** Công trình CR5-1B (Cấp I, Nhóm B) có quy mô **01 Tầng hầm (BF1) + 24 Tầng nổi (1F÷24F) + Tum thang mái (RF)**, chiều cao công trình **+92,40m** đến đỉnh mái (**+97,40m** tính cả khung trang trí đỉnh mái; tĩnh không 105m), tổng diện tích sàn CFA **25.218,32 m²** (GFA **22.513,46 m²**).`,
              ``,
              `• **Chỉ tiêu quy hoạch Khu đất (Lô CR5-1B Hồ Bán Nguyệt):** Diện tích đất **2.451,58 m²** (trừ vạt góc: **2.439,08 m²**) · Mật độ XD **65,73%** · Hệ số sử dụng đất (FAR) **9,18 lần** · **114 căn hộ** (324 cư dân) & thương mại dịch vụ.`,
              `• **Phân bổ diện tích sàn theo tầng (Mặt cắt KT-MC01):**`,
              `  - **Tầng hầm BF1 (-4,50m):** 2.439,08 m² (Đậu xe & Kỹ thuật ngầm)`,
              `  - **Khối đế Thương mại & Tiện ích (1F–4F):** Tầng 1: **1.611,65 m²** | Tầng 2: **831,04 m²** | Tầng 3 (Hồ bơi): **958,26 m²** | Tầng 4: **409,91 m²**`,
              `  - **Tầng căn hộ điển hình 5F–21F (+14,50m ÷ +74,00m):** **15.897,21 m²** (~935,13 m²/sàn)`,
              `  - **Tầng căn hộ 22F–24F (+74,00m ÷ +88,90m):** **2.805,39 m²**`,
              `  - **Tầng Tum mái RF (+88,90m ÷ +92,40m):** **265,78 m²**`,
            ].join('\n'),
    };
  }

  // Topic: SLA & CDE Submittals
  if (topic === 'sla_submittals') {
    const pendingSubs = state.tables.submittals
      .filter((s) => s.status !== 'Da duyet')
      .slice(0, 5);
    return {
      topic: 'sla_submittals',
      contextUsed,
      modelBadge: 'gemini-3.8-flash',
      answer: [
        `🎯 **Trả lời trọng tâm:** Trong tổng số **${state.stats.totalFiles} Hồ sơ Đệ trình CDE (HoSo)** của Nhà thầu chính VICONS, hiện có **${state.stats.approvedCount} hồ sơ Đã phê duyệt (${state.stats.approvalRate}%)** và **${state.stats.reviewCount} hồ sơ Đang xem xét** theo quy trình SLA 7 ngày (ISO 19650).`,
        ``,
        `• **Cơ cấu 230 Hồ sơ Đệ trình Kỹ thuật:**`,
        `  - **Bản vẽ thi công (Shopdrawing):** ${state.stats.typeBreakdown.shopdrawing} hồ sơ`,
        `  - **Đệ trình Vật tư (MAS):** ${state.stats.typeBreakdown.material} hồ sơ`,
        `  - **Biện pháp thi công (MS / DS):** ${state.stats.typeBreakdown.methodStatement} hồ sơ`,
        `• **Top 05 Hồ sơ Đang xem xét cần FQM / PMH ưu tiên phê duyệt (Critical Blocker cho tầng 8F–9F & 5F–6F):**`,
        ...pendingSubs.map(
          (s, idx) =>
            `  ${idx + 1}. **[${s.code}]** ${s.title} — *Hạn SLA: ${s.dueDate}* (${s.reviewer})`
        ),
        `• **Khuyến nghị điều hành:** Mở **Mục 08. Hồ sơ Đệ trình CDE** → Bật bộ lọc **"Cảnh báo SLA & Chặn đường găng"** để duyệt nhanh các hồ sơ phục vụ đổ bê tông sàn 9F–10F.`,
      ].join('\n'),
    };
  }

  // Topic: Draft Weekly Report
  if (topic === 'weekly_draft') {
    return {
      topic: 'weekly_draft',
      contextUsed,
      modelBadge: 'gemini-3.8-flash',
      answer: [
        `🎯 **DỰ THẢO BÁO CÁO GIAO BAN TUẦN DỰ ÁN CR5-1B (CHUẨN PMH · FQM · VICONS)**`,
        `*(Kỳ báo cáo mới nhất: Ngày ${state.stats.overallVerifiedDate} · Hợp đồng 26-CC-0141-CT)*`,
        ``,
        `**1. Tổng quan Tiến độ & Khối lượng Hiện trường (Báo cáo ngày ${state.stats.overallVerifiedDate}):**`,
        `• **Mũi 1 – Kết cấu thân Tầng 10F–11F (Đã hoàn thành 100% từ Hầm BF đến Tầng 10F):** Sàn 9F xong ngày 20/10/2026, sàn 10F xong ngày 29/10/2026 (tổng kết cấu toàn tòa nhà đạt **40,71%**). Hiện đang thi công cột vách 10F, dầm sàn 11F đạt **${z89}%** (KH 02/11 đạt 45%) & nghiệm thu thép dầm 11F Zone 1.`,
        `• **Mũi 2 – Xây tường gạch Tầng 5F–6F:** Tầng 5F đã hoàn thành **100%** (ngày 19/10/2026) và đang nghiệm thu đóng lưới, ghém tường trước khi tô 5F; đang xây tường tầng 6F đạt **${z5}%** (KH 02/11 đạt 50%, tổng tường xây đạt **5,18%**).`,
        `• **Mũi 3 – Chống thấm mặt ngoài Tầng 5F–8F:** Tầng 6F đã hoàn thành **100%**; đang quét chống thấm tầng 7F đạt **${z56}%** (KH 70%), tầng 5F đạt **55%** (tổng chống thấm ngoài đạt **7,86%**) & nghiệm thu mặt bằng chống thấm ngoài 8F.`,
        `• **Mũi 4 – Phun vữa chống cháy GF & Cải tạo cột:** Phun vữa chống cháy tầng GF đạt **${zGf}%** (đã xong 9/12 vị trí, KH 84%) & nghiệm thu coffa cột cải tạo GF.`,
        `• **Mũi 5 – Cơ điện MEPF (Nhà thầu MEP / CSCEC):** Lắp đặt ống & box điện sàn 11F Zone 1 (**50%**, KH 100%), trục đứng thoát nước 6F (**90%**), cấp thoát nước căn A2/A4 6F (**70%**), đế âm A5 & máng cáp hành lang 5F (**90%**).`,
        ``,
        `**2. Công tác An toàn HSE, Nhân lực & Môi trường:**`,
        `• **Nhân lực hiện trường:** **${state.stats.manpowerTotal} nhân sự VICONS** + **23 nhân sự MEP** (Tổng **175 người**) · Thiết bị: 01 Cẩu tháp, 01 Xe cẩu, 06 Máy hàn, 05 Máy bơm, 07 Máy khoan BT.`,
        `• **An toàn HSE & Môi trường (ENVINOISE):** Duy trì **100% LTI-Free**; kết quả đo môi trường ngày 31/10/2026: Tiếng ồn **55–58 dBA**, bụi mịn PM2.5 **7–22 µg/m³**, độ rung **0 mm/s** (đạt chuẩn).`,
      ].join('\n'),
    };
  }

  // Topic: Contractors & Stakeholders
  if (topic === 'contractors_stakeholders') {
    return {
      topic: 'contractors_stakeholders',
      contextUsed,
      modelBadge: 'gemini-3.8-flash',
      answer: [
        `🎯 **Trả lời trọng tâm:** Dự án CR5-1B do **Công ty TNHH Phát triển Phú Mỹ Hưng** làm Chủ đầu tư, **FQM Corporation** làm Tư vấn QLDA & Giám sát (PM/CS), và **Công ty TNHH XD – DVKT Viễn Đông (VICONS)** làm Nhà thầu thi công chính.`,
        ``,
        `• **Danh sách đầy đủ các đơn vị tham gia dự án CR5-1B:**`,
        `  1. **Chủ đầu tư (Developer):** Công ty TNHH Phát triển Phú Mỹ Hưng`,
        `  2. **Tư vấn QLDA & Giám sát (PM / CS):** FQM Corporation`,
        `  3. **Nhà thầu thi công chính (Main Contractor):** VICONS (HĐ số 26-CC-0141-CT · 430,44 tỷ VNĐ chưa VAT)`,
        `  4. **Thiết kế Kiến trúc:** SWA Việt Nam`,
        `  5. **Thiết kế Kết cấu:** TW-Asia Consultants`,
        `  6. **Thiết kế Cơ điện (MEPF):** ASP`,
        `  7. **Thiết kế Cảnh quan:** WTD`,
        `  8. **Khảo sát Địa chất & Kiểm định kết cấu hiện hữu:** Công ty CP KHCN Bách Khoa TP.HCM`,
        `  9. **Thẩm tra Thiết kế / BCNCKT:** Công ty CP Tư vấn Kỹ nghệ Trí Việt`,
        `  10. **Quan trắc Công trình & Lân cận:** Công ty Thịnh Phát`,
      ].join('\n'),
    };
  }

  // Topic: Contract & Payment
  if (topic === 'contract_payment') {
    return {
      topic: 'contract_payment',
      contextUsed,
      modelBadge: 'gemini-3.8-flash',
      answer: [
        `🎯 **Trả lời trọng tâm:** Tổng mức đầu tư đăng ký của dự án CR5-1B là **536.305.291.985 VNĐ** (~21,07 triệu USD), trong đó Giá trị Hợp đồng Gói thầu xây dựng chính của **VICONS** (Số **26-CC-0141-CT**) là **430.438.610.820 VNĐ** (chưa bao gồm VAT).`,
        ``,
        `• **Thời hạn thực hiện Hợp đồng:** 483 ngày lịch (25/02/2026 – 30/09/2027).`,
        `• **Tình hình Bảo lãnh, Tạm ứng & Thanh toán IPC (Mục 09):**`,
        `  - **Bảo lãnh thực hiện hợp đồng (10%) & Bảo lãnh tạm ứng:** Đã phát hành và còn hiệu lực đầy đủ.`,
        `  - **Hồ sơ Thanh toán giai đoạn (IPC-01 ÷ IPC-04):** Đã nghiệm thu khối lượng hoàn thành giai đoạn gia cố hầm BF1–2F, kết cấu khối đế 3F–4F và thân tháp đến tầng 8F.`,
        `  - **Phát sinh Hợp đồng (VO-01):** Hồ sơ điều chỉnh gia cố cải tạo cột từ tầng hầm BF đến tầng 2F (` +
          '`CR5-1B-VO-01`' +
          `).`,
      ].join('\n'),
    };
  }

  // Topic: Monitoring & HSE
  if (topic === 'monitoring_hse') {
    return {
      topic: 'monitoring_hse',
      contextUsed,
      modelBadge: 'gemini-3.8-flash',
      answer: [
        `🎯 **Trả lời trọng tâm:** Công tác **An toàn HSE đạt 100% LTI-Free** (0 tai nạn mất giờ công, 23 kỳ HSE Site Patrol hoàn thành) và **Quan trắc địa kỹ thuật & kết cấu (Thịnh Phát)** tại dự án CR5-1B hoàn toàn ổn định trong giới hạn tiêu chuẩn **TCVN 9360:2012**.`,
        ``,
        `• **Quan trắc Lún & Chuyển vị công trình (Công ty Thịnh Phát):**`,
        `  - Độ lún lớn nhất ghi nhận tại hệ đài móng/cọc: **Smax = 4,2 mm** < Giới hạn cho phép **[Sgh] = 80,0 mm**.`,
        `  - Chuyển vị ngang đỉnh tường vây tầng hầm B1: **Umax = 6,8 mm** < Giới hạn **[Ugh] = 25,0 mm**.`,
        `  - Các công trình lân cận Khu Hồ Bán Nguyệt ổn định bình thường.`,
        `• **Nhân lực, Thiết bị & Giấy phép Thi công PTW (Mục 03 & 05):**`,
        `  - Quân số trực tiếp trên công trường: **${state.stats.manpowerTotal} nhân sự VICONS**.`,
        `  - 100% công tác làm việc trên cao (8F–9F), hàn cắt sinh lửa và thi công không gian kín đều được cấp **Giấy phép PTW (Permit to Work)** có chữ ký xác nhận của TVGS FQM.`,
      ].join('\n'),
    };
  }

  // Topic: Procurement & Long-Lead Materials
  if (topic === 'procurement_materials') {
    return {
      topic: 'procurement_materials',
      contextUsed,
      modelBadge: 'gemini-3.8-flash',
      answer: [
        `🎯 **Trả lời trọng tâm:** Kế hoạch mua hàng & đệ trình vật tư dự án CR5-1B đang kiểm soát **${state.stats.typeBreakdown.material} bộ hồ sơ Vật tư (MAS)** của VICONS và các gói thiết bị **Long-lead** do Chủ đầu tư Phú Mỹ Hưng chỉ định (Nomination).`,
        ``,
        `• **Các gói Vật tư & Thiết bị Long-lead trọng điểm (Mục 06):**`,
        `  1. **Hệ thống Thang máy tốc độ cao (114 căn hộ & khối đế):** Đã duyệt thông số kỹ thuật hố thang & dầm đỡ máy kéo.`,
        `  2. **Hệ Nhôm kính Mặt dựng & Cửa sổ Low-E (Khối đế & Tháp 5F–24F):** Đang hoàn tất Mock-up & test áp lực gió/nước.`,
        `  3. **Thiết bị Cơ điện chính (Máy phát điện, Trạm biến áp, Bơm PCCC, ĐHKK):** Đã trình MAS và phối hợp lỗ mở CSD tầng 6F–21F.`,
        `  4. **Vật tư xây dựng chính VICONS (Bê tông thương phẩm, Thép CB400V/CB500V, Gạch AAC, Chống thấm, Vữa chống cháy Pumice):** Đã phê duyệt 100% nguồn cung cấp & kết quả thí nghiệm LAS-XD.`,
      ].join('\n'),
    };
  }

  // Topic: RFI, NCR & ITP
  if (topic === 'rfi_ncr_itp') {
    return {
      topic: 'rfi_ncr_itp',
      contextUsed,
      modelBadge: 'gemini-3.8-flash',
      answer: [
        `🎯 **Trả lời trọng tâm:** Hệ thống Kiểm soát Chất lượng QA/QC dự án CR5-1B đang quản lý **${state.stats.issuesCount} hồ sơ RFI / VO / QA-QC**, kết hợp **Sổ Nghiệm thu 3 Bên ITP (MIR, WIR, MEP_PCCC)** giữa **VICONS · FQM · Phú Mỹ Hưng**.`,
        ``,
        `• **Hồ sơ RFI & VO (Mục 07):** 34 RFI làm rõ kỹ thuật (26 đã đóng, 08 đang rà soát chi tiết đỉnh mái & hố thang), 01 VO-01 điều chỉnh cột cải tạo BF–2F.`,
        `• **Kiểm soát Lỗi Hiện trường (Defects & NCR - Mục 07):** Mọi khiếm khuyết bề mặt bê tông, mạch vữa tường AAC và lớp phủ chống thấm đều được khắc phục và nghiệm thu đóng hồ sơ trước khi chuyển bước thi công.`,
        `• **Sổ Nghiệm thu 3 Bên ITP (Mục 10):** Đầy đủ biên bản Nghiệm thu Vật tư đầu vào (**MIR**), Nghiệm thu Công việc Xây dựng (**WIR** cốt thép/coffa/bê tông 8F–9F, xây tường 5F, chống thấm 5F–6F) và Nghiệm thu **MEP_PCCC** kèm phiếu kết quả thí nghiệm **LAS-XD**.`,
      ].join('\n'),
    };
  }

  // Topic: Zone Progress
  if (topic === 'zone_progress') {
    return {
      topic: 'zone_progress',
      contextUsed,
      modelBadge: 'gemini-3.8-flash',
      answer: [
        `🎯 **Trả lời trọng tâm:** Theo **Báo cáo ngày mới nhất 31/10/2026** (\`CR5-1B-Daily Report 31-10-2026.pdf\`), tiến độ thi công thực tế tại công trường CR5-1B (nhân lực **${state.stats.manpowerTotal} VICONS + 23 MEP = 175 người**) đã tiến lên tầng 10F–11F như sau:`,
        ``,
        `• **01. Kết cấu phần thân (Tổng kết cấu tòa nhà đạt 40,71%):** Đã hoàn thành **100% từ Hầm BF đến Tầng 10F** (sàn 9F xong 20/10, sàn 10F xong 29/10). Hiện đang thi công **cột vách 10F, dầm sàn 11F đạt ${z89}%** (Kế hoạch 02/11 đạt 45%) & nghiệm thu thép dầm 11F Zone 1.`,
        `• **02. Công tác Xây tường (Tổng tường xây đạt 5,18%):** Tầng 5F đã hoàn thành **100%** (ngày 19/10) và đang nghiệm thu đóng lưới trước khi tô 5F; đang **xây tường tầng 6F đạt ${z5}%** (Kế hoạch 02/11 đạt 50%) & nghiệm thu kicker 6F, thép râu 7F.`,
        `• **03. Công tác Chống thấm mặt ngoài (Tổng chống thấm ngoài đạt 7,86%):** Tầng 6F đã hoàn thành **100%**; đang **quét chống thấm tầng 7F đạt ${z56}%** (Kế hoạch 70%), tầng 5F đạt **55%** & nghiệm thu mặt ngoài 8F.`,
        `• **04. Tầng trệt GF (Vữa chống cháy & Cải tạo cột):** Phun vữa chống cháy GF đạt **${zGf}%** (đã xong 9/12 vị trí, Kế hoạch 84%) & nghiệm thu coffa cột cải tạo GF.`,
        `• **05. Cơ điện MEPF (5F, 6F, 11F):** Lắp ống & box điện sàn 11F Zone 1 (**50%**), trục đứng thoát nước 6F (**90%**), ống cấp thoát nước căn A2/A4 6F (**70%**), đế âm A5 & máng cáp hành lang 5F (**90%**).`,
      ].join('\n'),
    };
  }

  // Topic: Google Sheets & Drive
  if (topic === 'sheets_drive') {
    return {
      topic: 'sheets_drive',
      contextUsed,
      modelBadge: 'gemini-3.8-flash',
      answer: [
        `🎯 **Trả lời trọng tâm:** Kho dữ liệu Google Drive CR5-1B (` +
          '`1RCbndjpCz5QJNj49CPZXPPFabik4Xb0C`' +
          `) đồng bộ trực tiếp **${state.stats.driveFileCount} tệp gốc** và **529 bản ghi** vào cấu trúc **Google Sheet 10 Tab chuẩn** tại Mục 11.`,
        ``,
        `• **Danh mục 10 Tab Google Sheet chuẩn hóa:**`,
        `  1. **MC_Info** (${state.tables.info.length} dòng) · 2. **MC_AreaProgress** (${state.areaProgress.length} khu vực) · 3. **MC_Weekly** (${state.tables.weekly.length} dòng) · 4. **MC_Daily** (${state.tables.daily.length} dòng) · 5. **MC_Focus** (${state.tables.focus.length} dòng)`,
        `  6. **MC_Monitoring** (${state.tables.monitoring.length} dòng) · 7. **MC_Issues** (${state.tables.issues.length} dòng) · 8. **HoSo** (${state.tables.submittals.length} dòng) · 9. **MC_Payment** (${state.tables.payment.length} dòng) · 10. **MC_DriveFiles** (${state.stats.driveFileCount} tệp).`,
      ].join('\n'),
    };
  }

  // Topic: Self-learning
  if (topic === 'self_learning') {
    return {
      topic: 'self_learning',
      contextUsed,
      modelBadge: 'gemini-3.8-flash',
      answer: [
        `🎯 **Trả lời trọng tâm:** Hệ thống Tự học & Cải tiến Dự án CR5-1B vận hành tự động theo **05 khung giờ mỗi ngày** và tích hợp **06 Đề xuất Cải tiến QLDA chuẩn ISO 19650**.`,
        ``,
        ...DAILY_SELF_LEARNING_SLOTS.map(
          (s) => `• **[${s.timeSlot}] ${s.titleVi}** → ${s.dailyOutputVi}`
        ),
        ``,
        `• **06 Đề xuất Cải tiến QLDA (Ban QLDA · FQM · VICONS):**`,
        ...PM_IMPROVEMENT_PROPOSALS.map(
          (p, i) => `  ${i + 1}. **[${p.id}]** ${p.titleVi} (${p.owner})`
        ),
      ].join('\n'),
    };
  }

  // Default comprehensive overview
  return {
    topic: 'general',
    contextUsed: false,
    modelBadge: 'gemini-3.8-flash',
    answer:
      lang === 'en'
        ? [
            `🎯 **Direct Executive Summary (CR5-1B · Crescent Lake · Phu My Hung):**`,
            `• **Building Scale & Height:** **01 Basement (BF1, -4.50m) + 24 Above-Ground Floors + Roof Tum (+92.40m)** · **114 Apartments** · Total CFA **25,218.32 m²** (GFA **22,513.46 m²**).`,
            `• **Key Stakeholders & Contract:** Developer **Phu My Hung** · PM/CS **FQM** · Main Contractor **VICONS** (Contract ` +
              '`26-CC-0141-CT`' +
              `, **VND 430.44B** excl. VAT, **483 days**: 25/02/2026 – 30/09/2027, Topping-out **12/01/2027**).`,
            `• **Live Site Progress (${state.stats.overallVerifiedDate}):** Average **${state.stats.overallProgress}** across 4 zones (8F–9F Structure **${z89}%**, 5F AAC Masonry **${z5}%**, 5F–6F Waterproofing **${z56}%**, GF Fireproofing **${zGf}%**) with **${state.stats.manpowerTotal} workers**.`,
            `• **CDE & Quality Registers:** **${state.stats.totalFiles} Submittals** (${state.stats.approvedCount} approved · ${state.stats.approvalRate}%), **${state.stats.issuesCount} RFI/VO/QA-QC**, **${state.tables.weekly.length} Weekly Reports**, **${state.tables.daily.length} Daily Logs**.`,
          ].join('\n')
        : [
            `🎯 **Trả lời trọng tâm — Tổng quan Dự án CR5-1B (Lô CR5-1B Khu Hồ Bán Nguyệt · Phú Mỹ Hưng):**`,
            `• **Quy mô & Chiều cao (KT-MC01):** **01 Tầng hầm (BF1, sâu -4,50m) + 24 Tầng nổi (1F÷24F) + Tum thang mái (cao +92,40m, đỉnh khung +97,40m)** · **114 căn hộ** · Tổng sàn CFA **25.218,32 m²** (GFA **22.513,46 m²**).`,
            `• **Chủ thể & Hợp đồng:** Chủ đầu tư **Phú Mỹ Hưng** · Tư vấn QLDA & GS **FQM** · Nhà thầu chính **VICONS** (HĐ ` +
              '`26-CC-0141-CT`' +
              ` trị giá **430,44 tỷ VNĐ** chưa VAT / Tổng mức đầu tư **536,31 tỷ VNĐ** · Thời gian **483 ngày**: 25/02/2026 – 30/09/2027 · Cất nóc **12/01/2027**).`,
            `• **Tiến độ thực tế (${state.stats.overallVerifiedDate}):** Bình quân **${state.stats.overallProgress}** (Kết cấu 8F–9F **${z89}%**, Xây tường AAC 5F **${z5}%**, Chống thấm 5F–6F **${z56}%**, Chống cháy Pumice GF **${zGf}%**) · Nhân lực: **${state.stats.manpowerTotal} người**.`,
            `• **Hệ thống 11 Phân hệ CDE:** **${state.stats.totalFiles} Hồ sơ Đệ trình** (${state.stats.approvedCount} đã duyệt · ${state.stats.approvalRate}%), **${state.stats.issuesCount} RFI/VO/QA-QC**, **${state.tables.weekly.length} Báo cáo tuần**, **${state.tables.daily.length} Nhật ký ngày** và **${state.stats.driveFileCount} tệp Drive gốc**.`,
          ].join('\n'),
  };
}
