export type RbacRoleId =
  | 'SUPER_ADMIN'
  | 'PMH_OWNER'
  | 'FQM_CONSULTANT'
  | 'VICONS_CONTRACTOR'
  | 'VIEWER';

export type RbacAssignedUnit =
  | 'ALL'
  | 'Phú Mỹ Hưng'
  | 'FQM'
  | 'VICONS'
  | 'Tư vấn Thiết kế';

export interface RbacPermissionSet {
  canAddRecord: boolean;
  canEditOwnUnit: boolean;
  canEditAllUnits: boolean;
  canApproveStatus: boolean;
  canUpdateProgress: boolean;
  canManageRbac: boolean;
}

export interface RbacMemberRecord {
  id: string;
  email: string;
  fullName: string;
  role: RbacRoleId;
  assignedUnit: RbacAssignedUnit;
  permissions: RbacPermissionSet;
  updatedAt: string;
}

export interface RbacCheckResult {
  allowed: boolean;
  reasonVi: string;
  reasonEn: string;
}

export const RBAC_ROLE_META: Record<
  RbacRoleId,
  {
    labelVi: string;
    labelEn: string;
    shortBadgeVi: string;
    defaultUnit: RbacAssignedUnit;
    descriptionVi: string;
    descriptionEn: string;
  }
> = {
  SUPER_ADMIN: {
    labelVi: 'Toàn quyền Quản trị (Tất cả như tôi)',
    labelEn: 'Full Co-Admin (All Permissions Like Owner)',
    shortBadgeVi: 'TOÀN QUYỀN (NHƯ TÔI)',
    defaultUnit: 'ALL',
    descriptionVi:
      'Toàn quyền thêm mới, chỉnh sửa, phê duyệt tất cả 11 phân hệ, tất cả đơn vị (PMH · FQM · VICONS) và quản lý phân quyền.',
    descriptionEn:
      'Full permission to add, edit, approve across all 11 modules, all organizations, and manage RBAC members.',
  },
  PMH_OWNER: {
    labelVi: 'Chủ đầu tư Phú Mỹ Hưng (PMH)',
    labelEn: 'Developer Phu My Hung (PMH)',
    shortBadgeVi: 'CĐT PHÚ MỸ HƯNG',
    defaultUnit: 'Phú Mỹ Hưng',
    descriptionVi:
      'Phê duyệt chính thức hồ sơ, quyết định VO/IPC, chỉnh sửa các hạng mục thuộc đơn vị phụ trách Phú Mỹ Hưng.',
    descriptionEn:
      'Final approval of records, VO/IPC decisions, and editing items assigned to Phu My Hung.',
  },
  FQM_CONSULTANT: {
    labelVi: 'Tư vấn QLDA & Giám sát (FQM)',
    labelEn: 'PM & Supervision Consultant (FQM)',
    shortBadgeVi: 'TVGS FQM',
    defaultUnit: 'FQM',
    descriptionVi:
      'Thẩm tra hồ sơ đệ trình CDE, ký nghiệm thu 3 bên ITP/MIR/WIR, chỉnh sửa hồ sơ thuộc đơn vị phụ trách FQM.',
    descriptionEn:
      'Review CDE submittals, sign 3-party ITP/MIR/WIR inspections, and edit records assigned to FQM.',
  },
  VICONS_CONTRACTOR: {
    labelVi: 'Nhà thầu chính (VICONS)',
    labelEn: 'Main Contractor (VICONS)',
    shortBadgeVi: 'NHÀ THẦU VICONS',
    defaultUnit: 'VICONS',
    descriptionVi:
      'Khởi tạo đệ trình CDE, cập nhật Nhật ký ngày, tiến độ Mặt cắt/Zone 2D/WBS và chỉnh sửa hồ sơ thuộc đơn vị VICONS.',
    descriptionEn:
      'Create CDE submittals, update Daily logs, 2D Zone/WBS progress, and edit records assigned to VICONS.',
  },
  VIEWER: {
    labelVi: 'Chỉ xem & Tra cứu (Tư vấn / Khách)',
    labelEn: 'Read-Only Viewer (Consultant / Guest)',
    shortBadgeVi: 'CHỈ XEM (READ-ONLY)',
    defaultUnit: 'Tư vấn Thiết kế',
    descriptionVi:
      'Xem báo cáo, mở tệp PDF Drive, xuất CSV/PDF và hỏi Trợ lý AI; không được phép chỉnh sửa dữ liệu.',
    descriptionEn:
      'View reports, open Drive PDFs, export CSV/PDF, and query AI Assistant; no write access.',
  },
};

export function getPermissionsForRole(role: RbacRoleId): RbacPermissionSet {
  switch (role) {
    case 'SUPER_ADMIN':
      return {
        canAddRecord: true,
        canEditOwnUnit: true,
        canEditAllUnits: true,
        canApproveStatus: true,
        canUpdateProgress: true,
        canManageRbac: true,
      };
    case 'PMH_OWNER':
      return {
        canAddRecord: true,
        canEditOwnUnit: true,
        canEditAllUnits: false,
        canApproveStatus: true,
        canUpdateProgress: false,
        canManageRbac: false,
      };
    case 'FQM_CONSULTANT':
      return {
        canAddRecord: true,
        canEditOwnUnit: true,
        canEditAllUnits: false,
        canApproveStatus: true,
        canUpdateProgress: true,
        canManageRbac: false,
      };
    case 'VICONS_CONTRACTOR':
      return {
        canAddRecord: true,
        canEditOwnUnit: true,
        canEditAllUnits: false,
        canApproveStatus: false,
        canUpdateProgress: true,
        canManageRbac: false,
      };
    case 'VIEWER':
    default:
      return {
        canAddRecord: false,
        canEditOwnUnit: false,
        canEditAllUnits: false,
        canApproveStatus: false,
        canUpdateProgress: false,
        canManageRbac: false,
      };
  }
}

export function buildInitialRbacMembers(): RbacMemberRecord[] {
  return [
    {
      id: 'RBAC-01',
      email: 'dungntcons@gmail.com',
      fullName: 'Chủ sở hữu & Quản trị Dự án CR5-1B (Tất cả như tôi)',
      role: 'SUPER_ADMIN',
      assignedUnit: 'ALL',
      permissions: getPermissionsForRole('SUPER_ADMIN'),
      updatedAt: '31/10/2026 08:00',
    },
    {
      id: 'RBAC-02',
      email: 'pmh.cr51b@phumyhung.vn',
      fullName: 'Ban Quản lý Dự án Phú Mỹ Hưng (CĐT PMH)',
      role: 'PMH_OWNER',
      assignedUnit: 'Phú Mỹ Hưng',
      permissions: getPermissionsForRole('PMH_OWNER'),
      updatedAt: '31/10/2026 08:00',
    },
    {
      id: 'RBAC-03',
      email: 'fqm.cr51b@fqm.com.vn',
      fullName: 'Đoàn Tư vấn QLDA & Giám sát FQM',
      role: 'FQM_CONSULTANT',
      assignedUnit: 'FQM',
      permissions: getPermissionsForRole('FQM_CONSULTANT'),
      updatedAt: '31/10/2026 08:00',
    },
    {
      id: 'RBAC-04',
      email: 'bch.cr51b@vicons.vn',
      fullName: 'Ban Chỉ huy Công trường Nhà thầu chính VICONS',
      role: 'VICONS_CONTRACTOR',
      assignedUnit: 'VICONS',
      permissions: getPermissionsForRole('VICONS_CONTRACTOR'),
      updatedAt: '31/10/2026 08:00',
    },
    {
      id: 'RBAC-05',
      email: 'design.cr51b@korn-architects.com',
      fullName: 'Tư vấn Thiết kế (SWA / TW-Asia / ASP)',
      role: 'VIEWER',
      assignedUnit: 'Tư vấn Thiết kế',
      permissions: getPermissionsForRole('VIEWER'),
      updatedAt: '31/10/2026 08:00',
    },
  ];
}

export function doesRecordBelongToUnit(
  recordOwner: string,
  assignedUnit: RbacAssignedUnit
): boolean {
  if (assignedUnit === 'ALL') return true;
  const norm = String(recordOwner || '').toLowerCase();
  if (!norm) return false;

  if (assignedUnit === 'Phú Mỹ Hưng') {
    return (
      norm.includes('phú mỹ hưng') ||
      norm.includes('phu my hung') ||
      norm.includes('pmh') ||
      norm.includes('chủ đầu tư') ||
      norm.includes('ban qlda')
    );
  }

  if (assignedUnit === 'FQM') {
    return (
      norm.includes('fqm') ||
      norm.includes('tvgs') ||
      norm.includes('tư vấn qlda') ||
      norm.includes('giám sát') ||
      norm.includes('ban qlda')
    );
  }

  if (assignedUnit === 'VICONS') {
    return (
      norm.includes('vicons') ||
      norm.includes('nhà thầu') ||
      norm.includes('mep') ||
      norm.includes('cscec') ||
      norm.includes('thịnh phát')
    );
  }

  if (assignedUnit === 'Tư vấn Thiết kế') {
    return (
      norm.includes('thiết kế') ||
      norm.includes('korn') ||
      norm.includes('nagecco') ||
      norm.includes('swa') ||
      norm.includes('tw-asia') ||
      norm.includes('asp')
    );
  }

  return false;
}

export function resolveActiveRbacMember(
  members: RbacMemberRecord[],
  selectedIdOrEmail?: string | null,
  loggedInGoogleEmail?: string | null
): RbacMemberRecord {
  const safeList =
    Array.isArray(members) && members.length > 0
      ? members
      : buildInitialRbacMembers();

  if (selectedIdOrEmail) {
    const target = selectedIdOrEmail.trim().toLowerCase();
    const matched = safeList.find(
      (m) => m.id.toLowerCase() === target || m.email.toLowerCase() === target
    );
    if (matched) return matched;
  }

  if (loggedInGoogleEmail) {
    const emailNorm = loggedInGoogleEmail.trim().toLowerCase();
    const byEmail = safeList.find((m) => m.email.toLowerCase() === emailNorm);
    if (byEmail) return byEmail;
  }

  return safeList[0];
}

export function canMemberEditRecord(
  member: RbacMemberRecord,
  recordOwner: string
): RbacCheckResult {
  if (member.role === 'SUPER_ADMIN' || member.permissions.canEditAllUnits) {
    return {
      allowed: true,
      reasonVi: `Toàn quyền chỉnh sửa (${member.email} · Tất cả đơn vị).`,
      reasonEn: `Full edit access (${member.email} · All units).`,
    };
  }

  if (member.role === 'VIEWER' || !member.permissions.canEditOwnUnit) {
    return {
      allowed: false,
      reasonVi: `Tài khoản ${member.email} (${RBAC_ROLE_META[member.role].shortBadgeVi}) đang ở chế độ Chỉ xem, không có quyền chỉnh sửa hồ sơ.`,
      reasonEn: `Account ${member.email} is in Read-Only mode and cannot modify records.`,
    };
  }

  const matchesUnit = doesRecordBelongToUnit(recordOwner, member.assignedUnit);
  if (!matchesUnit) {
    return {
      allowed: false,
      reasonVi: `Giới hạn theo đơn vị phụ trách: Tài khoản ${member.email} thuộc đơn vị "${member.assignedUnit}" nên chỉ được chỉnh sửa hồ sơ của "${member.assignedUnit}" (hồ sơ này thuộc "${recordOwner || 'Đơn vị khác'}").`,
      reasonEn: `Unit scope restriction: ${member.email} belongs to "${member.assignedUnit}" and cannot edit records owned by "${recordOwner || 'another unit'}".`,
    };
  }

  return {
    allowed: true,
    reasonVi: `Hợp lệ: Hồ sơ thuộc đơn vị phụ trách "${member.assignedUnit}".`,
    reasonEn: `Allowed: Record belongs to assigned unit "${member.assignedUnit}".`,
  };
}

export function canMemberUpdateProgress(
  member: RbacMemberRecord,
  targetOwner: string = 'VICONS'
): RbacCheckResult {
  if (member.role === 'SUPER_ADMIN' || member.permissions.canEditAllUnits) {
    return {
      allowed: true,
      reasonVi: 'Toàn quyền cập nhật tiến độ (Tất cả như tôi).',
      reasonEn: 'Full permission to update progress.',
    };
  }

  if (!member.permissions.canUpdateProgress) {
    return {
      allowed: false,
      reasonVi: `Vai trò "${RBAC_ROLE_META[member.role].shortBadgeVi}" (${member.email}) không có quyền cập nhật phần trăm tiến độ thi công của đơn vị "${targetOwner}".`,
      reasonEn: `Role "${RBAC_ROLE_META[member.role].shortBadgeVi}" cannot update construction progress for "${targetOwner}".`,
    };
  }

  if (!doesRecordBelongToUnit(targetOwner, member.assignedUnit)) {
    return {
      allowed: false,
      reasonVi: `Giới hạn đơn vị phụ trách: Chỉ đơn vị "${targetOwner}" hoặc Quản trị viên Toàn quyền mới được cập nhật hạng mục này (bạn đang thuộc "${member.assignedUnit}").`,
      reasonEn: `Unit restriction: Only "${targetOwner}" or Super Admin can update this item (your unit: "${member.assignedUnit}").`,
    };
  }

  return {
    allowed: true,
    reasonVi: 'Được phép cập nhật tiến độ đơn vị phụ trách.',
    reasonEn: 'Allowed to update unit progress.',
  };
}

export function upsertRbacMember(
  members: RbacMemberRecord[],
  payload: {
    email: string;
    fullName: string;
    role: RbacRoleId;
    assignedUnit?: RbacAssignedUnit;
  }
): RbacMemberRecord[] {
  const cleanEmail = String(payload.email || '')
    .trim()
    .toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Vui lòng nhập địa chỉ Email hợp lệ (ví dụ: ten@gmail.com).');
  }

  const cleanName =
    String(payload.fullName || '').trim() ||
    cleanEmail.split('@')[0].toUpperCase();

  const unit: RbacAssignedUnit =
    payload.role === 'SUPER_ADMIN'
      ? 'ALL'
      : payload.assignedUnit || RBAC_ROLE_META[payload.role].defaultUnit;

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const updatedAt = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}`;

  const existingIndex = members.findIndex(
    (m) => m.email.toLowerCase() === cleanEmail
  );

  const nextRecord: RbacMemberRecord = {
    id:
      existingIndex >= 0
        ? members[existingIndex].id
        : `RBAC-${pad(members.length + 1)}`,
    email: cleanEmail,
    fullName: cleanName,
    role: payload.role,
    assignedUnit: unit,
    permissions: getPermissionsForRole(payload.role),
    updatedAt,
  };

  if (existingIndex >= 0) {
    const copy = [...members];
    copy[existingIndex] = nextRecord;
    return copy;
  }

  return [nextRecord, ...members];
}

export function removeRbacMember(
  members: RbacMemberRecord[],
  idOrEmail: string
): RbacMemberRecord[] {
  const target = String(idOrEmail || '')
    .trim()
    .toLowerCase();
  // Always keep primary owner dungntcons@gmail.com safe from accidental deletion
  return members.filter(
    (m) =>
      m.email.toLowerCase() === 'dungntcons@gmail.com' ||
      (m.id.toLowerCase() !== target && m.email.toLowerCase() !== target)
  );
}
