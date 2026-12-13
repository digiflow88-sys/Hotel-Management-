import React, { useEffect, useState } from 'react';
import { Save, RotateCcw, Database } from 'lucide-react';
import { useHotel } from '../context/HotelContext';
import { HotelSettings, Language, RoomType } from '../types/hotel';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

const ROOM_TYPES: RoomType[] = ['Standard', 'Deluxe', 'Superior', 'Family Room', 'Suite'];

export const SettingsPage: React.FC = () => {
  const { db, t, backendMode, updateSettings, resetDemoData } = useHotel();

  const [form, setForm] = useState<HotelSettings | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    if (db?.settings) {
      setForm(db.settings);
    }
  }, [db]);

  if (!db || !form) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t.settings.title}</h1>
        <p className="text-sm text-slate-600 mt-1">{t.settings.subtitle}</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Property Profile */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
            {t.settings.hotelProfile}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.settings.hotelName}
              </label>
              <input
                type="text"
                required
                value={form.hotelName}
                onChange={(e) => setForm({ ...form, hotelName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.settings.phone}
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.settings.email}
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.settings.hotelAddress}
              </label>
              <input
                type="text"
                value={form.hotelAddress}
                onChange={(e) => setForm({ ...form, hotelAddress: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* Operations & Defaults */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
            {t.settings.operationsDefaults}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.settings.currency}
              </label>
              <input
                type="text"
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() || 'LKR' })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.settings.checkInTime}
              </label>
              <input
                type="time"
                value={form.checkInTime}
                onChange={(e) => setForm({ ...form, checkInTime: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.settings.checkOutTime}
              </label>
              <input
                type="time"
                value={form.checkOutTime}
                onChange={(e) => setForm({ ...form, checkOutTime: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.settings.language}
              </label>
              <select
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value as Language })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="en">English</option>
                <option value="ta">தமிழ் (Tamil)</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-700 mb-3">
              {t.settings.rateDefaults} ({form.currency})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {ROOM_TYPES.map((rt) => (
                <div key={rt}>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    {t.roomTypes[rt]}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.roomRateDefaults[rt]}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        roomRateDefaults: {
                          ...form.roomRateDefaults,
                          [rt]: Math.max(0, Number(e.target.value)),
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F2744] hover:bg-[#193B66] rounded-lg transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{t.settings.saveSettings}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Data Persistence & Reset Demo Data */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Database className="w-4 h-4 text-teal-600" />
            <span>{t.settings.dataStorageSection}</span>
          </h2>
          <p className="text-xs text-slate-600">
            {backendMode === 'supabase'
              ? t.settings.storageModeSupabase
              : t.settings.storageModeLocal}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setResetOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{t.settings.resetDemoBtn}</span>
        </button>
      </div>

      <ConfirmDialog
        open={resetOpen}
        title={t.settings.resetConfirmTitle}
        message={t.settings.resetConfirmText}
        confirmLabel={t.settings.resetDemoBtn}
        cancelLabel={t.common.cancel}
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          setResetOpen(false);
          void resetDemoData();
        }}
      />
    </div>
  );
};
