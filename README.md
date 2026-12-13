# DigiFlow Hotel Management System

**Smart Hotel Management. Seamless Guest Experience.**  
Built for the **DigiFlow Solutions** portfolio.

> **PORTFOLIO DEMO – SAMPLE DATA ONLY**  
> All hotel details, guest profiles, reservations, and financial entries are fictional demonstration records.

## Key Modules

1. **Dashboard** — Live KPI summary cards, 4 Recharts visualizations (Monthly Revenue & Expenses, Booking Trends, Room Occupancy by Type, Booking Status Distribution), Recent Reservations, and Today's Activities.
2. **Reservations & New Booking** — Full booking lifecycle, date-overlap validation (exclusive check-out date), automatic night/total/balance calculation, printable booking confirmations, and CSV summary export.
3. **Room Availability Search** — Real-time room search by dates, adults, children, and room type with instant pricing and one-click Book Now pre-fill.
4. **Room Management** — Full room CRUD with search, type/status filtering, price sorting, and active-reservation delete protection.
5. **Guest Directory** — Guest CRUD, masked ID display with reveal toggle, and linked stay history.
6. **Check-in / Check-out (Front Desk)** — Arrival verification, actual check-in timestamping, departure folio settlement with additional charges, maintenance toggle, and cancelled-booking guard.
7. **Payments** — Simulated manual demo payment recording, partial payments, automatic balance updates, and printable receipts.
8. **Expenses** — Operational expense CRUD across 7 categories with date and category filters.
9. **Reports** — 8 operational and financial reports (Daily/Monthly Bookings, Room Occupancy, Revenue, Outstanding Payments, Guests, Expenses, Profit Summary) with Print & CSV export.
10. **Settings & Bilingual Support** — Complete English and Tamil (`தமிழ்`) language switching, LKR currency formatting, default room rates, and one-click Demo Data Reset.

## Local Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Persistence Architecture (LocalStorage & Supabase-Ready)

By default, the app persists all records in browser `localStorage` so the portfolio demo works immediately with zero credentials.

To connect a Supabase project:
1. Run `supabase/schema.sql` in your Supabase SQL Editor and configure appropriate Row Level Security (RLS) policies.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env` (or Netlify environment variables).
3. Never use a Supabase `service_role` key in frontend code.

## Netlify Deployment

- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **SPA Redirects:** Pre-configured in `netlify.toml` and `public/_redirects` (`/* -> /index.html 200`).
