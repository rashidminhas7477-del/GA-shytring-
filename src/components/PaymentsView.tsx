import {
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { getT } from '../i18n';
import {
  Customer,
  CustomerStats,
  Language,
  Payment,
  PaymentMethod,
} from '../types';
import {
  formatPKR,
  formatShortDate,
  getPaymentMethodLabel,
  getTodayISO,
} from '../utils/calculations';
import { Sheet } from './ui/Sheet';

interface PaymentsViewProps {
  lang: Language;
  customers: Customer[];
  customerStats: CustomerStats[];
  payments: Payment[];
  onAddPayment: (data: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdatePayment: (id: string, patch: Partial<Omit<Payment, 'id' | 'createdAt'>>) => void;
  onDeletePayment: (id: string) => void;
  onOpenStatement: (customerId: string) => void;
  onQuickAddCustomer: () => void;
  externalAddCustomerId: string | null;
  onClearExternalAdd: () => void;
  onToast: (msg: string) => void;
}

export const PaymentsView: React.FC<PaymentsViewProps> = ({
  lang,
  customers,
  customerStats,
  payments,
  onAddPayment,
  onUpdatePayment,
  onDeletePayment,
  onOpenStatement,
  onQuickAddCustomer,
  externalAddCustomerId,
  onClearExternalAdd,
  onToast,
}) => {
  const t = getT(lang);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'balances' | 'history'>('balances');

  // Add/Edit payment form state
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [customerId, setCustomerId] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Payment | null>(null);

  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  const statMap = useMemo(
    () => new Map(customerStats.map((s) => [s.customer.id, s])),
    [customerStats]
  );

  useEffect(() => {
    if (!externalAddCustomerId) return;
    if (customers.length === 0) {
      onClearExternalAdd();
      onQuickAddCustomer();
      return;
    }
    const targetId =
      externalAddCustomerId === '__new__' ? customers[0].id : externalAddCustomerId;
    const targetStat = statMap.get(targetId);
    setEditingPayment(null);
    setCustomerId(targetId);
    setAmount(targetStat && targetStat.balance > 0 ? String(Math.round(targetStat.balance)) : '');
    setDate(getTodayISO());
    setMethod('cash');
    setReference('');
    setNote('');
    setSheetOpen(true);
    onClearExternalAdd();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalAddCustomerId]);

  const openAddPayment = (defaultCustId?: string) => {
    if (customers.length === 0) {
      onQuickAddCustomer();
      return;
    }
    const cId = defaultCustId || customers[0].id;
    const st = statMap.get(cId);
    setEditingPayment(null);
    setCustomerId(cId);
    setAmount(st && st.balance > 0 ? String(Math.round(st.balance)) : '');
    setDate(getTodayISO());
    setMethod('cash');
    setReference('');
    setNote('');
    setSheetOpen(true);
  };

  const openEditPayment = (p: Payment) => {
    setEditingPayment(p);
    setCustomerId(p.customerId);
    setAmount(String(p.amount));
    setDate(p.date);
    setMethod(p.method);
    setReference(p.reference || '');
    setNote(p.note || '');
    setSheetOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Math.max(0, Math.round(Number(amount) || 0));
    if (!customerId || numAmount <= 0) return;

    if (editingPayment) {
      onUpdatePayment(editingPayment.id, {
        customerId,
        amount: numAmount,
        date,
        method,
        reference: reference.trim() || undefined,
        note: note.trim() || undefined,
      });
    } else {
      onAddPayment({
        customerId,
        amount: numAmount,
        date,
        method,
        reference: reference.trim() || undefined,
        note: note.trim() || undefined,
      });
    }
    setSheetOpen(false);
    setEditingPayment(null);
    onToast(t('saveSuccess'));
  };

  const totalRentAll = customerStats.reduce((s, x) => s + x.totalRent, 0);
  const totalPaidAll = payments.reduce((s, p) => s + p.amount, 0);
  const totalDueAll = totalRentAll - totalPaidAll;

  const filteredBalances = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customerStats
      .filter((s) =>
        !q
          ? true
          : s.customer.name.toLowerCase().includes(q) ||
            s.customer.mobile.toLowerCase().includes(q)
      )
      .sort((a, b) => b.balance - a.balance);
  }, [customerStats, search]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments
      .filter((p) => {
        if (!q) return true;
        const c = customerMap.get(p.customerId);
        return (
          (c?.name || '').toLowerCase().includes(q) ||
          (p.reference || '').toLowerCase().includes(q) ||
          (p.note || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [payments, customerMap, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2F2E] tracking-tight">
            {t('paymentsTitle')}
          </h1>
          <p className="text-sm text-[#52606D] mt-0.5">{t('paymentsSubtitle')}</p>
        </div>
        <button
          type="button"
          onClick={() => openAddPayment()}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#C26A12] hover:bg-[#A4570D] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>{t('recordPayment')}</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-[#E2E5DF] p-3.5 sm:p-5">
          <p className="text-[11px] sm:text-xs font-medium text-[#52606D]">{t('totalRent')}</p>
          <p className="mt-1.5 text-base sm:text-2xl font-bold font-mono tabular-nums text-[#0F2F2E] truncate">
            {formatPKR(totalRentAll, lang)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E2E5DF] p-3.5 sm:p-5">
          <p className="text-[11px] sm:text-xs font-medium text-[#52606D]">{t('totalPaid')}</p>
          <p className="mt-1.5 text-base sm:text-2xl font-bold font-mono tabular-nums text-[#15803D] truncate">
            {formatPKR(totalPaidAll, lang)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E2E5DF] p-3.5 sm:p-5">
          <p className="text-[11px] sm:text-xs font-medium text-[#52606D]">{t('remainingBalance')}</p>
          <p
            className={`mt-1.5 text-base sm:text-2xl font-bold font-mono tabular-nums truncate ${
              totalDueAll > 0 ? 'text-[#B91C1C]' : 'text-[#0F2F2E]'
            }`}
          >
            {formatPKR(totalDueAll, lang)}
          </p>
        </div>
      </div>

      {/* Search & Mode Switch */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#52606D] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchPayments')}
            className="w-full min-h-[44px] ps-10 pe-4 rounded-xl bg-white border border-[#E2E5DF] text-sm focus:outline-none focus:border-[#0F2F2E]"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#E7EAE5] rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('balances')}
            className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'balances'
                ? 'bg-white text-[#0F2F2E] shadow-xs'
                : 'text-[#52606D] hover:text-[#0F2F2E]'
            }`}
          >
            {t('customerBalances')}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('history')}
            className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'history'
                ? 'bg-white text-[#0F2F2E] shadow-xs'
                : 'text-[#52606D] hover:text-[#0F2F2E]'
            }`}
          >
            {t('paymentHistory')}
          </button>
        </div>
      </div>

      {/* Content */}
      {viewMode === 'balances' ? (
        filteredBalances.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2E5DF] p-8 text-center text-sm text-[#52606D]">
            {t('noData')}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#E2E5DF] overflow-hidden">
            <ul className="divide-y divide-[#EEF0EC]">
              {filteredBalances.map((cs) => (
                <li
                  key={cs.customer.id}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-base font-bold text-[#0F2F2E] truncate">
                      {cs.customer.name}
                    </p>
                    <p className="text-xs text-[#52606D] mt-0.5 tabular-nums">
                      {t('totalRent')}:{' '}
                      <span className="font-mono text-[#1F2933]">{formatPKR(cs.totalRent, lang)}</span>
                      {' · '}
                      {t('totalPaid')}:{' '}
                      <span className="font-mono text-[#15803D]">{formatPKR(cs.totalPaid, lang)}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0">
                    <div className="text-start sm:text-end me-1">
                      <p
                        className={`text-base font-bold font-mono tabular-nums ${
                          cs.balance > 0
                            ? 'text-[#B91C1C]'
                            : cs.balance < 0
                              ? 'text-[#15803D]'
                              : 'text-[#52606D]'
                        }`}
                      >
                        {formatPKR(Math.abs(cs.balance), lang)}
                      </p>
                      <p className="text-[11px] text-[#52606D]">
                        {cs.balance > 0
                          ? t('outstandingBalance')
                          : cs.balance < 0
                            ? t('advanceCredit')
                            : t('settled')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openAddPayment(cs.customer.id)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-[#0F2F2E] hover:bg-[#164442] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Wallet className="w-3.5 h-3.5" />
                      <span>{lang === 'ur' ? 'وصولی' : 'Receive'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenStatement(cs.customer.id)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-[#CBD2CC] bg-white hover:bg-[#F4F5F2] text-[#0F2F2E] text-xs font-semibold cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{t('viewStatement')}</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )
      ) : filteredPayments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E5DF] p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F4F5F2] text-[#0F2F2E] flex items-center justify-center mx-auto mb-3">
            <Wallet className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-[#0F2F2E]">{t('noPaymentsTitle')}</h2>
          <p className="text-sm text-[#52606D] mt-1">{t('noPaymentsDesc')}</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E2E5DF] overflow-hidden">
          <ul className="divide-y divide-[#EEF0EC]">
            {filteredPayments.map((p) => {
              const cust = customerMap.get(p.customerId);
              return (
                <li
                  key={p.id}
                  className="p-4 sm:px-5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base font-bold text-[#0F2F2E] truncate">
                      {cust?.name || 'Customer'}
                    </p>
                    <p className="text-xs text-[#52606D] mt-0.5">
                      {formatShortDate(p.date, lang)}
                      {' · '}
                      {getPaymentMethodLabel(p.method, lang)}
                      {p.reference ? ` · ${p.reference}` : ''}
                    </p>
                    {p.note && <p className="text-xs text-[#52606D] mt-0.5">{p.note}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#15803D]">
                      {formatPKR(p.amount, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditPayment(p)}
                      aria-label={t('edit')}
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[#52606D] hover:bg-[#F4F5F2] hover:text-[#0F2F2E] cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      aria-label={t('delete')}
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[#82909B] hover:bg-[#FEF2F2] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Add / Edit Payment Sheet */}
      <Sheet
        open={sheetOpen}
        onClose={() => {
          setSheetOpen(false);
          setEditingPayment(null);
        }}
        title={editingPayment ? t('edit') : t('addPaymentTitle')}
        footer={
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSheetOpen(false);
                setEditingPayment(null);
              }}
              className="flex-1 min-h-[44px] rounded-xl border border-[#CBD2CC] bg-white text-sm font-semibold cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              form="payment-form"
              className="flex-1 min-h-[44px] rounded-xl bg-[#C26A12] hover:bg-[#A4570D] text-white text-sm font-semibold cursor-pointer"
            >
              {t('save')}
            </button>
          </div>
        }
      >
        <form id="payment-form" onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
              {t('selectCustomer')} *
            </label>
            <select
              required
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#CBD2CC] bg-white text-sm focus:outline-none focus:border-[#0F2F2E]"
            >
              {customers.map((c) => {
                const st = statMap.get(c.id);
                return (
                  <option key={c.id} value={c.id}>
                    {c.name} — {t('remainingBalance')}: {formatPKR(st?.balance || 0, lang)}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
                {t('amount')} (PKR) *
              </label>
              <input
                type="number"
                required
                min="1"
                dir="ltr"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="5000"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-base font-mono tabular-nums focus:outline-none focus:border-[#0F2F2E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
                {t('date')} *
              </label>
              <input
                type="date"
                required
                dir="ltr"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#CBD2CC] text-sm font-mono focus:outline-none focus:border-[#0F2F2E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
              {t('paymentMethod')}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['cash', 'bank', 'mobile_wallet', 'cheque'] as PaymentMethod[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    method === m
                      ? 'border-[#0F2F2E] bg-[#0F2F2E] text-white'
                      : 'border-[#CBD2CC] bg-white text-[#1F2933] hover:bg-[#F4F5F2]'
                  }`}
                >
                  {getPaymentMethodLabel(m, lang)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
              {t('referenceNo')} ({t('optional')})
            </label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="RCP-105 / TID"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-sm focus:outline-none focus:border-[#0F2F2E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
              {t('note')} ({t('optional')})
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-sm focus:outline-none focus:border-[#0F2F2E]"
            />
          </div>
        </form>
      </Sheet>

      {/* Delete Payment Sheet */}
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
                  onDeletePayment(deleteTarget.id);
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
