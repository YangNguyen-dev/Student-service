import { useState } from 'react';
import ToastHost from './ToastHost';

/** Nhãn, định dạng và thông báo nhanh dùng chung cho các phân hệ phòng học, đơn nghỉ, hồ sơ, thông báo. */

// ===== Nhãn =====
export const ROOM_TYPES = { NORMAL: 'Phòng thường', LABORATORY: 'Phòng thí nghiệm', COMPUTER: 'Phòng máy tính' };
export const DAY_LABELS = {
  MONDAY: 'Thứ 2', TUESDAY: 'Thứ 3', WEDNESDAY: 'Thứ 4', THURSDAY: 'Thứ 5', FRIDAY: 'Thứ 6', SATURDAY: 'Thứ 7',
};
export const BOOKING_STATUS = {
  PENDING: { label: 'Chờ duyệt', tone: 'warning' },
  APPROVED: { label: 'Đã duyệt', tone: 'success' },
  REJECTED: { label: 'Từ chối', tone: 'error' },
  CANCELLED: { label: 'Đã hủy', tone: 'muted' },
  COMPLETED: { label: 'Hoàn tất', tone: 'info' },
};
export const LEAVE_STATUS = {
  PENDING: { label: 'Chờ duyệt', tone: 'warning' },
  APPROVED: { label: 'Đã duyệt', tone: 'success' },
  REJECTED: { label: 'Từ chối', tone: 'error' },
  NEED_ADDITIONAL_INFO: { label: 'Cần bổ sung', tone: 'accent' },
  CANCELLED: { label: 'Đã rút', tone: 'muted' },
  COMPLETED: { label: 'Hoàn tất', tone: 'info' },
};
export const LEAVE_TYPES = { SICK: 'Nghỉ ốm', FAMILY: 'Việc gia đình', PERSONAL: 'Việc cá nhân', OTHER: 'Khác' };
export const LEAVE_SESSIONS = { FULL_DAY: 'Cả ngày', MORNING: 'Buổi sáng', AFTERNOON: 'Buổi chiều', PERIODS: 'Theo tiết' };
export const ANN_STATUS = {
  DRAFT: { label: 'Nháp', tone: 'muted' },
  SCHEDULED: { label: 'Hẹn giờ', tone: 'info' },
  SENT: { label: 'Đã gửi', tone: 'success' },
  RECALLED: { label: 'Đã thu hồi', tone: 'error' },
  EXPIRED: { label: 'Hết hạn', tone: 'muted' },
};
export const PRIORITY = {
  NORMAL: { label: 'Bình thường', tone: 'muted' },
  IMPORTANT: { label: 'Quan trọng', tone: 'warning' },
  URGENT: { label: 'Khẩn cấp', tone: 'error' },
};
export const ANN_TYPES = {
  GENERAL: 'Chung', ACADEMIC: 'Học tập', EXAM: 'Thi cử', EVENT: 'Sự kiện', PARENT_MEETING: 'Họp phụ huynh',
  DEADLINE: 'Hạn nộp', REMINDER: 'Nhắc việc', SCHEDULE: 'Thời khóa biểu', ROOM: 'Phòng học', LEAVE: 'Đơn nghỉ',
  PROFILE: 'Hồ sơ', OTHER: 'Khác',
};

export const AUDIT_TYPES = {
  ROOM: 'Phòng học', ROOM_BOOKING: 'Đặt phòng', ROOM_CHANGE_REQUEST: 'Đề xuất đổi phòng', SCHEDULE_ROOM: 'Phòng của TKB',
  LEAVE_REQUEST: 'Đơn nghỉ', STUDENT_PROFILE: 'Hồ sơ HS', STUDENT_REWARD: 'Khen thưởng', STUDENT_DISCIPLINE: 'Kỷ luật',
  ANNOUNCEMENT: 'Thông báo', REMINDER: 'Nhắc việc',
};

// ===== Định dạng =====
export const fmtDate = (d) => (d ? new Date(d.length === 10 ? `${d}T00:00:00` : d).toLocaleDateString('vi-VN') : '—');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '—');
export const periodRange = (a, b) => (a === b ? `Tiết ${a}` : `Tiết ${a}–${b}`);
/** yyyy-MM-dd theo giờ địa phương. */
export const isoDate = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
/** Giá trị cho <input type="datetime-local"> ↔ LocalDateTime của backend. */
export const toLocalInput = (d) => (d ? String(d).slice(0, 16) : '');
export const fromLocalInput = (v) => (v ? `${v}:00` : null);

// ===== Thông báo nhanh =====
function createToast() {
  let listener = null;
  const channel = {
    subscribe: (fn) => { listener = fn; return () => { if (listener === fn) listener = null; }; },
  };
  return {
    node: <ToastHost channel={channel} />,
    ok: (message) => listener?.({ severity: 'success', message }),
    error: (message) => listener?.({ severity: 'error', message }),
  };
}

/** { node, ok(msg), error(msg) }: object ổn định (dùng được trong deps của hook); đặt {toast.node} trong JSX. */
export function useToast() {
  const [toast] = useState(createToast);
  return toast;
}
