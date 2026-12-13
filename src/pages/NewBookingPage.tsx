import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useHotel } from '../context/HotelContext';
import { ReservationForm } from '../components/ReservationForm';
import { AvailabilitySearchPage } from './AvailabilitySearchPage';

interface PrefillState {
  prefill?: {
    roomId?: string;
    checkInDate?: string;
    checkOutDate?: string;
    adults?: number;
    children?: number;
  };
  preselectedRoomId?: string;
}

export const NewBookingPage: React.FC = () => {
  const { t } = useHotel();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as PrefillState) || {};

  const [mode, setMode] = useState<'form' | 'search'>('form');
  const [prefill, setPrefill] = useState<PrefillState['prefill']>(
    state.prefill ||
      (state.preselectedRoomId ? { roomId: state.preselectedRoomId } : undefined)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {t.reservations.newBookingTitle}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t.reservations.newBookingSubtitle}</p>
        </div>

        {/* Segmented Mode Switcher */}
        <div className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setMode('form')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'form'
                ? 'bg-white text-[#0F2744] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.reservations.modeDirectForm}
          </button>
          <button
            type="button"
            onClick={() => setMode('search')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'search'
                ? 'bg-white text-[#0F2744] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.reservations.modeAvailabilitySearch}
          </button>
        </div>
      </div>

      {mode === 'search' ? (
        <AvailabilitySearchPage
          embedded
          onSelectRoom={(selected) => {
            setPrefill(selected);
            setMode('form');
          }}
        />
      ) : (
        <ReservationForm
          initialPrefill={prefill}
          onSuccess={() => navigate('/reservations')}
          onCancel={() => navigate('/reservations')}
        />
      )}
    </div>
  );
};
