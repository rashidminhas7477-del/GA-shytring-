import {
  ClipboardList,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { getT } from '../i18n';
import {
  Customer,
  ItemStats,
  Language,
  Rental,
  ShutteringItem,
} from '../types';
import {
  addDaysISO,
  computeRentalSummary,
  diffDays,
  formatNumber,
  formatPKR,
  formatShortDate,
  getEffectiveRate,
  getTodayISO,
} from '../utils/calculations';
import { Sheet } from './ui/Sheet';

interface RentalsViewProps {
  lang: Language;
  customers: Customer[];
  items: ShutteringItem[];
  itemStats: ItemStats[];
  rentals: Rental[];
  onAddRental: (data: Omit<Rental, 'id' | 'returns' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateRental: (id: string, patch: Partial<Omit<Rental, 'id' | 'createdAt'>>) => void;
  onDeleteRental: (id: string) => void;
  onRecordReturn: (
    rentalId: string,
    input: { quantity: number; returnDate: string; discount?: number; note?: string }
  ) => void;
  onDeleteReturnEntry: (rentalId: string, returnId: string) => void;
  onQuickAddCustomer: () => void;
  externalCreateTrigger: { customerId?: string; itemId?: string } | null;
  onClearExternalCreate: () => void;
  externalReturnRentalId: string | null;
  onClearExternalReturn: () => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export const RentalsView: React.FC<RentalsViewProps> = ({
  lang,
  customers,
  items,
  itemStats,
  rentals,
  onAddRental,
  onUpdateRental,
  onDeleteRental,
  onRecordReturn,
  onDeleteReturnEntry,
  onQuickAddCustomer,
  externalCreateTrigger,
  onClearExternalCreate,
  externalReturnRentalId,
  onClearExternalReturn,
  onToast,
}) => {
  const t = getT(lang);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'overdue' | 'returned'>('all');

  // Create / Edit rental sheet
  const [rentalSheetOpen, setRentalSheetOpen] = useState(false);
  const [editingRental, setEditingRental] = useState<Rental | null>(null);
  const [customerId, setCustomerId] = useState('');
  const [itemId, setItemId] = useState(items[0]?.id || '');
  const [quantity, setQuantity] = useState('100');
  const [ratePerDay, setRatePerDay] = useState('5');
  const [issueDate, setIssueDate] = useState(getTodayISO());
  const [expectedReturnDate, setExpectedReturnDate] = useState(addDaysISO(getTodayISO(), 10));
  const [note, setNote] = useState('');
  const [isCustomRateApplied, setIsCustomRateApplied] = useState(false);

  // Partial return sheet
  const [returnRentalId, setReturnRentalId] = useState<string | null>(null);
  const [returnQty, setReturnQty] = useState('');
  const [returnDate, setReturnDate] = useState(getTodayISO());
  const [returnDiscount, setReturnDiscount] = useState('');
  const [returnNote, setReturnNote] = useState('');

  // Confirm delete rental
  const [deleteTarget, setDeleteTarget] = useState<Rental | null>(null);

  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const itemStatMap = useMemo(() => new Map(itemStats.map((s) => [s.item.id, s])), [itemStats]);

  const applyRateForSelection = (cId: string, iId: string) => {
    const cust = customerMap.get(cId);
    const it = itemMap.get(iId);
    const eff = getEffectiveRate(cust, it);
    setRatePerDay(String(eff || 0));
    const hasCustom = Boolean(
      cust && cust.customRates && typeof cust.customRates[iId] === 'number' && cust.customRates[iId] > 0
    );
    setIsCustomRateApplied(hasCustom);
  };

  // Handle external trigger to open New Rental sheet
  useEffect(() => {
    if (!externalCreateTrigger) return;
    const cId = externalCreateTrigger.customerId || customers[0]?.id || '';
    const iId = externalCreateTrigger.itemId || items[0]?.id || '';
    setEditingRental(null);
    setCustomerId(cId);
    setItemId(iId);
    setQuantity('');
    setIssueDate(getTodayISO());
    setExpectedReturnDate(addDaysISO(getTodayISO(), 10));
    setNote('');
    applyRateForSelection(cId, iId);
    setRentalSheetOpen(true);
    onClearExternalCreate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalCreateTrigger]);

  // Handle external trigger to open Partial Return sheet
  useEffect(() => {
    if (!externalReturnRentalId) return;
    const r = rentals.find((x) => x.id === externalReturnRentalId);
    if (r) {
      const s = computeRentalSummary(r);
      setReturnRentalId(r.id);
      setReturnQty(String(s.remainingQty));
      setReturnDate(getTodayISO() >= r.issueDate ? getTodayISO() : r.issueDate);
      setReturnDiscount('');
      setReturnNote('');
    }
    onClearExternalReturn();
  }, [externalReturnRentalId, rentals, onClearExternalReturn]);

  const openNewRental = () => {
    if (customers.length === 0) {
      onQuickAddCustomer();
      return;
    }
    const cId = customers[0].id;
    const iId = items[0]?.id || '';
    setEditingRental(null);
    setCustomerId(cId);
    setItemId(iId);
    setQuantity('');
    setIssueDate(getTodayISO());
    setExpectedReturnDate(addDaysISO(getTodayISO(), 10));
    setNote('');
    applyRateForSelection(cId, iId);
    setRentalSheetOpen(true);
  };

  const openEditRental = (r: Rental) => {
    setEditingRental(r);
    setCustomerId(r.customerId);
    setItemId(r.itemId);
    setQuantity(String(r.quantity));
    setRatePerDay(String(r.ratePerDay));
    setIssueDate(r.issueDate);
    setExpectedReturnDate(r.expectedReturnDate || addDaysISO(r.issueDate, 10));
    setNote(r.note || '');
    setIsCustomRateApplied(false);
    setRentalSheetOpen(true);
  };

  const openReturnSheet = (r: Rental) => {
    const s = computeRentalSummary(r);
    if (s.remainingQty <= 0) return;
    setReturnRentalId(r.id);
    setReturnQty(String(s.remainingQty));
    setReturnDate(getTodayISO() >= r.issueDate ? getTodayISO() : r.issueDate);
    setReturnDiscount('');
    setReturnNote('');
  };

  const handleSaveRental = (e: React.FormEvent) => {
    e.preventDefault();
    const qtyNum = Math.max(1, Math.round(Number(quantity) || 0));
    const rateNum = Math.max(0, Number(ratePerDay) || 0);
    if (!customerId || !itemId || qtyNum <= 0) return;
    const safeExp = expectedReturnDate >= issueDate ? expectedReturnDate : issueDate;

    if (editingRental) {
      const alreadyReturned = editingRental.returns.reduce((s, x) => s + x.quantity, 0);
      const validQty = Math.max(qtyNum, alreadyReturned);
      onUpdateRental(editingRental.id, {
        customerId,
        itemId,
        quantity: validQty,
        ratePerDay: rateNum,
        issueDate,
        expectedReturnDate: safeExp,
        note: note.trim() || undefined,
      });
    } else {
      onAddRental({
        customerId,
        itemId,
        quantity: qtyNum,
        ratePerDay: rateNum,
        issueDate,
        expectedReturnDate: safeExp,
        note: note.trim() || undefined,
      });
    }
    setRentalSheetOpen(false);
    setEditingRental(null);
    onToast(t('saveSuccess'));
  };

  const handleSaveReturn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnRentalId) return;
    const qtyNum = Math.max(1, Math.round(Number(returnQty) || 0));
    const discNum = Math.max(0, Math.round(Number(returnDiscount) || 0));
    onRecordReturn(returnRentalId, {
      quantity: qtyNum,
      returnDate,
      discount: discNum,
      note: returnNote.trim() || undefined,
    });
    setReturnRentalId(null);
    onToast(t('saveSuccess'));
  };

  const summaries = useMemo(() => {
    const today = getTodayISO();
    const q = search.trim().toLowerCase();
    return rentals
      .map((r) => ({
        summary: computeRentalSummary(r, today),
        customer: customerMap.get(r.customerId),
        item: itemMap.get(r.itemId),
      }))
      .filter(({ summary, customer, item }) => {
        if (statusFilter === 'active' && summary.remainingQty === 0) return false;
        if (statusFilter === 'overdue' && summary.status !== 'overdue') return false;
        if (statusFilter === 'returned' && summary.status !== 'returned') return false;
        if (!q) return true;
        return (
          (customer?.name || '').toLowerCase().includes(q) ||
          (item?.name || '').toLowerCase().includes(q) ||
          (item?.nameUr || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.summary.rental.issueDate.localeCompare(a.summary.rental.issueDate));
  }, [rentals, customerMap, itemMap, search, statusFilter]);

  // Live calculation preview in New Rental form
  const previewQty = Math.max(0, Math.round(Number(quantity) || 0));
  const previewRate = Math.max(0, Number(ratePerDay) || 0);
  const previewDays =
    issueDate && expectedReturnDate && expectedReturnDate >= issueDate
      ? diffDays(issueDate, expectedReturnDate)
      : 1;
  const previewTotal = previewQty * previewRate * previewDays;
  const selectedItemAvail = itemStatMap.get(itemId)?.availableStock ?? 0;
  const stockWarn = !editingRental && selectedItemAvail >= 0 && previewQty > selectedItemAvail && (itemMap.get(itemId)?.totalStock || 0) > 0;

  // Live calculation preview in Partial Return sheet
  const activeReturnRental = returnRentalId
    ? rentals.find((r) => r.id === returnRentalId) || null
    : null;
  const activeReturnSummary = activeReturnRental
    ? computeRentalSummary(activeReturnRental)
    : null;
  const parsedReturnQty = activeReturnSummary
    ? Math.min(Math.max(0, Math.round(Number(returnQty) || 0)), activeReturnSummary.remainingQty)
    : 0;
  const parsedReturnDays =
    activeReturnRental && returnDate
      ? diffDays(activeReturnRental.issueDate, returnDate >= activeReturnRental.issueDate ? returnDate : activeReturnRental.issueDate)
      : 1;
  const parsedReturnGross = activeReturnRental
    ? parsedReturnQty * activeReturnRental.ratePerDay * parsedReturnDays
    : 0;
  const parsedReturnDisc = Math.max(0, Math.round(Number(returnDiscount) || 0));
  const parsedReturnNet = Math.max(0, parsedReturnGross - parsedReturnDisc);
  const remainingAfter = activeReturnSummary
    ? Math.max(0, activeReturnSummary.remainingQty - parsedReturnQty)
    : 0;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2F2E] tracking-tight">
            {t('rentalsTitle')}
          </h1>
          <p className="text-sm text-[#52606D] mt-0.5">{t('rentalsSubtitle')}</p>
        </div>
        <button
          type="button"
          onClick={openNewRental}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#C26A12] hover:bg-[#A4570D] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>{t('newRental')}</span>
        </button>
      </div>

      {/* Search & Status Tabs */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#52606D] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchRentals')}
            className="w-full min-h-[44px] ps-10 pe-4 rounded-xl bg-white border border-[#E2E5DF] text-sm focus:outline-none focus:border-[#0F2F2E]"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#E7EAE5] rounded-xl overflow-x-auto shrink-0">
          {(
            [
              { key: 'all', label: t('all') },
              { key: 'active', label: t('filterActive') },
              { key: 'overdue', label: t('filterOverdue') },
              { key: 'returned', label: t('filterReturned') },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === tab.key
                  ? 'bg-white text-[#0F2F2E] shadow-xs'
                  : 'text-[#52606D] hover:text-[#0F2F2E]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Rental List */}
      {rentals.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E5DF] p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F4F5F2] text-[#0F2F2E] flex items-center justify-center mx-auto mb-3">
            <ClipboardList className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-[#0F2F2E]">{t('noRentalsTitle')}</h2>
          <p className="text-sm text-[#52606D] mt-1 max-w-sm mx-auto">{t('noRentalsDesc')}</p>
          <button
            type="button"
            onClick={openNewRental}
            className="mt-4 inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F2F2E] hover:bg-[#164442] text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('newRental')}</span>
          </button>
        </div>
      ) : summaries.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E5DF] p-8 text-center text-sm text-[#52606D]">
          {t('noData')}
        </div>
      ) : (
        <div className="space-y-3">
          {summaries.map(({ summary, customer, item }) => {
            const r = summary.rental;
            const statusText =
              summary.status === 'returned'
                ? t('statusReturned')
                : summary.status === 'overdue'
                  ? t('statusOverdue')
                  : summary.status === 'partial'
                    ? t('statusPartial')
                    : t('statusActive');
            const statusColor =
              summary.status === 'returned'
                ? 'text-[#15803D]'
                : summary.status === 'overdue'
                  ? 'text-[#B91C1C]'
                  : 'text-[#B45309]';

            return (
              <article
                key={r.id}
                className="bg-white rounded-2xl border border-[#E2E5DF] p-4 sm:p-5 space-y-3"
              >
                {/* Top row */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs font-medium">
                      <span className={`font-bold ${statusColor}`}>{statusText}</span>
                      <span aria-hidden="true" className="text-[#CBD2CC]">·</span>
                      <span className="text-[#52606D]">
                        {formatShortDate(r.issueDate, lang)}
                        {' → '}
                        {formatShortDate(r.expectedReturnDate, lang)}
                      </span>
                    </div>
                    <h2 className="mt-1 text-base sm:text-lg font-bold text-[#0F2F2E]">
                      {customer?.name || 'Customer'}
                    </h2>
                    <p className="text-sm text-[#52606D] mt-0.5 tabular-nums">
                      <strong className="text-[#1F2933]">
                        {lang === 'ur' ? item?.nameUr : item?.name}
                      </strong>
                      {' · '}
                      <span className="font-mono">
                        {formatNumber(r.quantity)} × Rs. {r.ratePerDay}/{lang === 'ur' ? 'دن' : 'day'}
                      </span>
                    </p>
                  </div>

                  <div className="text-start sm:text-end shrink-0">
                    <p className="text-[11px] font-medium text-[#52606D]">
                      {summary.remainingQty === 0 ? t('calculatedRent') : t('accruedToDate')}
                    </p>
                    <p className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[#0F2F2E]">
                      {formatPKR(summary.totalAccruedRent, lang)}
                    </p>
                    {summary.remainingQty > 0 &&
                      summary.expectedTotalRent !== summary.totalAccruedRent && (
                        <p className="text-[11px] text-[#52606D] font-mono tabular-nums">
                          {t('expectedTotal')}: {formatPKR(summary.expectedTotalRent, lang)}
                        </p>
                      )}
                  </div>
                </div>

                {/* Quantity & Return summary bar */}
                <div className="grid grid-cols-3 gap-2 py-2.5 px-3 rounded-xl bg-[#FAFBF9] border border-[#EEF0EC] text-center">
                  <div>
                    <p className="text-[11px] text-[#52606D]">{t('txIssued')}</p>
                    <p className="text-sm font-bold font-mono tabular-nums text-[#0F2F2E]">
                      {formatNumber(r.quantity)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#52606D]">{t('returnedQty')}</p>
                    <p className="text-sm font-bold font-mono tabular-nums text-[#15803D]">
                      {formatNumber(summary.returnedQty)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#52606D]">{t('remainingQty')}</p>
                    <p
                      className={`text-sm font-bold font-mono tabular-nums ${
                        summary.remainingQty > 0 ? 'text-[#B45309]' : 'text-[#15803D]'
                      }`}
                    >
                      {formatNumber(summary.remainingQty)}
                    </p>
                  </div>
                </div>

                {/* Partial Return History */}
                {r.returns.length > 0 && (
                  <div className="pt-1">
                    <p className="text-[11px] font-bold text-[#52606D] mb-1.5">
                      {t('returnHistory')}
                    </p>
                    <ul className="divide-y divide-[#EEF0EC] border border-[#EEF0EC] rounded-xl overflow-hidden">
                      {r.returns.map((ret) => (
                        <li
                          key={ret.id}
                          className="px-3 py-2 flex items-center justify-between gap-2 text-xs bg-white"
                        >
                          <div className="min-w-0 text-[#1F2933] tabular-nums">
                            <span className="font-semibold">
                              {formatNumber(ret.quantity)} {t('txReturned')}
                            </span>
                            <span className="text-[#52606D]">
                              {' · '}
                              {formatShortDate(ret.returnDate, lang)}
                              {' · '}
                              {ret.daysCharged} {t('days')}
                              {ret.discount ? ` · -Rs. ${ret.discount}` : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono font-semibold tabular-nums text-[#0F2F2E]">
                              {formatPKR(ret.amount, lang)}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteReturnEntry(r.id, ret.id);
                                onToast(t('deletedSuccess'));
                              }}
                              aria-label="Remove return entry"
                              className="p-1 rounded-md text-[#82909B] hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {r.note && (
                  <p className="text-xs text-[#52606D]">{r.note}</p>
                )}

                {/* Action buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EEF0EC]">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditRental(r)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg border border-[#CBD2CC] text-xs font-semibold text-[#0F2F2E] hover:bg-[#F4F5F2] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{t('edit')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(r)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg border border-[#FECACA] text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('delete')}</span>
                    </button>
                  </div>

                  {summary.remainingQty > 0 && (
                    <button
                      type="button"
                      onClick={() => openReturnSheet(r)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#0F2F2E] hover:bg-[#164442] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t('recordReturn')}</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Give Items / Edit Rental Sheet */}
      <Sheet
        open={rentalSheetOpen}
        onClose={() => {
          setRentalSheetOpen(false);
          setEditingRental(null);
        }}
        title={editingRental ? t('editRentalTitle') : t('giveItemsTitle')}
        subtitle={t('formulaPreview')}
        footer={
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setRentalSheetOpen(false);
                setEditingRental(null);
              }}
              className="flex-1 min-h-[44px] rounded-xl border border-[#CBD2CC] bg-white text-sm font-semibold cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              form="rental-form"
              className="flex-1 min-h-[44px] rounded-xl bg-[#C26A12] hover:bg-[#A4570D] text-white text-sm font-semibold cursor-pointer"
            >
              {t('save')}
            </button>
          </div>
        }
      >
        <form id="rental-form" onSubmit={handleSaveRental} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
              {t('selectCustomer')} *
            </label>
            <select
              required
              value={customerId}
              onChange={(e) => {
                setCustomerId(e.target.value);
                if (!editingRental) applyRateForSelection(e.target.value, itemId);
              }}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#CBD2CC] bg-white text-sm focus:outline-none focus:border-[#0F2F2E]"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.mobile ? `(${c.mobile})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
              {t('selectItem')} *
            </label>
            <select
              required
              value={itemId}
              onChange={(e) => {
                setItemId(e.target.value);
                if (!editingRental) applyRateForSelection(customerId, e.target.value);
              }}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#CBD2CC] bg-white text-sm focus:outline-none focus:border-[#0F2F2E]"
            >
              {items.map((it) => {
                const st = itemStatMap.get(it.id);
                return (
                  <option key={it.id} value={it.id}>
                    {lang === 'ur' ? `${it.nameUr} (${it.name})` : `${it.name} (${it.nameUr})`} — {t('availableStock')}: {st?.availableStock ?? 0}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
                {t('quantity')} *
              </label>
              <input
                type="number"
                required
                min="1"
                dir="ltr"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="100"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-base font-mono tabular-nums focus:outline-none focus:border-[#0F2F2E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
                {t('ratePerItemPerDay')} *
              </label>
              <input
                type="number"
                required
                min="0"
                step="any"
                dir="ltr"
                value={ratePerDay}
                onChange={(e) => {
                  setRatePerDay(e.target.value);
                  setIsCustomRateApplied(false);
                }}
                placeholder="5"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-base font-mono tabular-nums focus:outline-none focus:border-[#0F2F2E]"
              />
              {isCustomRateApplied && (
                <p className="text-[11px] font-medium text-[#C26A12] mt-1">
                  {t('customRateApplied')}
                </p>
              )}
            </div>
          </div>

          {stockWarn && (
            <p className="text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3 py-2">
              {t('stockExceededWarn')} ({t('availableStock')}: {selectedItemAvail})
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
                {t('issueDate')} *
              </label>
              <input
                type="date"
                required
                dir="ltr"
                value={issueDate}
                onChange={(e) => {
                  const next = e.target.value;
                  setIssueDate(next);
                  if (expectedReturnDate < next) {
                    setExpectedReturnDate(addDaysISO(next, 1));
                  }
                }}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#CBD2CC] text-sm font-mono focus:outline-none focus:border-[#0F2F2E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
                {t('expectedReturnDate')} *
              </label>
              <input
                type="date"
                required
                dir="ltr"
                min={issueDate}
                value={expectedReturnDate}
                onChange={(e) => setExpectedReturnDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#CBD2CC] text-sm font-mono focus:outline-none focus:border-[#0F2F2E]"
              />
            </div>
          </div>

          {/* Live Formula Calculation Box */}
          <div className="p-4 rounded-xl bg-[#0F2F2E] text-white">
            <p className="text-xs text-[#CBD5D4]">{t('formulaPreview')}</p>
            <p className="mt-1 text-sm font-mono tabular-nums text-[#F5C58B]" dir="ltr">
              {formatNumber(previewQty)} items × Rs. {previewRate} × {previewDays} {previewDays === 1 ? 'day' : 'days'}
            </p>
            <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums">
              {formatPKR(previewTotal, lang)}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
              {t('note')} ({t('optional')})
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={lang === 'ur' ? 'سائٹ یا فلور کی تفصیل' : 'Site location or slab details'}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-sm focus:outline-none focus:border-[#0F2F2E]"
            />
          </div>
        </form>
      </Sheet>

      {/* Partial Return Sheet */}
      <Sheet
        open={Boolean(activeReturnRental && activeReturnSummary)}
        onClose={() => setReturnRentalId(null)}
        title={t('partialReturnTitle')}
        subtitle={
          activeReturnRental
            ? `${customerMap.get(activeReturnRental.customerId)?.name || ''} · ${
                lang === 'ur'
                  ? itemMap.get(activeReturnRental.itemId)?.nameUr
                  : itemMap.get(activeReturnRental.itemId)?.name
              }`
            : ''
        }
        footer={
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setReturnRentalId(null)}
              className="flex-1 min-h-[44px] rounded-xl border border-[#CBD2CC] bg-white text-sm font-semibold cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              form="return-form"
              className="flex-1 min-h-[44px] rounded-xl bg-[#0F2F2E] hover:bg-[#164442] text-white text-sm font-semibold cursor-pointer"
            >
              {t('save')}
            </button>
          </div>
        }
      >
        {activeReturnRental && activeReturnSummary && (
          <form id="return-form" onSubmit={handleSaveReturn} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#FAFBF9] border border-[#EEF0EC] flex items-center justify-between text-sm">
              <span className="text-[#52606D]">{t('remainingQty')}</span>
              <span className="font-mono font-bold tabular-nums text-[#B45309]">
                {formatNumber(activeReturnSummary.remainingQty)} {t('itemsCount')}
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-[#0F2F2E]">
                  {t('quantityReturning')} *
                </label>
                <button
                  type="button"
                  onClick={() => setReturnQty(String(activeReturnSummary.remainingQty))}
                  className="text-xs font-semibold text-[#C26A12] hover:text-[#A4570D] cursor-pointer"
                >
                  {t('returnAll')} ({activeReturnSummary.remainingQty})
                </button>
              </div>
              <input
                type="number"
                required
                min="1"
                max={activeReturnSummary.remainingQty}
                dir="ltr"
                value={returnQty}
                onChange={(e) => setReturnQty(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-base font-mono tabular-nums focus:outline-none focus:border-[#0F2F2E]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
                  {t('returnDate')} *
                </label>
                <input
                  type="date"
                  required
                  dir="ltr"
                  min={activeReturnRental.issueDate}
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#CBD2CC] text-sm font-mono focus:outline-none focus:border-[#0F2F2E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
                  {t('discount')}
                </label>
                <input
                  type="number"
                  min="0"
                  dir="ltr"
                  value={returnDiscount}
                  onChange={(e) => setReturnDiscount(e.target.value)}
                  placeholder="0"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-base font-mono tabular-nums focus:outline-none focus:border-[#0F2F2E]"
                />
              </div>
            </div>

            {/* Live Return Calculation */}
            <div className="p-4 rounded-xl bg-[#0F2F2E] text-white space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#CBD5D4]">
                <span>{t('rentForThisReturn')}</span>
                <span className="font-mono" dir="ltr">
                  {formatNumber(parsedReturnQty)} × Rs. {activeReturnRental.ratePerDay} × {parsedReturnDays}d
                </span>
              </div>
              <p className="text-2xl font-bold font-mono tabular-nums">
                {formatPKR(parsedReturnNet, lang)}
              </p>
              <p className="text-xs text-[#F5C58B] pt-1 border-t border-white/15">
                {t('remainingAfterReturn')}:{' '}
                <strong className="font-mono">{formatNumber(remainingAfter)}</strong>
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
                {t('note')} ({t('optional')})
              </label>
              <input
                type="text"
                value={returnNote}
                onChange={(e) => setReturnNote(e.target.value)}
                placeholder={lang === 'ur' ? 'سامان کی حالت یا حوالہ' : 'Condition note or vehicle #'}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-sm focus:outline-none focus:border-[#0F2F2E]"
              />
            </div>
          </form>
        )}
      </Sheet>

      {/* Delete Rental Confirmation Sheet */}
      <Sheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={t('delete')}
        footer={
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="flex-1 min-h-[44px] rounded-xl border border-[#CBD2CC] bg-white text-sm font-semibold cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (deleteTarget) {
                  onDeleteRental(deleteTarget.id);
                  setDeleteTarget(null);
                  onToast(t('deletedSuccess'));
                }
              }}
              className="flex-1 min-h-[44px] rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-semibold cursor-pointer"
            >
              {t('confirm')}
            </button>
          </div>
        }
      >
        <p className="text-sm text-[#1F2933] leading-relaxed">{t('confirmDelete')}</p>
      </Sheet>
    </div>
  );
};
