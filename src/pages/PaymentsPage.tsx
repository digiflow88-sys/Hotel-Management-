import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Printer,
  X,
  CreditCard,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useHotel } from '../context/HotelContext';
import { Payment, PaymentMethod } from '../types/hotel';
import { formatCurrency, getTodayStr } from '../services/hotelLogic';
import { Pagination } from '../components/ui/Pagination';
import { BookingStatusLabel } from '../components/ui/StatusText';

const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'Card', 'Bank Transfer', 'Other'];

export const PaymentsPage: React.FC = () => {
  const { db, t, recordPayment } = useHotel();

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [modalOpen, setModalOpen] = useState(false);
  const [receiptTarget, setReceiptTarget] = useState<Payment | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [bookingId, setBookingId] = useState('');
  const [paymentDate, setPaymentDate] = useState(getTodayStr());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [amount, setAmount] = useState(0);
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');

  const outstandingBookings = useMemo(() => {
    if (!db) return [];
    return db.reservations.filter(
      (r) => r.status !== 'Cancelled' && r.balanceAmount > 0
    );
  }, [db]);

  const filteredPayments = useMemo(() => {
    if (!db) return [];
    const q = search.trim().toLowerCase();
    return db.payments
      .filter((p) => {
        if (!q) return true;
        return (
          p.id.toLowerCase().includes(q) ||
          p.bookingId.toLowerCase().includes(q) ||
          p.guestName.toLowerCase().includes(q) ||
          p.referenceNumber.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate) || b.id.localeCompare(a.id));
  }, [db, search]);

  const paginated = filteredPayments.slice((page - 1) * pageSize, page * pageSize);

  if (!db) return null;
  const currency = db.settings.currency;

  const totalCollected = db.payments.reduce((sum, p) => sum + p.amount, 0);
  const totalOutstanding = outstandingBookings.reduce((sum, r) => sum + r.balanceAmount, 0);

  const openPaymentModal = (preselectedBookingId?: string) => {
    setFormError(null);
    const targetId = preselectedBookingId || outstandingBookings[0]?.id || '';
    const target = db.reservations.find((r) => r.id === targetId);
    setBookingId(targetId);
    setPaymentDate(getTodayStr());
    setPaymentMethod('Cash');
    setAmount(target ? target.balanceAmount : 0);
    setReferenceNumber('');
    setNotes('');
    setModalOpen(true);
  };

  const handleBookingSelect = (id: string) => {
    setBookingId(id);
    const target = db.reservations.find((r) => r.id === id);
    if (target) {
      setAmount(target.balanceAmount);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = recordPayment({
      bookingId,
      paymentDate,
      paymentMethod,
      amount: Number(amount),
      referenceNumber,
      notes,
    });
    if (!res.ok) {
      setFormError(res.error || t.toasts.validationError);
      return;
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t.payments.title}</h1>
          <p className="text-sm text-slate-600 mt-1">{t.payments.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => openPaymentModal()}
          disabled={outstandingBookings.length === 0}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F2744] hover:bg-[#193B66] disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.payments.recordPayment}</span>
        </button>
      </div>

      {/* Demo Payment Disclaimer */}
      <div className="no-print bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs font-medium text-amber-900">
        <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
        <span>{t.payments.demoWarning}</span>
      </div>

      {/* Summary Strip */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">{t.payments.totalCollected}</p>
            <p className="text-2xl font-bold text-teal-700 font-mono-num mt-1">
              {formatCurrency(totalCollected, currency)}
            </p>
          </div>
          <div className="p-2.5 rounded-lg bg-teal-50 text-teal-700">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">{t.payments.totalOutstanding}</p>
            <p className="text-2xl font-bold text-amber-800 font-mono-num mt-1">
              {formatCurrency(totalOutstanding, currency)}
            </p>
          </div>
          <div className="p-2.5 rounded-lg bg-amber-50 text-amber-700">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Outstanding Balances */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          {t.payments.outstandingBalances} ({outstandingBookings.length})
        </h2>
        {outstandingBookings.length === 0 ? (
          <div className="py-6 flex items-center justify-center gap-2 text-sm text-teal-700 font-medium">
            <CheckCircle2 className="w-4 h-4" />
            <span>{t.payments.noOutstanding}</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2 pr-3">{t.reservations.bookingId}</th>
                  <th className="py-2 px-3">{t.reservations.guestName}</th>
                  <th className="py-2 px-3">{t.common.status}</th>
                  <th className="py-2 px-3 text-right">{t.reservations.totalAmount}</th>
                  <th className="py-2 px-3 text-right">{t.reservations.paidToDate}</th>
                  <th className="py-2 px-3 text-right">{t.payments.remainingBalance}</th>
                  <th className="py-2 pl-3 text-right">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {outstandingBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3 font-mono-num text-xs font-semibold text-[#0F2744]">
                      {b.id}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">
                      {b.guestName}{' '}
                      <span className="text-xs text-slate-500">(#{b.roomNumber})</span>
                    </td>
                    <td className="py-2.5 px-3">
                      <BookingStatusLabel status={b.status} />
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-xs">
                      {formatCurrency(b.totalAmount, currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-xs text-teal-700">
                      {formatCurrency(b.advancePayment, currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-xs font-bold text-amber-800">
                      {formatCurrency(b.balanceAmount, currency)}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => openPaymentModal(b.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-md whitespace-nowrap cursor-pointer"
                      >
                        {t.payments.recordPayment}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment History */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">{t.payments.paymentHistory}</h2>
          <div className="relative sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t.payments.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2.5 pr-3">{t.payments.paymentId}</th>
                <th className="py-2.5 px-3">{t.payments.bookingId}</th>
                <th className="py-2.5 px-3">{t.payments.guestName}</th>
                <th className="py-2.5 px-3">{t.payments.paymentDate}</th>
                <th className="py-2.5 px-3">{t.payments.paymentMethod}</th>
                <th className="py-2.5 px-3">{t.payments.referenceNumber}</th>
                <th className="py-2.5 px-3 text-right">{t.payments.amount}</th>
                <th className="py-2.5 pl-3 text-right">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {paginated.map((pay) => (
                <tr key={pay.id} className="hover:bg-slate-50">
                  <td className="py-3 pr-3 font-mono-num text-xs font-semibold text-[#0F2744]">
                    {pay.id}
                  </td>
                  <td className="py-3 px-3 font-mono-num text-xs text-slate-700">{pay.bookingId}</td>
                  <td className="py-3 px-3 font-medium text-slate-900">{pay.guestName}</td>
                  <td className="py-3 px-3 font-mono-num text-xs text-slate-600">
                    {pay.paymentDate}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-700">
                    {t.paymentMethods[pay.paymentMethod]}
                  </td>
                  <td className="py-3 px-3 font-mono-num text-xs text-slate-500">
                    {pay.referenceNumber || '—'}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-xs font-bold text-teal-700">
                    {formatCurrency(pay.amount, currency)}
                  </td>
                  <td className="py-3 pl-3 text-right">
                    <button
                      type="button"
                      onClick={() => setReceiptTarget(pay)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{t.payments.printReceipt}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={page}
          totalItems={filteredPayments.length}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      </div>

      {/* Record Payment Modal */}
      {modalOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">{t.payments.recordPayment}</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.payments.selectBooking} *
                </label>
                <select
                  required
                  value={bookingId}
                  onChange={(e) => handleBookingSelect(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {outstandingBookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.id} — {b.guestName} ({formatCurrency(b.balanceAmount, currency)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.payments.paymentDate}
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.payments.paymentMethod}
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
                  {t.payments.amount} ({currency}) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.payments.referenceNumber}
                </label>
                <input
                  type="text"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder="DEMO-REF-000"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.payments.notes}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0F2744] hover:bg-[#193B66] rounded-lg cursor-pointer"
                >
                  {t.payments.recordPayment}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Payment Receipt Modal */}
      {receiptTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4 print:static print:bg-white print:p-0"
          role="dialog"
          aria-modal="true"
        >
          <div className="print-container bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <div className="text-xs font-semibold text-teal-700">{db.settings.hotelName}</div>
                <h2 className="text-lg font-bold text-slate-900">{t.payments.receiptTitle}</h2>
                <p className="text-xs text-slate-500 mt-0.5">{db.settings.hotelAddress}</p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptTarget(null)}
                className="no-print p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">{t.payments.paymentId}</span>
                <span className="font-mono-num font-bold text-[#0F2744]">{receiptTarget.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t.payments.bookingId}</span>
                <span className="font-mono-num font-semibold text-slate-900">
                  {receiptTarget.bookingId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t.payments.guestName}</span>
                <span className="font-semibold text-slate-900">{receiptTarget.guestName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t.payments.paymentDate}</span>
                <span className="font-mono-num text-slate-900">{receiptTarget.paymentDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t.payments.paymentMethod}</span>
                <span className="text-slate-900">
                  {t.paymentMethods[receiptTarget.paymentMethod]}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t.payments.referenceNumber}</span>
                <span className="font-mono-num text-slate-900">
                  {receiptTarget.referenceNumber || '—'}
                </span>
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-between items-center">
                <span className="font-semibold text-slate-900 text-sm">{t.payments.amount}</span>
                <span className="font-mono-num font-bold text-lg text-teal-700">
                  {formatCurrency(receiptTarget.amount, currency)}
                </span>
              </div>
            </div>

            <div className="text-[11px] text-slate-500 text-center border-t border-slate-100 pt-3">
              {t.reservations.demoNoticeLine} · {t.brand.company}
            </div>

            <div className="no-print flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReceiptTarget(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
              >
                {t.common.close}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F2744] hover:bg-[#193B66] rounded-lg cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{t.common.print}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
