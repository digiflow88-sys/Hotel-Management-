import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  BookingStatus,
  DemoProgress,
  Expense,
  Guest,
  HotelDatabaseState,
  HotelSettings,
  Language,
  Payment,
  PaymentMethod,
  Reservation,
  Room,
  RoomStatus,
  ToastMessage,
} from '../types/hotel';
import { dataService, PersistenceBackend } from '../services/dataService';
import {
  calculateBookingTotals,
  calculateNights,
  generateNextId,
  getTodayStr,
  isRoomAvailable,
  validateReservationInput,
} from '../services/hotelLogic';
import { formatTemplate, getTranslation, TranslationBundle } from '../i18n/translations';

const LANG_STORAGE_KEY = 'digiflow_hms_lang';
const DEMO_PROGRESS_KEY = 'digiflow_hms_demo_progress';

interface ActionResult<T = void> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface HotelContextValue {
  db: HotelDatabaseState | null;
  loading: boolean;
  backendMode: PersistenceBackend;
  language: Language;
  t: TranslationBundle;
  setLanguage: (lang: Language) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (type: ToastMessage['type'], title: string, description?: string) => void;
  demoProgress: DemoProgress;
  markDemoStep: (step: keyof DemoProgress) => void;
  // Rooms CRUD
  addRoom: (room: Omit<Room, 'id'>) => ActionResult<Room>;
  updateRoom: (room: Room) => ActionResult<Room>;
  deleteRoom: (roomId: string) => ActionResult;
  // Reservations CRUD & Check-in/Check-out
  createReservation: (
    input: Omit<Reservation, 'id' | 'nights' | 'totalAmount' | 'balanceAmount' | 'createdAt' | 'additionalCharges'> & {
      additionalCharges?: number;
    }
  ) => ActionResult<Reservation>;
  updateReservation: (reservation: Reservation) => ActionResult<Reservation>;
  cancelReservation: (reservationId: string) => ActionResult;
  checkInGuest: (reservationId: string, actualCheckInAt: string) => ActionResult;
  checkOutGuest: (params: {
    reservationId: string;
    additionalCharges: number;
    collectPaymentAmount: number;
    paymentMethod: PaymentMethod;
    referenceNumber: string;
    requiresMaintenance: boolean;
  }) => ActionResult;
  // Guests CRUD
  addGuest: (guest: Omit<Guest, 'id' | 'createdAt'>) => ActionResult<Guest>;
  updateGuest: (guest: Guest) => ActionResult<Guest>;
  deleteGuest: (guestId: string) => ActionResult;
  // Payments
  recordPayment: (input: {
    bookingId: string;
    paymentDate: string;
    paymentMethod: PaymentMethod;
    amount: number;
    referenceNumber: string;
    notes: string;
  }) => ActionResult<Payment>;
  // Expenses CRUD
  addExpense: (expense: Omit<Expense, 'id' | 'createdAt'>) => ActionResult<Expense>;
  updateExpense: (expense: Expense) => ActionResult<Expense>;
  deleteExpense: (expenseId: string) => ActionResult;
  // Settings & Reset
  updateSettings: (settings: HotelSettings) => ActionResult;
  resetDemoData: () => Promise<void>;
}

const HotelContext = createContext<HotelContextValue | null>(null);

const initialDemoProgress: DemoProgress = {
  searchedRooms: false,
  createdBooking: false,
  viewedReservations: false,
  checkedInGuest: false,
  recordedPayment: false,
  viewedDashboard: true,
  generatedReport: false,
};

export const HotelProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<HotelDatabaseState | null>(null);
  const [loading, setLoading] = useState(true);
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    return saved === 'ta' ? 'ta' : 'en';
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [demoProgress, setDemoProgress] = useState<DemoProgress>(() => {
    try {
      const saved = localStorage.getItem(DEMO_PROGRESS_KEY);
      return saved ? { ...initialDemoProgress, ...JSON.parse(saved) } : initialDemoProgress;
    } catch {
      return initialDemoProgress;
    }
  });

  const t = getTranslation(language) as TranslationBundle;

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const persistDb = useCallback((updater: (prev: HotelDatabaseState) => HotelDatabaseState) => {
    setDb((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      void dataService.saveDatabase(next);
      return next;
    });
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      const loaded = await dataService.loadDatabase();
      if (mounted) {
        setDb(loaded);
        if (!localStorage.getItem(LANG_STORAGE_KEY) && loaded.settings.language) {
          setLanguageState(loaded.settings.language);
          localStorage.setItem(LANG_STORAGE_KEY, loaded.settings.language);
        }
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const setLanguage = useCallback(
    (lang: Language) => {
      setLanguageState(lang);
      localStorage.setItem(LANG_STORAGE_KEY, lang);
      persistDb((prev) => ({
        ...prev,
        settings: { ...prev.settings, language: lang },
      }));
    },
    [persistDb]
  );

  const markDemoStep = useCallback((step: keyof DemoProgress) => {
    setDemoProgress((prev) => {
      if (prev[step]) return prev;
      const next = { ...prev, [step]: true };
      localStorage.setItem(DEMO_PROGRESS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  // Helper to sync room status based on active Checked-in or Confirmed bookings
  const deriveRoomStatus = (
    room: Room,
    reservations: Reservation[],
    explicitOverride?: RoomStatus
  ): RoomStatus => {
    if (explicitOverride) return explicitOverride;
    if (room.status === 'Maintenance') return 'Maintenance';
    const today = getTodayStr();
    const isCheckedIn = reservations.some(
      (r) => r.roomId === room.id && r.status === 'Checked-in'
    );
    if (isCheckedIn) return 'Occupied';
    const hasActiveReserved = reservations.some(
      (r) =>
        r.roomId === room.id &&
        (r.status === 'Confirmed' || r.status === 'Pending') &&
        r.checkOutDate > today
    );
    if (hasActiveReserved) return 'Reserved';
    return 'Available';
  };

  // --- ROOMS CRUD ---
  const addRoom = useCallback(
    (input: Omit<Room, 'id'>): ActionResult<Room> => {
      if (!db) return { ok: false, error: 'Database not ready' };
      if (!input.roomNumber.trim()) {
        return { ok: false, error: t.rooms.validationNumberRequired };
      }
      if (
        db.rooms.some(
          (r) => r.roomNumber.trim().toLowerCase() === input.roomNumber.trim().toLowerCase()
        )
      ) {
        return { ok: false, error: t.rooms.validationNumberDuplicate };
      }
      if (input.pricePerNight <= 0) {
        return { ok: false, error: t.rooms.validationPriceInvalid };
      }

      const newRoom: Room = {
        ...input,
        id: `RM-${input.roomNumber.trim()}`,
        roomNumber: input.roomNumber.trim(),
      };
      persistDb((prev) => ({ ...prev, rooms: [...prev.rooms, newRoom] }));
      notify('success', t.toasts.roomAdded);
      return { ok: true, data: newRoom };
    },
    [db, notify, persistDb, t]
  );

  const updateRoom = useCallback(
    (room: Room): ActionResult<Room> => {
      if (!db) return { ok: false, error: 'Database not ready' };
      if (!room.roomNumber.trim()) {
        return { ok: false, error: t.rooms.validationNumberRequired };
      }
      if (
        db.rooms.some(
          (r) =>
            r.id !== room.id &&
            r.roomNumber.trim().toLowerCase() === room.roomNumber.trim().toLowerCase()
        )
      ) {
        return { ok: false, error: t.rooms.validationNumberDuplicate };
      }
      if (room.pricePerNight <= 0) {
        return { ok: false, error: t.rooms.validationPriceInvalid };
      }

      persistDb((prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) => (r.id === room.id ? room : r)),
        reservations: prev.reservations.map((res) =>
          res.roomId === room.id
            ? { ...res, roomNumber: room.roomNumber, roomType: room.roomType }
            : res
        ),
      }));
      notify('success', t.toasts.roomUpdated);
      return { ok: true, data: room };
    },
    [db, notify, persistDb, t]
  );

  const deleteRoom = useCallback(
    (roomId: string): ActionResult => {
      if (!db) return { ok: false, error: 'Database not ready' };
      const room = db.rooms.find((r) => r.id === roomId);
      if (!room) return { ok: false, error: 'Room not found' };

      const hasActiveReservation = db.reservations.some(
        (res) =>
          res.roomId === roomId &&
          (['Pending', 'Confirmed', 'Checked-in'] as BookingStatus[]).includes(res.status)
      );
      if (hasActiveReservation) {
        const msg = formatTemplate(t.rooms.blockedDeleteRoom, { roomNumber: room.roomNumber });
        notify('error', msg);
        return { ok: false, error: msg };
      }

      persistDb((prev) => ({
        ...prev,
        rooms: prev.rooms.filter((r) => r.id !== roomId),
      }));
      notify('info', t.toasts.roomDeleted);
      return { ok: true };
    },
    [db, notify, persistDb, t]
  );

  // --- RESERVATIONS CRUD ---
  const createReservation = useCallback(
    (
      input: Omit<
        Reservation,
        'id' | 'nights' | 'totalAmount' | 'balanceAmount' | 'createdAt' | 'additionalCharges'
      > & { additionalCharges?: number }
    ): ActionResult<Reservation> => {
      if (!db) return { ok: false, error: 'Database not ready' };

      const validation = validateReservationInput({
        guestName: input.guestName,
        contactNumber: input.contactNumber,
        roomId: input.roomId,
        adults: input.adults,
        children: input.children,
        checkInDate: input.checkInDate,
        checkOutDate: input.checkOutDate,
        pricePerNight: input.pricePerNight,
        discount: input.discount,
        advancePayment: input.advancePayment,
        additionalCharges: input.additionalCharges ?? 0,
        status: input.status,
        isNewBooking: true,
        reservations: db.reservations,
        rooms: db.rooms,
      });

      if (!validation.valid && validation.errorKey) {
        const errorMsg = t.reservations[validation.errorKey];
        notify('error', t.toasts.validationError, errorMsg);
        return { ok: false, error: errorMsg };
      }

      const nights = calculateNights(input.checkInDate, input.checkOutDate);
      const totals = calculateBookingTotals({
        nights,
        pricePerNight: input.pricePerNight,
        discount: input.discount,
        advancePayment: input.advancePayment,
        additionalCharges: input.additionalCharges ?? 0,
      });

      const newId = generateNextId(
        'BK',
        db.reservations.map((r) => r.id),
        4
      );
      const today = getTodayStr();

      // Auto-register guest if not linked to an existing guestId
      let linkedGuestId = input.guestId;
      let newGuestToAdd: Guest | null = null;
      if (!linkedGuestId) {
        const existingGuest = db.guests.find(
          (g) =>
            g.fullName.toLowerCase() === input.guestName.trim().toLowerCase() &&
            g.contactNumber.trim() === input.contactNumber.trim()
        );
        if (existingGuest) {
          linkedGuestId = existingGuest.id;
        } else {
          const guestId = generateNextId(
            'GST',
            db.guests.map((g) => g.id),
            4
          );
          linkedGuestId = guestId;
          newGuestToAdd = {
            id: guestId,
            fullName: input.guestName.trim(),
            contactNumber: input.contactNumber.trim(),
            email: input.email.trim() || `${guestId.toLowerCase()}@example.lk`,
            address: input.address.trim() || 'Colombo, Sri Lanka',
            nationality: input.nationality.trim() || 'Sri Lankan',
            idNumber: `DEMO-REG-${guestId.slice(-4)}`,
            notes: input.specialRequests.trim(),
            createdAt: today,
          };
        }
      }

      const newReservation: Reservation = {
        ...input,
        id: newId,
        guestId: linkedGuestId,
        nights,
        additionalCharges: input.additionalCharges ?? 0,
        totalAmount: totals.totalAmount,
        balanceAmount: totals.balanceAmount,
        createdAt: today,
        actualCheckInAt:
          input.status === 'Checked-in' ? `${today}T${db.settings.checkInTime}` : undefined,
      };

      // If advancePayment > 0, record a matching initial payment entry automatically
      let newPaymentToAdd: Payment | null = null;
      if (input.advancePayment > 0) {
        const payId = generateNextId(
          'PAY',
          db.payments.map((p) => p.id),
          4
        );
        newPaymentToAdd = {
          id: payId,
          bookingId: newId,
          guestName: input.guestName.trim(),
          paymentDate: today,
          paymentMethod: 'Cash',
          amount: input.advancePayment,
          referenceNumber: `DEMO-ADV-${newId.slice(-4)}`,
          notes: 'Advance payment recorded with reservation',
          createdAt: today,
        };
      }

      persistDb((prev) => {
        const updatedReservations = [newReservation, ...prev.reservations];
        const updatedRooms = prev.rooms.map((rm) => {
          if (rm.id !== input.roomId) return rm;
          return { ...rm, status: deriveRoomStatus(rm, updatedReservations) };
        });

        return {
          ...prev,
          reservations: updatedReservations,
          rooms: updatedRooms,
          guests: newGuestToAdd ? [newGuestToAdd, ...prev.guests] : prev.guests,
          payments: newPaymentToAdd ? [newPaymentToAdd, ...prev.payments] : prev.payments,
        };
      });

      markDemoStep('createdBooking');
      notify('success', formatTemplate(t.toasts.bookingCreated, { id: newId }));
      return { ok: true, data: newReservation };
    },
    [db, markDemoStep, notify, persistDb, t]
  );

  const updateReservation = useCallback(
    (updated: Reservation): ActionResult<Reservation> => {
      if (!db) return { ok: false, error: 'Database not ready' };

      const validation = validateReservationInput({
        guestName: updated.guestName,
        contactNumber: updated.contactNumber,
        roomId: updated.roomId,
        adults: updated.adults,
        children: updated.children,
        checkInDate: updated.checkInDate,
        checkOutDate: updated.checkOutDate,
        pricePerNight: updated.pricePerNight,
        discount: updated.discount,
        advancePayment: updated.advancePayment,
        additionalCharges: updated.additionalCharges,
        status: updated.status,
        isNewBooking: false,
        reservations: db.reservations,
        rooms: db.rooms,
        excludeReservationId: updated.id,
      });

      if (!validation.valid && validation.errorKey) {
        const errorMsg = t.reservations[validation.errorKey];
        notify('error', t.toasts.validationError, errorMsg);
        return { ok: false, error: errorMsg };
      }

      const nights = calculateNights(updated.checkInDate, updated.checkOutDate);
      const totals = calculateBookingTotals({
        nights,
        pricePerNight: updated.pricePerNight,
        discount: updated.discount,
        advancePayment: updated.advancePayment,
        additionalCharges: updated.additionalCharges,
      });

      const finalReservation: Reservation = {
        ...updated,
        nights,
        totalAmount: totals.totalAmount,
        balanceAmount: totals.balanceAmount,
      };

      persistDb((prev) => {
        const updatedReservations = prev.reservations.map((r) =>
          r.id === finalReservation.id ? finalReservation : r
        );
        const updatedRooms = prev.rooms.map((rm) => ({
          ...rm,
          status: deriveRoomStatus(rm, updatedReservations),
        }));
        return {
          ...prev,
          reservations: updatedReservations,
          rooms: updatedRooms,
        };
      });

      notify('success', formatTemplate(t.toasts.bookingUpdated, { id: finalReservation.id }));
      return { ok: true, data: finalReservation };
    },
    [db, notify, persistDb, t]
  );

  const cancelReservation = useCallback(
    (reservationId: string): ActionResult => {
      if (!db) return { ok: false, error: 'Database not ready' };
      persistDb((prev) => {
        const updatedReservations = prev.reservations.map((r) =>
          r.id === reservationId ? { ...r, status: 'Cancelled' as BookingStatus } : r
        );
        const updatedRooms = prev.rooms.map((rm) => ({
          ...rm,
          status: deriveRoomStatus(rm, updatedReservations),
        }));
        return {
          ...prev,
          reservations: updatedReservations,
          rooms: updatedRooms,
        };
      });
      notify('info', formatTemplate(t.toasts.bookingCancelled, { id: reservationId }));
      return { ok: true };
    },
    [db, notify, persistDb, t]
  );

  const checkInGuest = useCallback(
    (reservationId: string, actualCheckInAt: string): ActionResult => {
      if (!db) return { ok: false, error: 'Database not ready' };
      const target = db.reservations.find((r) => r.id === reservationId);
      if (!target) return { ok: false, error: 'Reservation not found' };
      if (target.status === 'Cancelled') {
        notify('error', t.frontDesk.cancelledWarning);
        return { ok: false, error: t.frontDesk.cancelledWarning };
      }

      const avail = isRoomAvailable(
        target.roomId,
        target.checkInDate,
        target.checkOutDate,
        db.reservations,
        db.rooms,
        target.id
      );
      if (!avail.available && avail.reason === 'maintenance') {
        notify('error', t.reservations.validationRoomMaintenance);
        return { ok: false, error: t.reservations.validationRoomMaintenance };
      }

      persistDb((prev) => {
        const updatedReservations = prev.reservations.map((r) =>
          r.id === reservationId
            ? { ...r, status: 'Checked-in' as BookingStatus, actualCheckInAt }
            : r
        );
        const updatedRooms = prev.rooms.map((rm) =>
          rm.id === target.roomId ? { ...rm, status: 'Occupied' as RoomStatus } : rm
        );
        return {
          ...prev,
          reservations: updatedReservations,
          rooms: updatedRooms,
        };
      });

      markDemoStep('checkedInGuest');
      notify('success', formatTemplate(t.toasts.checkedIn, { room: target.roomNumber }));
      return { ok: true };
    },
    [db, markDemoStep, notify, persistDb, t]
  );

  const checkOutGuest = useCallback(
    (params: {
      reservationId: string;
      additionalCharges: number;
      collectPaymentAmount: number;
      paymentMethod: PaymentMethod;
      referenceNumber: string;
      requiresMaintenance: boolean;
    }): ActionResult => {
      if (!db) return { ok: false, error: 'Database not ready' };
      const target = db.reservations.find((r) => r.id === params.reservationId);
      if (!target) return { ok: false, error: 'Reservation not found' };

      const addCharges = Math.max(0, params.additionalCharges);
      const collectAmt = Math.max(0, params.collectPaymentAmount);

      const newTotal = Math.max(
        0,
        target.nights * target.pricePerNight - target.discount + addCharges
      );
      const maxAllowablePayment = Math.max(0, newTotal - target.advancePayment);
      if (collectAmt > maxAllowablePayment) {
        notify('error', t.payments.validationAmountInvalid);
        return { ok: false, error: t.payments.validationAmountInvalid };
      }

      const newAdvancePaid = target.advancePayment + collectAmt;
      const newBalance = Math.max(0, newTotal - newAdvancePaid);
      const today = getTodayStr();
      const nowTime = `${today}T${new Date().toTimeString().slice(0, 5)}`;

      let paymentToAdd: Payment | null = null;
      if (collectAmt > 0) {
        const payId = generateNextId(
          'PAY',
          db.payments.map((p) => p.id),
          4
        );
        paymentToAdd = {
          id: payId,
          bookingId: target.id,
          guestName: target.guestName,
          paymentDate: today,
          paymentMethod: params.paymentMethod,
          amount: collectAmt,
          referenceNumber: params.referenceNumber.trim() || `DEMO-CO-${target.id.slice(-4)}`,
          notes: 'Check-out folio settlement',
          createdAt: today,
        };
      }

      persistDb((prev) => {
        const updatedReservations = prev.reservations.map((r) =>
          r.id === target.id
            ? {
                ...r,
                additionalCharges: addCharges,
                totalAmount: newTotal,
                advancePayment: newAdvancePaid,
                balanceAmount: newBalance,
                status: 'Checked-out' as BookingStatus,
                actualCheckOutAt: nowTime,
              }
            : r
        );

        const updatedRooms = prev.rooms.map((rm) => {
          if (rm.id !== target.roomId) return rm;
          if (params.requiresMaintenance) {
            return { ...rm, status: 'Maintenance' as RoomStatus };
          }
          return { ...rm, status: deriveRoomStatus(rm, updatedReservations, undefined) };
        });

        return {
          ...prev,
          reservations: updatedReservations,
          rooms: updatedRooms,
          payments: paymentToAdd ? [paymentToAdd, ...prev.payments] : prev.payments,
        };
      });

      if (paymentToAdd) {
        markDemoStep('recordedPayment');
      }
      notify('success', formatTemplate(t.toasts.checkedOut, { room: target.roomNumber }));
      return { ok: true };
    },
    [db, markDemoStep, notify, persistDb, t]
  );

  // --- GUESTS CRUD ---
  const addGuest = useCallback(
    (input: Omit<Guest, 'id' | 'createdAt'>): ActionResult<Guest> => {
      if (!db) return { ok: false, error: 'Database not ready' };
      if (!input.fullName.trim()) {
        return { ok: false, error: t.guests.validationNameRequired };
      }
      if (!input.contactNumber.trim()) {
        return { ok: false, error: t.guests.validationContactRequired };
      }

      const newGuest: Guest = {
        ...input,
        id: generateNextId(
          'GST',
          db.guests.map((g) => g.id),
          4
        ),
        createdAt: getTodayStr(),
      };
      persistDb((prev) => ({ ...prev, guests: [newGuest, ...prev.guests] }));
      notify('success', t.toasts.guestAdded);
      return { ok: true, data: newGuest };
    },
    [db, notify, persistDb, t]
  );

  const updateGuest = useCallback(
    (guest: Guest): ActionResult<Guest> => {
      if (!db) return { ok: false, error: 'Database not ready' };
      if (!guest.fullName.trim()) {
        return { ok: false, error: t.guests.validationNameRequired };
      }
      if (!guest.contactNumber.trim()) {
        return { ok: false, error: t.guests.validationContactRequired };
      }
      persistDb((prev) => ({
        ...prev,
        guests: prev.guests.map((g) => (g.id === guest.id ? guest : g)),
      }));
      notify('success', t.toasts.guestUpdated);
      return { ok: true, data: guest };
    },
    [db, notify, persistDb, t]
  );

  const deleteGuest = useCallback(
    (guestId: string): ActionResult => {
      if (!db) return { ok: false, error: 'Database not ready' };
      const guest = db.guests.find((g) => g.id === guestId);
      if (!guest) return { ok: false, error: 'Guest not found' };

      const hasLinkedBookings = db.reservations.some(
        (r) =>
          r.guestId === guestId ||
          r.guestName.toLowerCase() === guest.fullName.toLowerCase()
      );
      if (hasLinkedBookings) {
        const msg = formatTemplate(t.guests.blockedDeleteGuest, { name: guest.fullName });
        notify('error', msg);
        return { ok: false, error: msg };
      }

      persistDb((prev) => ({
        ...prev,
        guests: prev.guests.filter((g) => g.id !== guestId),
      }));
      notify('info', t.toasts.guestDeleted);
      return { ok: true };
    },
    [db, notify, persistDb, t]
  );

  // --- PAYMENTS ---
  const recordPayment = useCallback(
    (input: {
      bookingId: string;
      paymentDate: string;
      paymentMethod: PaymentMethod;
      amount: number;
      referenceNumber: string;
      notes: string;
    }): ActionResult<Payment> => {
      if (!db) return { ok: false, error: 'Database not ready' };
      if (!input.bookingId) {
        return { ok: false, error: t.payments.validationBookingRequired };
      }
      const booking = db.reservations.find((r) => r.id === input.bookingId);
      if (!booking) {
        return { ok: false, error: t.payments.validationBookingRequired };
      }
      if (input.amount <= 0 || input.amount > booking.balanceAmount) {
        return { ok: false, error: t.payments.validationAmountInvalid };
      }

      const payId = generateNextId(
        'PAY',
        db.payments.map((p) => p.id),
        4
      );
      const newPayment: Payment = {
        id: payId,
        bookingId: booking.id,
        guestName: booking.guestName,
        paymentDate: input.paymentDate || getTodayStr(),
        paymentMethod: input.paymentMethod,
        amount: input.amount,
        referenceNumber: input.referenceNumber.trim() || `DEMO-${payId}`,
        notes: input.notes.trim(),
        createdAt: getTodayStr(),
      };

      persistDb((prev) => ({
        ...prev,
        payments: [newPayment, ...prev.payments],
        reservations: prev.reservations.map((r) => {
          if (r.id !== booking.id) return r;
          const nextPaid = r.advancePayment + input.amount;
          const nextBalance = Math.max(0, r.totalAmount - nextPaid);
          return {
            ...r,
            advancePayment: nextPaid,
            balanceAmount: nextBalance,
          };
        }),
      }));

      markDemoStep('recordedPayment');
      notify('success', formatTemplate(t.toasts.paymentRecorded, { id: payId }));
      return { ok: true, data: newPayment };
    },
    [db, markDemoStep, notify, persistDb, t]
  );

  // --- EXPENSES CRUD ---
  const addExpense = useCallback(
    (input: Omit<Expense, 'id' | 'createdAt'>): ActionResult<Expense> => {
      if (!db) return { ok: false, error: 'Database not ready' };
      if (!input.description.trim()) {
        return { ok: false, error: t.expenses.validationDescRequired };
      }
      if (input.amount <= 0) {
        return { ok: false, error: t.expenses.validationAmountInvalid };
      }

      const newExpense: Expense = {
        ...input,
        id: generateNextId(
          'EXP',
          db.expenses.map((e) => e.id),
          4
        ),
        createdAt: getTodayStr(),
      };
      persistDb((prev) => ({ ...prev, expenses: [newExpense, ...prev.expenses] }));
      notify('success', t.toasts.expenseAdded);
      return { ok: true, data: newExpense };
    },
    [db, notify, persistDb, t]
  );

  const updateExpense = useCallback(
    (expense: Expense): ActionResult<Expense> => {
      if (!db) return { ok: false, error: 'Database not ready' };
      if (!expense.description.trim()) {
        return { ok: false, error: t.expenses.validationDescRequired };
      }
      if (expense.amount <= 0) {
        return { ok: false, error: t.expenses.validationAmountInvalid };
      }
      persistDb((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) => (e.id === expense.id ? expense : e)),
      }));
      notify('success', t.toasts.expenseUpdated);
      return { ok: true, data: expense };
    },
    [db, notify, persistDb, t]
  );

  const deleteExpense = useCallback(
    (expenseId: string): ActionResult => {
      if (!db) return { ok: false, error: 'Database not ready' };
      persistDb((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== expenseId),
      }));
      notify('info', t.toasts.expenseDeleted);
      return { ok: true };
    },
    [db, notify, persistDb, t]
  );

  // --- SETTINGS & RESET ---
  const updateSettings = useCallback(
    (settings: HotelSettings): ActionResult => {
      setLanguageState(settings.language);
      localStorage.setItem(LANG_STORAGE_KEY, settings.language);
      persistDb((prev) => ({ ...prev, settings }));
      notify('success', t.toasts.settingsSaved);
      return { ok: true };
    },
    [notify, persistDb, t]
  );

  const resetDemoData = useCallback(async () => {
    setLoading(true);
    const fresh = await dataService.resetDemoData();
    setDb(fresh);
    setDemoProgress(initialDemoProgress);
    localStorage.setItem(DEMO_PROGRESS_KEY, JSON.stringify(initialDemoProgress));
    setLoading(false);
    notify('info', t.toasts.demoReset);
  }, [notify, t]);

  return (
    <HotelContext.Provider
      value={{
        db,
        loading,
        backendMode: dataService.getBackendMode(),
        language,
        t,
        setLanguage,
        toasts,
        dismissToast,
        notify,
        demoProgress,
        markDemoStep,
        addRoom,
        updateRoom,
        deleteRoom,
        createReservation,
        updateReservation,
        cancelReservation,
        checkInGuest,
        checkOutGuest,
        addGuest,
        updateGuest,
        deleteGuest,
        recordPayment,
        addExpense,
        updateExpense,
        deleteExpense,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </HotelContext.Provider>
  );
};

export function useHotel() {
  const ctx = useContext(HotelContext);
  if (!ctx) {
    throw new Error('useHotel must be used inside HotelProvider');
  }
  return ctx;
}
