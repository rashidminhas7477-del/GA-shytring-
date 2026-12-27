export type Language = 'en' | 'ur';

export type NavTab =
  | 'dashboard'
  | 'customers'
  | 'items'
  | 'rentals'
  | 'payments'
  | 'settings';

export type PaymentMethod = 'cash' | 'bank' | 'mobile_wallet' | 'cheque';

export interface ShutteringItem {
  id: string;
  name: string;
  nameUr: string;
  totalStock: number;
  defaultRatePerDay: number;
  unit: string;
  unitUr: string;
  notes?: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  address: string;
  notes?: string;
  /** Custom rental rate per item ID (PKR / item / day) */
  customRates: Record<string, number>;
  createdAt: string;
  updatedAt: string;
}

export interface ReturnEntry {
  id: string;
  quantity: number;
  returnDate: string; // YYYY-MM-DD
  daysCharged: number;
  amount: number; // quantity * ratePerDay * daysCharged - discount
  discount?: number;
  note?: string;
  createdAt: string;
}

export interface Rental {
  id: string;
  customerId: string;
  itemId: string;
  quantity: number;
  ratePerDay: number; // PKR per item per day
  issueDate: string; // YYYY-MM-DD
  expectedReturnDate: string; // YYYY-MM-DD
  returns: ReturnEntry[];
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  customerId: string;
  amount: number; // PKR
  date: string; // YYYY-MM-DD
  method: PaymentMethod;
  reference?: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  businessName: string;
  businessPhone: string;
  businessAddress: string;
  language: Language;
  pinEnabled: boolean;
  pinCode: string; // 4-digit optional local lock
  lastBackupAt?: string;
  deviceLabel: string; // e.g. "Father's Phone" or "My Phone"
}

export interface AppDatabase {
  version: number;
  items: ShutteringItem[];
  customers: Customer[];
  rentals: Rental[];
  payments: Payment[];
  settings: AppSettings;
  isSampleLoaded?: boolean;
  updatedAt: string;
}

export type RentalStatus = 'active' | 'partial' | 'overdue' | 'returned';

export interface RentalSummary {
  rental: Rental;
  returnedQty: number;
  remainingQty: number;
  returnedRent: number;
  activeDaysSoFar: number;
  activeRentSoFar: number;
  totalAccruedRent: number;
  expectedDays: number;
  expectedTotalRent: number;
  status: RentalStatus;
  totalDiscounts: number;
}

export interface ItemStats {
  item: ShutteringItem;
  totalIssued: number;
  totalReturned: number;
  currentlyRented: number;
  availableStock: number;
  totalRentEarned: number;
  activeRentalsCount: number;
}

export interface CustomerStats {
  customer: Customer;
  totalRent: number;
  totalPaid: number;
  balance: number; // > 0 means customer owes money; < 0 means advance
  activeItemsCount: number;
  activeRentalsCount: number;
  totalRentalsCount: number;
  lastActivityDate: string;
}

export interface TransactionRow {
  id: string;
  type: 'issue' | 'return' | 'payment';
  date: string;
  createdAt: string;
  customerId: string;
  customerName: string;
  itemName?: string;
  itemNameUr?: string;
  quantity?: number;
  amount: number;
  method?: PaymentMethod;
  note?: string;
}
