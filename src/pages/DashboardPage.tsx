import React, { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BedDouble,
  DoorOpen,
  LogIn,
  LogOut,
  CalendarCheck,
  CalendarClock,
  TrendingUp,
  ArrowRight,
  CreditCard,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { format } from 'date-fns';
import { useHotel } from '../context/HotelContext';
import { formatCurrency, getTodayStr } from '../services/hotelLogic';
import { BookingStatusLabel } from '../components/ui/StatusText';
import { BookingStatus, RoomType } from '../types/hotel';

const ROOM_TYPES: RoomType[] = ['Standard', 'Deluxe', 'Superior', 'Family Room', 'Suite'];
const STATUS_COLORS: Record<BookingStatus, string> = {
  Confirmed: '#0D9488',
  'Checked-in': '#0F2744',
  Pending: '#D97706',
  'Checked-out': '#64748B',
  Cancelled: '#DC2626',
};

export const DashboardPage: React.FC = () => {
  const { db, t, markDemoStep } = useHotel();
  const navigate = useNavigate();

  useEffect(() => {
    markDemoStep('viewedDashboard');
  }, [markDemoStep]);

  const today = getTodayStr();
  const currentMonthKey = format(new Date(), 'yyyy-MM');
  const currentMonthLabel = format(new Date(), 'MMM yyyy');

  const stats = useMemo(() => {
    if (!db) return null;
    const totalRooms = db.rooms.length;
    const availableRooms = db.rooms.filter((r) => r.status === 'Available').length;
    const occupiedRooms = db.rooms.filter((r) => r.status === 'Occupied').length;
    const reservedRooms = db.rooms.filter((r) => r.status === 'Reserved').length;

    const todayCheckIns = db.reservations.filter(
      (r) =>
        r.checkInDate === today &&
        (r.status === 'Confirmed' || r.status === 'Pending' || r.status === 'Checked-in')
    );
    const todayCheckOuts = db.reservations.filter(
      (r) => r.checkOutDate === today && (r.status === 'Checked-in' || r.status === 'Checked-out')
    );

    const totalBookings = db.reservations.filter((r) => r.status !== 'Cancelled').length;

    const monthlyRevenue = db.payments
      .filter((p) => p.paymentDate.startsWith(currentMonthKey))
      .reduce((sum, p) => sum + p.amount, 0);

    const monthlyExpenses = db.expenses
      .filter((e) => e.date.startsWith(currentMonthKey))
      .reduce((sum, e) => sum + e.amount, 0);

    const monthlyBookingsCount = db.reservations.filter(
      (r) => r.createdAt.startsWith(currentMonthKey) && r.status !== 'Cancelled'
    ).length;

    return {
      totalRooms,
      availableRooms,
      occupiedRooms,
      reservedRooms,
      todayCheckIns,
      todayCheckOuts,
      totalBookings,
      monthlyRevenue,
      monthlyExpenses,
      monthlyBookingsCount,
    };
  }, [db, today, currentMonthKey]);

  const revenueChartData = useMemo(() => {
    if (!db || !stats) return [];
    return [
      ...db.historicalRevenue,
      {
        monthKey: currentMonthKey,
        label: currentMonthLabel,
        revenue: stats.monthlyRevenue,
        expenses: stats.monthlyExpenses,
        bookingsCount: stats.monthlyBookingsCount,
      },
    ];
  }, [db, stats, currentMonthKey, currentMonthLabel]);

  const occupancyByTypeData = useMemo(() => {
    if (!db) return [];
    return ROOM_TYPES.map((rt) => {
      const ofType = db.rooms.filter((r) => r.roomType === rt);
      return {
        name: t.roomTypes[rt],
        Available: ofType.filter((r) => r.status === 'Available').length,
        Occupied: ofType.filter((r) => r.status === 'Occupied').length,
        Reserved: ofType.filter((r) => r.status === 'Reserved').length,
      };
    });
  }, [db, t]);

  const statusDistributionData = useMemo(() => {
    if (!db) return [];
    const statuses: BookingStatus[] = [
      'Confirmed',
      'Checked-in',
      'Pending',
      'Checked-out',
      'Cancelled',
    ];
    return statuses
      .map((status) => ({
        status,
        name: t.bookingStatuses[status],
        value: db.reservations.filter((r) => r.status === status).length,
        color: STATUS_COLORS[status],
      }))
      .filter((item) => item.value > 0);
  }, [db, t]);

  if (!db || !stats) return null;

  const currency = db.settings.currency;
  const recentReservations = [...db.reservations]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
    .slice(0, 6);

  const recentPayments = [...db.payments]
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
    .slice(0, 4);

  const kpiCards = [
    {
      label: t.dashboard.totalRooms,
      value: stats.totalRooms,
      icon: BedDouble,
      accent: 'text-[#0F2744]',
      bg: 'bg-slate-100',
    },
    {
      label: t.dashboard.availableRooms,
      value: stats.availableRooms,
      icon: DoorOpen,
      accent: 'text-teal-700',
      bg: 'bg-teal-50',
    },
    {
      label: t.dashboard.occupiedRooms,
      value: stats.occupiedRooms,
      icon: LogIn,
      accent: 'text-[#0F2744]',
      bg: 'bg-blue-50',
    },
    {
      label: t.dashboard.reservedRooms,
      value: stats.reservedRooms,
      icon: CalendarClock,
      accent: 'text-amber-700',
      bg: 'bg-amber-50',
    },
    {
      label: t.dashboard.todayCheckIns,
      value: stats.todayCheckIns.length,
      icon: LogIn,
      accent: 'text-teal-700',
      bg: 'bg-teal-50',
    },
    {
      label: t.dashboard.todayCheckOuts,
      value: stats.todayCheckOuts.length,
      icon: LogOut,
      accent: 'text-slate-700',
      bg: 'bg-slate-100',
    },
    {
      label: t.dashboard.totalBookings,
      value: stats.totalBookings,
      icon: CalendarCheck,
      accent: 'text-[#0F2744]',
      bg: 'bg-slate-100',
    },
    {
      label: t.dashboard.monthlyRevenue,
      value: formatCurrency(stats.monthlyRevenue, currency),
      icon: TrendingUp,
      accent: 'text-teal-700',
      bg: 'bg-teal-50',
      isMonetary: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t.dashboard.title}</h1>
          <p className="text-sm text-slate-600 mt-1">{t.dashboard.subtitle}</p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/availability')}
            className="px-3.5 py-2 text-xs font-semibold text-[#0F2744] bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {t.nav.availabilitySearch}
          </button>
          <button
            type="button"
            onClick={() => navigate('/front-desk')}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {t.dashboard.openFrontDesk}
          </button>
        </div>
      </div>

      {/* 8 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 truncate">{card.label}</p>
                <p
                  className={`mt-2 font-bold text-slate-900 tabular-nums ${
                    card.isMonetary ? 'text-xl' : 'text-2xl'
                  }`}
                >
                  {card.value}
                </p>
              </div>
              <div className={`p-2.5 rounded-lg shrink-0 ${card.bg}`}>
                <Icon className={`w-5 h-5 ${card.accent}`} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row 1: Monthly Revenue & Booking Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              {t.dashboard.monthlyRevenueChart}
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">{currency}</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueChartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F2744" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#0F2744" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value ?? 0), currency)}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name={t.dashboard.revenueLabel}
                  stroke="#0D9488"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#revGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name={t.dashboard.expensesLabel}
                  stroke="#0F2744"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#expGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              {t.dashboard.bookingTrendsChart}
            </h2>
            <span className="text-xs text-slate-500">6 Months</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenueChartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="bookingsCount"
                  name={t.dashboard.bookingsLabel}
                  stroke="#0F2744"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#0D9488', strokeWidth: 2, stroke: '#fff' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Room Occupancy & Booking Status Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            {t.dashboard.roomOccupancyChart}
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={occupancyByTypeData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Occupied" name={t.roomStatuses.Occupied} stackId="a" fill="#0F2744" />
                <Bar dataKey="Reserved" name={t.roomStatuses.Reserved} stackId="a" fill="#D97706" />
                <Bar dataKey="Available" name={t.roomStatuses.Available} stackId="a" fill="#0D9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            {t.dashboard.bookingStatusChart}
          </h2>
          <div className="h-64 w-full flex flex-col sm:flex-row items-center">
            <div className="w-full sm:w-3/5 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistributionData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={2}
                  >
                    {statusDistributionData.map((entry) => (
                      <Cell key={entry.status} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full sm:w-2/5 space-y-2 text-xs">
              {statusDistributionData.map((item) => (
                <div key={item.status} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-700 truncate">{item.name}</span>
                  </div>
                  <span className="font-semibold text-slate-900 tabular-nums">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Reservations & Today's Activities */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recent Reservations Table */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              {t.dashboard.recentReservations}
            </h2>
            <button
              type="button"
              onClick={() => navigate('/reservations')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap cursor-pointer"
            >
              <span>{t.dashboard.viewAll}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-3">{t.reservations.bookingId}</th>
                  <th className="py-2.5 px-3">{t.reservations.guestName}</th>
                  <th className="py-2.5 px-3">{t.reservations.roomNumber}</th>
                  <th className="py-2.5 px-3">{t.reservations.checkInDate}</th>
                  <th className="py-2.5 px-3">{t.reservations.checkOutDate}</th>
                  <th className="py-2.5 px-3 text-right">{t.common.amount}</th>
                  <th className="py-2.5 pl-3">{t.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentReservations.map((res) => (
                  <tr
                    key={res.id}
                    onClick={() => navigate('/reservations')}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 pr-3 font-mono-num text-xs font-semibold text-[#0F2744]">
                      {res.id}
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-900 whitespace-nowrap">
                      {res.guestName}
                    </td>
                    <td className="py-3 px-3 text-slate-700 tabular-nums whitespace-nowrap">
                      #{res.roomNumber} · {t.roomTypes[res.roomType]}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 font-mono-num whitespace-nowrap">
                      {res.checkInDate}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 font-mono-num whitespace-nowrap">
                      {res.checkOutDate}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-xs font-semibold text-slate-900 whitespace-nowrap">
                      {formatCurrency(res.totalAmount, currency)}
                    </td>
                    <td className="py-3 pl-3">
                      <BookingStatusLabel status={res.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Today's Activities */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <h2 className="text-base font-semibold text-slate-900">{t.dashboard.todaysActivities}</h2>

          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-2">
              <span>{t.dashboard.arrivalsToday}</span>
              <span className="tabular-nums text-teal-700">{stats.todayCheckIns.length}</span>
            </div>
            {stats.todayCheckIns.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">{t.dashboard.noArrivalsToday}</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {stats.todayCheckIns.slice(0, 3).map((res) => (
                  <div key={res.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{res.guestName}</p>
                      <p className="text-slate-500 tabular-nums">
                        {res.id} · #{res.roomNumber}
                      </p>
                    </div>
                    <BookingStatusLabel status={res.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-2">
              <span>{t.dashboard.departuresToday}</span>
              <span className="tabular-nums text-[#0F2744]">{stats.todayCheckOuts.length}</span>
            </div>
            {stats.todayCheckOuts.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">{t.dashboard.noDeparturesToday}</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {stats.todayCheckOuts.slice(0, 3).map((res) => (
                  <div key={res.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{res.guestName}</p>
                      <p className="text-slate-500 tabular-nums">
                        {res.id} · #{res.roomNumber}
                      </p>
                    </div>
                    <BookingStatusLabel status={res.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-2">
              <span>{t.dashboard.recentPayments}</span>
              <CreditCard className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <div className="divide-y divide-slate-100">
              {recentPayments.map((pay) => (
                <div key={pay.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">{pay.guestName}</p>
                    <p className="text-slate-500 tabular-nums">
                      {pay.paymentDate} · {t.paymentMethods[pay.paymentMethod]}
                    </p>
                  </div>
                  <span className="font-mono-num font-semibold text-teal-700 whitespace-nowrap">
                    {formatCurrency(pay.amount, currency)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
