export type Language = 'en' | 'ta';

export type RoomType = 'Standard' | 'Deluxe' | 'Superior' | 'Family Room' | 'Suite';

export type RoomStatus = 'Available' | 'Occupied' | 'Reserved' | 'Maintenance';

export type BookingStatus = 'Pending' | 'Confirmed' | 'Checked-in' | 'Checked-out' | 'Cancelled';

export type PaymentMethod = 'Cash' | 'Card' | 'Bank Transfer' | 'Other';

export type ExpenseCategory =
  | 'Salaries'
  | 'Electricity'
  | 'Water'
  | 'Food and Beverage'
  | 'Maintenance'
  | 'Cleaning'
  | 'Other';

export interface Room {
  id: string;
  roomNumber: string;
  roomType: RoomType;
  floor: number;
  capacity: number;
  bedType: string;
  description: string;
  facilities: string[];
  pricePerNight: number;
  status: RoomStatus;
  imageUrl?: string;
}

export interface Guest {
  id: string;
  fullName: string;
  contactNumber: string;
  email: string;
  address: string;
  nationality: string;
  idNumber: string;
  notes: string;
  createdAt: string;
}

export interface Reservation {
  id: string;
  guestId?: string;
  guestName: string;
  contactNumber: string;
  email: string;
  address: string;
  nationality: string;
  roomId: string;
  roomType: RoomType;
  roomNumber: string;
  adults: number;
  children: number;
  checkInDate: string; // YYYY-MM-DD
  checkOutDate: string; // YYYY-MM-DD
  nights: number;
  pricePerNight: number;
  discount: number;
  additionalCharges: number;
  totalAmount: number; // nights * pricePerNight - discount + additionalCharges
  advancePayment: number; // total amount paid so far (advance + subsequent payments)
  balanceAmount: number; // totalAmount - advancePayment
  specialRequests: string;
  status: BookingStatus;
  actualCheckInAt?: string;
  actualCheckOutAt?: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  bookingId: string;
  guestName: string;
  paymentDate: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  amount: number;
  referenceNumber: string;
  notes: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  category: ExpenseCategory;
  description: string;
  amount: number;
  paymentMethod: PaymentMethod;
  notes: string;
  createdAt: string;
}

export interface RoomRateDefaults {
  Standard: number;
  Deluxe: number;
  Superior: number;
  'Family Room': number;
  Suite: number;
}

export interface HotelSettings {
  hotelName: string;
  hotelAddress: string;
  phone: string;
  email: string;
  currency: string;
  checkInTime: string;
  checkOutTime: string;
  language: Language;
  roomRateDefaults: RoomRateDefaults;
}

export interface MonthlyRevenueHistoryItem {
  monthKey: string; // YYYY-MM
  label: string; // e.g., Jul 2026
  revenue: number;
  expenses: number;
  bookingsCount: number;
}

export interface HotelDatabaseState {
  rooms: Room[];
  guests: Guest[];
  reservations: Reservation[];
  payments: Payment[];
  expenses: Expense[];
  settings: HotelSettings;
  historicalRevenue: MonthlyRevenueHistoryItem[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

export interface DemoProgress {
  searchedRooms: boolean;
  createdBooking: boolean;
  viewedReservations: boolean;
  checkedInGuest: boolean;
  recordedPayment: boolean;
  viewedDashboard: boolean;
  generatedReport: boolean;
}
