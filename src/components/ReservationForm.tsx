import React, { useEffect, useMemo, useState } from 'react';
import { addDays, format } from 'date-fns';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { useHotel } from '../context/HotelContext';
import { BookingStatus, Reservation, RoomType } from '../types/hotel';
import {
  calculateBookingTotals,
  calculateNights,
  formatCurrency,
  generateNextId,
  getTodayStr,
  isRoomAvailable,
} from '../services/hotelLogic';

const ROOM_TYPES: RoomType[] = ['Standard', 'Deluxe', 'Superior', 'Family Room', 'Suite'];
const BOOKING_STATUSES: BookingStatus[] = [
  'Pending',
  'Confirmed',
  'Checked-in',
  'Checked-out',
  'Cancelled',
];

interface ReservationFormProps {
  existingReservation?: Reservation;
  initialPrefill?: {
    roomId?: string;
    checkInDate?: string;
    checkOutDate?: string;
    adults?: number;
    children?: number;
  };
  onSuccess: (reservation: Reservation) => void;
  onCancel?: () => void;
}

export const ReservationForm: React.FC<ReservationFormProps> = ({
  existingReservation,
  initialPrefill,
  onSuccess,
  onCancel,
}) => {
  const { db, t, createReservation, updateReservation } = useHotel();
  const isEditing = Boolean(existingReservation);

  const defaultCheckIn =
    existingReservation?.checkInDate || initialPrefill?.checkInDate || getTodayStr();
  const defaultCheckOut =
    existingReservation?.checkOutDate ||
    initialPrefill?.checkOutDate ||
    format(addDays(new Date(), 2), 'yyyy-MM-dd');

  const [selectedGuestId, setSelectedGuestId] = useState<string>(
    existingReservation?.guestId || ''
  );
  const [guestName, setGuestName] = useState(existingReservation?.guestName || '');
  const [contactNumber, setContactNumber] = useState(existingReservation?.contactNumber || '');
  const [email, setEmail] = useState(existingReservation?.email || '');
  const [address, setAddress] = useState(existingReservation?.address || '');
  const [nationality, setNationality] = useState(
    existingReservation?.nationality || 'Sri Lankan'
  );

  const initialRoom = useMemo(() => {
    if (!db) return undefined;
    const targetId = existingReservation?.roomId || initialPrefill?.roomId;
    return db.rooms.find((r) => r.id === targetId);
  }, [db, existingReservation, initialPrefill]);

  const [roomType, setRoomType] = useState<RoomType>(
    existingReservation?.roomType || initialRoom?.roomType || 'Deluxe'
  );
  const [roomId, setRoomId] = useState<string>(
    existingReservation?.roomId || initialPrefill?.roomId || ''
  );
  const [adults, setAdults] = useState<number>(
    existingReservation?.adults ?? initialPrefill?.adults ?? 2
  );
  const [children, setChildren] = useState<number>(
    existingReservation?.children ?? initialPrefill?.children ?? 0
  );
  const [checkInDate, setCheckInDate] = useState(defaultCheckIn);
  const [checkOutDate, setCheckOutDate] = useState(defaultCheckOut);
  const [pricePerNight, setPricePerNight] = useState<number>(
    existingReservation?.pricePerNight ?? initialRoom?.pricePerNight ?? 24000
  );
  const [discount, setDiscount] = useState<number>(existingReservation?.discount ?? 0);
  const [advancePayment, setAdvancePayment] = useState<number>(
    existingReservation?.advancePayment ?? 0
  );
  const [specialRequests, setSpecialRequests] = useState(
    existingReservation?.specialRequests || ''
  );
  const [status, setStatus] = useState<BookingStatus>(
    existingReservation?.status || 'Confirmed'
  );
  const [formError, setFormError] = useState<string | null>(null);

  // Sync prefill if changed from navigation
  useEffect(() => {
    if (initialPrefill?.roomId && db) {
      const rm = db.rooms.find((r) => r.id === initialPrefill.roomId);
      if (rm) {
        setRoomId(rm.id);
        setRoomType(rm.roomType);
        setPricePerNight(rm.pricePerNight);
      }
    }
    if (initialPrefill?.checkInDate) setCheckInDate(initialPrefill.checkInDate);
    if (initialPrefill?.checkOutDate) setCheckOutDate(initialPrefill.checkOutDate);
    if (initialPrefill?.adults !== undefined) setAdults(initialPrefill.adults);
    if (initialPrefill?.children !== undefined) setChildren(initialPrefill.children);
  }, [initialPrefill, db]);

  if (!db) return null;

  const currency = db.settings.currency;
  const previewBookingId = existingReservation
    ? existingReservation.id
    : generateNextId(
        'BK',
        db.reservations.map((r) => r.id),
        4
      );

  const roomsOfSelectedType = db.rooms.filter((r) => r.roomType === roomType);
  const selectedRoom = db.rooms.find((r) => r.id === roomId);

  const nights = calculateNights(checkInDate, checkOutDate);
  const totals = calculateBookingTotals({
    nights,
    pricePerNight,
    discount,
    advancePayment,
    additionalCharges: existingReservation?.additionalCharges ?? 0,
  });

  const selectedRoomAvailability = roomId
    ? isRoomAvailable(
        roomId,
        checkInDate,
        checkOutDate,
        db.reservations,
        db.rooms,
        existingReservation?.id
      )
    : null;

  const handleExistingGuestSelect = (guestId: string) => {
    setSelectedGuestId(guestId);
    if (!guestId) return;
    const g = db.guests.find((item) => item.id === guestId);
    if (g) {
      setGuestName(g.fullName);
      setContactNumber(g.contactNumber);
      setEmail(g.email);
      setAddress(g.address);
      setNationality(g.nationality);
    }
  };

  const handleRoomTypeSelect = (nextType: RoomType) => {
    setRoomType(nextType);
    const candidates = db.rooms.filter((r) => r.roomType === nextType);
    const firstAvailable = candidates.find(
      (r) =>
        isRoomAvailable(
          r.id,
          checkInDate,
          checkOutDate,
          db.reservations,
          db.rooms,
          existingReservation?.id
        ).available
    );
    const fallback = firstAvailable || candidates[0];
    if (fallback) {
      setRoomId(fallback.id);
      setPricePerNight(fallback.pricePerNight);
    } else {
      setRoomId('');
    }
  };

  const handleRoomSelect = (nextRoomId: string) => {
    setRoomId(nextRoomId);
    const rm = db.rooms.find((r) => r.id === nextRoomId);
    if (rm) {
      setRoomType(rm.roomType);
      setPricePerNight(rm.pricePerNight);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedRoom) {
      setFormError(t.reservations.validationRoomRequired);
      return;
    }

    if (isEditing && existingReservation) {
      const res = updateReservation({
        ...existingReservation,
        guestId: selectedGuestId || existingReservation.guestId,
        guestName: guestName.trim(),
        contactNumber: contactNumber.trim(),
        email: email.trim(),
        address: address.trim(),
        nationality: nationality.trim(),
        roomId: selectedRoom.id,
        roomType: selectedRoom.roomType,
        roomNumber: selectedRoom.roomNumber,
        adults: Number(adults),
        children: Number(children),
        checkInDate,
        checkOutDate,
        pricePerNight: Number(pricePerNight),
        discount: Number(discount),
        advancePayment: Number(advancePayment),
        specialRequests: specialRequests.trim(),
        status,
      });
      if (!res.ok || !res.data) {
        setFormError(res.error || t.toasts.validationError);
        return;
      }
      onSuccess(res.data);
    } else {
      const res = createReservation({
        guestId: selectedGuestId || undefined,
        guestName: guestName.trim(),
        contactNumber: contactNumber.trim(),
        email: email.trim(),
        address: address.trim(),
        nationality: nationality.trim(),
        roomId: selectedRoom.id,
        roomType: selectedRoom.roomType,
        roomNumber: selectedRoom.roomNumber,
        adults: Number(adults),
        children: Number(children),
        checkInDate,
        checkOutDate,
        pricePerNight: Number(pricePerNight),
        discount: Number(discount),
        advancePayment: Number(advancePayment),
        specialRequests: specialRequests.trim(),
        status,
      });
      if (!res.ok || !res.data) {
        setFormError(res.error || t.toasts.validationError);
        return;
      }
      onSuccess(res.data);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {formError && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700 flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Guest & Stay Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Guest Information */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <span className="text-xs text-slate-500 font-medium">{t.reservations.bookingId}</span>
                <div className="font-mono-num text-sm font-bold text-[#0F2744]">
                  {previewBookingId}
                </div>
              </div>
              <div className="sm:w-64">
                <select
                  value={selectedGuestId}
                  onChange={(e) => handleExistingGuestSelect(e.target.value)}
                  aria-label={t.reservations.selectExistingGuest}
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
                >
                  <option value="">{t.reservations.selectExistingGuest}</option>
                  {db.guests.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.fullName} ({g.contactNumber})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.reservations.guestName} *
                </label>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.reservations.contactNumber} *
                </label>
                <input
                  type="text"
                  required
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  placeholder="+94 70 000 0000"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.reservations.email}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="guest@example.lk"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.reservations.nationality}
                </label>
                <input
                  type="text"
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.reservations.address}
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                />
              </div>
            </div>
          </div>

          {/* Room & Stay Dates */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.reservations.checkInDate} *
                </label>
                <input
                  type="date"
                  required
                  min={isEditing ? undefined : getTodayStr()}
                  value={checkInDate}
                  onChange={(e) => setCheckInDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.reservations.checkOutDate} *
                </label>
                <input
                  type="date"
                  required
                  value={checkOutDate}
                  onChange={(e) => setCheckOutDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.reservations.roomType} *
                </label>
                <select
                  value={roomType}
                  onChange={(e) => handleRoomTypeSelect(e.target.value as RoomType)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {ROOM_TYPES.map((rt) => (
                    <option key={rt} value={rt}>
                      {t.roomTypes[rt]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.reservations.roomNumber} *
                </label>
                <select
                  value={roomId}
                  required
                  onChange={(e) => handleRoomSelect(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  <option value="">{t.reservations.selectRoom}</option>
                  {roomsOfSelectedType.map((r) => {
                    const avail = isRoomAvailable(
                      r.id,
                      checkInDate,
                      checkOutDate,
                      db.reservations,
                      db.rooms,
                      existingReservation?.id
                    );
                    const tag = avail.available
                      ? t.reservations.availableTag
                      : avail.reason === 'maintenance'
                        ? t.reservations.maintenanceTag
                        : t.reservations.unavailableTag;
                    return (
                      <option key={r.id} value={r.id}>
                        #{r.roomNumber} ({formatCurrency(r.pricePerNight, currency)}) — {tag}
                      </option>
                    );
                  })}
                </select>

                {selectedRoomAvailability && (
                  <p
                    className={`mt-1.5 text-xs font-medium flex items-center gap-1 ${
                      selectedRoomAvailability.available ? 'text-teal-700' : 'text-red-600'
                    }`}
                  >
                    {selectedRoomAvailability.available ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{t.reservations.availableTag}</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>
                          {selectedRoomAvailability.reason === 'maintenance'
                            ? t.reservations.maintenanceTag
                            : t.reservations.unavailableTag}
                        </span>
                      </>
                    )}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.reservations.adults}
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={adults}
                  onChange={(e) => setAdults(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.reservations.children}
                </label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={children}
                  onChange={(e) => setChildren(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.reservations.specialRequests}
                </label>
                <textarea
                  rows={2}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Pricing & Status Summary */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
              {t.reservations.summaryBreakdown}
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.reservations.bookingStatus}
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as BookingStatus)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {BOOKING_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {t.bookingStatuses[st]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.reservations.pricePerNight} ({currency})
                </label>
                <input
                  type="number"
                  min={0}
                  value={pricePerNight}
                  onChange={(e) => setPricePerNight(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.reservations.discount} ({currency})
                </label>
                <input
                  type="number"
                  min={0}
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isEditing ? t.reservations.paidToDate : t.reservations.advancePayment} ({currency})
                </label>
                <input
                  type="number"
                  min={0}
                  value={advancePayment}
                  onChange={(e) => setAdvancePayment(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>{t.reservations.nights}</span>
                <span className="font-mono-num font-semibold text-slate-900">{nights}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{t.reservations.roomSubtotal}</span>
                <span className="font-mono-num text-slate-900">
                  {formatCurrency(totals.roomSubtotal, currency)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{t.reservations.discount}</span>
                <span className="font-mono-num text-slate-900">
                  − {formatCurrency(discount, currency)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 pt-2 border-t border-slate-100">
                <span>{t.reservations.totalAmount}</span>
                <span className="font-mono-num text-base text-[#0F2744]">
                  {formatCurrency(totals.totalAmount, currency)}
                </span>
              </div>
              <div className="flex justify-between text-teal-700 font-medium">
                <span>{t.reservations.advancePayment}</span>
                <span className="font-mono-num">
                  {formatCurrency(advancePayment, currency)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-amber-800 pt-2 border-t border-slate-100">
                <span>{t.reservations.balanceAmount}</span>
                <span className="font-mono-num">
                  {formatCurrency(totals.balanceAmount, currency)}
                </span>
              </div>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0F2744] hover:bg-[#193B66] rounded-lg transition-colors cursor-pointer"
              >
                {isEditing ? t.reservations.updateBooking : t.reservations.saveBooking}
              </button>
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="w-full py-2 px-4 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                >
                  {t.common.cancel}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};
