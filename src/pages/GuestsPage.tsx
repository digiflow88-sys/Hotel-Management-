import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  X,
  Users,
  EyeOff,
} from 'lucide-react';
import { useHotel } from '../context/HotelContext';
import { Guest } from '../types/hotel';
import { formatCurrency, maskIdNumber } from '../services/hotelLogic';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Pagination } from '../components/ui/Pagination';
import { BookingStatusLabel } from '../components/ui/StatusText';
import { formatTemplate } from '../i18n/translations';

export const GuestsPage: React.FC = () => {
  const { db, t, addGuest, updateGuest, deleteGuest } = useHotel();

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [formOpen, setFormOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);
  const [viewingGuest, setViewingGuest] = useState<Guest | null>(null);
  const [revealId, setRevealId] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Guest | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [nationality, setNationality] = useState('Sri Lankan');
  const [idNumber, setIdNumber] = useState('');
  const [notes, setNotes] = useState('');

  const filtered = useMemo(() => {
    if (!db) return [];
    const q = search.trim().toLowerCase();
    return db.guests.filter((g) => {
      if (!q) return true;
      return (
        g.id.toLowerCase().includes(q) ||
        g.fullName.toLowerCase().includes(q) ||
        g.contactNumber.toLowerCase().includes(q) ||
        g.email.toLowerCase().includes(q) ||
        g.nationality.toLowerCase().includes(q)
      );
    });
  }, [db, search]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  if (!db) return null;
  const currency = db.settings.currency;

  const getGuestReservations = (guest: Guest) =>
    db.reservations.filter(
      (r) =>
        r.guestId === guest.id || r.guestName.toLowerCase() === guest.fullName.toLowerCase()
    );

  const openAdd = () => {
    setEditingGuest(null);
    setFormError(null);
    setFullName('');
    setContactNumber('');
    setEmail('');
    setAddress('');
    setNationality('Sri Lankan');
    setIdNumber('');
    setNotes('');
    setFormOpen(true);
  };

  const openEdit = (guest: Guest) => {
    setEditingGuest(guest);
    setFormError(null);
    setFullName(guest.fullName);
    setContactNumber(guest.contactNumber);
    setEmail(guest.email);
    setAddress(guest.address);
    setNationality(guest.nationality);
    setIdNumber(guest.idNumber);
    setNotes(guest.notes);
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const payload = {
      fullName: fullName.trim(),
      contactNumber: contactNumber.trim(),
      email: email.trim(),
      address: address.trim(),
      nationality: nationality.trim() || 'Sri Lankan',
      idNumber: idNumber.trim() || 'DEMO-ID-0000',
      notes: notes.trim(),
    };

    const res = editingGuest
      ? updateGuest({ ...editingGuest, ...payload })
      : addGuest(payload);

    if (!res.ok) {
      setFormError(res.error || t.toasts.validationError);
      return;
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t.guests.title}</h1>
          <p className="text-sm text-slate-600 mt-1">{t.guests.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F2744] hover:bg-[#193B66] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.guests.addGuest}</span>
        </button>
      </div>

      {/* Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={t.guests.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
        </div>
      </div>

      {/* Guest List */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        {paginated.length === 0 ? (
          <div className="py-12 text-center">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900">{t.common.noResults}</h3>
            <p className="text-sm text-slate-500 mt-1">{t.common.noResultsDesc}</p>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-2.5 pr-3">{t.guests.guestId}</th>
                    <th className="py-2.5 px-3">{t.guests.fullName}</th>
                    <th className="py-2.5 px-3">{t.guests.contactNumber}</th>
                    <th className="py-2.5 px-3">{t.guests.nationality}</th>
                    <th className="py-2.5 px-3">{t.guests.idNumber}</th>
                    <th className="py-2.5 px-3 text-right">{t.guests.totalStays}</th>
                    <th className="py-2.5 pl-3 text-right">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {paginated.map((guest) => {
                    const stays = getGuestReservations(guest);
                    return (
                      <tr key={guest.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 pr-3 font-mono-num text-xs font-semibold text-[#0F2744]">
                          {guest.id}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium text-slate-900">{guest.fullName}</div>
                          <div className="text-xs text-slate-500">{guest.email}</div>
                        </td>
                        <td className="py-3 px-3 text-xs font-mono-num text-slate-700">
                          {guest.contactNumber}
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-700">{guest.nationality}</td>
                        <td className="py-3 px-3 text-xs font-mono-num text-slate-500">
                          {maskIdNumber(guest.idNumber)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num text-xs font-semibold text-slate-900">
                          {stays.length}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setRevealId(false);
                                setViewingGuest(guest);
                              }}
                              className="p-1.5 text-slate-500 hover:text-[#0F2744] hover:bg-slate-100 rounded-md cursor-pointer"
                              title={t.guests.guestHistory}
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(guest)}
                              className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-md cursor-pointer"
                              title={t.common.edit}
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(guest)}
                              className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                              title={t.common.delete}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-3">
              {paginated.map((guest) => (
                <div key={guest.id} className="border border-slate-200 rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-xs font-bold text-[#0F2744]">
                      {guest.id}
                    </span>
                    <span className="text-xs text-slate-500">{guest.nationality}</span>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900">{guest.fullName}</div>
                    <div className="text-xs text-slate-600 font-mono-num">{guest.contactNumber}</div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setRevealId(false);
                        setViewingGuest(guest);
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium bg-slate-100 rounded-md text-slate-700"
                    >
                      {t.guests.guestHistory}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(guest)}
                      className="px-2.5 py-1.5 text-xs font-medium bg-teal-50 rounded-md text-teal-800"
                    >
                      {t.common.edit}
                    </button>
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

      {/* Add / Edit Guest Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-xl w-full max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingGuest ? t.guests.editGuest : t.guests.addGuest}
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
                    {t.guests.fullName} *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.guests.contactNumber} *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.guests.email}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.guests.nationality}
                  </label>
                  <input
                    type="text"
                    value={nationality}
                    onChange={(e) => setNationality(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.guests.idNumber}
                  </label>
                  <input
                    type="text"
                    value={idNumber}
                    onChange={(e) => setIdNumber(e.target.value)}
                    placeholder="DEMO-NIC-0000"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.guests.address}
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.guests.notes}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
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

      {/* View Guest History Modal */}
      {viewingGuest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <span className="font-mono-num text-xs text-teal-700 font-semibold">
                  {viewingGuest.id}
                </span>
                <h2 className="text-lg font-bold text-slate-900">{viewingGuest.fullName}</h2>
              </div>
              <button
                type="button"
                onClick={() => setViewingGuest(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-lg border border-slate-200">
                <div>
                  <span className="text-slate-500 block">{t.guests.contactNumber}</span>
                  <span className="font-mono-num font-semibold text-slate-900">
                    {viewingGuest.contactNumber}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">{t.guests.email}</span>
                  <span className="font-medium text-slate-900">{viewingGuest.email || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">{t.guests.address}</span>
                  <span className="font-medium text-slate-900">
                    {viewingGuest.address || '—'} ({viewingGuest.nationality})
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">{t.guests.idNumber}</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono-num font-semibold text-slate-900">
                      {revealId ? viewingGuest.idNumber : maskIdNumber(viewingGuest.idNumber)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRevealId((r) => !r)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline cursor-pointer"
                    >
                      {revealId ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      <span>{revealId ? t.guests.hideId : t.guests.showId}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-3">
                  {t.guests.guestHistory}
                </h3>
                {(() => {
                  const history = getGuestReservations(viewingGuest);
                  if (history.length === 0) {
                    return <p className="text-xs text-slate-500">{t.guests.noHistory}</p>;
                  }
                  const totalSpent = history
                    .filter((h) => h.status !== 'Cancelled')
                    .reduce((sum, h) => sum + h.totalAmount, 0);
                  return (
                    <div className="space-y-3">
                      <div className="text-xs text-slate-600 flex items-center justify-between">
                        <span>
                          {t.guests.totalStays}:{' '}
                          <strong className="text-slate-900 tabular-nums">{history.length}</strong>
                        </span>
                        <span>
                          {t.guests.totalSpent}:{' '}
                          <strong className="font-mono-num text-[#0F2744]">
                            {formatCurrency(totalSpent, currency)}
                          </strong>
                        </span>
                      </div>
                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                        {history.map((res) => (
                          <div
                            key={res.id}
                            className="p-3 flex items-center justify-between gap-3 text-xs"
                          >
                            <div>
                              <div className="font-mono-num font-semibold text-[#0F2744]">
                                {res.id} · #{res.roomNumber} ({t.roomTypes[res.roomType]})
                              </div>
                              <div className="text-slate-500 font-mono-num mt-0.5">
                                {res.checkInDate} → {res.checkOutDate} ({res.nights}{' '}
                                {t.reservations.nights})
                              </div>
                            </div>
                            <div className="text-right space-y-1">
                              <BookingStatusLabel status={res.status} />
                              <div className="font-mono-num font-semibold text-slate-900">
                                {formatCurrency(res.totalAmount, currency)}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t.guests.deleteGuestTitle}
        message={
          deleteTarget
            ? formatTemplate(t.guests.deleteGuestConfirm, { name: deleteTarget.fullName })
            : ''
        }
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteGuest(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
