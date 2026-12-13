import React from 'react';
import {
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  XCircle,
  Wrench,
  CalendarClock,
  DoorOpen,
} from 'lucide-react';
import { BookingStatus, RoomStatus } from '../../types/hotel';
import { useHotel } from '../../context/HotelContext';

export const BookingStatusLabel: React.FC<{ status: BookingStatus }> = ({ status }) => {
  const { t } = useHotel();
  const label = t.bookingStatuses[status];

  const config: Record<BookingStatus, { color: string; icon: React.ReactNode }> = {
    Pending: {
      color: 'text-amber-700',
      icon: <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />,
    },
    Confirmed: {
      color: 'text-teal-700',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />,
    },
    'Checked-in': {
      color: 'text-[#0F2744]',
      icon: <LogIn className="w-3.5 h-3.5 text-[#0F2744] shrink-0" />,
    },
    'Checked-out': {
      color: 'text-slate-600',
      icon: <LogOut className="w-3.5 h-3.5 text-slate-500 shrink-0" />,
    },
    Cancelled: {
      color: 'text-red-700',
      icon: <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />,
    },
  };

  const current = config[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${current.color}`}>
      {current.icon}
      <span>{label}</span>
    </span>
  );
};

export const RoomStatusLabel: React.FC<{ status: RoomStatus }> = ({ status }) => {
  const { t } = useHotel();
  const label = t.roomStatuses[status];

  const config: Record<RoomStatus, { color: string; icon: React.ReactNode }> = {
    Available: {
      color: 'text-teal-700',
      icon: <DoorOpen className="w-3.5 h-3.5 text-teal-600 shrink-0" />,
    },
    Occupied: {
      color: 'text-[#0F2744]',
      icon: <LogIn className="w-3.5 h-3.5 text-[#0F2744] shrink-0" />,
    },
    Reserved: {
      color: 'text-amber-700',
      icon: <CalendarClock className="w-3.5 h-3.5 text-amber-600 shrink-0" />,
    },
    Maintenance: {
      color: 'text-red-700',
      icon: <Wrench className="w-3.5 h-3.5 text-red-600 shrink-0" />,
    },
  };

  const current = config[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${current.color}`}>
      {current.icon}
      <span>{label}</span>
    </span>
  );
};
