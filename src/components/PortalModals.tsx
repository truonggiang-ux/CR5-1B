import React, { useState, useEffect, useMemo } from 'react';
import { X, Send, Sparkles, Lock, ShieldCheck, ExternalLink } from 'lucide-react';
import {
  PortalData,
  PortalViewId,
  StandardModuleKey,
  UnifiedRow,
  CONFIG,
  extractDriveId,
  searchAllPortalRecords,
} from '../utils/cr5PortalData';

interface NewSubmittalModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'en' | 'vi';
  onSubmitSubmittal: (payload: {
    maHoSo: string;
    loaiHoSo: 'Shopdrawing' | 'Vat lieu' | 'Bien phap thi cong';
    tieuDe: string;
    hanPhanHoi: string;
    linkHoSo: string;
  }) => Promise<void>;
}

export const NewSubmittalModal: React.FC<NewSubmittalModalProps> = ({
  isOpen,
  onClose,
  lang,
  onSubmitSubmittal,
}) => {
  const [code, setCode] = useState('');
  const [docType, setDocType] = useState<
    'Shopdrawing' | 'Vat lieu' | 'Bien phap thi cong'
  >('Shopdrawing');
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!code.trim() || !title.trim()) {
      setErrorMsg(
        lang === 'en'
          ? 'Please enter both Document code and Document title.'
          : 'Vui lòng nhập đầy đủ Mã hồ sơ và Tiêu đề hồ sơ.'
      );
      return;
    }

    setIsSaving(true);
    try {
      await onSubmitSubmittal({
        maHoSo: code.trim(),
        loaiHoSo: docType,
        tieuDe: title.trim(),
        hanPhanHoi: due,
        linkHoSo: fileUrl.trim(),
      });
      setCode('');
      setTitle('');
      setDue('');
      setFileUrl('');
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save submittal.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modalHeading"
      className="fixed inset-0 z-50 bg-[#10253e]/60 flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl p-6 w-full max-w-[520px] text-[#14263d] shadow-xl">
        <div className="flex items-center justify-between gap-4">
          <h3 id="modalHeading" className="text-base font-bold text-[#14263d]">
            {lang === 'en'
              ? 'New technical submittal'
              : 'Thêm Hồ sơ Đệ trình Kỹ thuật Mới'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="px-3 py-1.5 text-xs font-semibold border border-[#cbd6e3] rounded-lg hover:bg-[#f4f7fb] cursor-pointer"
          >
            {lang === 'en' ? 'Close' : 'Đóng'}
          </button>
        </div>
        <p className="text-xs text-[#607086] mt-1">
          Main construction package · VICONS
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label
              htmlFor="submittal-code"
              className="block text-xs font-semibold mb-1"
            >
              {lang === 'en' ? 'Document code *' : 'Mã hồ sơ đệ trình *'}
            </label>
            <input
              id="submittal-code"
              type="text"
              required
              maxLength={100}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="CR5-1B-SD-40"
              className="w-full px-3 py-2 text-xs border border-[#cbd6e3] rounded-lg"
            />
          </div>

          <div>
            <label
              htmlFor="submittal-type"
              className="block text-xs font-semibold mb-1"
            >
              {lang === 'en' ? 'Document category *' : 'Phân loại hồ sơ *'}
            </label>
            <select
              id="submittal-type"
              value={docType}
              onChange={(e) =>
                setDocType(
                  e.target.value as
                    | 'Shopdrawing'
                    | 'Vat lieu'
                    | 'Bien phap thi cong'
                )
              }
              className="w-full px-3 py-2 text-xs border border-[#cbd6e3] rounded-lg bg-white"
            >
              <option value="Shopdrawing">
                {lang === 'en'
                  ? 'Shop drawings'
                  : 'Bản vẽ thi công (Shopdrawing)'}
              </option>
              <option value="Vat lieu">
                {lang === 'en' ? 'Materials' : 'Đệ trình Vật tư (MAS)'}
              </option>
              <option value="Bien phap thi cong">
                {lang === 'en'
                  ? 'Methods / procedures'
                  : 'Biện pháp thi công (MS / DS)'}
              </option>
            </select>
          </div>

          <div>
            <label
              htmlFor="submittal-title"
              className="block text-xs font-semibold mb-1"
            >
              {lang === 'en' ? 'Document title *' : 'Tiêu đề hồ sơ *'}
            </label>
            <input
              id="submittal-title"
              type="text"
              required
              maxLength={500}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'Enter the document title'
                  : 'Nhập tiêu đề bản vẽ / vật tư / biện pháp thi công'
              }
              className="w-full px-3 py-2 text-xs border border-[#cbd6e3] rounded-lg"
            />
          </div>

          <div>
            <label
              htmlFor="submittal-due"
              className="block text-xs font-semibold mb-1"
            >
              {lang === 'en' ? 'Response due date' : 'Hạn phản hồi dự kiến'}
            </label>
            <input
              id="submittal-due"
              type="date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-[#cbd6e3] rounded-lg"
            />
          </div>

          <div>
            <label
              htmlFor="submittal-url"
              className="block text-xs font-semibold mb-1"
            >
              {lang === 'en'
                ? 'Google Drive document URL'
                : 'Liên kết tệp trên Google Drive'}
            </label>
            <input
              id="submittal-url"
              type="url"
              value={fileUrl}
              onChange={(e) => setFileUrl(e.target.value)}
              placeholder="https://drive.google.com/..."
              className="w-full px-3 py-2 text-xs border border-[#cbd6e3] rounded-lg"
            />
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs font-medium text-[#a32b22]">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold border border-[#cbd6e3] rounded-lg bg-white hover:bg-[#f4f7fb] cursor-pointer"
            >
              {lang === 'en' ? 'Cancel' : 'Hủy'}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 text-xs font-bold bg-[#e8b900] hover:bg-[#d4a900] text-[#10253e] rounded-lg cursor-pointer disabled:opacity-50"
            >
              {isSaving
                ? lang === 'en'
                  ? 'Saving…'
                  : 'Đang lưu…'
                : lang === 'en'
                ? 'Save submittal'
                : 'Lưu hồ sơ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface UniversalRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'en' | 'vi';
  defaultModule: StandardModuleKey;
  onSaveStandardRecord: (
    moduleKey: StandardModuleKey,
    payload: {
      id: string;
      title: string;
      detail: string;
      owner: string;
      status: 'Da duyet' | 'Dang xem xet';
      due: string;
      sourceRef: string;
    }
  ) => void;
}

export const UniversalRecordModal: React.FC<UniversalRecordModalProps> = ({
  isOpen,
  onClose,
  lang,
  defaultModule,
  onSaveStandardRecord,
}) => {
  const [moduleKey, setModuleKey] = useState<StandardModuleKey>(defaultModule);
  const [recordId, setRecordId] = useState('');
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [owner, setOwner] = useState('VICONS');
  const [status, setStatus] = useState<'Da duyet' | 'Dang xem xet'>('Da duyet');
  const [due, setDue] = useState('');
  const [sourceRef, setSourceRef] = useState('');

  useEffect(() => {
    setModuleKey(defaultModule);
  }, [defaultModule]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recordId.trim() || !title.trim()) return;
    onSaveStandardRecord(moduleKey, {
      id: recordId.trim(),
      title: title.trim(),
      detail: detail.trim(),
      owner: owner.trim() || 'VICONS',
      status,
      due,
      sourceRef: sourceRef.trim(),
    });
    setRecordId('');
    setTitle('');
    setDetail('');
    setDue('');
    setSourceRef('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="universalModalTitle"
      className="fixed inset-0 z-50 bg-[#10253e]/60 flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl p-6 w-full max-w-[540px] text-[#14263d] shadow-xl">
        <div className="flex items-center justify-between gap-4">
          <h3
            id="universalModalTitle"
            className="text-base font-bold text-[#14263d]"
          >
            {lang === 'en'
              ? 'Add Record to CR5-1B Register'
              : 'Thêm Bản ghi mới vào Sổ dữ liệu CR5-1B'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-semibold border border-[#cbd6e3] rounded-lg hover:bg-[#f4f7fb] cursor-pointer"
          >
            {lang === 'en' ? 'Close' : 'Đóng'}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">
                {lang === 'en' ? 'Target Module (Sheet Tab)' : 'Phân hệ (Tab Google Sheet)'}
              </label>
              <select
                value={moduleKey}
                onChange={(e) => setModuleKey(e.target.value as StandardModuleKey)}
                className="w-full px-3 py-2 text-xs border border-[#cbd6e3] rounded-lg bg-white"
              >
                <option value="weekly">MC_Weekly (Báo cáo tuần / MOM)</option>
                <option value="daily">MC_Daily (Báo cáo ngày)</option>
                <option value="focus">MC_Focus (Hạng mục trọng tâm)</option>
                <option value="monitoring">MC_Monitoring (Quan trắc)</option>
                <option value="issues">MC_Issues (RFI / VO / QA-QC)</option>
                <option value="payment">MC_Payment (Hợp đồng & Thanh toán)</option>
                <option value="info">MC_Info (Thông tin chung)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                {lang === 'en' ? 'Record Code *' : 'Mã hồ sơ / Bản ghi *'}
              </label>
              <input
                type="text"
                required
                value={recordId}
                onChange={(e) => setRecordId(e.target.value)}
                placeholder="CR5-1B-RFI-35"
                className="w-full px-3 py-2 text-xs border border-[#cbd6e3] rounded-lg font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              {lang === 'en' ? 'Title *' : 'Tiêu đề hồ sơ *'}
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'Enter record title'
                  : 'Nhập tiêu đề báo cáo / biên bản / hồ sơ'
              }
              className="w-full px-3 py-2 text-xs border border-[#cbd6e3] rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              {lang === 'en' ? 'Details / Notes' : 'Nội dung chi tiết'}
            </label>
            <input
              type="text"
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'Technical summary or scope description'
                  : 'Tóm tắt nội dung kỹ thuật hoặc phạm vi công việc'
              }
              className="w-full px-3 py-2 text-xs border border-[#cbd6e3] rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">
                {lang === 'en' ? 'Organization' : 'Đơn vị phụ trách'}
              </label>
              <input
                type="text"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#cbd6e3] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                {lang === 'en' ? 'Status' : 'Trạng thái'}
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as 'Da duyet' | 'Dang xem xet')
                }
                className="w-full px-3 py-2 text-xs border border-[#cbd6e3] rounded-lg bg-white"
              >
                <option value="Da duyet">
                  {lang === 'en' ? 'Approved / closed' : 'Đã phê duyệt'}
                </option>
                <option value="Dang xem xet">
                  {lang === 'en' ? 'Under review' : 'Đang xem xét'}
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                {lang === 'en' ? 'Record Date' : 'Ngày ghi nhận'}
              </label>
              <input
                type="date"
                value={due}
                onChange={(e) => setDue(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#cbd6e3] rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              {lang === 'en'
                ? 'Google Drive File Link'
                : 'Liên kết tệp gốc trên Google Drive CR5-1B'}
            </label>
            <input
              type="url"
              value={sourceRef}
              onChange={(e) => setSourceRef(e.target.value)}
              placeholder="https://drive.google.com/file/d/..."
              className="w-full px-3 py-2 text-xs border border-[#cbd6e3] rounded-lg"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold border border-[#cbd6e3] rounded-lg bg-white hover:bg-[#f4f7fb] cursor-pointer"
            >
              {lang === 'en' ? 'Cancel' : 'Hủy'}
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold bg-[#e8b900] hover:bg-[#d8ac00] text-[#10253e] rounded-lg cursor-pointer"
            >
              {lang === 'en' ? 'Save Record' : 'Lưu vào Sổ dữ liệu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface DocumentPreviewModalProps {
  row: UnifiedRow | null;
  view: PortalViewId;
  lang: 'en' | 'vi';
  onClose: () => void;
  onToggleStatus: (
    view: PortalViewId,
    code: string,
    nextStatus: 'Da duyet' | 'Dang xem xet'
  ) => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  row,
  view,
  lang,
  onClose,
  onToggleStatus,
}) => {
  if (!row) return null;

  const driveFileId = extractDriveId(row.url);
  const previewUrl = driveFileId
    ? `https://drive.google.com/file/d/${driveFileId}/preview`
    : '';
  const isApproved = row.status === 'approved';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="docPreviewHeading"
      className="fixed inset-0 z-50 bg-[#10253e]/65 flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[88vh] flex flex-col border border-[#dce4ee] shadow-xl overflow-hidden">
        <div className="px-6 py-4 bg-[#10253e] text-white flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#e8b900]">
              {row.code} · {lang === 'en' ? row.type : row.typeVi}
            </span>
            <h3
              id="docPreviewHeading"
              className="text-sm sm:text-base font-bold truncate mt-0.5"
            >
              {lang === 'en' ? row.title : row.titleVi}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                onToggleStatus(
                  view,
                  row.code,
                  isApproved ? 'Dang xem xet' : 'Da duyet'
                )
              }
              className="px-3 py-1.5 text-xs font-bold rounded-lg bg-[#e8b900] text-[#10253e] hover:bg-[#f2c400] cursor-pointer"
            >
              {isApproved
                ? lang === 'en'
                  ? 'Switch to Under Review'
                  : 'Chuyển sang Đang xem xét'
                : lang === 'en'
                ? '✓ Mark as Approved'
                : '✓ Xác nhận Đã phê duyệt'}
            </button>
            {row.url && (
              <a
                href={row.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white/15 hover:bg-white/25 text-white inline-flex items-center gap-1"
              >
                <span>{lang === 'en' ? 'Open in Drive' : 'Mở trên Drive'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              {lang === 'en' ? 'Close' : 'Đóng'}
            </button>
          </div>
        </div>

        <div className="p-4 bg-[#f8fafc] border-b border-[#dce4ee] text-xs text-[#14263d] grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase text-[#607086] block">
              {lang === 'en' ? 'Organization' : 'Đơn vị phụ trách'}
            </span>
            <strong>{lang === 'en' ? row.owner : row.ownerVi}</strong>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-[#607086] block">
              {lang === 'en' ? row.dateLabel : row.dateLabelVi}
            </span>
            <strong className="font-mono">{row.date || '—'}</strong>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-[#607086] block">
              {lang === 'en' ? 'Status' : 'Trạng thái hồ sơ'}
            </span>
            <strong
              className={
                isApproved ? 'text-[#155736]' : 'text-[#7a5200]'
              }
            >
              {isApproved
                ? lang === 'en'
                  ? 'Approved / closed'
                  : 'Đã phê duyệt'
                : lang === 'en'
                ? 'Under review'
                : 'Đang xem xét'}
            </strong>
          </div>
        </div>

        <div className="flex-1 bg-[#0f172a] min-h-[380px] flex flex-col">
          {previewUrl ? (
            <iframe
              title={`Preview ${row.code}`}
              src={previewUrl}
              className="w-full flex-1 min-h-[380px] border-0"
              allow="autoplay"
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-white/80 text-xs space-y-3">
              <p>
                {lang === 'en'
                  ? row.detail
                  : row.detailVi}
              </p>
              {row.url && (
                <a
                  href={row.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-lg bg-[#e8b900] text-[#10253e] font-bold"
                >
                  {lang === 'en'
                    ? 'Open Folder / Source Document on Google Drive ↗'
                    : 'Mở Thư mục / Tệp gốc trên Google Drive ↗'}
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface ProjectPinGateModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'en' | 'vi';
  isVerified: boolean;
  onVerifySuccess: () => void;
  onLockPortal: () => void;
}

export const ProjectPinGateModal: React.FC<ProjectPinGateModalProps> = ({
  isOpen,
  onClose,
  lang,
  isVerified,
  onVerifySuccess,
  onLockPortal,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState(false);

  if (!isOpen) return null;

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === CONFIG.PROJECT_PIN) {
      setError(false);
      setPinInput('');
      onVerifySuccess();
      onClose();
    } else {
      setError(true);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pinModalTitle"
      className="fixed inset-0 z-50 bg-[#10253e]/75 flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl p-6 w-full max-w-[420px] text-[#14263d] shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isVerified ? (
              <ShieldCheck className="w-5 h-5 text-[#216541]" />
            ) : (
              <Lock className="w-5 h-5 text-[#c58c00]" />
            )}
            <h3 id="pinModalTitle" className="text-base font-bold">
              {lang === 'en'
                ? 'CR5-1B / H8 Security PIN Gate'
                : 'Cổng Bảo mật Quản trị Dự án CR5-1B (H8 Edition)'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#607086] hover:text-[#14263d] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#607086] leading-relaxed">
          {lang === 'en'
            ? 'Enter the project access password (456321) to unlock full administrative controls & Google Drive / Sheets provisioning.'
            : 'Nhập mật khẩu quản trị dự án (456321 — đồng bộ từ Dự án H8) để mở khóa quyền chỉnh sửa Sổ dữ liệu & khởi tạo Google Sheet trên Drive CR5-1B.'}
        </p>

        <form onSubmit={handleVerify} className="space-y-3">
          <div>
            <label
              htmlFor="project-pin-input"
              className="block text-xs font-semibold mb-1"
            >
              {lang === 'en' ? 'Project Password / PIN' : 'Mật khẩu dự án'}
            </label>
            <input
              id="project-pin-input"
              type="password"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setError(false);
              }}
              placeholder="456321"
              className="w-full px-3.5 py-2.5 text-sm font-mono tracking-widest text-center border border-[#cbd6e3] rounded-lg"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-[#a32b22] text-center">
              {lang === 'en'
                ? 'Incorrect PIN. Use 456321.'
                : 'Mật khẩu không đúng. Vui lòng nhập 456321.'}
            </p>
          )}

          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setPinInput(CONFIG.PROJECT_PIN);
                setError(false);
              }}
              className="px-3 py-2 text-xs font-mono font-semibold border border-[#cbd6e3] rounded-lg bg-[#f8fafc] hover:bg-[#eef3f9] cursor-pointer"
            >
              {lang === 'en' ? 'Auto-fill 456321' : 'Điền nhanh 456321'}
            </button>

            <div className="flex items-center gap-2">
              {isVerified && (
                <button
                  type="button"
                  onClick={() => {
                    onLockPortal();
                    onClose();
                  }}
                  className="px-3 py-2 text-xs font-semibold border border-[#cbd6e3] rounded-lg hover:bg-[#f4f7fb] cursor-pointer"
                >
                  {lang === 'en' ? 'Lock' : 'Khóa lại'}
                </button>
              )}
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold bg-[#e8b900] hover:bg-[#d8ac00] text-[#10253e] rounded-lg cursor-pointer"
              >
                {lang === 'en' ? 'Verify PIN' : 'Xác thực 456321'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'en' | 'vi';
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  onClose,
  lang,
}) => {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<string>(
    'Xin chào! Tôi là Trợ lý AI của Dự án CR5-1B (CMD 2.0 · Nhà thầu chính VICONS). Bạn có thể hỏi tôi về khối lượng thi công các tầng (8F–9F, 5F, GF), giá trị hợp đồng, các mốc bàn giao, cấu trúc Google Sheet 10 Tab trên Drive CR5-1B, hoặc thống kê 230 hồ sơ đệ trình kỹ thuật.'
  );
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const askQuestion = async (qText: string) => {
    const trimmed = qText.trim();
    if (!trimmed) return;
    setQuestion(trimmed);
    setIsLoading(true);
    try {
      const res = await fetch('/api/portal/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed }),
      });
      const data = await res.json();
      setAnswer(data.answer || 'Đã tra cứu sổ dữ liệu CR5-1B.');
    } catch {
      setAnswer('Không thể kết nối máy chủ tra cứu.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="aiModalHeading"
      className="fixed inset-0 z-50 bg-[#10253e]/60 flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl p-6 w-full max-w-[580px] text-[#14263d] shadow-xl space-y-4">
        <div className="flex items-center justify-between gap-4 border-b border-[#e8edf4] pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#c58c00]" />
            <h3 id="aiModalHeading" className="text-base font-bold text-[#14263d]">
              {lang === 'en'
                ? 'CR5-1B Project AI Assistant'
                : 'Trợ lý Dữ liệu Dự án CR5-1B (VICONS)'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Assistant"
            className="p-1.5 text-[#607086] hover:text-[#14263d] rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            'Khối lượng thi công tầng 8F-9F và 5F',
            'Giá trị hợp đồng VICONS & các mốc hoàn thành',
            'Thống kê 230 hồ sơ Submittal (SD, MAS, MS)',
            'Cấu trúc 10 Tab Google Sheet trên Drive CR5-1B',
            '06 Đề xuất cải tiến Quản lý Dự án CR5-1B',
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => askQuestion(preset)}
              className="px-3 py-1.5 text-xs font-medium bg-[#f3f6fa] hover:bg-[#e6ebf2] text-[#10253e] rounded-lg transition-colors cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>

        <div className="p-4 rounded-xl bg-[#10253e] text-[#e8f0fa] text-xs leading-relaxed whitespace-pre-wrap max-h-64 overflow-y-auto font-mono">
          {isLoading ? 'Đang truy vấn dữ liệu CR5-1B CDE...' : answer}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion(question);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={
              lang === 'en'
                ? 'Ask about progress, contract, submittals, or Google Sheet...'
                : 'Nhập câu hỏi về tiến độ, hợp đồng, hồ sơ trình duyệt CR5-1B...'
            }
            className="flex-1 px-3.5 py-2.5 text-xs border border-[#cbd6e3] rounded-lg"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="px-4 py-2.5 text-xs font-bold bg-[#e8b900] hover:bg-[#d4a900] text-[#10253e] rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'Ask' : 'Hỏi ngay'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: PortalData;
  lang: 'en' | 'vi';
  onSelectResult: (view: PortalViewId, row: UnifiedRow) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  data,
  lang,
  onSelectResult,
}) => {
  const [query, setQuery] = useState('');

  const results = useMemo(
    () => searchAllPortalRecords(data, query),
    [data, query]
  );

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="globalSearchHeading"
      className="fixed inset-0 z-50 bg-[#10253e]/65 flex items-start justify-center pt-16 p-4"
    >
      <div className="bg-white rounded-2xl w-full max-w-2xl border border-[#dce4ee] shadow-xl overflow-hidden text-[#14263d]">
        <div className="p-4 border-b border-[#e8edf4] flex items-center justify-between gap-3">
          <div className="flex-1">
            <label
              id="globalSearchHeading"
              htmlFor="global-portal-search"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#607086] mb-1"
            >
              {lang === 'en'
                ? 'Cross-Module Global Search (927+ CR5-1B Records)'
                : 'Tra cứu Nhanh Toàn Dự án CR5-1B (Tất cả Phân hệ)'}
            </label>
            <input
              id="global-portal-search"
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'Type document code (e.g. SD-37, RFI-28, VO-01), floor (8F, 5F) or keyword...'
                  : 'Nhập mã hồ sơ (VD: SD-37, RFI-28, VO-01), tầng (8F, 5F) hoặc từ khóa...'
              }
              className="w-full px-3.5 py-2 text-xs border border-[#cbd6e3] rounded-lg bg-[#f8fafc] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10253e]"
            />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-semibold border border-[#cbd6e3] rounded-lg hover:bg-[#f4f7fb] self-end cursor-pointer"
          >
            {lang === 'en' ? 'Close' : 'Đóng'}
          </button>
        </div>

        <div className="px-4 py-2.5 bg-[#f4f7fb] border-b border-[#e8edf4] flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-[#607086] font-semibold mr-1">
            {lang === 'en' ? 'Quick tags:' : 'Gợi ý nhanh:'}
          </span>
          {['SD-37', 'VO-01', '8F', '5F', 'AAC', 'Pumice', '26-CC-0141-CT'].map(
            (tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setQuery(tag)}
                className="px-2 py-0.5 rounded bg-white border border-[#dce4ee] hover:bg-[#eef3f9] font-mono text-[#14263d] cursor-pointer"
              >
                {tag}
              </button>
            )
          )}
        </div>

        <div className="max-h-[380px] overflow-y-auto divide-y divide-[#edf1f6]">
          {!query.trim() ? (
            <div className="p-8 text-center text-xs text-[#607086]">
              {lang === 'en'
                ? 'Enter any document code, floor zone, contractor or keyword to search across all CR5-1B registers.'
                : 'Nhập mã hồ sơ, khu vực thi công hoặc từ khóa bất kỳ để tìm kiếm xuyên suốt 10 phân hệ dự án CR5-1B.'}
            </div>
          ) : results.length > 0 ? (
            results.map((item, idx) => (
              <div
                key={`${item.view}-${item.row.code}-${idx}`}
                className="p-3.5 hover:bg-[#f8fafd] flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-[11px] font-mono text-[#607086] tabular-nums">
                    <strong className="text-[#14263d]">{item.row.code}</strong>
                    <span className="mx-1.5">·</span>
                    <span>
                      {lang === 'en' ? item.viewLabelEn : item.viewLabelVi}
                    </span>
                    <span className="mx-1.5">·</span>
                    <span>{item.row.date || '—'}</span>
                  </div>
                  <div className="font-semibold text-[#14263d] truncate">
                    {lang === 'en' ? item.row.title : item.row.titleVi}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectResult(item.view, item.row);
                      onClose();
                    }}
                    className="px-3 py-1.5 text-xs font-bold bg-[#10253e] hover:bg-[#1a3658] text-white rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    {lang === 'en' ? 'Open & Preview' : 'Mở & Xem trước'}
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-xs text-[#607086]">
              {lang === 'en'
                ? `No records found matching "${query}".`
                : `Không tìm thấy hồ sơ nào khớp từ khóa "${query}".`}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

