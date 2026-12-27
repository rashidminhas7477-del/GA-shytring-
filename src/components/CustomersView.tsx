import {
  ChevronRight,
  FileText,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { getT } from '../i18n';
import {
  Customer,
  CustomerStats,
  Language,
  Payment,
  Rental,
  ShutteringItem,
} from '../types';
import {
  computeRentalSummary,
  formatNumber,
  formatPKR,
  formatShortDate,
  getPaymentMethodLabel,
} from '../utils/calculations';
import { Sheet } from './ui/Sheet';

interface CustomersViewProps {
  lang: Language;
  customerStats: CustomerStats[];
  items: ShutteringItem[];
  rentals: Rental[];
  payments: Payment[];
  selectedCustomerId: string | null;
  onSelectCustomer: (id: string | null) => void;
  onAddCustomer: (data: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>) => Customer;
  onUpdateCustomer: (id: string, patch: Partial<Omit<Customer, 'id' | 'createdAt'>>) => void;
  onDeleteCustomer: (id: string) => void;
  onOpenNewRentalForCustomer: (customerId: string) => void;
  onOpenReturnForRental: (rentalId: string) => void;
  onOpenAddPaymentForCustomer: (customerId: string) => void;
  onOpenStatement: (customerId: string) => void;
  showAddSheetExternal: boolean;
  onCloseAddSheetExternal: () => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  lang,
  customerStats,
  items,
  rentals,
  payments,
  selectedCustomerId,
  onSelectCustomer,
  onAddCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  onOpenNewRentalForCustomer,
  onOpenReturnForRental,
  onOpenAddPaymentForCustomer,
  onOpenStatement,
  showAddSheetExternal,
  onCloseAddSheetExternal,
  onToast,
}) => {
  const t = getT(lang);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'due' | 'active'>('all');

  // Form state for add/edit customer
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [customRates, setCustomRates] = useState<Record<string, string>>({});
  const [confirmDeleteCustomer, setConfirmDeleteCustomer] = useState<Customer | null>(null);

  const isSheetOpen = formOpen || showAddSheetExternal;

  const openCreateForm = () => {
    setEditingCustomer(null);
    setName('');
    setMobile('');
    setAddress('');
    setNotes('');
    setCustomRates({});
    setFormOpen(true);
  };

  const openEditForm = (c: Customer) => {
    setEditingCustomer(c);
    setName(c.name);
    setMobile(c.mobile);
    setAddress(c.address);
    setNotes(c.notes || '');
    const rates: Record<string, string> = {};
    for (const [k, v] of Object.entries(c.customRates || {})) {
      if (v > 0) rates[k] = String(v);
    }
    setCustomRates(rates);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingCustomer(null);
    onCloseAddSheetExternal();
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const parsedRates: Record<string, number> = {};
    for (const [itemId, val] of Object.entries(customRates)) {
      const n = parseFloat(val);
      if (!Number.isNaN(n) && n > 0) parsedRates[itemId] = n;
    }

    if (editingCustomer) {
      onUpdateCustomer(editingCustomer.id, {
        name: name.trim(),
        mobile: mobile.trim(),
        address: address.trim(),
        notes: notes.trim() || undefined,
        customRates: parsedRates,
      });
    } else {
      onAddCustomer({
        name: name.trim(),
        mobile: mobile.trim(),
        address: address.trim(),
        notes: notes.trim() || undefined,
        customRates: parsedRates,
      });
    }
    onToast(t('saveSuccess'));
    closeForm();
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customerStats
      .filter((cs) => {
        if (filterMode === 'due' && cs.balance <= 0) return false;
        if (filterMode === 'active' && cs.activeItemsCount <= 0) return false;
        if (!q) return true;
        return (
          cs.customer.name.toLowerCase().includes(q) ||
          cs.customer.mobile.toLowerCase().includes(q) ||
          cs.customer.address.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.balance - a.balance || a.customer.name.localeCompare(b.customer.name));
  }, [customerStats, search, filterMode]);

  const selectedStats = selectedCustomerId
    ? customerStats.find((s) => s.customer.id === selectedCustomerId) || null
    : null;

  const selectedRentals = useMemo(() => {
    if (!selectedCustomerId) return [];
    return rentals
      .filter((r) => r.customerId === selectedCustomerId)
      .sort((a, b) => b.issueDate.localeCompare(a.issueDate));
  }, [rentals, selectedCustomerId]);

  const selectedPayments = useMemo(() => {
    if (!selectedCustomerId) return [];
    return payments
      .filter((p) => p.customerId === selectedCustomerId)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [payments, selectedCustomerId]);

  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2F2E] tracking-tight">
            {t('customersTitle')}
          </h1>
          <p className="text-sm text-[#52606D] mt-0.5">{t('customersSubtitle')}</p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#C26A12] hover:bg-[#A4570D] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="w-4 h-4 shrink-0" />
          <span>{t('addCustomer')}</span>
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#52606D] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchCustomers')}
            className="w-full min-h-[44px] ps-10 pe-4 rounded-xl bg-white border border-[#E2E5DF] text-sm text-[#1F2933] placeholder:text-[#82909B] focus:outline-none focus:border-[#0F2F2E] transition-colors"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#E7EAE5] rounded-xl shrink-0">
          {(
            [
              { key: 'all', label: t('all') },
              { key: 'due', label: t('outstandingBalance') },
              { key: 'active', label: t('rentedLabel') },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterMode(tab.key)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === tab.key
                  ? 'bg-white text-[#0F2F2E] shadow-xs'
                  : 'text-[#52606D] hover:text-[#0F2F2E]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Customer List */}
      {customerStats.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E5DF] p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F4F5F2] text-[#0F2F2E] flex items-center justify-center mx-auto mb-3">
            <Users className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-[#0F2F2E]">{t('noCustomersTitle')}</h2>
          <p className="text-sm text-[#52606D] mt-1 max-w-sm mx-auto">{t('noCustomersDesc')}</p>
          <button
            type="button"
            onClick={openCreateForm}
            className="mt-4 inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F2F2E] hover:bg-[#164442] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('addCustomer')}</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E5DF] p-8 text-center text-sm text-[#52606D]">
          {t('noData')}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E2E5DF] overflow-hidden">
          <ul className="divide-y divide-[#EEF0EC]">
            {filtered.map((cs) => {
              const hasDue = cs.balance > 0;
              const isAdvance = cs.balance < 0;
              const customCount = Object.values(cs.customer.customRates || {}).filter((v) => v > 0).length;
              return (
                <li key={cs.customer.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCustomer(cs.customer.id)}
                    className="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#FAFBF9] transition-colors text-start cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-bold text-[#0F2F2E] truncate">
                        {cs.customer.name}
                      </p>
                      <p className="text-xs text-[#52606D] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        {cs.customer.mobile && <span dir="ltr">{cs.customer.mobile}</span>}
                        {cs.customer.mobile && cs.customer.address && (
                          <span aria-hidden="true">·</span>
                        )}
                        {cs.customer.address && <span className="truncate max-w-[220px]">{cs.customer.address}</span>}
                      </p>
                      <p className="text-xs text-[#52606D] mt-1 tabular-nums">
                        <span>
                          {t('rentedLabel')}:{' '}
                          <strong className="text-[#0F2F2E] font-mono">
                            {formatNumber(cs.activeItemsCount)}
                          </strong>
                        </span>
                        {customCount > 0 && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="text-[#C26A12]">
                              {customCount} {lang === 'ur' ? 'خاص ریٹ' : 'custom rate'}{customCount > 1 && lang === 'en' ? 's' : ''}
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-end">
                        <p
                          className={`text-sm sm:text-base font-bold font-mono tabular-nums ${
                            hasDue
                              ? 'text-[#B91C1C]'
                              : isAdvance
                                ? 'text-[#15803D]'
                                : 'text-[#52606D]'
                          }`}
                        >
                          {formatPKR(Math.abs(cs.balance), lang)}
                        </p>
                        <p className="text-[11px] font-medium text-[#52606D]">
                          {hasDue
                            ? t('outstandingBalance')
                            : isAdvance
                              ? t('advanceCredit')
                              : t('settled')}
                        </p>
                      </div>
                      <ChevronRight
                        className={`w-4 h-4 text-[#82909B] shrink-0 ${
                          lang === 'ur' ? 'rotate-180' : ''
                        }`}
                      />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Customer Detail / History Sheet */}
      <Sheet
        open={Boolean(selectedStats)}
        onClose={() => onSelectCustomer(null)}
        title={selectedStats?.customer.name || ''}
        subtitle={t('customerHistory')}
        maxWidthClass="sm:max-w-2xl"
        footer={
          selectedStats && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  const id = selectedStats.customer.id;
                  onSelectCustomer(null);
                  onOpenNewRentalForCustomer(id);
                }}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl bg-[#C26A12] hover:bg-[#A4570D] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t('newRental')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = selectedStats.customer.id;
                  onSelectCustomer(null);
                  onOpenAddPaymentForCustomer(id);
                }}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl bg-[#0F2F2E] hover:bg-[#164442] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <Wallet className="w-4 h-4" />
                <span>{t('recordPayment')}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenStatement(selectedStats.customer.id)}
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl border border-[#CBD2CC] bg-white hover:bg-[#F4F5F2] text-[#0F2F2E] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>{t('viewStatement')}</span>
              </button>
            </div>
          )
        }
      >
        {selectedStats && (
          <div className="space-y-5">
            {/* Contact info + Edit/Delete */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#E2E5DF]">
              <div className="space-y-1.5 text-sm text-[#1F2933]">
                {selectedStats.customer.mobile && (
                  <a
                    href={`tel:${selectedStats.customer.mobile}`}
                    className="flex items-center gap-2 font-mono text-[#0F2F2E] hover:text-[#C26A12]"
                    dir="ltr"
                  >
                    <Phone className="w-4 h-4 shrink-0 text-[#52606D]" />
                    <span>{selectedStats.customer.mobile}</span>
                  </a>
                )}
                {selectedStats.customer.address && (
                  <p className="flex items-start gap-2 text-[#52606D]">
                    <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{selectedStats.customer.address}</span>
                  </p>
                )}
                {selectedStats.customer.notes && (
                  <p className="text-xs text-[#52606D] pt-1">{selectedStats.customer.notes}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditForm(selectedStats.customer)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg border border-[#CBD2CC] text-xs font-semibold text-[#0F2F2E] hover:bg-[#F4F5F2] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>{t('edit')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteCustomer(selectedStats.customer)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg border border-[#FECACA] text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t('delete')}</span>
                </button>
              </div>
            </div>

            {/* Balance Strip */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-[#FAFBF9] border border-[#EEF0EC]">
                <p className="text-[11px] font-medium text-[#52606D]">{t('totalRent')}</p>
                <p className="mt-1 text-sm sm:text-base font-bold font-mono tabular-nums text-[#0F2F2E]">
                  {formatPKR(selectedStats.totalRent, lang)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#FAFBF9] border border-[#EEF0EC]">
                <p className="text-[11px] font-medium text-[#52606D]">{t('totalPaid')}</p>
                <p className="mt-1 text-sm sm:text-base font-bold font-mono tabular-nums text-[#15803D]">
                  {formatPKR(selectedStats.totalPaid, lang)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#FAFBF9] border border-[#EEF0EC]">
                <p className="text-[11px] font-medium text-[#52606D]">
                  {selectedStats.balance < 0 ? t('advanceCredit') : t('remainingBalance')}
                </p>
                <p
                  className={`mt-1 text-sm sm:text-base font-bold font-mono tabular-nums ${
                    selectedStats.balance > 0
                      ? 'text-[#B91C1C]'
                      : selectedStats.balance < 0
                        ? 'text-[#15803D]'
                        : 'text-[#0F2F2E]'
                  }`}
                >
                  {formatPKR(Math.abs(selectedStats.balance), lang)}
                </p>
              </div>
            </div>

            {/* Custom rates summary */}
            {Object.values(selectedStats.customer.customRates || {}).some((v) => v > 0) && (
              <div>
                <h3 className="text-xs font-bold text-[#0F2F2E] mb-2">{t('customRates')}</h3>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#52606D]">
                  {Object.entries(selectedStats.customer.customRates)
                    .filter(([, v]) => v > 0)
                    .map(([itemId, rate]) => {
                      const it = itemMap.get(itemId);
                      return (
                        <span key={itemId} className="tabular-nums">
                          {lang === 'ur' ? it?.nameUr : it?.name}:{' '}
                          <strong className="font-mono text-[#0F2F2E]">
                            Rs. {rate}/{lang === 'ur' ? 'دن' : 'day'}
                          </strong>
                        </span>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Rental History */}
            <div>
              <h3 className="text-sm font-bold text-[#0F2F2E] mb-2.5">
                {t('rentalSummarySection')} ({selectedRentals.length})
              </h3>
              {selectedRentals.length === 0 ? (
                <p className="text-xs text-[#52606D] py-3">{t('noData')}</p>
              ) : (
                <div className="divide-y divide-[#EEF0EC] border border-[#E2E5DF] rounded-xl overflow-hidden">
                  {selectedRentals.map((r) => {
                    const s = computeRentalSummary(r);
                    const it = itemMap.get(r.itemId);
                    return (
                      <div key={r.id} className="p-3.5 bg-white">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#0F2F2E]">
                              {lang === 'ur' ? it?.nameUr : it?.name}
                            </p>
                            <p className="text-xs text-[#52606D] tabular-nums mt-0.5">
                              {formatNumber(r.quantity)} × Rs. {r.ratePerDay}/{lang === 'ur' ? 'دن' : 'day'}
                              {' · '}
                              {formatShortDate(r.issueDate, lang)}
                            </p>
                          </div>
                          <div className="text-end shrink-0">
                            <p className="text-sm font-bold font-mono tabular-nums text-[#0F2F2E]">
                              {formatPKR(s.totalAccruedRent, lang)}
                            </p>
                            <p
                              className={`text-[11px] font-semibold ${
                                s.status === 'returned'
                                  ? 'text-[#15803D]'
                                  : s.status === 'overdue'
                                    ? 'text-[#B91C1C]'
                                    : 'text-[#B45309]'
                              }`}
                            >
                              {s.status === 'returned'
                                ? t('statusReturned')
                                : s.status === 'overdue'
                                  ? t('statusOverdue')
                                  : s.status === 'partial'
                                    ? t('statusPartial')
                                    : t('statusActive')}
                            </p>
                          </div>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2 text-xs text-[#52606D] tabular-nums">
                          <span>
                            {t('returnedQty')}: <strong>{formatNumber(s.returnedQty)}</strong>
                            {' · '}
                            {t('remainingQty')}:{' '}
                            <strong className={s.remainingQty > 0 ? 'text-[#B45309]' : 'text-[#15803D]'}>
                              {formatNumber(s.remainingQty)}
                            </strong>
                          </span>
                          {s.remainingQty > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectCustomer(null);
                                onOpenReturnForRental(r.id);
                              }}
                              className="inline-flex items-center gap-1 font-semibold text-[#C26A12] hover:text-[#A4570D] cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>{t('recordReturn')}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Payment History */}
            <div>
              <h3 className="text-sm font-bold text-[#0F2F2E] mb-2.5">
                {t('paymentsSection')} ({selectedPayments.length})
              </h3>
              {selectedPayments.length === 0 ? (
                <p className="text-xs text-[#52606D] py-3">{t('noData')}</p>
              ) : (
                <ul className="divide-y divide-[#EEF0EC] border border-[#E2E5DF] rounded-xl overflow-hidden">
                  {selectedPayments.map((p) => (
                    <li
                      key={p.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-white text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#1F2933]">
                          {getPaymentMethodLabel(p.method, lang)}
                          {p.reference ? ` · ${p.reference}` : ''}
                        </p>
                        <p className="text-xs text-[#52606D]">
                          {formatShortDate(p.date, lang)}
                          {p.note ? ` · ${p.note}` : ''}
                        </p>
                      </div>
                      <span className="font-mono font-bold tabular-nums text-[#15803D] shrink-0">
                        {formatPKR(p.amount, lang)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Sheet>

      {/* Add / Edit Customer Form Sheet */}
      <Sheet
        open={isSheetOpen}
        onClose={closeForm}
        title={editingCustomer ? t('editCustomer') : t('addCustomer')}
        subtitle={t('customRatesHelp')}
        footer={
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={closeForm}
              className="flex-1 min-h-[44px] rounded-xl border border-[#CBD2CC] bg-white text-sm font-semibold text-[#1F2933] hover:bg-[#F4F5F2] cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              form="customer-form"
              className="flex-1 min-h-[44px] rounded-xl bg-[#C26A12] hover:bg-[#A4570D] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {t('save')}
            </button>
          </div>
        }
      >
        <form id="customer-form" onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
              {t('customerName')} *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === 'ur' ? 'مثلاً محمد اسلم ٹھیکیدار' : 'e.g. Muhammad Aslam Contractors'}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-sm focus:outline-none focus:border-[#0F2F2E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
              {t('mobileNumber')}
            </label>
            <input
              type="tel"
              dir="ltr"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="0300-1234567"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-sm font-mono focus:outline-none focus:border-[#0F2F2E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
              {t('address')}
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={lang === 'ur' ? 'سائٹ یا دکان کا پتہ' : 'Site or city address'}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-sm focus:outline-none focus:border-[#0F2F2E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
              {t('notes')} ({t('optional')})
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD2CC] text-sm focus:outline-none focus:border-[#0F2F2E] resize-none"
            />
          </div>

          {/* Per-Customer Custom Daily Rates */}
          <div className="pt-3 border-t border-[#E2E5DF]">
            <h3 className="text-xs font-bold text-[#0F2F2E]">{t('customRates')}</h3>
            <p className="text-[11px] text-[#52606D] mt-0.5 mb-3">{t('customRatesHelp')}</p>
            <div className="grid grid-cols-2 gap-2.5">
              {items.map((it) => (
                <div key={it.id}>
                  <label className="block text-[11px] font-medium text-[#52606D] mb-1 truncate">
                    {lang === 'ur' ? it.nameUr : it.name} ({t('defaultRateHint')}: Rs. {it.defaultRatePerDay})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    dir="ltr"
                    value={customRates[it.id] || ''}
                    onChange={(e) =>
                      setCustomRates((prev) => ({ ...prev, [it.id]: e.target.value }))
                    }
                    placeholder={`${it.defaultRatePerDay}`}
                    className="w-full min-h-[40px] px-3 rounded-lg border border-[#CBD2CC] text-sm font-mono tabular-nums focus:outline-none focus:border-[#0F2F2E]"
                  />
                </div>
              ))}
            </div>
          </div>
        </form>
      </Sheet>

      {/* Delete Customer Confirm Sheet */}
      <Sheet
        open={Boolean(confirmDeleteCustomer)}
        onClose={() => setConfirmDeleteCustomer(null)}
        title={t('delete')}
        subtitle={confirmDeleteCustomer?.name}
        footer={
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setConfirmDeleteCustomer(null)}
              className="flex-1 min-h-[44px] rounded-xl border border-[#CBD2CC] bg-white text-sm font-semibold cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirmDeleteCustomer) {
                  onDeleteCustomer(confirmDeleteCustomer.id);
                  setConfirmDeleteCustomer(null);
                  onSelectCustomer(null);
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
        <p className="text-sm text-[#1F2933] leading-relaxed">
          {t('deleteCustomerWarning')}
        </p>
      </Sheet>
    </div>
  );
};
