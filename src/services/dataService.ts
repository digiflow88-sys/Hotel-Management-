import { buildSeedData } from '../data/seedData';
import { HotelDatabaseState } from '../types/hotel';
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';

const STORAGE_KEY = 'digiflow_hms_db_v1';
const INITIALIZED_KEY = 'digiflow_hms_initialized_v1';

export type PersistenceBackend = 'localStorage' | 'supabase';

export interface DataService {
  getBackendMode(): PersistenceBackend;
  loadDatabase(): Promise<HotelDatabaseState>;
  saveDatabase(state: HotelDatabaseState): Promise<void>;
  resetDemoData(): Promise<HotelDatabaseState>;
}

class LocalStorageDataService implements DataService {
  getBackendMode(): PersistenceBackend {
    return 'localStorage';
  }

  async loadDatabase(): Promise<HotelDatabaseState> {
    try {
      const initialized = localStorage.getItem(INITIALIZED_KEY);
      const raw = localStorage.getItem(STORAGE_KEY);
      if (initialized && raw) {
        const parsed = JSON.parse(raw) as HotelDatabaseState;
        if (parsed && Array.isArray(parsed.rooms) && Array.isArray(parsed.reservations)) {
          return parsed;
        }
      }
    } catch (err) {
      console.warn('Could not read LocalStorage state, seeding fresh demo data:', err);
    }

    const seed = buildSeedData();
    await this.saveDatabase(seed);
    return seed;
  }

  async saveDatabase(state: HotelDatabaseState): Promise<void> {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    localStorage.setItem(INITIALIZED_KEY, 'true');
  }

  async resetDemoData(): Promise<HotelDatabaseState> {
    const seed = buildSeedData();
    await this.saveDatabase(seed);
    return seed;
  }
}

/**
 * Supabase-ready data service:
 * When valid VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are configured,
 * loads/persists to Supabase tables with graceful fallback to LocalStorage cache
 * so the application remains fast and resilient.
 */
class SupabaseDataService implements DataService {
  private fallback = new LocalStorageDataService();

  getBackendMode(): PersistenceBackend {
    return isSupabaseConfigured() ? 'supabase' : 'localStorage';
  }

  async loadDatabase(): Promise<HotelDatabaseState> {
    const client = getSupabaseClient();
    if (!client) {
      return this.fallback.loadDatabase();
    }

    try {
      const [roomsRes, guestsRes, resRes, payRes, expRes, setRes] = await Promise.all([
        client.from('rooms').select('*'),
        client.from('guests').select('*'),
        client.from('reservations').select('*'),
        client.from('payments').select('*'),
        client.from('expenses').select('*'),
        client.from('hotel_settings').select('*').limit(1),
      ]);

      if (
        roomsRes.error ||
        guestsRes.error ||
        resRes.error ||
        payRes.error ||
        expRes.error ||
        setRes.error
      ) {
        return this.fallback.loadDatabase();
      }

      // If remote database is empty on first run, seed it from demo data
      if (!roomsRes.data || roomsRes.data.length === 0) {
        const seed = buildSeedData();
        await this.saveDatabase(seed);
        return seed;
      }

      const fallbackSeed = buildSeedData();
      const loaded: HotelDatabaseState = {
        rooms: roomsRes.data,
        guests: guestsRes.data ?? [],
        reservations: resRes.data ?? [],
        payments: payRes.data ?? [],
        expenses: expRes.data ?? [],
        settings: setRes.data?.[0] ?? fallbackSeed.settings,
        historicalRevenue: fallbackSeed.historicalRevenue,
      };
      await this.fallback.saveDatabase(loaded);
      return loaded;
    } catch {
      return this.fallback.loadDatabase();
    }
  }

  async saveDatabase(state: HotelDatabaseState): Promise<void> {
    await this.fallback.saveDatabase(state);
    const client = getSupabaseClient();
    if (!client) return;

    try {
      await Promise.all([
        state.rooms.length > 0 ? client.from('rooms').upsert(state.rooms) : Promise.resolve(),
        state.guests.length > 0 ? client.from('guests').upsert(state.guests) : Promise.resolve(),
        state.reservations.length > 0
          ? client.from('reservations').upsert(state.reservations)
          : Promise.resolve(),
        state.payments.length > 0 ? client.from('payments').upsert(state.payments) : Promise.resolve(),
        state.expenses.length > 0 ? client.from('expenses').upsert(state.expenses) : Promise.resolve(),
        client.from('hotel_settings').upsert({ id: 'default', ...state.settings }),
      ]);
    } catch (err) {
      console.warn('Supabase sync warning (saved locally):', err);
    }
  }

  async resetDemoData(): Promise<HotelDatabaseState> {
    const seed = buildSeedData();
    await this.saveDatabase(seed);
    return seed;
  }
}

export const dataService: DataService = isSupabaseConfigured()
  ? new SupabaseDataService()
  : new LocalStorageDataService();
