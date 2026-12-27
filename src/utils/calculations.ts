import {
  AppDatabase,
  Customer,
  CustomerStats,
  ItemStats,
  Language,
  Payment,
  PaymentMethod,
  Rental,
  RentalStatus,
  RentalSummary,
  ShutteringItem,
  TransactionRow,
} from '../types';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(dateISO: string, days: number): string {
  const ms = parseISODateUTC(dateISO) + days * 86400000;
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODateUTC(dateISO: string): number {
  const parts = (dateISO || getTodayISO()).split('-').map(Number);
  const y = parts[0] || 2026;
  const m = parts[1] || 1;
  const d = parts[2] || 1;
  return Date.UTC(y, m - 1, d);
}

/**
 * Calculates rental day count between two dates (minimum 1 day).
 * Example: 2026-01-01 to 2026-01-11 = 10 days.
 * 100 items * Rs. 5/day * 10 days = Rs. 5,000.
 */
export function diffDays(startISO: string, endISO: string): number {
  const start = parseISODateUTC(startISO);
  const end = parseISODateUTC(endISO);
  const raw = Math.round((end - start) / 86400000);
  return Math.max(1, raw);
}

export function formatPKR(amount: number, lang: Language = 'en'): string {
  const rounded = Math.round(amount);
  const formatted = Math.abs(rounded).toLocaleString('en-PK');
  const sign = rounded < 0 ? '-' : '';
  return lang === 'ur' ? `${sign}روپے ${formatted}` : `${sign}Rs. ${formatted}`;
}

export function formatNumber(n: number): string {
  return Math.round(n).toLocaleString('en-PK');
}

export function formatShortDate(dateISO: string, lang: Language = 'en'): string {
  if (!dateISO) return '—';
  const [y, m, d] = dateISO.split('-').map(Number);
  if (!y || !m || !d) return dateISO;
  const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthsUr = ['جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون', 'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر'];
  const mName = lang === 'ur' ? monthsUr[m - 1] : monthsEn[m - 1];
  return `${d} ${mName} ${y}`;
}

export function uid(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function getEffectiveRate(
  customer: Customer | undefined,
  item: ShutteringItem | undefined
): number {
  if (!item) return 0;
  if (customer && customer.customRates && typeof customer.customRates[item.id] === 'number' && customer.customRates[item.id] > 0) {
    return customer.customRates[item.id];
  }
  return item.defaultRatePerDay;
}

export function computeRentalSummary(rental: Rental, todayISO: string = getTodayISO()): RentalSummary {
  const returnedQty = rental.returns.reduce((sum, r) => sum + r.quantity, 0);
  const remainingQty = Math.max(0, rental.quantity - returnedQty);
  const returnedRent = rental.returns.reduce((sum, r) => sum + r.amount, 0);
  const totalDiscounts = rental.returns.reduce((sum, r) => sum + (r.discount || 0), 0);

  const asOfDate = todayISO >= rental.issueDate ? todayISO : rental.issueDate;
  const activeDaysSoFar = remainingQty > 0 ? diffDays(rental.issueDate, asOfDate) : 0;
  const activeRentSoFar = remainingQty * rental.ratePerDay * activeDaysSoFar;
  const totalAccruedRent = Math.max(0, returnedRent + activeRentSoFar);

  const expDate =
    rental.expectedReturnDate && rental.expectedReturnDate >= rental.issueDate
      ? rental.expectedReturnDate
      : asOfDate;
  const expectedDays = diffDays(rental.issueDate, expDate);
  const expectedTotalRent = Math.max(
    0,
    returnedRent + remainingQty * rental.ratePerDay * expectedDays
  );

  let status: RentalStatus = 'active';
  if (remainingQty === 0) {
    status = 'returned';
  } else if (rental.expectedReturnDate && todayISO > rental.expectedReturnDate) {
    status = 'overdue';
  } else if (returnedQty > 0) {
    status = 'partial';
  }

  return {
    rental,
    returnedQty,
    remainingQty,
    returnedRent,
    activeDaysSoFar,
    activeRentSoFar,
    totalAccruedRent,
    expectedDays,
    expectedTotalRent,
    status,
    totalDiscounts,
  };
}

export function computeItemStats(
  items: ShutteringItem[],
  rentals: Rental[],
  todayISO: string = getTodayISO()
): ItemStats[] {
  return items.map((item) => {
    const itemRentals = rentals.filter((r) => r.itemId === item.id);
    let totalIssued = 0;
    let totalReturned = 0;
    let totalRentEarned = 0;
    let activeRentalsCount = 0;

    for (const r of itemRentals) {
      const s = computeRentalSummary(r, todayISO);
      totalIssued += r.quantity;
      totalReturned += s.returnedQty;
      totalRentEarned += s.totalAccruedRent;
      if (s.remainingQty > 0) activeRentalsCount++;
    }

    const currentlyRented = Math.max(0, totalIssued - totalReturned);
    const availableStock = item.totalStock - currentlyRented;

    return {
      item,
      totalIssued,
      totalReturned,
      currentlyRented,
      availableStock,
      totalRentEarned,
      activeRentalsCount,
    };
  });
}

export function computeCustomerStats(
  customers: Customer[],
  rentals: Rental[],
  payments: Payment[],
  todayISO: string = getTodayISO()
): CustomerStats[] {
  return customers.map((customer) => {
    const cRentals = rentals.filter((r) => r.customerId === customer.id);
    const cPayments = payments.filter((p) => p.customerId === customer.id);

    let totalRent = 0;
    let activeItemsCount = 0;
    let activeRentalsCount = 0;
    let lastActivityDate = customer.createdAt.slice(0, 10);

    for (const r of cRentals) {
      const s = computeRentalSummary(r, todayISO);
      totalRent += s.totalAccruedRent;
      if (s.remainingQty > 0) {
        activeItemsCount += s.remainingQty;
        activeRentalsCount++;
      }
      if (r.issueDate > lastActivityDate) lastActivityDate = r.issueDate;
      for (const ret of r.returns) {
        if (ret.returnDate > lastActivityDate) lastActivityDate = ret.returnDate;
      }
    }

    const totalPaid = cPayments.reduce((sum, p) => sum + p.amount, 0);
    for (const p of cPayments) {
      if (p.date > lastActivityDate) lastActivityDate = p.date;
    }

    return {
      customer,
      totalRent,
      totalPaid,
      balance: totalRent - totalPaid,
      activeItemsCount,
      activeRentalsCount,
      totalRentalsCount: cRentals.length,
      lastActivityDate,
    };
  });
}

export function buildRecentTransactions(
  customers: Customer[],
  items: ShutteringItem[],
  rentals: Rental[],
  payments: Payment[]
): TransactionRow[] {
  const cMap = new Map(customers.map((c) => [c.id, c]));
  const iMap = new Map(items.map((i) => [i.id, i]));
  const rows: TransactionRow[] = [];

  for (const r of rentals) {
    const c = cMap.get(r.customerId);
    const it = iMap.get(r.itemId);
    rows.push({
      id: `iss_${r.id}`,
      type: 'issue',
      date: r.issueDate,
      createdAt: r.createdAt,
      customerId: r.customerId,
      customerName: c?.name || 'Unknown',
      itemName: it?.name || 'Item',
      itemNameUr: it?.nameUr || 'آئٹم',
      quantity: r.quantity,
      amount: r.quantity * r.ratePerDay,
      note: r.note,
    });
    for (const ret of r.returns) {
      rows.push({
        id: `ret_${ret.id}`,
        type: 'return',
        date: ret.returnDate,
        createdAt: ret.createdAt,
        customerId: r.customerId,
        customerName: c?.name || 'Unknown',
        itemName: it?.name || 'Item',
        itemNameUr: it?.nameUr || 'آئٹم',
        quantity: ret.quantity,
        amount: ret.amount,
        note: ret.note,
      });
    }
  }

  for (const p of payments) {
    const c = cMap.get(p.customerId);
    rows.push({
      id: `pay_${p.id}`,
      type: 'payment',
      date: p.date,
      createdAt: p.createdAt,
      customerId: p.customerId,
      customerName: c?.name || 'Unknown',
      amount: p.amount,
      method: p.method,
      note: p.note || p.reference,
    });
  }

  return rows.sort((a, b) => {
    if (b.date !== a.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function getPaymentMethodLabel(method: PaymentMethod, lang: Language): string {
  const map: Record<PaymentMethod, { en: string; ur: string }> = {
    cash: { en: 'Cash', ur: 'نقد (کیش)' },
    bank: { en: 'Bank Transfer', ur: 'بینک ٹرانسفر' },
    mobile_wallet: { en: 'Easypaisa / JazzCash', ur: 'ایزی پیسہ / جاز کیش' },
    cheque: { en: 'Cheque', ur: 'چیک' },
  };
  return map[method][lang];
}

/**
 * Smart merge two databases by record ID and updatedAt timestamp so merging backups
 * from two phones never overwrites newer edits made on either phone.
 */
export function smartMergeDatabases(current: AppDatabase, incoming: AppDatabase): AppDatabase {
  const mergeByUpdatedAt = <T extends { id: string; updatedAt?: string }>(a: T[], b: T[]): T[] => {
    const map = new Map<string, T>();
    for (const item of a) map.set(item.id, item);
    for (const item of b) {
      const prev = map.get(item.id);
      if (!prev) {
        map.set(item.id, item);
      } else {
        const prevT = prev.updatedAt || '';
        const nextT = item.updatedAt || '';
        if (nextT >= prevT) {
          map.set(item.id, item);
        }
      }
    }
    return Array.from(map.values());
  };

  // For rentals, also merge return entries by ID so partial returns from two phones are preserved
  const mergeRentals = (a: Rental[], b: Rental[]): Rental[] => {
    const map = new Map<string, Rental>();
    for (const r of a) map.set(r.id, r);
    for (const r of b) {
      const prev = map.get(r.id);
      if (!prev) {
        map.set(r.id, r);
      } else {
        const retMap = new Map(prev.returns.map((ret) => [ret.id, ret]));
        for (const ret of r.returns) {
          if (!retMap.has(ret.id)) retMap.set(ret.id, ret);
        }
        const winner = (r.updatedAt || '') >= (prev.updatedAt || '') ? r : prev;
        map.set(r.id, {
          ...winner,
          returns: Array.from(retMap.values()).sort((x, y) => x.returnDate.localeCompare(y.returnDate)),
        });
      }
    }
    return Array.from(map.values());
  };

  return {
    ...current,
    items: mergeByUpdatedAt(current.items, incoming.items || []),
    customers: mergeByUpdatedAt(current.customers, incoming.customers || []),
    rentals: mergeRentals(current.rentals, incoming.rentals || []),
    payments: mergeByUpdatedAt(current.payments, incoming.payments || []),
    isSampleLoaded: false,
    updatedAt: new Date().toISOString(),
  };
}

export function buildStatementText(
  businessName: string,
  businessPhone: string,
  stats: CustomerStats,
  rentals: Rental[],
  payments: Payment[],
  items: ShutteringItem[],
  lang: Language
): string {
  const iMap = new Map(items.map((i) => [i.id, i]));
  const today = getTodayISO();
  const lines: string[] = [];

  lines.push(`*${businessName}*`);
  if (businessPhone) lines.push(`Tel: ${businessPhone}`);
  lines.push(`--------------------------`);
  lines.push(lang === 'ur' ? `اکاؤنٹ سٹیٹمنٹ` : `ACCOUNT STATEMENT`);
  lines.push(`${lang === 'ur' ? 'کسٹمر' : 'Customer'}: ${stats.customer.name}`);
  if (stats.customer.mobile) lines.push(`${lang === 'ur' ? 'موبائل' : 'Mobile'}: ${stats.customer.mobile}`);
  lines.push(`${lang === 'ur' ? 'تاریخ' : 'Date'}: ${formatShortDate(today, lang)}`);
  lines.push(`--------------------------`);

  if (rentals.length > 0) {
    lines.push(lang === 'ur' ? '*کرایہ اور واپسی:*' : '*Rentals & Returns:*');
    for (const r of rentals) {
      const s = computeRentalSummary(r, today);
      const it = iMap.get(r.itemId);
      const itemLabel = lang === 'ur' ? it?.nameUr || it?.name : it?.name || 'Item';
      lines.push(
        `• ${itemLabel} | ${r.quantity} × Rs.${r.ratePerDay}/day | ${lang === 'ur' ? 'واپس' : 'Ret'}: ${s.returnedQty} | ${lang === 'ur' ? 'باقی' : 'Out'}: ${s.remainingQty} | ${formatPKR(s.totalAccruedRent, lang)}`
      );
    }
    lines.push('');
  }

  if (payments.length > 0) {
    lines.push(lang === 'ur' ? '*وصول شدہ ادائیگیاں:*' : '*Payments Received:*');
    for (const p of payments) {
      lines.push(`• ${formatShortDate(p.date, lang)} — ${formatPKR(p.amount, lang)} (${getPaymentMethodLabel(p.method, lang)})`);
    }
    lines.push('');
  }

  lines.push(`--------------------------`);
  lines.push(`${lang === 'ur' ? 'کل کرایہ' : 'Total Rent'}: ${formatPKR(stats.totalRent, lang)}`);
  lines.push(`${lang === 'ur' ? 'کل وصول' : 'Total Paid'}: ${formatPKR(stats.totalPaid, lang)}`);
  lines.push(`*${lang === 'ur' ? 'بقایا رقم' : 'Balance Due'}: ${formatPKR(stats.balance, lang)}*`);
  lines.push(`--------------------------`);

  return lines.join('\n');
}

export function buildCsvReport(db: AppDatabase): string {
  const cMap = new Map(db.customers.map((c) => [c.id, c]));
  const iMap = new Map(db.items.map((i) => [i.id, i]));
  const today = getTodayISO();

  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;

  const rows: string[] = [
    ['Type', 'Date', 'Customer', 'Mobile', 'Item', 'Quantity', 'Rate/Day (PKR)', 'Returned Qty', 'Remaining Qty', 'Amount (PKR)', 'Method/Status', 'Note'].map(esc).join(','),
  ];

  for (const r of db.rentals) {
    const s = computeRentalSummary(r, today);
    const c = cMap.get(r.customerId);
    const it = iMap.get(r.itemId);
    rows.push(
      [
        'Rental',
        r.issueDate,
        c?.name || '',
        c?.mobile || '',
        it?.name || '',
        r.quantity,
        r.ratePerDay,
        s.returnedQty,
        s.remainingQty,
        s.totalAccruedRent,
        s.status,
        r.note || '',
      ].map(esc).join(',')
    );
    for (const ret of r.returns) {
      rows.push(
        [
          'Return',
          ret.returnDate,
          c?.name || '',
          c?.mobile || '',
          it?.name || '',
          ret.quantity,
          r.ratePerDay,
          ret.quantity,
          '',
          ret.amount,
          `${ret.daysCharged} days`,
          ret.note || '',
        ].map(esc).join(',')
      );
    }
  }

  for (const p of db.payments) {
    const c = cMap.get(p.customerId);
    rows.push(
      [
        'Payment',
        p.date,
        c?.name || '',
        c?.mobile || '',
        '',
        '',
        '',
        '',
        '',
        p.amount,
        p.method,
        p.note || p.reference || '',
      ].map(esc).join(',')
    );
  }

  return rows.join('\n');
}
