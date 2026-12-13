-- DigiFlow Hotel Management System — Supabase PostgreSQL Reference Schema
-- Safe for browser client usage via VITE_SUPABASE_ANON_KEY with Row Level Security enabled.

create table if not exists public.rooms (
  id text primary key,
  "roomNumber" text not null unique,
  "roomType" text not null,
  floor integer not null default 1,
  capacity integer not null default 2,
  "bedType" text not null,
  description text default '',
  facilities jsonb default '[]'::jsonb,
  "pricePerNight" numeric not null,
  status text not null default 'Available',
  "imageUrl" text default ''
);

create table if not exists public.guests (
  id text primary key,
  "fullName" text not null,
  "contactNumber" text not null,
  email text default '',
  address text default '',
  nationality text default '',
  "idNumber" text default '',
  notes text default '',
  "createdAt" text not null
);

create table if not exists public.reservations (
  id text primary key,
  "guestId" text references public.guests(id),
  "guestName" text not null,
  "contactNumber" text not null,
  email text default '',
  address text default '',
  nationality text default '',
  "roomId" text references public.rooms(id),
  "roomType" text not null,
  "roomNumber" text not null,
  adults integer not null default 1,
  children integer not null default 0,
  "checkInDate" text not null,
  "checkOutDate" text not null,
  nights integer not null,
  "pricePerNight" numeric not null,
  discount numeric not null default 0,
  "additionalCharges" numeric not null default 0,
  "totalAmount" numeric not null,
  "advancePayment" numeric not null default 0,
  "balanceAmount" numeric not null,
  "specialRequests" text default '',
  status text not null default 'Confirmed',
  "actualCheckInAt" text,
  "actualCheckOutAt" text,
  "createdAt" text not null
);

create table if not exists public.payments (
  id text primary key,
  "bookingId" text references public.reservations(id),
  "guestName" text not null,
  "paymentDate" text not null,
  "paymentMethod" text not null,
  amount numeric not null,
  "referenceNumber" text default '',
  notes text default '',
  "createdAt" text not null
);

create table if not exists public.expenses (
  id text primary key,
  date text not null,
  category text not null,
  description text not null,
  amount numeric not null,
  "paymentMethod" text not null,
  notes text default '',
  "createdAt" text not null
);

create table if not exists public.hotel_settings (
  id text primary key default 'default',
  "hotelName" text not null,
  "hotelAddress" text not null,
  phone text not null,
  email text not null,
  currency text not null default 'LKR',
  "checkInTime" text not null default '14:00',
  "checkOutTime" text not null default '11:00',
  language text not null default 'en',
  "roomRateDefaults" jsonb not null
);

-- Enable Row Level Security (configure strict authenticated policies before production use)
alter table public.rooms enable row level security;
alter table public.guests enable row level security;
alter table public.reservations enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;
alter table public.hotel_settings enable row level security;
