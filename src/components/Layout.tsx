import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  CalendarPlus,
  BedDouble,
  Users,
  DoorOpen,
  CreditCard,
  Receipt,
  BarChart3,
  Settings,
  Search,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Compass,
  Languages,
  Building2,
} from 'lucide-react';
import { useHotel } from '../context/HotelContext';
import { ToastContainer } from './ui/ToastContainer';
import { DemoGuideDrawer } from './DemoGuideDrawer';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { db, loading, language, setLanguage, t } = useHotel();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [demoDrawerOpen, setDemoDrawerOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/', label: t.nav.dashboard, icon: LayoutDashboard },
    { path: '/reservations', label: t.nav.reservations, icon: CalendarDays },
    { path: '/new-booking', label: t.nav.newBooking, icon: CalendarPlus },
    { path: '/rooms', label: t.nav.rooms, icon: BedDouble },
    { path: '/guests', label: t.nav.guests, icon: Users },
    { path: '/front-desk', label: t.nav.frontDesk, icon: DoorOpen },
    { path: '/payments', label: t.nav.payments, icon: CreditCard },
    { path: '/expenses', label: t.nav.expenses, icon: Receipt },
    { path: '/reports', label: t.nav.reports, icon: BarChart3 },
    { path: '/settings', label: t.nav.settings, icon: Settings },
  ];

  const getCurrentPageLabel = () => {
    if (location.pathname === '/availability') return t.nav.availabilitySearch;
    const found = navItems.find((item) => item.path === location.pathname);
    return found ? found.label : t.nav.dashboard;
  };

  const renderSidebarNav = (mobile = false) => (
    <div className="flex flex-col h-full bg-[#0F2744] text-slate-100 select-none">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => {
            navigate('/');
            if (mobile) setMobileDrawerOpen(false);
          }}
          className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-teal-600 flex items-center justify-center text-white shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          {(!sidebarCollapsed || mobile) && (
            <div className="min-w-0">
              <div className="font-display font-bold text-sm text-white truncate leading-tight">
                {t.brand.shortName}
              </div>
              <div className="text-[11px] text-slate-300 truncate">{t.brand.company}</div>
            </div>
          )}
        </button>

        {mobile && (
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            className="p-1.5 text-slate-300 hover:text-white rounded-lg cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Main 10 Navigation Links */}
      <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-1" aria-label="Main Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              onClick={() => {
                if (mobile) setMobileDrawerOpen(false);
              }}
              title={sidebarCollapsed && !mobile ? item.label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                } ${sidebarCollapsed && !mobile ? 'justify-center px-2' : ''}`
              }
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              {(!sidebarCollapsed || mobile) && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}

        <div className="pt-3 mt-3 border-t border-white/10">
          <NavLink
            to="/availability"
            onClick={() => {
              if (mobile) setMobileDrawerOpen(false);
            }}
            title={sidebarCollapsed && !mobile ? t.nav.availabilitySearch : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-teal-600 text-white'
                  : 'text-teal-300 hover:bg-white/10 hover:text-white'
              } ${sidebarCollapsed && !mobile ? 'justify-center px-2' : ''}`
            }
          >
            <Search className="w-[18px] h-[18px] shrink-0" />
            {(!sidebarCollapsed || mobile) && (
              <span className="truncate">{t.nav.availabilitySearch}</span>
            )}
          </NavLink>
        </div>
      </nav>

      {/* Bottom Demo Tour Trigger & Property Name */}
      <div className="p-3 border-t border-white/10 space-y-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            setDemoDrawerOpen(true);
            if (mobile) setMobileDrawerOpen(false);
          }}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/15 text-white transition-colors cursor-pointer whitespace-nowrap ${
            sidebarCollapsed && !mobile ? 'justify-center px-2' : ''
          }`}
        >
          <Compass className="w-4 h-4 text-teal-400 shrink-0" />
          {(!sidebarCollapsed || mobile) && <span className="truncate">{t.nav.demoGuide}</span>}
        </button>

        {(!sidebarCollapsed || mobile) && db && (
          <div className="px-2 pt-1 text-[11px] text-slate-400 truncate">
            {db.settings.hotelName}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`no-print hidden lg:flex flex-col shrink-0 transition-all duration-200 border-r border-slate-200 sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderSidebarNav(false)}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileDrawerOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {renderSidebarNav(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="no-print sticky top-0 z-30 h-14 sm:h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="hidden lg:inline-flex p-2 -ml-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              aria-label="Toggle sidebar"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm sm:text-base font-semibold text-slate-900 truncate">
                <span className="truncate">{getCurrentPageLabel()}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            {/* Explicit Portfolio Demo Notice */}
            <span className="hidden xl:inline-block text-[11px] font-semibold tracking-wide text-amber-800 whitespace-nowrap">
              {t.brand.demoBanner}
            </span>

            {/* Language Switcher (English / Tamil) */}
            <div
              className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200"
              role="group"
              aria-label="Language selector"
            >
              <Languages className="w-3.5 h-3.5 text-slate-500 ml-2 mr-1 hidden sm:block shrink-0" />
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  language === 'en'
                    ? 'bg-white text-[#0F2744] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ta')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  language === 'ta'
                    ? 'bg-white text-[#0F2744] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                தமிழ்
              </button>
            </div>

            {/* Primary CTA */}
            <button
              type="button"
              onClick={() => navigate('/new-booking')}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs font-semibold text-white bg-[#0F2744] hover:bg-[#193B66] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{t.nav.newBooking}</span>
            </button>
          </div>
        </header>

        {/* Compact Mobile Portfolio Demo Strip (only visible < xl so banner is always visible without taking >15% height) */}
        <div className="no-print xl:hidden bg-amber-50 border-b border-amber-200/80 px-4 py-1 flex items-center justify-between gap-2 text-[11px] font-semibold text-amber-900">
          <span className="truncate">{t.brand.demoBanner}</span>
          <button
            type="button"
            onClick={() => setDemoDrawerOpen(true)}
            className="text-teal-800 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.nav.demoGuide}
          </button>
        </div>

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {loading || !db ? (
            <div className="flex flex-col items-center justify-center py-24 text-slate-500">
              <div className="w-8 h-8 border-2 border-slate-300 border-t-teal-600 rounded-full animate-spin mb-3" />
              <p className="text-sm font-medium">{t.common.loading}</p>
            </div>
          ) : (
            children
          )}
        </main>

        {/* Quiet Footer */}
        <footer className="no-print border-t border-slate-200 bg-white px-6 py-4 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            <span className="font-semibold text-slate-700">{t.brand.appName}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{t.brand.tagline}</span>
          </div>
          <div className="flex items-center gap-3">
            <span>{t.brand.company}</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setDemoDrawerOpen(true)}
              className="text-teal-700 hover:underline font-medium cursor-pointer"
            >
              {t.nav.demoGuide}
            </button>
          </div>
        </footer>
      </div>

      <DemoGuideDrawer open={demoDrawerOpen} onClose={() => setDemoDrawerOpen(false)} />
      <ToastContainer />
    </div>
  );
};
