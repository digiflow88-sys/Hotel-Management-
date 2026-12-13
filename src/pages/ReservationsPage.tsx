import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Eye,
  Pencil,
  XCircle,
  Printer,
  Download,
  Plus,
  X,
  CalendarDays,
} from 'lucide-react';
import { useHotel } from '../context/HotelContext';
import { BookingStatus, Reservation } from '../types/hotel';
import { exportToCsv, formatCurrency } from '../services/hotelLogic';
import { BookingStatusLabel } from '../components/ui/StatusText';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Pagination } from '../components/ui/Pagination';
import { ReservationForm } from '../components/ReservationForm';
import { formatTemplate } from '../i18n/translations';

const BOOKING_STATUSES: BookingStatus[] = [
  'Pending',
  'Confirmed',
  'Checked-in',
  'Checked-out',
  'Cancelled',
];

export const ReservationsPage: React.FC = () => {
  const { db, t, cancelReservation, markDemoStep } = useHotel();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [viewing, setViewing] = useState<Reservation | null>(null);
  const [editing, setEditing] = useState<Reservation | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Reservation | null>(null);

  useEffect(() => {
    markDemoStep('viewedReservations');
  }, [markDemoStep]);

  const filtered = useMemo(() => {
    if (!db) return [];
    const q = search.trim().toLowerCase();
    return db.reservations
      .filter((r) => {
        if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
        if (dateFrom && r.checkInDate < dateFrom) return false;
        if (dateTo && r.checkInDate > dateTo) return false;
        if (!q) return true;
        return (
          r.id.toLowerCase().includes(q) ||
          r.guestName.toLowerCase().includes(q) ||
          r.roomNumber.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
  }, [db, search, statusFilter, dateFrom, dateTo]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  if (!db) return null;
  const currency = db.settings.currency;

  const handleDownloadSummary = (res: Reservation) => {
    exportToCsv(
      `reservation_${res.id}`,
      [
        'Booking ID',
        'Guest Name',
        'Contact',
        'Room',
        'Room Type',
        'Check-in',
        'Check-out',
        'Nights',
        'Total Amount',
        'Paid',
        'Balance',
        'Status',
      ],
      [
        [
          res.id,
          res.guestName,
          res.contactNumber,
          res.roomNumber,
          res.roomType,
          res.checkInDate,
          res.checkOutDate,
          res.nights,
          res.totalAmount,
          res.advancePayment,
          res.balanceAmount,
          res.status,
        ],
      ]
    );
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {t.reservations.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t.reservations.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/new-booking')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F2744] hover:bg-[#193B66] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.nav.newBooking}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={t.reservations.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="ALL">{t.common.status}: {t.common.all}</option>
          {BOOKING_STATUSES.map((st) => (
            <option key={st} value={st}>
              {t.bookingStatuses[st]}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          aria-label={t.reservations.dateFrom}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
        />

        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setPage(1);
          }}
          aria-label={t.reservations.dateTo}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
        />
      </div>

      {/* Table / Mobile Cards */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5">
        {paginated.length === 0 ? (
          <div className="py-12 text-center">
            <CalendarDays className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900">{t.common.noResults}</h3>
            <p className="text-sm text-slate-500 mt-1">{t.common.noResultsDesc}</p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-2.5 pr-3">{t.reservations.bookingId}</th>
                    <th className="py-2.5 px-3">{t.reservations.guestName}</th>
                    <th className="py-2.5 px-3">{t.reservations.roomNumber}</th>
                    <th className="py-2.5 px-3">{t.reservations.checkInDate}</th>
                    <th className="py-2.5 px-3">{t.reservations.checkOutDate}</th>
                    <th className="py-2.5 px-3 text-right">{t.reservations.totalAmount}</th>
                    <th className="py-2.5 px-3 text-right">{t.reservations.balanceAmount}</th>
                    <th className="py-2.5 px-3">{t.common.status}</th>
                    <th className="py-2.5 pl-3 text-right">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {paginated.map((res) => (
                    <tr key={res.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 pr-3 font-mono-num text-xs font-semibold text-[#0F2744]">
                        {res.id}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-900">{res.guestName}</div>
                        <div className="text-xs text-slate-500">{res.contactNumber}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                        <span className="font-semibold tabular-nums">#{res.roomNumber}</span>
                        <span className="text-xs text-slate-500 ml-1">
                          ({t.roomTypes[res.roomType]})
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono-num text-xs text-slate-700 whitespace-nowrap">
                        {res.checkInDate}
                      </td>
                      <td className="py-3 px-3 font-mono-num text-xs text-slate-700 whitespace-nowrap">
                        {res.checkOutDate}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {formatCurrency(res.totalAmount, currency)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-xs font-semibold whitespace-nowrap text-amber-800">
                        {formatCurrency(res.balanceAmount, currency)}
                      </td>
                      <td className="py-3 px-3">
                        <BookingStatusLabel status={res.status} />
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewing(res)}
                            className="p-1.5 text-slate-500 hover:text-[#0F2744] hover:bg-slate-100 rounded-md cursor-pointer"
                            title={t.common.view}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditing(res)}
                            className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-md cursor-pointer"
                            title={t.common.edit}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {res.status !== 'Cancelled' && res.status !== 'Checked-out' && (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(res)}
                              className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                              title={t.reservations.cancelBooking}
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
              {paginated.map((res) => (
                <div
                  key={res.id}
                  className="border border-slate-200 rounded-lg p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-xs font-bold text-[#0F2744]">
                      {res.id}
                    </span>
                    <BookingStatusLabel status={res.status} />
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900">{res.guestName}</div>
                    <div className="text-xs text-slate-500">
                      #{res.roomNumber} · {t.roomTypes[res.roomType]} · {res.checkInDate} →{' '}
                      {res.checkOutDate}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                    <span className="font-mono-num font-bold text-slate-900">
                      {formatCurrency(res.totalAmount, currency)}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setViewing(res)}
                        className="px-2.5 py-1.5 text-xs font-medium bg-slate-100 rounded-md text-slate-700"
                      >
                        {t.common.view}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(res)}
                        className="px-2.5 py-1.5 text-xs font-medium bg-teal-50 rounded-md text-teal-800"
                      >
                        {t.common.edit}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Pagination
              currentPage={page}
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* View Booking Confirmation / Printable Summary Modal */}
      {viewing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4 print:static print:bg-white print:p-0"
          role="dialog"
          aria-modal="true"
        >
          <div className="print-container bg-white border border-slate-200 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="text-xs font-semibold text-teal-700">
                  {db.settings.hotelName}
                </div>
                <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                  {t.reservations.hotelConfirmationHeader}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {db.settings.hotelAddress} · {db.settings.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="no-print p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs bg-slate-50 p-4 rounded-lg border border-slate-200">
              <div>
                <span className="text-slate-500 block">{t.reservations.bookingId}</span>
                <span className="font-mono-num font-bold text-[#0F2744] text-sm">
                  {viewing.id}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">{t.common.status}</span>
                <div className="mt-0.5">
                  <BookingStatusLabel status={viewing.status} />
                </div>
              </div>
              <div>
                <span className="text-slate-500 block">{t.reservations.checkInDate}</span>
                <span className="font-mono-num font-semibold text-slate-900">
                  {viewing.checkInDate} ({db.settings.checkInTime})
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">{t.reservations.checkOutDate}</span>
                <span className="font-mono-num font-semibold text-slate-900">
                  {viewing.checkOutDate} ({db.settings.checkOutTime})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-slate-500">{t.reservations.guestName}</h3>
                <p className="font-semibold text-slate-900">{viewing.guestName}</p>
                <p className="text-xs text-slate-600">{viewing.contactNumber}</p>
                <p className="text-xs text-slate-600">{viewing.email}</p>
                <p className="text-xs text-slate-600">
                  {viewing.address} ({viewing.nationality})
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-slate-500">{t.reservations.roomNumber}</h3>
                <p className="font-semibold text-slate-900">
                  #{viewing.roomNumber} — {t.roomTypes[viewing.roomType]}
                </p>
                <p className="text-xs text-slate-600 tabular-nums">
                  {t.reservations.adults}: {viewing.adults} · {t.reservations.children}:{' '}
                  {viewing.children}
                </p>
                <p className="text-xs text-slate-600 tabular-nums">
                  {t.reservations.nights}: {viewing.nights}
                </p>
                {viewing.specialRequests && (
                  <p className="text-xs text-slate-600 italic">“{viewing.specialRequests}”</p>
                )}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>
                  {t.reservations.roomSubtotal} ({viewing.nights} ×{' '}
                  {formatCurrency(viewing.pricePerNight, currency)})
                </span>
                <span className="font-mono-num">
                  {formatCurrency(viewing.nights * viewing.pricePerNight, currency)}
                </span>
              </div>
              {viewing.discount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>{t.reservations.discount}</span>
                  <span className="font-mono-num">
                    − {formatCurrency(viewing.discount, currency)}
                  </span>
                </div>
              )}
              {viewing.additionalCharges > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>{t.reservations.additionalCharges}</span>
                  <span className="font-mono-num">
                    {formatCurrency(viewing.additionalCharges, currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between font-bold text-slate-900 pt-2 border-t border-slate-100">
                <span>{t.reservations.totalAmount}</span>
                <span className="font-mono-num">
                  {formatCurrency(viewing.totalAmount, currency)}
                </span>
              </div>
              <div className="flex justify-between text-teal-700 font-medium">
                <span>{t.reservations.paidToDate}</span>
                <span className="font-mono-num">
                  {formatCurrency(viewing.advancePayment, currency)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-amber-800">
                <span>{t.reservations.balanceAmount}</span>
                <span className="font-mono-num">
                  {formatCurrency(viewing.balanceAmount, currency)}
                </span>
              </div>
            </div>

            <div className="text-[11px] text-slate-500 pt-3 border-t border-slate-100 text-center">
              {t.reservations.demoNoticeLine} · {t.brand.company}
            </div>

            <div className="no-print pt-2 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => handleDownloadSummary(viewing)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t.reservations.downloadSummary}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F2744] hover:bg-[#193B66] rounded-lg cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{t.reservations.printConfirmation}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Reservation Modal */}
      {editing && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-slate-50 border border-slate-200 rounded-xl shadow-xl max-w-5xl w-full max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 bg-white border-b border-slate-200 rounded-t-xl flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                {t.reservations.editBookingTitle} ({editing.id})
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              <ReservationForm
                existingReservation={editing}
                onSuccess={() => setEditing(null)}
                onCancel={() => setEditing(null)}
              />
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={t.reservations.cancelConfirmTitle}
        message={
          cancelTarget
            ? formatTemplate(t.reservations.cancelConfirmText, {
                id: cancelTarget.id,
                guest: cancelTarget.guestName,
              })
            : ''
        }
        confirmLabel={t.reservations.cancelBooking}
        cancelLabel={t.common.close}
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) cancelReservation(cancelTarget.id);
          setCancelTarget(null);
        }}
      />
    </div>
  );
};
