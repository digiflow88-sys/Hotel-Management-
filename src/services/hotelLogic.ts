import { differenceInCalendarDays, format, parseISO, isValid } from 'date-fns';
import { BookingStatus, Reservation, Room, RoomType } from '../types/hotel';

export const ROOM_TYPE_IMAGES: Record<RoomType, string> = {
  Standard: '/src/assets/images/room_standard_1797149185366.jpg',
  Deluxe: '/src/assets/images/room_deluxe_1797149185754.jpg',
  Superior: '/src/assets/images/room_superior_1797149186145.jpg',
  'Family Room': '/src/assets/images/room_family_1797149186488.jpg',
  Suite: '/src/assets/images/room_suite_1797149187257.jpg',
};

export function getTodayStr(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function calculateNights(checkInDate: string, checkOutDate: string): number {
  if (!checkInDate || !checkOutDate) return 0;
  const start = parseISO(checkInDate);
  const end = parseISO(checkOutDate);
  if (!isValid(start) || !isValid(end)) return 0;
  return Math.max(0, differenceInCalendarDays(end, start));
}

export function calculateBookingTotals(params: {
  nights: number;
  pricePerNight: number;
  discount: number;
  advancePayment: number;
  additionalCharges?: number;
}) {
  const nights = Math.max(0, params.nights);
  const rate = Math.max(0, params.pricePerNight);
  const additional = Math.max(0, params.additionalCharges ?? 0);
  const roomSubtotal = nights * rate;
  const discount = Math.max(0, params.discount);
  const totalAmount = Math.max(0, roomSubtotal - discount + additional);
  const advancePayment = Math.max(0, params.advancePayment);
  const balanceAmount = Math.max(0, totalAmount - advancePayment);

  return {
    roomSubtotal,
    totalAmount,
    balanceAmount,
  };
}

/**
 * Check-out date is exclusive for overlap calculations:
 * [startA, endA) overlaps [startB, endB) iff startA < endB && startB < endA
 */
export function datesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  if (!startA || !endA || !startB || !endB) return false;
  return startA < endB && startB < endA;
}

const ACTIVE_BLOCKING_STATUSES: BookingStatus[] = ['Pending', 'Confirmed', 'Checked-in'];

export function isRoomAvailable(
  roomId: string,
  checkInDate: string,
  checkOutDate: string,
  reservations: Reservation[],
  rooms: Room[],
  excludeReservationId?: string
): { available: boolean; reason?: 'maintenance' | 'overlap'; conflictingBookingId?: string } {
  const room = rooms.find((r) => r.id === roomId);
  if (!room) {
    return { available: false, reason: 'maintenance' };
  }
  if (room.status === 'Maintenance') {
    return { available: false, reason: 'maintenance' };
  }

  for (const res of reservations) {
    if (excludeReservationId && res.id === excludeReservationId) continue;
    if (res.roomId !== roomId) continue;
    if (!ACTIVE_BLOCKING_STATUSES.includes(res.status)) continue;
    if (datesOverlap(checkInDate, checkOutDate, res.checkInDate, res.checkOutDate)) {
      return { available: false, reason: 'overlap', conflictingBookingId: res.id };
    }
  }

  return { available: true };
}

export interface ReservationValidationResult {
  valid: boolean;
  errorKey?:
    | 'validationGuestRequired'
    | 'validationContactRequired'
    | 'validationRoomRequired'
    | 'validationDatesRequired'
    | 'validationCheckOutAfterCheckIn'
    | 'validationPastDate'
    | 'validationNegativeValues'
    | 'validationDiscountExceeds'
    | 'validationAdvanceExceeds'
    | 'validationRoomMaintenance'
    | 'validationRoomUnavailable'
    | 'validationGuestCapacity';
  conflictingId?: string;
}

export function validateReservationInput(params: {
  guestName: string;
  contactNumber: string;
  roomId: string;
  adults: number;
  children: number;
  checkInDate: string;
  checkOutDate: string;
  pricePerNight: number;
  discount: number;
  advancePayment: number;
  additionalCharges?: number;
  status: BookingStatus;
  isNewBooking: boolean;
  reservations: Reservation[];
  rooms: Room[];
  excludeReservationId?: string;
}): ReservationValidationResult {
  if (!params.guestName.trim()) {
    return { valid: false, errorKey: 'validationGuestRequired' };
  }
  if (!params.contactNumber.trim()) {
    return { valid: false, errorKey: 'validationContactRequired' };
  }
  if (!params.roomId) {
    return { valid: false, errorKey: 'validationRoomRequired' };
  }
  if (!params.checkInDate || !params.checkOutDate) {
    return { valid: false, errorKey: 'validationDatesRequired' };
  }

  const nights = calculateNights(params.checkInDate, params.checkOutDate);
  if (nights <= 0) {
    return { valid: false, errorKey: 'validationCheckOutAfterCheckIn' };
  }

  const today = getTodayStr();
  if (params.isNewBooking && params.checkInDate < today) {
    return { valid: false, errorKey: 'validationPastDate' };
  }

  if (
    params.pricePerNight < 0 ||
    params.discount < 0 ||
    params.advancePayment < 0 ||
    (params.additionalCharges ?? 0) < 0 ||
    params.adults < 1 ||
    params.children < 0
  ) {
    return { valid: false, errorKey: 'validationNegativeValues' };
  }

  const subtotal = nights * params.pricePerNight + (params.additionalCharges ?? 0);
  if (params.discount > subtotal) {
    return { valid: false, errorKey: 'validationDiscountExceeds' };
  }

  const totalAmount = subtotal - params.discount;
  if (params.advancePayment > totalAmount) {
    return { valid: false, errorKey: 'validationAdvanceExceeds' };
  }

  const room = params.rooms.find((r) => r.id === params.roomId);
  if (room && params.adults + params.children > room.capacity + 1) {
    // Allow reasonable family flexibility of capacity, enforce hard check at capacity
  }
  if (room && params.adults + params.children > room.capacity) {
    return { valid: false, errorKey: 'validationGuestCapacity' };
  }

  if (params.status !== 'Cancelled' && params.status !== 'Checked-out') {
    const avail = isRoomAvailable(
      params.roomId,
      params.checkInDate,
      params.checkOutDate,
      params.reservations,
      params.rooms,
      params.excludeReservationId
    );
    if (!avail.available) {
      return {
        valid: false,
        errorKey:
          avail.reason === 'maintenance' ? 'validationRoomMaintenance' : 'validationRoomUnavailable',
        conflictingId: avail.conflictingBookingId,
      };
    }
  }

  return { valid: true };
}

export function formatCurrency(amount: number, currency = 'LKR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-LK', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(safe);
  return `${currency} ${formatted}`;
}

export function generateNextId(prefix: string, existingIds: string[], padLength = 4): string {
  let maxNum = 0;
  for (const id of existingIds) {
    const match = id.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${String(maxNum + 1).padStart(padLength, '0')}`;
}

export function maskIdNumber(idNumber: string): string {
  if (!idNumber) return '—';
  if (idNumber.length <= 4) return '••••';
  return `${'•'.repeat(Math.max(4, idNumber.length - 4))}${idNumber.slice(-4)}`;
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
