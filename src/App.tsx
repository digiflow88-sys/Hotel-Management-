import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { HotelProvider } from './context/HotelContext';
import { Layout } from './components/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { ReservationsPage } from './pages/ReservationsPage';
import { NewBookingPage } from './pages/NewBookingPage';
import { AvailabilitySearchPage } from './pages/AvailabilitySearchPage';
import { RoomManagementPage } from './pages/RoomManagementPage';
import { GuestsPage } from './pages/GuestsPage';
import { CheckInOutPage } from './pages/CheckInOutPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  return (
    <HotelProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/reservations" element={<ReservationsPage />} />
            <Route path="/new-booking" element={<NewBookingPage />} />
            <Route path="/availability" element={<AvailabilitySearchPage />} />
            <Route path="/rooms" element={<RoomManagementPage />} />
            <Route path="/guests" element={<GuestsPage />} />
            <Route path="/front-desk" element={<CheckInOutPage />} />
            <Route path="/payments" element={<PaymentsPage />} />
            <Route path="/expenses" element={<ExpensesPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </HotelProvider>
  );
}
