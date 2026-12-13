import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Circle, Compass, ArrowRight, X } from 'lucide-react';
import { useHotel } from '../context/HotelContext';
import { formatTemplate } from '../i18n/translations';
import { DemoProgress } from '../types/hotel';

interface DemoGuideDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const DemoGuideDrawer: React.FC<DemoGuideDrawerProps> = ({ open, onClose }) => {
  const { t, demoProgress } = useHotel();
  const navigate = useNavigate();

  if (!open) return null;

  const steps: Array<{
    key: keyof DemoProgress;
    label: string;
    route: string;
  }> = [
    { key: 'searchedRooms', label: t.demoGuide.step1, route: '/availability' },
    { key: 'createdBooking', label: t.demoGuide.step2, route: '/new-booking' },
    { key: 'viewedReservations', label: t.demoGuide.step3, route: '/reservations' },
    { key: 'checkedInGuest', label: t.demoGuide.step4, route: '/front-desk' },
    { key: 'recordedPayment', label: t.demoGuide.step5, route: '/payments' },
    { key: 'viewedDashboard', label: t.demoGuide.step6, route: '/' },
    { key: 'generatedReport', label: t.demoGuide.step7, route: '/reports' },
  ];

  const completedCount = steps.filter((s) => demoProgress[s.key]).length;

  const handleGo = (route: string) => {
    navigate(route);
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={t.demoGuide.title}
    >
      <div className="bg-white w-full max-w-md h-full shadow-2xl border-l border-slate-200 flex flex-col">
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4 bg-[#0F2744] text-white">
          <div>
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-teal-400" />
              <h2 className="text-base font-semibold">{t.demoGuide.title}</h2>
            </div>
            <p className="text-xs text-slate-300 mt-1">{t.demoGuide.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-300 hover:text-white rounded-lg transition-colors cursor-pointer"
            aria-label={t.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-2">
            <span>{formatTemplate(t.demoGuide.progressLabel, { done: completedCount })}</span>
            <span className="tabular-nums text-teal-700 font-semibold">
              {Math.round((completedCount / steps.length) * 100)}%
            </span>
          </div>
          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-teal-600 transition-all duration-300"
              style={{ width: `${(completedCount / steps.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {steps.map((step, index) => {
            const done = demoProgress[step.key];
            return (
              <div
                key={step.key}
                className={`flex items-center justify-between gap-3 p-3.5 rounded-lg border transition-colors ${
                  done
                    ? 'bg-teal-50/40 border-teal-200'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  {done ? (
                    <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-300 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 font-medium tabular-nums">
                      0{index + 1}
                    </div>
                    <p
                      className={`text-sm font-medium leading-snug ${
                        done ? 'text-slate-900' : 'text-slate-800'
                      }`}
                    >
                      {step.label}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleGo(step.route)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-100 hover:bg-[#0F2744] text-slate-700 hover:text-white transition-colors shrink-0 whitespace-nowrap cursor-pointer"
                >
                  <span>{t.demoGuide.goToStep}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 text-xs text-slate-600">
          {t.brand.demoBanner} · {t.brand.company}
        </div>
      </div>
    </div>
  );
};
