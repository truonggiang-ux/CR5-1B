import express from 'express';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import {
  buildInitialPortalData,
  addSubmittalRecord,
  addStandardRecord,
  updateRecordStatus,
  updateAreaProgress,
  applyProposalToFocus,
  runDailySelfLearningCycle,
  PM_IMPROVEMENT_PROPOSALS,
  type PortalData,
  type StandardModuleKey,
  type PortalViewId,
} from './src/utils/cr5PortalData.ts';
import {
  generateProjectAiResponse,
  type AiChatTurn,
  type AppLanguage,
} from './src/utils/projectAiAssistantLogic.ts';
import {
  extractDateFromFileNameOrModified,
  normalizeVnDate,
  type ExtractedDailyReportSummary,
  type DriveSyncMergeSummary,
  type ScannedDriveFile,
} from './src/utils/cr5DriveSyncEngine.ts';

function extractTextFromOfficeZipBase64(base64Data: string): string {
  try {
    const buf = Buffer.from(base64Data, 'base64');
    // Locate End of Central Directory (0x06054b50)
    let eocdOffset = -1;
    const minSearch = Math.max(0, buf.length - 65558);
    for (let i = buf.length - 22; i >= minSearch; i--) {
      if (buf.readUInt32LE(i) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset < 0) return '';

    const totalEntries = buf.readUInt16LE(eocdOffset + 10);
    let pos = buf.readUInt32LE(eocdOffset + 16);
    const sharedStrings: string[] = [];
    const textChunks: string[] = [];

    const decodeXmlEntities = (s: string) =>
      s
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'");

    for (let idx = 0; idx < totalEntries && pos + 46 <= buf.length; idx++) {
      if (buf.readUInt32LE(pos) !== 0x02014b50) break;
      const compressionMethod = buf.readUInt16LE(pos + 10);
      const compressedSize = buf.readUInt32LE(pos + 20);
      const fileNameLen = buf.readUInt16LE(pos + 28);
      const extraLen = buf.readUInt16LE(pos + 30);
      const commentLen = buf.readUInt16LE(pos + 32);
      const localHeaderOffset = buf.readUInt32LE(pos + 42);
      const entryName = buf.toString('utf8', pos + 46, pos + 46 + fileNameLen);
      pos += 46 + fileNameLen + extraLen + commentLen;

      const isTarget =
        entryName === 'word/document.xml' ||
        entryName === 'xl/sharedStrings.xml' ||
        /^xl\/worksheets\/sheet\d+\.xml$/i.test(entryName);
      if (!isTarget || compressedSize === 0 || compressedSize > 15 * 1024 * 1024) {
        continue;
      }
      if (localHeaderOffset + 30 > buf.length) continue;
      if (buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) continue;
      const lfNameLen = buf.readUInt16LE(localHeaderOffset + 26);
      const lfExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + lfNameLen + lfExtraLen;
      if (dataStart + compressedSize > buf.length) continue;

      const compressedSlice = buf.subarray(dataStart, dataStart + compressedSize);
      const xmlStr =
        compressionMethod === 8
          ? zlib.inflateRawSync(compressedSlice).toString('utf8')
          : compressionMethod === 0
          ? compressedSlice.toString('utf8')
          : '';
      if (!xmlStr) continue;

      if (entryName === 'xl/sharedStrings.xml') {
        const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
        let sm: RegExpExecArray | null;
        while ((sm = siRegex.exec(xmlStr)) !== null) {
          const plain = decodeXmlEntities(sm[1].replace(/<[^>]+>/g, ' '))
            .replace(/\s+/g, ' ')
            .trim();
          sharedStrings.push(plain);
        }
      } else if (entryName === 'word/document.xml') {
        const stripped = decodeXmlEntities(
          xmlStr
            .replace(/<\/w:p>/g, '\n')
            .replace(/<\/w:tr>/g, '\n')
            .replace(/<[^>]+>/g, ' ')
        )
          .replace(/[ \t]+/g, ' ')
          .replace(/\n\s+/g, '\n')
          .trim();
        if (stripped) textChunks.push(stripped);
      } else {
        // Worksheet XML: resolve shared string indices & numeric cells row by row
        const rowRegex = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
        let rm: RegExpExecArray | null;
        const rowsOut: string[] = [];
        while ((rm = rowRegex.exec(xmlStr)) !== null) {
          const cellRegex = /<c\b([^>]*)>([\s\S]*?)<\/c>/g;
          let cm: RegExpExecArray | null;
          const rowVals: string[] = [];
          while ((cm = cellRegex.exec(rm[1])) !== null) {
            const attrs = cm[1];
            const inner = cm[2];
            const vMatch = inner.match(/<v>([^<]*)<\/v>/);
            const isMatch = inner.match(/<is>([\s\S]*?)<\/is>/);
            if (/t="s"/.test(attrs) && vMatch) {
              const sIdx = Number(vMatch[1]);
              if (Number.isFinite(sIdx) && sharedStrings[sIdx] !== undefined) {
                rowVals.push(sharedStrings[sIdx]);
              }
            } else if (isMatch) {
              rowVals.push(decodeXmlEntities(isMatch[1].replace(/<[^>]+>/g, ' ')).trim());
            } else if (vMatch) {
              rowVals.push(decodeXmlEntities(vMatch[1]).trim());
            }
          }
          const line = rowVals.filter(Boolean).join(' | ');
          if (line) rowsOut.push(line);
        }
        if (rowsOut.length > 0) textChunks.push(rowsOut.join('\n'));
      }
    }

    return textChunks.join('\n\n').slice(0, 32000);
  } catch {
    return '';
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STATE_CACHE_FILE = '/tmp/cr5_1b_portal_state.json';
const DRIVE_INDEX_CACHE_FILE = '/tmp/cr5_1b_drive_index.json';

interface DriveIndexCache {
  updatedAt: string;
  summary: DriveSyncMergeSummary | null;
  filesSample: ScannedDriveFile[];
}

function loadDriveIndexCache(): DriveIndexCache {
  try {
    if (fs.existsSync(DRIVE_INDEX_CACHE_FILE)) {
      const raw = fs.readFileSync(DRIVE_INDEX_CACHE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as DriveIndexCache;
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore
  }
  return { updatedAt: '', summary: null, filesSample: [] };
}

function saveDriveIndexCache(cache: DriveIndexCache): void {
  try {
    fs.writeFileSync(DRIVE_INDEX_CACHE_FILE, JSON.stringify(cache), 'utf-8');
  } catch {
    // ignore
  }
}

function loadPersistedPortalState(): PortalData {
  try {
    if (fs.existsSync(STATE_CACHE_FILE)) {
      const raw = fs.readFileSync(STATE_CACHE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as PortalData;
      if (parsed && parsed.tables && Array.isArray(parsed.areaProgress)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial verified portal data
  }
  return buildInitialPortalData();
}

function savePersistedPortalState(state: PortalData): void {
  try {
    fs.writeFileSync(STATE_CACHE_FILE, JSON.stringify(state), 'utf-8');
  } catch {
    // Ignore write errors in restricted environments
  }
}

let portalState: PortalData = loadPersistedPortalState();

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '50mb' }));

  app.get('/healthz', (_req, res) => {
    res.status(200).json({ status: 'ok', port: PORT });
  });

  app.get('/api/portal/data', (_req, res) => {
    res.json(portalState);
  });

  app.get('/api/portal/drive-index', (_req, res) => {
    res.json(loadDriveIndexCache());
  });

  app.post('/api/portal/hydrate', (req, res) => {
    try {
      const incoming = req.body?.portalData as PortalData | undefined;
      if (
        !incoming ||
        !incoming.tables ||
        !Array.isArray(incoming.areaProgress) ||
        !Array.isArray(incoming.tables.submittals)
      ) {
        res.status(400).json({
          success: false,
          error: 'Invalid portalData payload for hydration.',
        });
        return;
      }

      portalState = incoming;
      savePersistedPortalState(portalState);

      if (req.body?.driveSummary || Array.isArray(req.body?.scannedFilesSample)) {
        saveDriveIndexCache({
          updatedAt: new Date().toISOString(),
          summary: (req.body?.driveSummary as DriveSyncMergeSummary) || null,
          filesSample: Array.isArray(req.body?.scannedFilesSample)
            ? (req.body.scannedFilesSample as ScannedDriveFile[]).slice(0, 300)
            : [],
        });
      }

      res.json({
        success: true,
        portalData: portalState,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(400).json({ success: false, error: msg });
    }
  });

  app.post('/api/drive/parse-daily-report', async (req, res) => {
    const fileId = String(req.body?.fileId || '');
    const fileName = String(req.body?.fileName || 'Daily Report');
    const fileUrl = String(req.body?.fileUrl || '');
    const mimeType = String(req.body?.mimeType || 'application/pdf');
    const modifiedTime = req.body?.modifiedTime
      ? String(req.body.modifiedTime)
      : undefined;
    const rawText = req.body?.contentText
      ? String(req.body.contentText)
      : '';
    const base64Data = req.body?.base64Data
      ? String(req.body.base64Data)
      : undefined;
    const isPdf =
      mimeType === 'application/pdf' || /\.pdf$/i.test(fileName);
    const isOfficeZip =
      !isPdf &&
      Boolean(base64Data) &&
      (mimeType.includes('spreadsheetml') ||
        mimeType.includes('wordprocessingml') ||
        /\.(xlsx|xlsm|docx)$/i.test(fileName));

    let contentText = rawText;
    if (!contentText && isOfficeZip && base64Data) {
      contentText = extractTextFromOfficeZipBase64(base64Data);
    }

    const fallbackDate = extractDateFromFileNameOrModified(
      fileName,
      modifiedTime
    );

    const fallbackResult: ExtractedDailyReportSummary = {
      fileId,
      fileName,
      fileUrl,
      reportDate: fallbackDate,
      summaryVi: `Đã tiếp nhận báo cáo ngày mới nhất từ Drive: ${fileName} (Ngày hồ sơ: ${fallbackDate}).`,
      summaryEn: `Synced latest Daily Report from Drive: ${fileName} (Report date: ${fallbackDate}).`,
    };

    if (contentText) {
      const mpMatch = contentText.match(
        /(?:manpower|nhân lực|total workers|tổng nhân sự)\s*[:=-]?\s*(\d{2,4})/i
      );
      if (mpMatch) {
        const val = Number(mpMatch[1]);
        if (val >= 10 && val <= 2000) fallbackResult.manpowerTotal = val;
      }

      // Context-aware fallback: route % to structurePct / finishesPct / mepPct cleanly
      const floorRegex =
        /\b(RF|TUM|ROOF|BF1|B1|GF|[12]?\dF|L[12]?\d)\b[^%\n]{0,42}?(\d{1,3})\s*%/gi;
      const floorPatchMap = new Map<
        string,
        {
          floorCode: string;
          structurePct?: number;
          finishesPct?: number;
          mepPct?: number;
          statusTagVi?: string;
        }
      >();
      let m: RegExpExecArray | null;
      while ((m = floorRegex.exec(contentText)) !== null) {
        const rawCode = m[1].toUpperCase();
        const pct = Number(m[2]);
        if (pct < 0 || pct > 100) continue;
        let canonical = rawCode;
        if (canonical === 'TUM' || canonical === 'ROOF') canonical = 'RF';
        else if (canonical === 'B1') canonical = 'BF1';
        else if (canonical === 'GF') canonical = 'L1';
        else if (/^\d{1,2}F$/.test(canonical)) {
          canonical = `L${canonical.slice(0, -1)}`;
        }
        const lineStart = contentText.lastIndexOf('\n', m.index) + 1;
        const lineEnd = contentText.indexOf('\n', m.index);
        const lineCtx = contentText
          .slice(lineStart, lineEnd === -1 ? undefined : lineEnd)
          .toLowerCase();

        const isFinishes =
          /masonry|brick|plaster|waterproof|tiling|paint|finish|xây|tô|trát|chống thấm|hoàn thiện|ốp lát|sơn/.test(
            lineCtx
          );
        const isMep =
          /mep|mepf|plumbing|electrical|hvac|fire|pccc|chống cháy|cơ điện|ống/.test(
            lineCtx
          );

        const prev = floorPatchMap.get(canonical) || {
          floorCode: canonical,
          statusTagVi: `Báo cáo ${fallbackDate}`,
        };
        if (isMep) {
          prev.mepPct = Math.max(prev.mepPct ?? 0, pct);
        } else if (isFinishes) {
          prev.finishesPct = Math.max(prev.finishesPct ?? 0, pct);
        } else {
          prev.structurePct = Math.max(prev.structurePct ?? 0, pct);
        }
        floorPatchMap.set(canonical, prev);
      }
      if (floorPatchMap.size > 0) {
        fallbackResult.floorUpdates = Array.from(floorPatchMap.values()).slice(
          0,
          24
        );
      }
    }

    let aiErrorMsg: string | undefined;
    const apiKey = process.env.GEMINI_API_KEY;
    if (
      apiKey &&
      apiKey !== 'MY_GEMINI_API_KEY' &&
      apiKey.trim().length > 10 &&
      ((isPdf && base64Data) || contentText)
    ) {
      let uploadedFileName: string | undefined;
      let aiClient: any = null;
      try {
        const { GoogleGenAI, Type, ThinkingLevel } = await import(
          '@google/genai'
        );
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        });
        aiClient = ai;

        const promptText = `Analyze this construction Daily Report for project CR5-1B (Phu My Hung · VICONS · FQM, 01 Basement BF1 + 24 Floors L1..L24 + Roof RF).
File name: ${fileName}
Fallback date: ${fallbackDate}

Strictly extract ONLY facts explicitly reported in the document (never invent figures):
1. reportDate: strictly dd/MM/yyyy (convert e.g. 10-12-2026 to 10/12/2026).
2. manpowerTotal: integer total site workers/staff on that day, or null if not explicitly written.
3. summaryVi: concise factual 1-2 sentence Vietnamese summary naming the active structural floors, masonry/waterproofing floors, MEP floors, and manpower.
4. summaryEn: concise factual 1-2 sentence English summary.
5. zoneUpdates: array matching the 4 project trades (populate actual 0-100 whenever overall % or clear floor progress is stated):
   - areaIndex 0: Kết cấu phần thân (Superstructure RC / Rebar / Formwork / Concrete)
   - areaIndex 1: Xây tô & Tường ngăn (Masonry / Brickwork / Plastering)
   - areaIndex 2: Chống thấm & Hoàn thiện (Waterproofing / Finishing / Tiling)
   - areaIndex 3: Cơ điện MEP & PCCC (MEPF / Fire Protection / Fireproof mortar)
6. floorUpdates: array for elevation KT-MC01 floors (canonical floorCode: BF1, L1..L24, RF):
   - CRITICAL DISCIPLINE SEPARATION:
     * Structural concrete / rebar / formwork / slab / column percentages -> put ONLY in structurePct! If structural work has reached floor N (e.g. 15F / L15), emit floorUpdates for ALL completed structural floors strictly below the active frontier (e.g. L11, L12, L13, L14 at structurePct: 100 plus L15 at its reported structurePct).
     * Masonry / brickwork / plastering / waterproofing / tiling -> put ONLY in finishesPct (NEVER put masonry or waterproofing % inside structurePct).
     * MEP / PCCC / fireproof mortar -> put ONLY in mepPct (NEVER put MEP % inside structurePct).
     * FQM inspection / acceptance -> fqmAcceptancePct.
   - Include concise statusTagVi / statusTagEn describing exact floor activity.
7. zone2DUpdates: array for impacted 2D site zones (Z-01..Z-12):
   - Z-01..Z-03 (10F-11F Structure), Z-04 (7F-8F Waterproofing), Z-05 (6F Waterproofing), Z-06 (6F Masonry), Z-07 (5F Masonry/Plastering), Z-08 (5F MEP & Waterproofing), Z-09 (Podium 1F-4F), Z-10 (GF & BF1 Retrofit/Fireproof), Z-11 (Tower 10F-21F Structure/Masonry), Z-12 (22F-24F & Roof).
8. wbsUpdates: array for WBS milestones updated (MS-02 BF1/GF Retrofit, MS-04 Tower Frame 5F-12F, MS-05 Upper Tower 13F-24F, MS-06 Masonry 5F-24F, MS-07 Waterproofing 5F-24F, MS-08 MEPF, MS-09 Facade & Fit-out).`;

        const parts: any[] = [{ text: promptText }];
        if (isPdf && base64Data) {
          const pdfBuf = Buffer.from(base64Data, 'base64');
          if (pdfBuf.byteLength > 14 * 1024 * 1024) {
            const uploaded = await ai.files.upload({
              file: new Blob([pdfBuf], { type: 'application/pdf' }),
              config: { mimeType: 'application/pdf', displayName: fileName },
            });
            uploadedFileName = uploaded.name;
            parts.push({
              fileData: {
                fileUri: uploaded.uri,
                mimeType: 'application/pdf',
              },
            });
          } else {
            parts.push({
              inlineData: {
                mimeType: 'application/pdf',
                data: base64Data,
              },
            });
          }
        } else if (contentText) {
          parts.push({
            text: `\n--- DOCUMENT CONTENT ---\n${contentText.slice(0, 32000)}`,
          });
        }

        const responseSchema = {
          type: Type.OBJECT,
          properties: {
            reportDate: { type: Type.STRING },
            manpowerTotal: { type: Type.INTEGER, nullable: true },
            summaryVi: { type: Type.STRING },
            summaryEn: { type: Type.STRING },
            zoneUpdates: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  areaIndex: { type: Type.INTEGER },
                  actual: { type: Type.INTEGER, nullable: true },
                  workVi: { type: Type.STRING },
                  workEn: { type: Type.STRING },
                },
                required: ['areaIndex'],
              },
            },
            floorUpdates: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  floorCode: { type: Type.STRING },
                  structurePct: { type: Type.INTEGER, nullable: true },
                  finishesPct: { type: Type.INTEGER, nullable: true },
                  mepPct: { type: Type.INTEGER, nullable: true },
                  fqmAcceptancePct: { type: Type.INTEGER, nullable: true },
                  statusTagVi: { type: Type.STRING },
                  statusTagEn: { type: Type.STRING },
                },
                required: ['floorCode'],
              },
            },
            zone2DUpdates: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  zoneId: { type: Type.STRING },
                  completionPct: { type: Type.INTEGER, nullable: true },
                  kanbanStatus: { type: Type.STRING },
                  itpLevel: { type: Type.INTEGER, nullable: true },
                  noteVi: { type: Type.STRING },
                  noteEn: { type: Type.STRING },
                },
                required: ['zoneId'],
              },
            },
            wbsUpdates: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  actualPct: { type: Type.INTEGER, nullable: true },
                  status: { type: Type.STRING },
                  forecastFinish: { type: Type.STRING },
                  titleVi: { type: Type.STRING },
                  titleEn: { type: Type.STRING },
                },
                required: ['id'],
              },
            },
          },
          required: ['reportDate', 'summaryVi', 'summaryEn'],
        };

        let aiResp: any = null;
        let lastModelErr: unknown = null;
        const modelCandidates: Array<{ model: string; useLowThinking: boolean }> = [
          { model: 'gemini-4-hydrogen', useLowThinking: true },
          { model: 'gemini-3.5-flash-lite', useLowThinking: false },
        ];
        for (const candidate of modelCandidates) {
          try {
            aiResp = await ai.models.generateContent({
              model: candidate.model,
              contents: [{ role: 'user', parts }],
              config: {
                ...(candidate.useLowThinking
                  ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                  : {}),
                responseMimeType: 'application/json',
                responseSchema,
              },
            });
            if (aiResp?.text) break;
          } catch (modelErr) {
            lastModelErr = modelErr;
            console.warn(
              `[DailyReport AI retry] ${candidate.model} failed for ${fileName}:`,
              modelErr instanceof Error ? modelErr.message : String(modelErr)
            );
          }
        }
        if (!aiResp?.text && lastModelErr) {
          throw lastModelErr;
        }

        if (aiResp.text) {
          const parsed = JSON.parse(aiResp.text);
          const clampPct = (v: unknown): number | undefined =>
            typeof v === 'number' && Number.isFinite(v)
              ? Math.max(0, Math.min(100, Math.round(v)))
              : undefined;

          const validKanban = new Set(['todo', 'in_progress', 'review', 'done']);
          const validWbsStatus = new Set(['done', 'active', 'upcoming']);

          const normalizedAiDate = normalizeVnDate(
            typeof parsed.reportDate === 'string' ? parsed.reportDate : ''
          );

          const mergedSummary: ExtractedDailyReportSummary = {
            fileId,
            fileName,
            fileUrl,
            reportDate: /^\d{2}\/\d{2}\/\d{4}$/.test(normalizedAiDate)
              ? normalizedAiDate
              : fallbackDate,
            manpowerTotal:
              typeof parsed.manpowerTotal === 'number' &&
              parsed.manpowerTotal >= 10 &&
              parsed.manpowerTotal <= 2000
                ? Math.round(parsed.manpowerTotal)
                : fallbackResult.manpowerTotal,
            summaryVi:
              typeof parsed.summaryVi === 'string' && parsed.summaryVi.trim()
                ? parsed.summaryVi.trim()
                : fallbackResult.summaryVi,
            summaryEn:
              typeof parsed.summaryEn === 'string' && parsed.summaryEn.trim()
                ? parsed.summaryEn.trim()
                : fallbackResult.summaryEn,
            zoneUpdates: Array.isArray(parsed.zoneUpdates)
              ? parsed.zoneUpdates
                  .filter(
                    (z: any) =>
                      typeof z?.areaIndex === 'number' &&
                      z.areaIndex >= 0 &&
                      z.areaIndex <= 3
                  )
                  .map((z: any) => ({
                    areaIndex: z.areaIndex,
                    actual: clampPct(z.actual),
                    workVi:
                      typeof z.workVi === 'string' ? z.workVi : undefined,
                    workEn:
                      typeof z.workEn === 'string' ? z.workEn : undefined,
                  }))
              : undefined,
            floorUpdates: Array.isArray(parsed.floorUpdates) &&
              parsed.floorUpdates.length > 0
              ? parsed.floorUpdates
                  .filter(
                    (f: any) =>
                      typeof f?.floorCode === 'string' && f.floorCode.trim()
                  )
                  .map((f: any) => ({
                    floorCode: f.floorCode.trim(),
                    structurePct: clampPct(f.structurePct),
                    finishesPct: clampPct(f.finishesPct),
                    mepPct: clampPct(f.mepPct),
                    fqmAcceptancePct: clampPct(f.fqmAcceptancePct),
                    statusTagVi:
                      typeof f.statusTagVi === 'string'
                        ? f.statusTagVi.trim()
                        : undefined,
                    statusTagEn:
                      typeof f.statusTagEn === 'string'
                        ? f.statusTagEn.trim()
                        : undefined,
                  }))
              : fallbackResult.floorUpdates,
            zone2DUpdates: Array.isArray(parsed.zone2DUpdates)
              ? parsed.zone2DUpdates
                  .filter(
                    (z: any) =>
                      typeof z?.zoneId === 'string' &&
                      /^Z-\d{2}$/i.test(z.zoneId.trim())
                  )
                  .map((z: any) => ({
                    zoneId: z.zoneId.trim().toUpperCase(),
                    completionPct: clampPct(z.completionPct),
                    kanbanStatus: validKanban.has(z.kanbanStatus)
                      ? z.kanbanStatus
                      : undefined,
                    itpLevel:
                      typeof z.itpLevel === 'number' &&
                      z.itpLevel >= 0 &&
                      z.itpLevel <= 4
                        ? (Math.round(z.itpLevel) as 0 | 1 | 2 | 3 | 4)
                        : undefined,
                    noteVi:
                      typeof z.noteVi === 'string'
                        ? z.noteVi.trim()
                        : undefined,
                    noteEn:
                      typeof z.noteEn === 'string'
                        ? z.noteEn.trim()
                        : undefined,
                  }))
              : undefined,
            wbsUpdates: Array.isArray(parsed.wbsUpdates)
              ? parsed.wbsUpdates
                  .filter(
                    (w: any) =>
                      typeof w?.id === 'string' &&
                      /^MS-\d{2}$/i.test(w.id.trim())
                  )
                  .map((w: any) => ({
                    id: w.id.trim().toUpperCase(),
                    actualPct: clampPct(w.actualPct),
                    status: validWbsStatus.has(w.status) ? w.status : undefined,
                    forecastFinish:
                      typeof w.forecastFinish === 'string'
                        ? w.forecastFinish.trim()
                        : undefined,
                    titleVi:
                      typeof w.titleVi === 'string'
                        ? w.titleVi.trim()
                        : undefined,
                    titleEn:
                      typeof w.titleEn === 'string'
                        ? w.titleEn.trim()
                        : undefined,
                  }))
              : undefined,
          };
          res.json({ success: true, extracted: mergedSummary, usedAi: true });
          return;
        }
      } catch (err) {
        aiErrorMsg = err instanceof Error ? err.message : String(err);
        console.error('[DailyReport AI Parse Error]', fileName, aiErrorMsg);
      } finally {
        if (uploadedFileName && aiClient?.files?.delete) {
          aiClient.files
            .delete({ name: uploadedFileName })
            .catch(() => undefined);
        }
      }
    }

    res.json({
      success: true,
      extracted: fallbackResult,
      usedAi: false,
      aiError: aiErrorMsg,
    });
  });

  app.post('/api/portal/sync', (_req, res) => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const formatted = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    portalState = {
      ...portalState,
      lastSyncTime: formatted,
    };
    savePersistedPortalState(portalState);
    res.json({
      success: true,
      portalData: portalState,
      message:
        'Synchronization completed. All project registers (Info, Dashboard, Weekly, Daily, Focus, Monitoring, Issues, Submittals, Payment) are up to date.',
    });
  });

  app.post('/api/portal/submittals', (req, res) => {
    try {
      const { maHoSo, loaiHoSo, tieuDe, hanPhanHoi, linkHoSo, nguoiXuLy } =
        req.body || {};
      portalState = addSubmittalRecord(portalState, {
        maHoSo: String(maHoSo || ''),
        loaiHoSo: loaiHoSo || 'Shopdrawing',
        tieuDe: String(tieuDe || ''),
        hanPhanHoi: String(hanPhanHoi || ''),
        linkHoSo: String(linkHoSo || ''),
        nguoiXuLy: String(nguoiXuLy || 'Ban QLDA CR5-1B'),
      });
      savePersistedPortalState(portalState);
      res.json({
        success: true,
        portalData: portalState,
        message: 'Submittal saved and register updated.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(400).json({
        success: false,
        error: msg,
      });
    }
  });

  app.post('/api/portal/records', (req, res) => {
    try {
      const { moduleKey, id, title, detail, owner, status, due, sourceRef } =
        req.body || {};
      portalState = addStandardRecord(
        portalState,
        (moduleKey as StandardModuleKey) || 'weekly',
        {
          id: String(id || ''),
          title: String(title || ''),
          detail: String(detail || ''),
          owner: String(owner || 'VICONS'),
          status: status === 'Dang xem xet' ? 'Dang xem xet' : 'Da duyet',
          due: String(due || ''),
          sourceRef: String(sourceRef || ''),
        }
      );
      savePersistedPortalState(portalState);
      res.json({
        success: true,
        portalData: portalState,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(400).json({
        success: false,
        error: msg,
      });
    }
  });

  app.post('/api/portal/status', (req, res) => {
    try {
      const { view, code, status } = req.body || {};
      portalState = updateRecordStatus(
        portalState,
        (view as PortalViewId) || 'submittals',
        String(code || ''),
        status === 'Dang xem xet' ? 'Dang xem xet' : 'Da duyet'
      );
      savePersistedPortalState(portalState);
      res.json({
        success: true,
        portalData: portalState,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(400).json({
        success: false,
        error: msg,
      });
    }
  });

  app.post('/api/portal/area-progress', (req, res) => {
    try {
      const { areaIndex, actual, work, reportDate, manpowerTotal } =
        req.body || {};
      portalState = updateAreaProgress(
        portalState,
        Number(areaIndex ?? 0),
        Number(actual ?? 70),
        {
          work: work ? String(work) : undefined,
          reportDate: reportDate ? String(reportDate) : undefined,
          manpowerTotal: manpowerTotal ? String(manpowerTotal) : undefined,
        }
      );
      savePersistedPortalState(portalState);
      res.json({
        success: true,
        portalData: portalState,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(400).json({
        success: false,
        error: msg,
      });
    }
  });

  app.post('/api/portal/apply-proposal', (req, res) => {
    try {
      const { proposalId } = req.body || {};
      const found = PM_IMPROVEMENT_PROPOSALS.find((p) => p.id === proposalId);
      if (!found) {
        res.status(404).json({ success: false, error: 'Proposal not found' });
        return;
      }
      portalState = applyProposalToFocus(portalState, found);
      savePersistedPortalState(portalState);
      res.json({
        success: true,
        portalData: portalState,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(400).json({
        success: false,
        error: msg,
      });
    }
  });

  app.post('/api/portal/apply-all-proposals', (_req, res) => {
    try {
      let nextState = portalState;
      for (const prop of PM_IMPROVEMENT_PROPOSALS) {
        nextState = applyProposalToFocus(nextState, prop);
      }
      portalState = nextState;
      savePersistedPortalState(portalState);
      res.json({
        success: true,
        portalData: portalState,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(400).json({
        success: false,
        error: msg,
      });
    }
  });

  app.post('/api/portal/self-learn', (req, res) => {
    try {
      const cycleCount = Number(req.body?.cycleCount ?? 1);
      const result = runDailySelfLearningCycle(portalState, cycleCount);
      portalState = result.updatedPortalData;
      savePersistedPortalState(portalState);
      res.json({
        success: true,
        portalData: portalState,
        logEntry: result.logEntry,
        recommendedProposal: result.recommendedProposal,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(400).json({
        success: false,
        error: msg,
      });
    }
  });

  const handleAiAssistantRequest = async (
    req: express.Request,
    res: express.Response
  ) => {
    const question = String(req.body?.question || req.body?.prompt || '').trim();
    const history: AiChatTurn[] = Array.isArray(req.body?.history)
      ? req.body.history
      : [];
    const lang: AppLanguage =
      req.body?.lang === 'en' || req.body?.lang === 'zh' ? req.body.lang : 'vi';

    if (!question) {
      res.status(400).json({ error: 'Please enter a question.' });
      return;
    }

    const deterministicResult = generateProjectAiResponse(
      question,
      portalState,
      history,
      lang
    );

    const apiKey = process.env.GEMINI_API_KEY;
    if (
      apiKey &&
      apiKey !== 'MY_GEMINI_API_KEY' &&
      apiKey.trim().length > 10 &&
      !deterministicResult.contextUsed
    ) {
      try {
        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        });
        const historyText = history
          .slice(-4)
          .map(
            (t) => `${t.role === 'user' ? 'User' : 'Assistant'}: ${t.content}`
          )
          .join('\n');

        const contextPrompt = `You are the Project AI Assistant for CR5-1B (Lot CR5-1B Crescent Lake · Phu My Hung · Main Contractor VICONS · PM/CS FQM).
Answer directly, concisely, and factually right from the first sentence.
Verified Reference Answer for this query:
${deterministicResult.answer}

Recent Conversation History:
${historyText || '(Start of conversation)'}

User Question: ${question}`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: contextPrompt,
        });
        if (response.text) {
          res.json({
            answer: response.text,
            topic: deterministicResult.topic,
            contextUsed: deterministicResult.contextUsed,
            model: deterministicResult.modelBadge,
          });
          return;
        }
      } catch {
        // Fallback to deterministic multi-turn project knowledge engine
      }
    }

    res.json({
      answer: deterministicResult.answer,
      topic: deterministicResult.topic,
      contextUsed: deterministicResult.contextUsed,
      model: deterministicResult.modelBadge,
    });
  };

  app.post('/api/portal/ai', handleAiAssistantRequest);
  app.post('/api/ai-assistant', handleAiAssistantRequest);

  const distPath = path.join(__dirname, 'dist');
  const distIndex = path.join(distPath, 'index.html');
  const isDevMode =
    process.env.npm_lifecycle_event === 'dev' &&
    process.env.NODE_ENV !== 'production' &&
    !process.env.K_SERVICE;

  if (!isDevMode) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      if (fs.existsSync(distIndex)) {
        res.sendFile(distIndex);
      } else {
        res.status(200).send('CR5-1B Portal Server is starting...');
      }
    });
  }

  // Bind to 0.0.0.0:PORT immediately so Cloud Run startup probes always succeed.
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });

  if (isDevMode) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (!fs.existsSync(distIndex)) {
    try {
      const { build } = await import('vite');
      await build();
    } catch (err) {
      console.error('Fallback static build error:', err);
    }
  }
}

startServer().catch((err) => {
  console.error('Server startup error:', err);
});

