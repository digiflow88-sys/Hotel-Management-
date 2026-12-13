import React, { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { LogIn, LogOut, Search, X, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useHotel } from '../context/HotelContext';
import { PaymentMethod, Reservation } from '../types/hotel';
import { formatCurrency } from '../services/hotelLogic';
import { BookingStatusLabel } from '../components/ui/StatusText';

const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'Card', 'Bank Transfer', 'Other'];

export const CheckInOutPage: React.FC = () => {
  const { db, t, checkInGuest, checkOutGuest } = useHotel();

  const [tab, setTab] = useState<'checkin' | 'checkout' | 'all'>('checkin');
  const [search, setSearch] = useState('');

  const [checkInTarget, setCheckInTarget] = useState<Reservation | null>(null);
  const [actualCheckInAt, setActualCheckInAt] = useState('');

  const [checkOutTarget, setCheckOutTarget] = useState<Reservation | null>(null);
  const [additionalCharges, setAdditionalCharges] = useState(0);
  const [collectPaymentAmount, setCollectPaymentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [requiresMaintenance, setRequiresMaintenance] = useState(false);

  const queues = useMemo(() => {
    if (!db) return { checkInList: [], checkOutList: [], lookupList: [] };
    const q = search.trim().toLowerCase();
    const matchesQuery = (r: Reservation) =>
      !q ||
      r.id.toLowerCase().includes(q) ||
      r.guestName.toLowerCase().includes(q) ||
      r.roomNumber.toLowerCase().includes(q);

    const checkInList = db.reservations
      .filter((r) => (r.status === 'Confirmed' || r.status === 'Pending') && matchesQuery(r))
      .sort((a, b) => a.checkInDate.localeCompare(b.checkInDate));

    const checkOutList = db.reservations
      .filter((r) => r.status === 'Checked-in' && matchesQuery(r))
      .sort((a, b) => a.checkOutDate.localeCompare(b.checkOutDate));

    const lookupList = db.reservations
      .filter(matchesQuery)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return { checkInList, checkOutList, lookupList };
  }, [db, search]);

  if (!db) return null;
  const currency = db.settings.currency;

  const openCheckInModal = (res: Reservation) => {
    setCheckInTarget(res);
    setActualCheckInAt(format(new Date(), "yyyy-MM-dd'T'HH:mm"));
  };

  const openCheckOutModal = (res: Reservation) => {
    setCheckOutTarget(res);
    const currentAdditional = res.additionalCharges || 0;
    setAdditionalCharges(currentAdditional);
    const updatedTotal = Math.max(
      0,
      res.nights * res.pricePerNight - res.discount + currentAdditional
    );
    const remaining = Math.max(0, updatedTotal - res.advancePayment);
    setCollectPaymentAmount(remaining);
    setPaymentMethod('Cash');
    setReferenceNumber('');
    setRequiresMaintenance(false);
  };

  const handleAdditionalChargesChange = (val: number) => {
    const safeVal = Math.max(0, val);
    setAdditionalCharges(safeVal);
    if (checkOutTarget) {
      const updatedTotal = Math.max(
        0,
        checkOutTarget.nights * checkOutTarget.pricePerNight -
          checkOutTarget.discount +
          safeVal
      );
      const remaining = Math.max(0, updatedTotal - checkOutTarget.advancePayment);
      setCollectPaymentAmount(remaining);
    }
  };

  const handleConfirmCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkInTarget) return;
    const res = checkInGuest(checkInTarget.id, actualCheckInAt);
    if (res.ok) setCheckInTarget(null);
  };

  const handleConfirmCheckOut = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkOutTarget) return;
    const res = checkOutGuest({
      reservationId: checkOutTarget.id,
      additionalCharges,
      collectPaymentAmount,
      paymentMethod,
      referenceNumber,
      requiresMaintenance,
    });
    if (res.ok) setCheckOutTarget(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t.frontDesk.title}</h1>
        <p className="text-sm text-slate-600 mt-1">{t.frontDesk.subtitle}</p>
      </div>

      {/* Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => setTab('checkin')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'checkin'
                ? 'bg-white text-[#0F2744] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.frontDesk.checkInTab} ({queues.checkInList.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('checkout')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'checkout'
                ? 'bg-white text-[#0F2744] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.frontDesk.checkOutTab} ({queues.checkOutList.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('all')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'all'
                ? 'bg-white text-[#0F2744] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.frontDesk.allBookingsTab}
          </button>
        </div>

        <div className="relative md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.frontDesk.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
        </div>
      </div>

      {/* Queue Views */}
      {tab === 'checkin' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          {queues.checkInList.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              {t.frontDesk.noCheckInsReady}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {queues.checkInList.map((res) => (
                <div
                  key={res.id}
                  className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-num text-xs font-bold text-[#0F2744]">
                        {res.id}
                      </span>
                      <BookingStatusLabel status={res.status} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{res.guestName}</h3>
                      <p className="text-xs text-slate-500">{res.contactNumber}</p>
                    </div>
                    <div className="text-xs text-slate-700 pt-2 border-t border-slate-100 space-y-1">
                      <div>
                        <span className="text-slate-500">{t.reservations.roomNumber}: </span>
                        <strong>
                          #{res.roomNumber} ({t.roomTypes[res.roomType]})
                        </strong>
                      </div>
                      <div className="font-mono-num">
                        {res.checkInDate} → {res.checkOutDate} ({res.nights}{' '}
                        {t.reservations.nights})
                      </div>
                      <div>
                        <span className="text-slate-500">{t.reservations.balanceAmount}: </span>
                        <strong className="font-mono-num text-amber-800">
                          {formatCurrency(res.balanceAmount, currency)}
                        </strong>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCheckInModal(res)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{t.frontDesk.confirmCheckIn}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'checkout' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          {queues.checkOutList.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              {t.frontDesk.noCheckOutsReady}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {queues.checkOutList.map((res) => (
                <div
                  key={res.id}
                  className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-num text-xs font-bold text-[#0F2744]">
                        {res.id}
                      </span>
                      <BookingStatusLabel status={res.status} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{res.guestName}</h3>
                      <p className="text-xs text-slate-500">
                        #{res.roomNumber} · {t.roomTypes[res.roomType]}
                      </p>
                    </div>
                    <div className="text-xs text-slate-700 pt-2 border-t border-slate-100 space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-500">{t.reservations.totalAmount}</span>
                        <span className="font-mono-num font-semibold">
                          {formatCurrency(res.totalAmount, currency)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">{t.reservations.paidToDate}</span>
                        <span className="font-mono-num text-teal-700 font-semibold">
                          {formatCurrency(res.advancePayment, currency)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">{t.reservations.balanceAmount}</span>
                        <span className="font-mono-num text-amber-800 font-bold">
                          {formatCurrency(res.balanceAmount, currency)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCheckOutModal(res)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-[#0F2744] hover:bg-[#193B66] rounded-lg transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{t.frontDesk.confirmCheckOut}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'all' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2.5 pr-3">{t.reservations.bookingId}</th>
                <th className="py-2.5 px-3">{t.reservations.guestName}</th>
                <th className="py-2.5 px-3">{t.reservations.roomNumber}</th>
                <th className="py-2.5 px-3">{t.reservations.checkInDate}</th>
                <th className="py-2.5 px-3">{t.common.status}</th>
                <th className="py-2.5 pl-3 text-right">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {queues.lookupList.map((res) => (
                <tr key={res.id} className="hover:bg-slate-50">
                  <td className="py-3 pr-3 font-mono-num text-xs font-semibold text-[#0F2744]">
                    {res.id}
                  </td>
                  <td className="py-3 px-3 font-medium text-slate-900">{res.guestName}</td>
                  <td className="py-3 px-3 tabular-nums text-xs">#{res.roomNumber}</td>
                  <td className="py-3 px-3 font-mono-num text-xs">
                    {res.checkInDate} → {res.checkOutDate}
                  </td>
                  <td className="py-3 px-3">
                    <BookingStatusLabel status={res.status} />
                  </td>
                  <td className="py-3 pl-3 text-right">
                    {res.status === 'Cancelled' ? (
                      <span className="text-xs text-red-600 font-medium">
                        {t.frontDesk.cancelledWarning}
                      </span>
                    ) : res.status === 'Confirmed' || res.status === 'Pending' ? (
                      <button
                        type="button"
                        onClick={() => openCheckInModal(res)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-md cursor-pointer"
                      >
                        {t.frontDesk.confirmCheckIn}
                      </button>
                    ) : res.status === 'Checked-in' ? (
                      <button
                        type="button"
                        onClick={() => openCheckOutModal(res)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0F2744] hover:bg-[#193B66] rounded-md cursor-pointer"
                      >
                        {t.frontDesk.confirmCheckOut}
                      </button>
                    ) : (
                      <span className="text-xs text-slate-500">{t.bookingStatuses['Checked-out']}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Check-In Verification Modal */}
      {checkInTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="font-mono-num text-xs font-bold text-teal-700">
                  {checkInTarget.id}
                </span>
                <h2 className="text-lg font-bold text-slate-900">{t.frontDesk.verifyDetails}</h2>
              </div>
              <button
                type="button"
                onClick={() => setCheckInTarget(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {checkInTarget.status === 'Pending' && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{t.frontDesk.pendingNotice}</span>
              </div>
            )}

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs space-y-1.5">
              <div>
                <span className="text-slate-500">{t.reservations.guestName}: </span>
                <strong className="text-slate-900">{checkInTarget.guestName}</strong>
              </div>
              <div>
                <span className="text-slate-500">{t.reservations.contactNumber}: </span>
                <span className="font-mono-num text-slate-900">{checkInTarget.contactNumber}</span>
              </div>
              <div>
                <span className="text-slate-500">{t.reservations.roomNumber}: </span>
                <strong className="text-slate-900">
                  #{checkInTarget.roomNumber} · {t.roomTypes[checkInTarget.roomType]}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">{t.reservations.nights}: </span>
                <span className="font-mono-num text-slate-900">
                  {checkInTarget.checkInDate} → {checkInTarget.checkOutDate} ({checkInTarget.nights})
                </span>
              </div>
            </div>

            <form onSubmit={handleConfirmCheckIn} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.frontDesk.actualCheckInTime}
                </label>
                <input
                  type="datetime-local"
                  required
                  value={actualCheckInAt}
                  onChange={(e) => setActualCheckInAt(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCheckInTarget(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg cursor-pointer"
                >
                  {t.frontDesk.confirmCheckIn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Check-Out Folio Settlement Modal */}
      {checkOutTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <span className="font-mono-num text-xs font-bold text-[#0F2744]">
                  {checkOutTarget.id} · #{checkOutTarget.roomNumber}
                </span>
                <h2 className="text-lg font-bold text-slate-900">{checkOutTarget.guestName}</h2>
              </div>
              <button
                type="button"
                onClick={() => setCheckOutTarget(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const roomNet =
                checkOutTarget.nights * checkOutTarget.pricePerNight - checkOutTarget.discount;
              const grandTotal = Math.max(0, roomNet + additionalCharges);
              const finalBalance = Math.max(0, grandTotal - checkOutTarget.advancePayment);

              return (
                <form onSubmit={handleConfirmCheckOut} className="space-y-4">
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-600">{t.frontDesk.bookingAmount}</span>
                      <span className="font-mono-num font-semibold text-slate-900">
                        {formatCurrency(roomNet, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">{t.frontDesk.advancePaid}</span>
                      <span className="font-mono-num font-semibold text-teal-700">
                        − {formatCurrency(checkOutTarget.advancePayment, currency)}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t.frontDesk.additionalCharges} ({currency})
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={additionalCharges}
                      onChange={(e) => handleAdditionalChargesChange(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                    />
                  </div>

                  <div className="p-3.5 rounded-lg bg-[#0F2744] text-white flex items-center justify-between">
                    <span className="text-xs font-medium">{t.frontDesk.finalBalance}</span>
                    <span className="font-mono-num text-lg font-bold">
                      {formatCurrency(finalBalance, currency)}
                    </span>
                  </div>

                  {finalBalance > 0 ? (
                    <div className="space-y-3 pt-2 border-t border-slate-100">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            {t.frontDesk.collectPaymentNow} ({currency})
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={finalBalance}
                            value={collectPaymentAmount}
                            onChange={(e) =>
                              setCollectPaymentAmount(Math.max(0, Number(e.target.value)))
                            }
                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            {t.frontDesk.paymentMethod}
                          </label>
                          <select
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                          >
                            {PAYMENT_METHODS.map((pm) => (
                              <option key={pm} value={pm}>
                                {t.paymentMethods[pm]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {t.frontDesk.referenceNumber}
                        </label>
                        <input
                          type="text"
                          value={referenceNumber}
                          onChange={(e) => setReferenceNumber(e.target.value)}
                          placeholder="DEMO-REF-000"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-xs font-semibold text-teal-700">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{t.frontDesk.settledLabel}</span>
                    </div>
                  )}

                  <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={requiresMaintenance}
                      onChange={(e) => setRequiresMaintenance(e.target.checked)}
                      className="rounded border-slate-300 text-teal-600 focus:ring-teal-600"
                    />
                    <span>{t.frontDesk.requiresMaintenance}</span>
                  </label>

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setCheckOutTarget(null)}
                      className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      {t.common.cancel}
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-sm font-semibold text-white bg-[#0F2744] hover:bg-[#193B66] rounded-lg cursor-pointer"
                    >
                      {t.frontDesk.confirmCheckOut}
                    </button>
                  </div>
                </form>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
