import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  X,
  Users,
  Layers,
  BedDouble,
} from 'lucide-react';
import { useHotel } from '../context/HotelContext';
import { Room, RoomStatus, RoomType } from '../types/hotel';
import { formatCurrency, ROOM_TYPE_IMAGES } from '../services/hotelLogic';
import { RoomImage } from '../components/ui/RoomImage';
import { RoomStatusLabel } from '../components/ui/StatusText';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Pagination } from '../components/ui/Pagination';
import { formatTemplate } from '../i18n/translations';

const ROOM_TYPES: RoomType[] = ['Standard', 'Deluxe', 'Superior', 'Family Room', 'Suite'];
const ROOM_STATUSES: RoomStatus[] = ['Available', 'Occupied', 'Reserved', 'Maintenance'];

export const RoomManagementPage: React.FC = () => {
  const { db, t, addRoom, updateRoom, deleteRoom } = useHotel();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'number' | 'priceAsc' | 'priceDesc'>('number');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [formOpen, setFormOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [viewingRoom, setViewingRoom] = useState<Room | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Room | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Form fields
  const [roomNumber, setRoomNumber] = useState('');
  const [roomType, setRoomType] = useState<RoomType>('Standard');
  const [floor, setFloor] = useState(1);
  const [capacity, setCapacity] = useState(2);
  const [bedType, setBedType] = useState('Queen Bed');
  const [description, setDescription] = useState('');
  const [facilitiesText, setFacilitiesText] = useState('Wi-Fi, Air Conditioning, Smart TV');
  const [pricePerNight, setPricePerNight] = useState(16500);
  const [status, setStatus] = useState<RoomStatus>('Available');
  const [imageUrl, setImageUrl] = useState('');

  const filteredRooms = useMemo(() => {
    if (!db) return [];
    const q = search.trim().toLowerCase();
    const list = db.rooms.filter((r) => {
      if (typeFilter !== 'ALL' && r.roomType !== typeFilter) return false;
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.roomNumber.toLowerCase().includes(q) ||
        r.bedType.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.facilities.some((f) => f.toLowerCase().includes(q))
      );
    });

    return list.sort((a, b) => {
      if (sortBy === 'priceAsc') return a.pricePerNight - b.pricePerNight;
      if (sortBy === 'priceDesc') return b.pricePerNight - a.pricePerNight;
      return a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true });
    });
  }, [db, search, typeFilter, statusFilter, sortBy]);

  const paginatedRooms = filteredRooms.slice((page - 1) * pageSize, page * pageSize);

  if (!db) return null;
  const currency = db.settings.currency;

  const openAddModal = () => {
    setEditingRoom(null);
    setFormError(null);
    setRoomNumber('');
    setRoomType('Standard');
    setFloor(1);
    setCapacity(2);
    setBedType('Queen Bed');
    setDescription('');
    setFacilitiesText('Wi-Fi, Air Conditioning, Smart TV, Safe');
    setPricePerNight(db.settings.roomRateDefaults.Standard);
    setStatus('Available');
    setImageUrl('');
    setFormOpen(true);
  };

  const openEditModal = (room: Room) => {
    setEditingRoom(room);
    setFormError(null);
    setRoomNumber(room.roomNumber);
    setRoomType(room.roomType);
    setFloor(room.floor);
    setCapacity(room.capacity);
    setBedType(room.bedType);
    setDescription(room.description);
    setFacilitiesText(room.facilities.join(', '));
    setPricePerNight(room.pricePerNight);
    setStatus(room.status);
    setImageUrl(room.imageUrl || '');
    setFormOpen(true);
  };

  const handleRoomTypeChange = (nextType: RoomType) => {
    setRoomType(nextType);
    if (!editingRoom) {
      setPricePerNight(db.settings.roomRateDefaults[nextType]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const facilities = facilitiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      roomNumber: roomNumber.trim(),
      roomType,
      floor: Number(floor) || 1,
      capacity: Math.max(1, Number(capacity) || 1),
      bedType: bedType.trim() || 'Queen Bed',
      description: description.trim(),
      facilities,
      pricePerNight: Number(pricePerNight) || 0,
      status,
      imageUrl: imageUrl.trim() || ROOM_TYPE_IMAGES[roomType],
    };

    const res = editingRoom
      ? updateRoom({ ...payload, id: editingRoom.id })
      : addRoom(payload);

    if (!res.ok) {
      setFormError(res.error || 'Error saving room');
      return;
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t.rooms.title}</h1>
          <p className="text-sm text-slate-600 mt-1">{t.rooms.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F2744] hover:bg-[#193B66] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.rooms.addRoom}</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={t.rooms.searchPlaceholder}
            aria-label={t.common.search}
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          aria-label={t.rooms.roomType}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
        >
          <option value="ALL">{t.rooms.roomType}: {t.common.all}</option>
          {ROOM_TYPES.map((rt) => (
            <option key={rt} value={rt}>
              {t.roomTypes[rt]}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label={t.rooms.status}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
        >
          <option value="ALL">{t.rooms.status}: {t.common.all}</option>
          {ROOM_STATUSES.map((st) => (
            <option key={st} value={st}>
              {t.roomStatuses[st]}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'number' | 'priceAsc' | 'priceDesc')}
          aria-label={t.rooms.sortBy}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
        >
          <option value="number">{t.rooms.sortBy}: {t.rooms.sortNumber}</option>
          <option value="priceAsc">{t.rooms.sortPriceAsc}</option>
          <option value="priceDesc">{t.rooms.sortPriceDesc}</option>
        </select>
      </div>

      {/* Room Inventory Grid */}
      {paginatedRooms.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <BedDouble className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900">{t.common.noResults}</h3>
          <p className="text-sm text-slate-500 mt-1">{t.common.noResultsDesc}</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {paginatedRooms.map((room) => (
              <div
                key={room.id}
                className="border border-slate-200 rounded-xl overflow-hidden flex flex-col bg-white hover:border-slate-300 transition-colors"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  <RoomImage
                    src={room.imageUrl}
                    roomType={room.roomType}
                    alt={`Room ${room.roomNumber}`}
                    className="w-full h-full"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500">
                        {t.roomTypes[room.roomType]} · {t.rooms.floor} {room.floor}
                      </span>
                      <RoomStatusLabel status={room.status} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
                      #{room.roomNumber}
                    </h3>
                    <div className="flex items-center gap-3 text-xs text-slate-600 mt-1">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        {formatTemplate(t.rooms.guestsMax, { count: room.capacity })}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{room.bedType}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-2 line-clamp-2">
                      {room.facilities.join(' · ')}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono-num text-sm font-bold text-[#0F2744]">
                        {formatCurrency(room.pricePerNight, currency)}
                      </span>
                      <span className="text-xs text-slate-500"> {t.rooms.perNight}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setViewingRoom(room)}
                        className="p-1.5 text-slate-500 hover:text-[#0F2744] hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                        title={t.common.view}
                        aria-label={`${t.common.view} ${room.roomNumber}`}
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(room)}
                        className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors cursor-pointer"
                        title={t.common.edit}
                        aria-label={`${t.common.edit} ${room.roomNumber}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(room)}
                        className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                        title={t.common.delete}
                        aria-label={`${t.common.delete} ${room.roomNumber}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5">
            <Pagination
              currentPage={page}
              totalItems={filteredRooms.length}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      {/* Add / Edit Room Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingRoom ? t.rooms.editRoom : t.rooms.addRoom}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.rooms.roomNumber} *
                  </label>
                  <input
                    type="text"
                    required
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder="e.g. 206"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.rooms.roomType} *
                  </label>
                  <select
                    value={roomType}
                    onChange={(e) => handleRoomTypeChange(e.target.value as RoomType)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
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
                    {t.rooms.floor}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={floor}
                    onChange={(e) => setFloor(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.rooms.capacity}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={capacity}
                    onChange={(e) => setCapacity(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.rooms.bedType}
                  </label>
                  <input
                    type="text"
                    value={bedType}
                    onChange={(e) => setBedType(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.rooms.pricePerNight} ({currency}) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={pricePerNight}
                    onChange={(e) => setPricePerNight(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.rooms.status}
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as RoomStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {ROOM_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {t.roomStatuses[st]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.rooms.imageUrl} ({t.common.optional})
                  </label>
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder={ROOM_TYPE_IMAGES[roomType]}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.rooms.facilities}
                </label>
                <input
                  type="text"
                  value={facilitiesText}
                  onChange={(e) => setFacilitiesText(e.target.value)}
                  placeholder={t.rooms.facilitiesHint}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.rooms.description}
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0F2744] hover:bg-[#193B66] rounded-lg cursor-pointer"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Room Details Modal */}
      {viewingRoom && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-xl w-full overflow-hidden">
            <div className="aspect-[16/9] w-full bg-slate-100 relative">
              <RoomImage
                src={viewingRoom.imageUrl}
                roomType={viewingRoom.roomType}
                alt={`Room ${viewingRoom.roomNumber}`}
                className="w-full h-full"
              />
              <button
                type="button"
                onClick={() => setViewingRoom(null)}
                className="absolute top-3 right-3 p-2 bg-white/90 hover:bg-white text-slate-800 rounded-lg shadow cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-slate-500">
                    {viewingRoom.id} · {t.roomTypes[viewingRoom.roomType]}
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 mt-0.5 tabular-nums">
                    {t.rooms.roomNumber} #{viewingRoom.roomNumber}
                  </h2>
                </div>
                <RoomStatusLabel status={viewingRoom.status} />
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">{viewingRoom.description}</p>

              <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-100 text-xs">
                <div>
                  <span className="text-slate-500 block">{t.rooms.floor}</span>
                  <span className="font-semibold text-slate-900 flex items-center gap-1 mt-0.5 tabular-nums">
                    <Layers className="w-3.5 h-3.5 text-slate-400" /> {viewingRoom.floor}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">{t.rooms.capacity}</span>
                  <span className="font-semibold text-slate-900 flex items-center gap-1 mt-0.5 tabular-nums">
                    <Users className="w-3.5 h-3.5 text-slate-400" /> {viewingRoom.capacity}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">{t.rooms.pricePerNight}</span>
                  <span className="font-mono-num font-bold text-[#0F2744] block mt-0.5">
                    {formatCurrency(viewingRoom.pricePerNight, currency)}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-700 block mb-1">
                  {t.rooms.facilities}
                </span>
                <p className="text-sm text-slate-600">{viewingRoom.facilities.join(' · ')}</p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setViewingRoom(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  {t.common.close}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const rm = viewingRoom;
                    setViewingRoom(null);
                    navigate('/new-booking', { state: { preselectedRoomId: rm.id } });
                  }}
                  className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg cursor-pointer"
                >
                  {t.rooms.bookThisRoom}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t.rooms.deleteRoomTitle}
        message={
          deleteTarget
            ? formatTemplate(t.rooms.deleteRoomConfirm, { roomNumber: deleteTarget.roomNumber })
            : ''
        }
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteRoom(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
