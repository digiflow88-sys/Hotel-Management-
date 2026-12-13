import React, { useEffect, useMemo, useState } from 'react';
import { format, startOfMonth } from 'date-fns';
import { Printer, Download, BarChart3 } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useHotel } from '../context/HotelContext';
import { BookingStatus, RoomType } from '../types/hotel';
import { exportToCsv, formatCurrency, getTodayStr } from '../services/hotelLogic';
import { BookingStatusLabel, RoomStatusLabel } from '../components/ui/StatusText';

type ReportType =
  | 'dailyBooking'
  | 'monthlyBooking'
  | 'roomOccupancy'
  | 'revenueReport'
  | 'outstandingPayments'
  | 'guestReport'
  | 'expenseReport'
  | 'profitSummary';

const ROOM_TYPES: RoomType[] = ['Standard', 'Deluxe', 'Superior', 'Family Room', 'Suite'];
const BOOKING_STATUSES: BookingStatus[] = [
  'Pending',
  'Confirmed',
  'Checked-in',
  'Checked-out',
  'Cancelled',
];

export const ReportsPage: React.FC = () => {
  const { db, t, markDemoStep } = useHotel();

  const [reportType, setReportType] = useState<ReportType>('profitSummary');
  const [dateFrom, setDateFrom] = useState(
    format(startOfMonth(new Date()), 'yyyy-MM-dd')
  );
  const [dateTo, setDateTo] = useState(getTodayStr());
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>('ALL');

  useEffect(() => {
    markDemoStep('generatedReport');
  }, [markDemoStep]);

  // Adjust sensible default date bounds when switching between Daily vs Monthly/Range
  const handleSelectReport = (next: ReportType) => {
    setReportType(next);
    if (next === 'dailyBooking') {
      const today = getTodayStr();
      setDateFrom(today);
      setDateTo(today);
    } else if (next === 'monthlyBooking' || next === 'profitSummary') {
      setDateFrom(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
      setDateTo(format(new Date(), 'yyyy-MM-dd'));
    }
  };

  const filteredBookings = useMemo(() => {
    if (!db) return [];
    return db.reservations.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (roomTypeFilter !== 'ALL' && r.roomType !== roomTypeFilter) return false;
      if (dateFrom && r.checkInDate < dateFrom) return false;
      if (dateTo && r.checkInDate > dateTo) return false;
      return true;
    });
  }, [db, statusFilter, roomTypeFilter, dateFrom, dateTo]);

  const filteredPayments = useMemo(() => {
    if (!db) return [];
    return db.payments.filter((p) => {
      if (dateFrom && p.paymentDate < dateFrom) return false;
      if (dateTo && p.paymentDate > dateTo) return false;
      if (roomTypeFilter !== 'ALL' || statusFilter !== 'ALL') {
        const linked = db.reservations.find((r) => r.id === p.bookingId);
        if (!linked) return false;
        if (roomTypeFilter !== 'ALL' && linked.roomType !== roomTypeFilter) return false;
        if (statusFilter !== 'ALL' && linked.status !== statusFilter) return false;
      }
      return true;
    });
  }, [db, dateFrom, dateTo, roomTypeFilter, statusFilter]);

  const filteredExpenses = useMemo(() => {
    if (!db) return [];
    return db.expenses.filter((e) => {
      if (dateFrom && e.date < dateFrom) return false;
      if (dateTo && e.date > dateTo) return false;
      return true;
    });
  }, [db, dateFrom, dateTo]);

  if (!db) return null;
  const currency = db.settings.currency;

  const nonCancelledBookings = filteredBookings.filter((r) => r.status !== 'Cancelled');
  const bookingValueTotal = nonCancelledBookings.reduce((sum, r) => sum + r.totalAmount, 0);
  const moneyReceivedTotal = filteredPayments.reduce((sum, p) => sum + p.amount, 0);
  const expensesTotal = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
  const netProfit = moneyReceivedTotal - expensesTotal;

  const reportTabs: Array<{ id: ReportType; label: string }> = [
    { id: 'dailyBooking', label: t.reports.dailyBooking },
    { id: 'monthlyBooking', label: t.reports.monthlyBooking },
    { id: 'roomOccupancy', label: t.reports.roomOccupancy },
    { id: 'revenueReport', label: t.reports.revenueReport },
    { id: 'outstandingPayments', label: t.reports.outstandingPayments },
    { id: 'guestReport', label: t.reports.guestReport },
    { id: 'expenseReport', label: t.reports.expenseReport },
    { id: 'profitSummary', label: t.reports.profitSummary },
  ];

  // Chart data derived per active report with explicit TypeScript shapes
  const occupancyChartData = useMemo(
    () =>
      ROOM_TYPES.filter((rt) => roomTypeFilter === 'ALL' || rt === roomTypeFilter).map((rt) => {
        const rms = db.rooms.filter((r) => r.roomType === rt);
        return {
          name: t.roomTypes[rt],
          Available: rms.filter((r) => r.status === 'Available').length,
          Occupied: rms.filter((r) => r.status === 'Occupied').length,
          Reserved: rms.filter((r) => r.status === 'Reserved').length,
        };
      }),
    [db.rooms, roomTypeFilter, t]
  );

  const amountChartData = useMemo(() => {
    if (reportType === 'expenseReport') {
      const grouped: Record<string, number> = {};
      for (const e of filteredExpenses) {
        const label = t.expenseCategories[e.category];
        grouped[label] = (grouped[label] || 0) + e.amount;
      }
      return Object.entries(grouped).map(([name, amount]) => ({ name, amount }));
    }
    return [
      { name: t.reports.bookingValueTotal, amount: bookingValueTotal },
      { name: t.reports.moneyReceivedTotal, amount: moneyReceivedTotal },
      { name: t.reports.recordedExpensesTotal, amount: expensesTotal },
      { name: t.reports.netProfitSummary, amount: Math.max(0, netProfit) },
    ];
  }, [
    reportType,
    filteredExpenses,
    t,
    bookingValueTotal,
    moneyReceivedTotal,
    expensesTotal,
    netProfit,
  ]);

  const bookedVsReceivedChartData = useMemo(
    () =>
      ROOM_TYPES.filter((rt) => roomTypeFilter === 'ALL' || rt === roomTypeFilter).map((rt) => {
        const matching = nonCancelledBookings.filter((r) => r.roomType === rt);
        return {
          name: t.roomTypes[rt],
          booked: matching.reduce((s, r) => s + r.totalAmount, 0),
          received: matching.reduce((s, r) => s + r.advancePayment, 0),
        };
      }),
    [nonCancelledBookings, roomTypeFilter, t]
  );

  const handleExportCsv = () => {
    if (
      reportType === 'dailyBooking' ||
      reportType === 'monthlyBooking' ||
      reportType === 'outstandingPayments'
    ) {
      const rows = (
        reportType === 'outstandingPayments'
          ? db.reservations.filter(
              (r) =>
                r.status !== 'Cancelled' &&
                r.balanceAmount > 0 &&
                (roomTypeFilter === 'ALL' || r.roomType === roomTypeFilter)
            )
          : filteredBookings
      ).map((r) => [
        r.id,
        r.guestName,
        r.roomNumber,
        r.roomType,
        r.checkInDate,
        r.checkOutDate,
        r.nights,
        r.totalAmount,
        r.advancePayment,
        r.balanceAmount,
        r.status,
      ]);
      exportToCsv(
        `digiflow_${reportType}_${getTodayStr()}`,
        [
          'Booking ID',
          'Guest',
          'Room',
          'Room Type',
          'Check-in',
          'Check-out',
          'Nights',
          'Total Value',
          'Received',
          'Balance',
          'Status',
        ],
        rows
      );
    } else if (reportType === 'roomOccupancy') {
      const rooms = db.rooms.filter(
        (r) => roomTypeFilter === 'ALL' || r.roomType === roomTypeFilter
      );
      exportToCsv(
        `digiflow_room_occupancy_${getTodayStr()}`,
        ['Room ID', 'Room Number', 'Room Type', 'Floor', 'Capacity', 'Rate', 'Status'],
        rooms.map((r) => [
          r.id,
          r.roomNumber,
          r.roomType,
          r.floor,
          r.capacity,
          r.pricePerNight,
          r.status,
        ])
      );
    } else if (reportType === 'revenueReport') {
      exportToCsv(
        `digiflow_revenue_${getTodayStr()}`,
        ['Payment ID', 'Booking ID', 'Guest', 'Date', 'Method', 'Amount', 'Reference'],
        filteredPayments.map((p) => [
          p.id,
          p.bookingId,
          p.guestName,
          p.paymentDate,
          p.paymentMethod,
          p.amount,
          p.referenceNumber,
        ])
      );
    } else if (reportType === 'expenseReport') {
      exportToCsv(
        `digiflow_expenses_${getTodayStr()}`,
        ['Expense ID', 'Date', 'Category', 'Description', 'Method', 'Amount'],
        filteredExpenses.map((e) => [
          e.id,
          e.date,
          e.category,
          e.description,
          e.paymentMethod,
          e.amount,
        ])
      );
    } else if (reportType === 'guestReport') {
      exportToCsv(
        `digiflow_guests_${getTodayStr()}`,
        ['Guest ID', 'Full Name', 'Contact', 'Email', 'Nationality', 'Stays', 'Total Value'],
        db.guests.map((g) => {
          const stays = db.reservations.filter(
            (r) => r.guestId === g.id && r.status !== 'Cancelled'
          );
          const spent = stays.reduce((s, r) => s + r.totalAmount, 0);
          return [g.id, g.fullName, g.contactNumber, g.email, g.nationality, stays.length, spent];
        })
      );
    } else {
      exportToCsv(
        `digiflow_profit_summary_${getTodayStr()}`,
        ['Metric', 'Amount'],
        [
          ['Total Booking Value (Contracted)', bookingValueTotal],
          ['Money Actually Received', moneyReceivedTotal],
          ['Recorded Expenses', expensesTotal],
          ['Net Profit (Received - Expenses)', netProfit],
        ]
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Screen Header */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t.reports.title}</h1>
          <p className="text-sm text-slate-600 mt-1">{t.reports.subtitle}</p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.reports.exportCsv}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F2744] hover:bg-[#193B66] rounded-lg cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t.reports.printReport}</span>
          </button>
        </div>
      </div>

      {/* Print-Only Formal Header */}
      <div className="print-only border-b border-slate-300 pb-4 mb-4">
        <div className="flex items-baseline justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{db.settings.hotelName}</h1>
            <p className="text-xs text-slate-600">{db.settings.hotelAddress}</p>
          </div>
          <div className="text-right text-xs text-slate-600">
            <div className="font-bold text-slate-900">
              {reportTabs.find((tab) => tab.id === reportType)?.label}
            </div>
            <div>
              {dateFrom || 'Start'} → {dateTo || 'End'}
            </div>
          </div>
        </div>
      </div>

      {/* Report Type Selector */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {reportTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectReport(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                reportType === tab.id
                  ? 'bg-[#0F2744] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              {t.reports.dateFrom}
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              {t.reports.dateTo}
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              {t.reports.bookingStatus}
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="ALL">{t.common.all}</option>
              {BOOKING_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {t.bookingStatuses[st]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              {t.reports.roomType}
            </label>
            <select
              value={roomTypeFilter}
              onChange={(e) => setRoomTypeFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="ALL">{t.common.all}</option>
              {ROOM_TYPES.map((rt) => (
                <option key={rt} value={rt}>
                  {t.roomTypes[rt]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Financial Totals Clarity Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 font-medium">{t.reports.bookingValueTotal}</p>
          <p className="text-xl font-bold text-[#0F2744] font-mono-num mt-1">
            {formatCurrency(bookingValueTotal, currency)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 font-medium">{t.reports.moneyReceivedTotal}</p>
          <p className="text-xl font-bold text-teal-700 font-mono-num mt-1">
            {formatCurrency(moneyReceivedTotal, currency)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 font-medium">{t.reports.recordedExpensesTotal}</p>
          <p className="text-xl font-bold text-slate-900 font-mono-num mt-1">
            {formatCurrency(expensesTotal, currency)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 font-medium">{t.reports.netProfitSummary}</p>
          <p
            className={`text-xl font-bold font-mono-num mt-1 ${
              netProfit >= 0 ? 'text-teal-700' : 'text-red-600'
            }`}
          >
            {formatCurrency(netProfit, currency)}
          </p>
        </div>
      </div>

      <p className="text-xs text-slate-600 bg-slate-100/80 border border-slate-200 rounded-lg px-4 py-2.5">
        {t.reports.distinctionNote}
      </p>

      {/* Visual Chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-teal-600" />
            <span>{reportTabs.find((tab) => tab.id === reportType)?.label}</span>
          </h2>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {reportType === 'roomOccupancy' ? (
              <BarChart data={occupancyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Occupied" name={t.roomStatuses.Occupied} fill="#0F2744" />
                <Bar dataKey="Reserved" name={t.roomStatuses.Reserved} fill="#D97706" />
                <Bar dataKey="Available" name={t.roomStatuses.Available} fill="#0D9488" />
              </BarChart>
            ) : reportType === 'expenseReport' || reportType === 'profitSummary' ? (
              <BarChart data={amountChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip formatter={(v) => formatCurrency(Number(v ?? 0), currency)} />
                <Bar dataKey="amount" name={t.common.amount} fill="#0D9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            ) : (
              <BarChart data={bookedVsReceivedChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip formatter={(v) => formatCurrency(Number(v ?? 0), currency)} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="booked" name={t.reports.bookingValueTotal} fill="#0F2744" radius={[4, 4, 0, 0]} />
                <Bar dataKey="received" name={t.reports.moneyReceivedTotal} fill="#0D9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Detailed Report Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 overflow-x-auto">
        {reportType === 'roomOccupancy' ? (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2 pr-3">{t.rooms.roomNumber}</th>
                <th className="py-2 px-3">{t.rooms.roomType}</th>
                <th className="py-2 px-3">{t.rooms.floor}</th>
                <th className="py-2 px-3">{t.rooms.capacity}</th>
                <th className="py-2 px-3 text-right">{t.rooms.pricePerNight}</th>
                <th className="py-2 pl-3">{t.common.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {db.rooms
                .filter((r) => roomTypeFilter === 'ALL' || r.roomType === roomTypeFilter)
                .map((rm) => (
                  <tr key={rm.id}>
                    <td className="py-2.5 pr-3 font-mono-num font-semibold text-[#0F2744]">
                      #{rm.roomNumber}
                    </td>
                    <td className="py-2.5 px-3">{t.roomTypes[rm.roomType]}</td>
                    <td className="py-2.5 px-3 tabular-nums">{rm.floor}</td>
                    <td className="py-2.5 px-3 tabular-nums">{rm.capacity}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num">
                      {formatCurrency(rm.pricePerNight, currency)}
                    </td>
                    <td className="py-2.5 pl-3">
                      <RoomStatusLabel status={rm.status} />
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        ) : reportType === 'revenueReport' ? (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2 pr-3">{t.payments.paymentId}</th>
                <th className="py-2 px-3">{t.payments.bookingId}</th>
                <th className="py-2 px-3">{t.payments.guestName}</th>
                <th className="py-2 px-3">{t.payments.paymentDate}</th>
                <th className="py-2 px-3">{t.payments.paymentMethod}</th>
                <th className="py-2 pl-3 text-right">{t.payments.amount}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayments.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 pr-3 font-mono-num text-xs font-semibold text-[#0F2744]">
                    {p.id}
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-xs">{p.bookingId}</td>
                  <td className="py-2.5 px-3">{p.guestName}</td>
                  <td className="py-2.5 px-3 font-mono-num text-xs">{p.paymentDate}</td>
                  <td className="py-2.5 px-3 text-xs">{t.paymentMethods[p.paymentMethod]}</td>
                  <td className="py-2.5 pl-3 text-right font-mono-num font-semibold text-teal-700">
                    {formatCurrency(p.amount, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : reportType === 'expenseReport' ? (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2 pr-3">{t.expenses.expenseId}</th>
                <th className="py-2 px-3">{t.expenses.date}</th>
                <th className="py-2 px-3">{t.expenses.category}</th>
                <th className="py-2 px-3">{t.expenses.description}</th>
                <th className="py-2 pl-3 text-right">{t.expenses.amount}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredExpenses.map((e) => (
                <tr key={e.id}>
                  <td className="py-2.5 pr-3 font-mono-num text-xs font-semibold text-[#0F2744]">
                    {e.id}
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-xs">{e.date}</td>
                  <td className="py-2.5 px-3 text-xs">{t.expenseCategories[e.category]}</td>
                  <td className="py-2.5 px-3">{e.description}</td>
                  <td className="py-2.5 pl-3 text-right font-mono-num font-semibold">
                    {formatCurrency(e.amount, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : reportType === 'guestReport' ? (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2 pr-3">{t.guests.guestId}</th>
                <th className="py-2 px-3">{t.guests.fullName}</th>
                <th className="py-2 px-3">{t.guests.contactNumber}</th>
                <th className="py-2 px-3">{t.guests.nationality}</th>
                <th className="py-2 px-3 text-right">{t.guests.totalStays}</th>
                <th className="py-2 pl-3 text-right">{t.guests.totalSpent}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {db.guests.map((g) => {
                const stays = db.reservations.filter(
                  (r) =>
                    (r.guestId === g.id ||
                      r.guestName.toLowerCase() === g.fullName.toLowerCase()) &&
                    r.status !== 'Cancelled'
                );
                const total = stays.reduce((s, r) => s + r.totalAmount, 0);
                return (
                  <tr key={g.id}>
                    <td className="py-2.5 pr-3 font-mono-num text-xs font-semibold text-[#0F2744]">
                      {g.id}
                    </td>
                    <td className="py-2.5 px-3 font-medium">{g.fullName}</td>
                    <td className="py-2.5 px-3 font-mono-num text-xs">{g.contactNumber}</td>
                    <td className="py-2.5 px-3 text-xs">{g.nationality}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{stays.length}</td>
                    <td className="py-2.5 pl-3 text-right font-mono-num font-semibold">
                      {formatCurrency(total, currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2 pr-3">{t.reservations.bookingId}</th>
                <th className="py-2 px-3">{t.reservations.guestName}</th>
                <th className="py-2 px-3">{t.reservations.roomNumber}</th>
                <th className="py-2 px-3">{t.reservations.checkInDate}</th>
                <th className="py-2 px-3 text-right">{t.reservations.totalAmount}</th>
                <th className="py-2 px-3 text-right">{t.reservations.paidToDate}</th>
                <th className="py-2 px-3 text-right">{t.reservations.balanceAmount}</th>
                <th className="py-2 pl-3">{t.common.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(reportType === 'outstandingPayments'
                ? db.reservations.filter(
                    (r) =>
                      r.status !== 'Cancelled' &&
                      r.balanceAmount > 0 &&
                      (roomTypeFilter === 'ALL' || r.roomType === roomTypeFilter)
                  )
                : filteredBookings
              ).map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5 pr-3 font-mono-num text-xs font-semibold text-[#0F2744]">
                    {r.id}
                  </td>
                  <td className="py-2.5 px-3 font-medium">{r.guestName}</td>
                  <td className="py-2.5 px-3 text-xs">
                    #{r.roomNumber} · {t.roomTypes[r.roomType]}
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-xs">{r.checkInDate}</td>
                  <td className="py-2.5 px-3 text-right font-mono-num text-xs">
                    {formatCurrency(r.totalAmount, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-num text-xs text-teal-700">
                    {formatCurrency(r.advancePayment, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-num text-xs font-semibold text-amber-800">
                    {formatCurrency(r.balanceAmount, currency)}
                  </td>
                  <td className="py-2.5 pl-3">
                    <BookingStatusLabel status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
