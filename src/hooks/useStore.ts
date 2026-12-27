import { useCallback, useEffect, useState } from 'react';
import { createInitialDatabase, createSampleDatabase, DEFAULT_ITEMS } from '../data/defaults';
import {
  AppDatabase,
  AppSettings,
  Customer,
  Language,
  Payment,
  Rental,
  ReturnEntry,
  ShutteringItem,
} from '../types';
import { diffDays, getTodayISO, smartMergeDatabases, uid } from '../utils/calculations';

const STORAGE_KEY = 'ga_shuttering_db_v1';

function loadDatabase(): AppDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialDatabase();
    const parsed = JSON.parse(raw) as Partial<AppDatabase>;
    if (!parsed || typeof parsed !== 'object') return createInitialDatabase();

    // Ensure all 8 required default items always exist
    const existingItems = Array.isArray(parsed.items) ? parsed.items : [];
    const itemMap = new Map(existingItems.map((it) => [it.id, it]));
    const mergedItems: ShutteringItem[] = DEFAULT_ITEMS.map((def) => {
      const saved = itemMap.get(def.id);
      if (!saved) return { ...def };
      return {
        ...def,
        ...saved,
        // Keep canonical names for the 8 core items
        name: def.name,
        nameUr: def.nameUr,
      };
    });
    for (const extra of existingItems) {
      if (!mergedItems.some((m) => m.id === extra.id)) {
        mergedItems.push(extra);
      }
    }

    const base = createInitialDatabase();
    return {
      version: 1,
      items: mergedItems,
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      rentals: Array.isArray(parsed.rentals) ? parsed.rentals : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      settings: {
        ...base.settings,
        ...(parsed.settings || {}),
      },
      isSampleLoaded: Boolean(parsed.isSampleLoaded),
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return createInitialDatabase();
  }
}

function saveDatabase(db: AppDatabase) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Storage quota full or blocked
  }
}

export function useStore() {
  const [db, setDb] = useState<AppDatabase>(() => loadDatabase());
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    saveDatabase(db);
  }, [db]);

  // Sync document lang and RTL direction automatically
  useEffect(() => {
    const lang = db.settings.language;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  }, [db.settings.language]);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 2800);
  }, []);

  const setLanguage = useCallback((language: Language) => {
    setDb((prev) => ({
      ...prev,
      settings: { ...prev.settings, language },
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setDb((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  // Customers
  const addCustomer = useCallback(
    (input: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>): Customer => {
      const now = new Date().toISOString();
      const customer: Customer = {
        ...input,
        id: uid('cust'),
        createdAt: now,
        updatedAt: now,
      };
      setDb((prev) => ({
        ...prev,
        customers: [customer, ...prev.customers],
        updatedAt: now,
      }));
      return customer;
    },
    []
  );

  const updateCustomer = useCallback(
    (id: string, patch: Partial<Omit<Customer, 'id' | 'createdAt'>>) => {
      const now = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.id === id ? { ...c, ...patch, updatedAt: now } : c
        ),
        updatedAt: now,
      }));
    },
    []
  );

  const deleteCustomer = useCallback((id: string) => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      customers: prev.customers.filter((c) => c.id !== id),
      rentals: prev.rentals.filter((r) => r.customerId !== id),
      payments: prev.payments.filter((p) => p.customerId !== id),
      updatedAt: now,
    }));
  }, []);

  // Shuttering Items
  const updateItem = useCallback(
    (id: string, patch: Partial<Omit<ShutteringItem, 'id'>>) => {
      const now = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        items: prev.items.map((it) =>
          it.id === id ? { ...it, ...patch, updatedAt: now } : it
        ),
        updatedAt: now,
      }));
    },
    []
  );

  // Rentals
  const addRental = useCallback(
    (input: Omit<Rental, 'id' | 'returns' | 'createdAt' | 'updatedAt'>): Rental => {
      const now = new Date().toISOString();
      const rental: Rental = {
        ...input,
        id: uid('rent'),
        returns: [],
        createdAt: now,
        updatedAt: now,
      };
      setDb((prev) => ({
        ...prev,
        rentals: [rental, ...prev.rentals],
        updatedAt: now,
      }));
      return rental;
    },
    []
  );

  const updateRental = useCallback(
    (id: string, patch: Partial<Omit<Rental, 'id' | 'createdAt'>>) => {
      const now = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        rentals: prev.rentals.map((r) => {
          if (r.id !== id) return r;
          const updated = { ...r, ...patch, updatedAt: now };
          // If ratePerDay or issueDate changed, recalculate existing returns cleanly
          if (patch.ratePerDay !== undefined || patch.issueDate !== undefined) {
            updated.returns = updated.returns.map((ret) => {
              const daysCharged = diffDays(updated.issueDate, ret.returnDate);
              const gross = ret.quantity * updated.ratePerDay * daysCharged;
              const disc = ret.discount || 0;
              return {
                ...ret,
                daysCharged,
                amount: Math.max(0, gross - disc),
              };
            });
          }
          return updated;
        }),
        updatedAt: now,
      }));
    },
    []
  );

  const deleteRental = useCallback((id: string) => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      rentals: prev.rentals.filter((r) => r.id !== id),
      updatedAt: now,
    }));
  }, []);

  // Partial or Full Return
  const recordReturn = useCallback(
    (
      rentalId: string,
      input: { quantity: number; returnDate: string; discount?: number; note?: string }
    ) => {
      const now = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        rentals: prev.rentals.map((r) => {
          if (r.id !== rentalId) return r;
          const alreadyReturned = r.returns.reduce((s, x) => s + x.quantity, 0);
          const remaining = Math.max(0, r.quantity - alreadyReturned);
          const qty = Math.min(Math.max(1, Math.round(input.quantity)), remaining);
          if (qty <= 0) return r;

          const effectiveReturnDate =
            input.returnDate >= r.issueDate ? input.returnDate : r.issueDate;
          const daysCharged = diffDays(r.issueDate, effectiveReturnDate);
          const gross = qty * r.ratePerDay * daysCharged;
          const discount = Math.max(0, Math.min(gross, Math.round(input.discount || 0)));

          const entry: ReturnEntry = {
            id: uid('ret'),
            quantity: qty,
            returnDate: effectiveReturnDate,
            daysCharged,
            amount: Math.max(0, gross - discount),
            discount: discount > 0 ? discount : undefined,
            note: input.note?.trim() || undefined,
            createdAt: now,
          };

          return {
            ...r,
            returns: [...r.returns, entry].sort((a, b) =>
              a.returnDate.localeCompare(b.returnDate)
            ),
            updatedAt: now,
          };
        }),
        updatedAt: now,
      }));
    },
    []
  );

  const deleteReturnEntry = useCallback((rentalId: string, returnId: string) => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      rentals: prev.rentals.map((r) =>
        r.id === rentalId
          ? {
              ...r,
              returns: r.returns.filter((ret) => ret.id !== returnId),
              updatedAt: now,
            }
          : r
      ),
      updatedAt: now,
    }));
  }, []);

  // Payments
  const addPayment = useCallback(
    (input: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'>): Payment => {
      const now = new Date().toISOString();
      const payment: Payment = {
        ...input,
        date: input.date || getTodayISO(),
        id: uid('pay'),
        createdAt: now,
        updatedAt: now,
      };
      setDb((prev) => ({
        ...prev,
        payments: [payment, ...prev.payments],
        updatedAt: now,
      }));
      return payment;
    },
    []
  );

  const updatePayment = useCallback(
    (id: string, patch: Partial<Omit<Payment, 'id' | 'createdAt'>>) => {
      const now = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        payments: prev.payments.map((p) =>
          p.id === id ? { ...p, ...patch, updatedAt: now } : p
        ),
        updatedAt: now,
      }));
    },
    []
  );

  const deletePayment = useCallback((id: string) => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      payments: prev.payments.filter((p) => p.id !== id),
      updatedAt: now,
    }));
  }, []);

  // Backup / Restore / Sample Data
  const markBackupExported = useCallback(() => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      settings: { ...prev.settings, lastBackupAt: now },
      updatedAt: now,
    }));
  }, []);

  const restoreDatabase = useCallback(
    (incoming: AppDatabase, mode: 'merge' | 'replace') => {
      const now = new Date().toISOString();
      setDb((prev) => {
        if (mode === 'merge') {
          return smartMergeDatabases(prev, incoming);
        }
        return {
          ...prev,
          items: Array.isArray(incoming.items) && incoming.items.length > 0 ? incoming.items : DEFAULT_ITEMS,
          customers: Array.isArray(incoming.customers) ? incoming.customers : [],
          rentals: Array.isArray(incoming.rentals) ? incoming.rentals : [],
          payments: Array.isArray(incoming.payments) ? incoming.payments : [],
          isSampleLoaded: false,
          updatedAt: now,
        };
      });
    },
    []
  );

  const loadSampleData = useCallback(() => {
    setDb((prev) => createSampleDatabase(prev));
  }, []);

  const clearAllData = useCallback((keepSettings = true) => {
    setDb((prev) => {
      const fresh = createInitialDatabase();
      if (keepSettings) {
        fresh.settings = { ...prev.settings };
      }
      return fresh;
    });
  }, []);

  return {
    db,
    toast,
    showToast,
    setLanguage,
    updateSettings,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    updateItem,
    addRental,
    updateRental,
    deleteRental,
    recordReturn,
    deleteReturnEntry,
    addPayment,
    updatePayment,
    deletePayment,
    markBackupExported,
    restoreDatabase,
    loadSampleData,
    clearAllData,
  };
}
