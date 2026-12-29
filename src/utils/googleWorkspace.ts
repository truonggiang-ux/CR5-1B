import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  PortalData,
  CONFIG,
  buildGoogleSheetsWorkbookSpec,
  parseGoogleSheetsWorkbookData,
} from './cr5PortalData';
import {
  ScannedDriveFile,
  formatIsoToVnDate,
  extractDateFromFileNameOrModified,
  isNewerVnDate,
} from './cr5DriveSyncEngine';

export const SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/spreadsheets',
];

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));

// In-memory access token cache (never stored in localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{
  user: User;
  accessToken: string;
} | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to get access token from Firebase Auth');
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error) {
    console.error('Sign in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

export interface DriveFileMeta {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
  size?: string;
  shortcutDetails?: {
    targetId?: string;
    targetMimeType?: string;
  };
}

export interface DriveCrawlProgress {
  foldersScanned: number;
  filesFound: number;
  currentFolder: string;
}

export interface DriveCrawlResult {
  files: ScannedDriveFile[];
  totalFolders: number;
  spreadsheets: ScannedDriveFile[];
  newestDateVn: string;
}

const CR5_STANDARD_TABS = [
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
];

async function listFolderChildrenPaginated(
  folderId: string,
  token: string
): Promise<DriveFileMeta[]> {
  const all: DriveFileMeta[] = [];
  let pageToken = '';

  do {
    const query = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
    const fields = encodeURIComponent(
      'nextPageToken,files(id,name,mimeType,modifiedTime,webViewLink,size,shortcutDetails)'
    );
    const tokenPart = pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '';
    const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&pageSize=100&orderBy=folder,modifiedTime desc&supportsAllDrives=true&includeItemsFromAllDrives=true${tokenPart}`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Google Drive API (${res.status}): ${errBody}`);
    }
    const data = await res.json();
    if (Array.isArray(data.files)) {
      all.push(...data.files);
    }
    pageToken = typeof data.nextPageToken === 'string' ? data.nextPageToken : '';
  } while (pageToken && all.length < 1500);

  return all;
}

/**
 * Lists files and subfolders inside a single Google Drive folder (defaults to CR5-1B root folder 1RCbndjpCz5QJNj49CPZXPPFabik4Xb0C).
 */
export async function listCr51bDriveFolderFiles(
  folderId: string = CONFIG.PROJECT_DRIVE_FOLDER_ID
): Promise<DriveFileMeta[]> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('AUTH_REQUIRED');
  }
  return listFolderChildrenPaginated(folderId, token);
}

/**
 * Recursively crawls the CR5-1B Google Drive folder tree (BFS, max depth 6, max 150 folders).
 */
export async function crawlCr51bDriveHierarchy(
  rootFolderId: string = CONFIG.PROJECT_DRIVE_FOLDER_ID,
  onProgress?: (progress: DriveCrawlProgress) => void,
  extraSeedFolders?: Array<{ id: string; label: string }>
): Promise<DriveCrawlResult> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('AUTH_REQUIRED');
  }

  const visitedFolders = new Set<string>();
  const seenFileIds = new Set<string>();
  const collectedFiles: ScannedDriveFile[] = [];
  const spreadsheets: ScannedDriveFile[] = [];
  let newestDateVn = '';
  let foldersScanned = 0;

  const queue: Array<{ id: string; path: string; depth: number }> = [
    { id: rootFolderId.trim(), path: 'CR5-1B Drive', depth: 0 },
  ];

  if (Array.isArray(extraSeedFolders)) {
    for (const seed of extraSeedFolders) {
      const sid = seed.id.trim();
      if (sid && sid !== rootFolderId.trim()) {
        queue.push({ id: sid, path: seed.label, depth: 1 });
      }
    }
  }

  const MAX_FOLDERS = 150;
  const MAX_DEPTH = 6;
  const CONCURRENCY = 4;

  while (queue.length > 0 && foldersScanned < MAX_FOLDERS) {
    const batch: Array<{ id: string; path: string; depth: number }> = [];
    while (
      queue.length > 0 &&
      batch.length < CONCURRENCY &&
      foldersScanned + batch.length < MAX_FOLDERS
    ) {
      const next = queue.shift()!;
      if (!next.id || visitedFolders.has(next.id)) continue;
      visitedFolders.add(next.id);
      batch.push(next);
    }
    if (batch.length === 0) break;

    await Promise.all(
      batch.map(async (node) => {
        foldersScanned++;
        if (onProgress) {
          onProgress({
            foldersScanned,
            filesFound: collectedFiles.length,
            currentFolder: node.path,
          });
        }

        let children: DriveFileMeta[] = [];
        try {
          children = await listFolderChildrenPaginated(node.id, token);
        } catch (err) {
          // If the root folder itself fails, bubble error up; subfolder permission failures are skipped gracefully
          if (node.depth === 0) throw err;
          return;
        }

        for (const item of children) {
          const isFolder =
            item.mimeType === 'application/vnd.google-apps.folder';
          const isFolderShortcut =
            item.mimeType === 'application/vnd.google-apps.shortcut' &&
            item.shortcutDetails?.targetMimeType ===
              'application/vnd.google-apps.folder' &&
            Boolean(item.shortcutDetails?.targetId);

          if (isFolder || isFolderShortcut) {
            const targetId = isFolderShortcut
              ? item.shortcutDetails!.targetId!
              : item.id;
            if (node.depth < MAX_DEPTH && !visitedFolders.has(targetId)) {
              queue.push({
                id: targetId,
                path: `${node.path} / ${item.name}`,
                depth: node.depth + 1,
              });
            }
            continue;
          }

          if (seenFileIds.has(item.id)) continue;
          seenFileIds.add(item.id);

          const modifiedDateVn =
            formatIsoToVnDate(item.modifiedTime) || '31/10/2026';
          const scanned: ScannedDriveFile = {
            id: item.id,
            name: item.name,
            mimeType: item.mimeType,
            modifiedTime: item.modifiedTime,
            modifiedDateVn,
            webViewLink:
              item.webViewLink || `https://drive.google.com/file/d/${item.id}/view`,
            folderId: node.id,
            folderPath: node.path,
            sizeBytes: item.size ? Number(item.size) : undefined,
          };

          collectedFiles.push(scanned);
          if (item.mimeType === 'application/vnd.google-apps.spreadsheet') {
            spreadsheets.push(scanned);
          }

          const candidateDate = extractDateFromFileNameOrModified(
            item.name,
            item.modifiedTime
          );
          if (isNewerVnDate(candidateDate, newestDateVn)) {
            newestDateVn = candidateDate;
          }
        }

        if (onProgress) {
          onProgress({
            foldersScanned,
            filesFound: collectedFiles.length,
            currentFolder: node.path,
          });
        }
      })
    );
  }

  return {
    files: collectedFiles,
    totalFolders: visitedFolders.size,
    spreadsheets,
    newestDateVn: newestDateVn || '31/10/2026',
  };
}

export interface SpreadsheetInspectionResult {
  spreadsheetId: string;
  title: string;
  sheetNames: string[];
  matchedStandardTabs: string[];
}

export async function inspectSpreadsheetMetadata(
  spreadsheetId: string
): Promise<SpreadsheetInspectionResult> {
  const token = await getAccessToken();
  if (!token) throw new Error('AUTH_REQUIRED');

  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=spreadsheetId,properties.title,sheets.properties.title`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Sheets Metadata Error (${res.status}): ${errText}`);
  }
  const meta = await res.json();
  const sheetNames: string[] = Array.isArray(meta.sheets)
    ? meta.sheets
        .map((s: any) => String(s?.properties?.title || ''))
        .filter(Boolean)
    : [];
  const matchedStandardTabs = CR5_STANDARD_TABS.filter((t) =>
    sheetNames.includes(t)
  );
  return {
    spreadsheetId: meta.spreadsheetId || spreadsheetId,
    title: meta?.properties?.title || spreadsheetId,
    sheetNames,
    matchedStandardTabs,
  };
}

export async function tryPullMatchingMasterSheet(
  spreadsheets: ScannedDriveFile[],
  currentData: PortalData,
  explicitSpreadsheetId?: string
): Promise<{
  hydratedData: PortalData;
  spreadsheetId: string;
  title: string;
  matchedTabs: string[];
} | null> {
  const candidateIds: string[] = [];
  const pushUnique = (id?: string) => {
    const cleaned = (id || '').trim();
    if (cleaned && !candidateIds.includes(cleaned)) candidateIds.push(cleaned);
  };

  pushUnique(explicitSpreadsheetId);
  const prioritized = [...spreadsheets].sort((a, b) => {
    const score = (s: ScannedDriveFile) =>
      (/CR5-1B_CMD2\.0_Master_Database/i.test(s.name) ? 10 : 0) +
      (/master|cr5-1b|hoso/i.test(s.name) ? 3 : 0);
    return score(b) - score(a);
  });
  for (const s of prioritized.slice(0, 6)) {
    pushUnique(s.id);
  }
  pushUnique(CONFIG.SPREADSHEET_ID);

  for (const sid of candidateIds) {
    try {
      const meta = await inspectSpreadsheetMetadata(sid);
      if (meta.matchedStandardTabs.length > 0) {
        const hydratedData = await pullPortalDataFromGoogleSheet(sid, currentData);
        return {
          hydratedData,
          spreadsheetId: sid,
          title: meta.title,
          matchedTabs: meta.matchedStandardTabs,
        };
      }
    } catch {
      // Skip inaccessible or non-matching spreadsheets
    }
  }
  return null;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Fetches file content for parsing the newest Daily Report PDF / Google Doc / Sheet.
 */
export async function fetchDriveFileContentForParsing(
  file: ScannedDriveFile
): Promise<{
  mimeType: string;
  base64Data?: string;
  contentText?: string;
  errorReason?: string;
}> {
  const token = await getAccessToken();
  if (!token) throw new Error('AUTH_REQUIRED');

  // Skip oversized files (> 25 MB)
  if (file.sizeBytes && file.sizeBytes > 25 * 1024 * 1024) {
    return {
      mimeType: file.mimeType,
      errorReason: `Tệp vượt quá 25 MB (${Math.round(file.sizeBytes / (1024 * 1024))} MB).`,
    };
  }

  if (file.mimeType === 'application/vnd.google-apps.document') {
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
        file.id
      )}/export?mimeType=text/plain`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) {
      return {
        mimeType: 'text/plain',
        errorReason: `Google Doc export HTTP ${res.status}`,
      };
    }
    const text = await res.text();
    return { mimeType: 'text/plain', contentText: text.slice(0, 40000) };
  }

  if (file.mimeType === 'application/vnd.google-apps.spreadsheet') {
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
        file.id
      )}/export?mimeType=text/csv`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) {
      return {
        mimeType: 'text/csv',
        errorReason: `Google Sheet export HTTP ${res.status}`,
      };
    }
    const text = await res.text();
    return { mimeType: 'text/csv', contentText: text.slice(0, 40000) };
  }

  if (file.mimeType === 'application/vnd.google-apps.presentation') {
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
        file.id
      )}/export?mimeType=text/plain`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) {
      return {
        mimeType: 'text/plain',
        errorReason: `Google Slides export HTTP ${res.status}`,
      };
    }
    const text = await res.text();
    return { mimeType: 'text/plain', contentText: text.slice(0, 40000) };
  }

  const isPdf =
    file.mimeType === 'application/pdf' || /\.pdf$/i.test(file.name);
  const isOfficeDoc =
    file.mimeType.includes('spreadsheetml') ||
    file.mimeType.includes('wordprocessingml') ||
    /\.(xlsx|xlsm|docx)$/i.test(file.name);
  const isText =
    file.mimeType.startsWith('text/') ||
    /\.(txt|csv|md)$/i.test(file.name);

  if (isPdf || isOfficeDoc || isText) {
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
        file.id
      )}?alt=media&supportsAllDrives=true`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) {
      return {
        mimeType: file.mimeType,
        errorReason: `Drive download HTTP ${res.status}`,
      };
    }
    if (isText) {
      const text = await res.text();
      return { mimeType: 'text/plain', contentText: text.slice(0, 40000) };
    }
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 25 * 1024 * 1024) {
      return {
        mimeType: file.mimeType,
        errorReason: `Tệp vượt quá 25 MB.`,
      };
    }
    return {
      mimeType: isPdf ? 'application/pdf' : file.mimeType,
      base64Data: arrayBufferToBase64(buf),
    };
  }

  return {
    mimeType: file.mimeType,
    errorReason: `Định dạng chưa hỗ trợ đọc tự động (${file.mimeType}).`,
  };
}

export interface ProvisionedSheetResult {
  spreadsheetId: string;
  spreadsheetUrl: string;
  sheetTitle: string;
  folderId: string;
  tabCount: number;
  totalRowsWritten: number;
}

/**
 * Creates a new 10-tab Google Sheet inside the CR5-1B Drive folder (1RCbndjpCz5QJNj49CPZXPPFabik4Xb0C)
 * OR updates an existing spreadsheet with all 10 tabs and populates all CR5-1B project data.
 */
export async function createOrSyncCr51bGoogleSheet(
  portalData: PortalData,
  options?: {
    existingSpreadsheetId?: string;
    targetFolderId?: string;
    sheetTitle?: string;
  }
): Promise<ProvisionedSheetResult> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('AUTH_REQUIRED');
  }

  const specs = buildGoogleSheetsWorkbookSpec(portalData);
  const folderId = options?.targetFolderId || CONFIG.PROJECT_DRIVE_FOLDER_ID;
  const sheetTitle =
    options?.sheetTitle || 'CR5-1B_CMD2.0_Master_Database';

  let spreadsheetId = options?.existingSpreadsheetId?.trim() || '';
  let spreadsheetUrl = '';
  const sheetIdMap: Record<string, number> = {};

  if (!spreadsheetId) {
    // 1. Create a brand new Google Sheet with all 10 tabs
    const createRes = await fetch(
      'https://sheets.googleapis.com/v4/spreadsheets',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          properties: {
            title: sheetTitle,
            locale: 'vi_VN',
            timeZone: CONFIG.TIMEZONE,
          },
          sheets: specs.map((spec, idx) => ({
            properties: {
              title: spec.sheetName,
              index: idx,
              gridProperties: {
                rowCount: Math.max(spec.rows.length + 25, 100),
                columnCount: Math.max(spec.headers.length + 2, 15),
                frozenRowCount: 1,
              },
            },
          })),
        }),
      }
    );

    if (!createRes.ok) {
      const errText = await createRes.text();
      throw new Error(`Sheets Create Error (${createRes.status}): ${errText}`);
    }

    const created = await createRes.json();
    spreadsheetId = created.spreadsheetId;
    spreadsheetUrl =
      created.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;

    if (Array.isArray(created.sheets)) {
      created.sheets.forEach((sh: any) => {
        if (sh?.properties?.title && typeof sh?.properties?.sheetId === 'number') {
          sheetIdMap[sh.properties.title] = sh.properties.sheetId;
        }
      });
    }

    // 2. Move/add the newly created Google Sheet into Drive folder 1RCbndjpCz5QJNj49CPZXPPFabik4Xb0C
    try {
      await fetch(
        `https://www.googleapis.com/drive/v3/files/${spreadsheetId}?addParents=${encodeURIComponent(
          folderId
        )}&supportsAllDrives=true&fields=id,parents`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({}),
        }
      );
    } catch {
      // If user only has Viewer access on the target folder, the spreadsheet remains in their My Drive and still works
    }
  } else {
    // Inspect existing spreadsheet metadata and add any missing tabs
    spreadsheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
    const metaRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=spreadsheetId,spreadsheetUrl,sheets.properties`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!metaRes.ok) {
      const errText = await metaRes.text();
      throw new Error(`Sheets Metadata Error (${metaRes.status}): ${errText}`);
    }
    const meta = await metaRes.json();
    const existingNames = new Set<string>();
    if (Array.isArray(meta.sheets)) {
      meta.sheets.forEach((sh: any) => {
        const t = sh?.properties?.title;
        if (t) {
          existingNames.add(t);
          sheetIdMap[t] = sh.properties.sheetId;
        }
      });
    }

    const addSheetRequests = specs
      .filter((spec) => !existingNames.has(spec.sheetName))
      .map((spec) => ({
        addSheet: {
          properties: {
            title: spec.sheetName,
            gridProperties: {
              rowCount: Math.max(spec.rows.length + 25, 100),
              columnCount: Math.max(spec.headers.length + 2, 15),
              frozenRowCount: 1,
            },
          },
        },
      }));

    if (addSheetRequests.length > 0) {
      const addRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ requests: addSheetRequests }),
        }
      );
      if (addRes.ok) {
        const addData = await addRes.json();
        if (Array.isArray(addData.replies)) {
          addData.replies.forEach((rep: any) => {
            const props = rep?.addSheet?.properties;
            if (props?.title && typeof props?.sheetId === 'number') {
              sheetIdMap[props.title] = props.sheetId;
            }
          });
        }
      }
    }
  }

  // 3. Batch-write all 10 tabs (headers + rows)
  let totalRowsWritten = 0;
  const valueData = specs.map((spec) => {
    const values = [spec.headers, ...spec.rows];
    totalRowsWritten += spec.rows.length;
    return {
      range: `'${spec.sheetName}'!A1`,
      majorDimension: 'ROWS',
      values,
    };
  });

  const valRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: valueData,
      }),
    }
  );

  if (!valRes.ok) {
    const errText = await valRes.text();
    throw new Error(`Sheets Write Error (${valRes.status}): ${errText}`);
  }

  // 4. Format headers (Navy #10253e background, Gold/White bold text)
  const formatRequests = Object.values(sheetIdMap).map((sheetId) => ({
    repeatCell: {
      range: {
        sheetId,
        startRowIndex: 0,
        endRowIndex: 1,
      },
      cell: {
        userEnteredFormat: {
          backgroundColor: { red: 0.063, green: 0.145, blue: 0.243 },
          textFormat: {
            foregroundColor: { red: 0.91, green: 0.725, blue: 0.0 },
            bold: true,
            fontSize: 10,
          },
        },
      },
      fields: 'userEnteredFormat(backgroundColor,textFormat)',
    },
  }));

  if (formatRequests.length > 0) {
    try {
      await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ requests: formatRequests }),
        }
      );
    } catch {
      // Styling is optional enhancement
    }
  }

  return {
    spreadsheetId,
    spreadsheetUrl,
    sheetTitle,
    folderId,
    tabCount: specs.length,
    totalRowsWritten,
  };
}

/**
 * Reads all available tabs from a Google Sheet on Drive CR5-1B and hydrates PortalData.
 */
export async function pullPortalDataFromGoogleSheet(
  spreadsheetId: string,
  currentData: PortalData
): Promise<PortalData> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('AUTH_REQUIRED');
  }

  const metaRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!metaRes.ok) {
    const errText = await metaRes.text();
    throw new Error(`Sheets Read Error (${metaRes.status}): ${errText}`);
  }
  const meta = await metaRes.json();
  const availableTabs: string[] = Array.isArray(meta.sheets)
    ? meta.sheets.map((s: any) => String(s?.properties?.title || '')).filter(Boolean)
    : [];

  const targetTabs = [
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
  ].filter((t) => availableTabs.includes(t));

  if (targetTabs.length === 0) {
    throw new Error(
      'Google Sheet chưa có các tab chuẩn của CR5-1B (MC_Info, HoSo, MC_Weekly...). Hãy nhấn "Khởi tạo & Đồng bộ 10 Tab" trước.'
    );
  }

  const rangesQuery = targetTabs
    .map((t) => `ranges=${encodeURIComponent(`'${t}'!A1:N1000`)}`)
    .join('&');

  const batchRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${rangesQuery}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!batchRes.ok) {
    const errText = await batchRes.text();
    throw new Error(`Sheets BatchGet Error (${batchRes.status}): ${errText}`);
  }
  const batchData = await batchRes.json();
  const sheetValuesByTab: Partial<Record<string, string[][]>> = {};

  if (Array.isArray(batchData.valueRanges)) {
    batchData.valueRanges.forEach((vr: any, idx: number) => {
      const tabName = targetTabs[idx];
      if (tabName && Array.isArray(vr?.values)) {
        sheetValuesByTab[tabName] = vr.values;
      }
    });
  }

  return parseGoogleSheetsWorkbookData(sheetValuesByTab, currentData);
}
