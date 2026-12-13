import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { addDays, format } from 'date-fns';
import { Search, Users, CalendarDays, BedDouble, ArrowRight } from 'lucide-react';
import { useHotel } from '../context/HotelContext';
import { RoomType } from '../types/hotel';
import {
  calculateNights,
  formatCurrency,
  getTodayStr,
  isRoomAvailable,
} from '../services/hotelLogic';
import { RoomImage } from '../components/ui/RoomImage';
import { formatTemplate } from '../i18n/translations';

const ROOM_TYPES: RoomType[] = ['Standard', 'Deluxe', 'Superior', 'Family Room', 'Suite'];

interface AvailabilitySearchPageProps {
  embedded?: boolean;
  onSelectRoom?: (params: {
    roomId: string;
    checkInDate: string;
    checkOutDate: string;
    adults: number;
    children: number;
  }) => void;
}

export const AvailabilitySearchPage: React.FC<AvailabilitySearchPageProps> = ({
  embedded = false,
  onSelectRoom,
}) => {
  const { db, t, markDemoStep } = useHotel();
  const navigate = useNavigate();

  const [checkInDate, setCheckInDate] = useState(getTodayStr());
  const [checkOutDate, setCheckOutDate] = useState(
    format(addDays(new Date(), 2), 'yyyy-MM-dd')
  );
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [roomType, setRoomType] = useState<string>('ALL');

  useEffect(() => {
    markDemoStep('searchedRooms');
  }, [markDemoStep]);

  const nights = calculateNights(checkInDate, checkOutDate);
  const totalGuests = adults + children;
  const datesValid = Boolean(checkInDate && checkOutDate && nights > 0 && checkInDate >= getTodayStr());

  const availableRooms = useMemo(() => {
    if (!db || !datesValid) return [];
    return db.rooms.filter((room) => {
      if (roomType !== 'ALL' && room.roomType !== roomType) return false;
      if (room.capacity < totalGuests) return false;
      const check = isRoomAvailable(
        room.id,
        checkInDate,
        checkOutDate,
        db.reservations,
        db.rooms
      );
      return check.available;
    });
  }, [db, datesValid, roomType, totalGuests, checkInDate, checkOutDate]);

  if (!db) return null;
  const currency = db.settings.currency;

  const handleBookNow = (roomId: string) => {
    const payload = {
      roomId,
      checkInDate,
      checkOutDate,
      adults,
      children,
    };
    if (onSelectRoom) {
      onSelectRoom(payload);
    } else {
      navigate('/new-booking', { state: { prefill: payload } });
    }
  };

  return (
    <div className="space-y-6">
      {!embedded && (
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {t.availability.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t.availability.subtitle}</p>
        </div>
      )}

      {/* Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t.reservations.checkInDate}
            </label>
            <input
              type="date"
              min={getTodayStr()}
              value={checkInDate}
              onChange={(e) => setCheckInDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t.reservations.checkOutDate}
            </label>
            <input
              type="date"
              min={checkInDate || getTodayStr()}
              value={checkOutDate}
              onChange={(e) => setCheckOutDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.reservations.adults}
              </label>
              <input
                type="number"
                min={1}
                max={8}
                value={adults}
                onChange={(e) => setAdults(Math.max(1, Number(e.target.value)))}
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
                max={6}
                value={children}
                onChange={(e) => setChildren(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t.reservations.roomType}
            </label>
            <select
              value={roomType}
              onChange={(e) => setRoomType(e.target.value)}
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

          <div className="flex items-center justify-between sm:justify-end gap-3 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">
            <span className="flex items-center gap-1.5 text-slate-600">
              <CalendarDays className="w-4 h-4 text-teal-600" />
              <strong className="text-slate-900 tabular-nums">{nights}</strong>{' '}
              {t.reservations.nights}
            </span>
            <Search className="w-4 h-4 text-[#0F2744]" />
          </div>
        </div>
      </div>

      {/* Results */}
      {!datesValid ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-center">
          <h3 className="text-sm font-semibold text-amber-900">{t.availability.invalidDatesTitle}</h3>
          <p className="text-xs text-amber-800 mt-1">{t.availability.invalidDatesDesc}</p>
        </div>
      ) : availableRooms.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <BedDouble className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900">{t.availability.noRoomsAvailable}</h3>
          <p className="text-sm text-slate-500 mt-1">{t.availability.noRoomsDesc}</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="text-sm font-semibold text-slate-700">
            {formatTemplate(t.availability.availableRoomsFound, {
              count: availableRooms.length,
              nights,
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {availableRooms.map((room) => {
              const totalStayPrice = room.pricePerNight * nights;
              return (
                <div
                  key={room.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-teal-600/50 transition-colors"
                >
                  <div className="aspect-[4/3] w-full bg-slate-100">
                    <RoomImage
                      src={room.imageUrl}
                      roomType={room.roomType}
                      alt={`${room.roomType} #${room.roomNumber}`}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-medium text-teal-700">
                          {t.roomTypes[room.roomType]}
                        </span>
                        <span className="tabular-nums">
                          #{room.roomNumber} · {t.rooms.floor} {room.floor}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 mt-1">
                        {t.roomTypes[room.roomType]} #{room.roomNumber}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">
                        {room.description}
                      </p>

                      <div className="mt-3 flex items-center gap-3 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          {formatTemplate(t.rooms.guestsMax, { count: room.capacity })}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{room.bedType}</span>
                      </div>

                      <div className="mt-2 text-xs text-slate-500">
                        {room.facilities.join(' · ')}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-end justify-between gap-3">
                      <div>
                        <div className="text-xs text-slate-500">
                          <span className="font-mono-num font-semibold text-slate-700">
                            {formatCurrency(room.pricePerNight, currency)}
                          </span>{' '}
                          {t.rooms.perNight}
                        </div>
                        <div className="text-base font-bold text-[#0F2744] font-mono-num mt-0.5">
                          {formatCurrency(totalStayPrice, currency)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {formatTemplate(t.availability.totalForStay, { nights })}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleBookNow(room.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F2744] hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>{t.availability.bookNow}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
