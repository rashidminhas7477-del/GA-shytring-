import { ChevronRight, Pencil, Plus, RotateCcw } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { getT } from '../i18n';
import {
  Customer,
  ItemStats,
  Language,
  Rental,
  ShutteringItem,
} from '../types';
import {
  computeRentalSummary,
  formatNumber,
  formatPKR,
  formatShortDate,
} from '../utils/calculations';
import { Sheet } from './ui/Sheet';

interface ItemsViewProps {
  lang: Language;
  itemStats: ItemStats[];
  customers: Customer[];
  rentals: Rental[];
  onUpdateItem: (id: string, patch: Partial<Omit<ShutteringItem, 'id'>>) => void;
  onOpenNewRentalForItem: (itemId: string) => void;
  onOpenReturnForRental: (rentalId: string) => void;
  onToast: (msg: string) => void;
}

export const ItemsView: React.FC<ItemsViewProps> = ({
  lang,
  itemStats,
  customers,
  rentals,
  onUpdateItem,
  onOpenNewRentalForItem,
  onOpenReturnForRental,
  onToast,
}) => {
  const t = getT(lang);
  const [editingItem, setEditingItem] = useState<ShutteringItem | null>(null);
  const [stockInput, setStockInput] = useState('');
  const [rateInput, setRateInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [ledgerItemId, setLedgerItemId] = useState<string | null>(null);

  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);

  const openEdit = (item: ShutteringItem) => {
    setEditingItem(item);
    setStockInput(String(item.totalStock));
    setRateInput(String(item.defaultRatePerDay));
    setNotesInput(item.notes || '');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    const stock = Math.max(0, Math.round(Number(stockInput) || 0));
    const rate = Math.max(0, Number(rateInput) || 0);
    onUpdateItem(editingItem.id, {
      totalStock: stock,
      defaultRatePerDay: rate,
      notes: notesInput.trim() || undefined,
    });
    setEditingItem(null);
    onToast(t('saveSuccess'));
  };

  const selectedLedgerStat = ledgerItemId
    ? itemStats.find((s) => s.item.id === ledgerItemId) || null
    : null;

  const ledgerRentals = useMemo(() => {
    if (!ledgerItemId) return [];
    return rentals
      .filter((r) => r.itemId === ledgerItemId)
      .sort((a, b) => b.issueDate.localeCompare(a.issueDate));
  }, [rentals, ledgerItemId]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#0F2F2E] tracking-tight">
          {t('itemsTitle')}
        </h1>
        <p className="text-sm text-[#52606D] mt-0.5">{t('itemsSubtitle')}</p>
      </div>

      {/* Separate account card for each of the 8 exact shuttering items */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {itemStats.map((stat, idx) => {
          const {
            item,
            totalIssued,
            totalReturned,
            currentlyRented,
            availableStock,
            totalRentEarned,
          } = stat;
          const pct =
            item.totalStock > 0
              ? Math.min(100, Math.round((currentlyRented / item.totalStock) * 100))
              : 0;
          const isOver = availableStock < 0;

          return (
            <article
              key={item.id}
              className="bg-white rounded-2xl border border-[#E2E5DF] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-[#52606D]">
                      {String(idx + 1).padStart(2, '0')} · Rs. {item.defaultRatePerDay}/{lang === 'ur' ? 'دن' : 'day'}
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-[#0F2F2E] leading-snug">
                      {lang === 'ur' ? item.nameUr : item.name}
                    </h2>
                    <p className="text-xs text-[#52606D]">
                      {lang === 'ur' ? item.name : item.nameUr}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    aria-label={`${t('edit')} ${item.name}`}
                    className="min-w-[40px] min-h-[40px] -me-1 -mt-1 flex items-center justify-center rounded-xl text-[#52606D] hover:bg-[#F4F5F2] hover:text-[#0F2F2E] transition-colors shrink-0 cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>

                {/* Progress bar */}
                <div className="mt-4">
                  <div className="h-2 w-full rounded-full bg-[#EEF0EC] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isOver ? 'bg-[#B91C1C]' : 'bg-[#C26A12]'}`}
                      style={{ width: `${Math.max(currentlyRented > 0 ? 5 : 0, pct)}%` }}
                    />
                  </div>
                  <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-[11px] text-[#52606D]">{t('totalStock')}</p>
                      <p className="text-sm font-bold font-mono tabular-nums text-[#0F2F2E]">
                        {formatNumber(item.totalStock)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#52606D]">{t('currentlyOut')}</p>
                      <p className="text-sm font-bold font-mono tabular-nums text-[#B45309]">
                        {formatNumber(currentlyRented)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#52606D]">{t('availableStock')}</p>
                      <p
                        className={`text-sm font-bold font-mono tabular-nums ${
                          isOver ? 'text-[#B91C1C]' : 'text-[#15803D]'
                        }`}
                      >
                        {formatNumber(availableStock)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#EEF0EC] flex items-center justify-between text-xs text-[#52606D] tabular-nums">
                  <span>
                    {t('totalIssued')}: <strong className="text-[#1F2933] font-mono">{formatNumber(totalIssued)}</strong>
                    {' · '}
                    {t('totalReturned')}: <strong className="text-[#1F2933] font-mono">{formatNumber(totalReturned)}</strong>
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-xs">
                  <span className="text-[#52606D]">{t('totalEarnings')}</span>
                  <span className="font-mono font-bold tabular-nums text-[#0F2F2E]">
                    {formatPKR(totalRentEarned, lang)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenNewRentalForItem(item.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-[#0F2F2E] hover:bg-[#164442] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'ur' ? 'کرایہ پر دیں' : 'Issue'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLedgerItemId(item.id)}
                  className="inline-flex items-center justify-center gap-1 min-h-[40px] px-3 rounded-xl border border-[#CBD2CC] bg-white hover:bg-[#F4F5F2] text-[#0F2F2E] text-xs font-semibold transition-colors cursor-pointer"
                >
                  <span>{lang === 'ur' ? 'کھاتہ' : 'Account'}</span>
                  <ChevronRight className={`w-3.5 h-3.5 ${lang === 'ur' ? 'rotate-180' : ''}`} />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Edit Item Sheet */}
      <Sheet
        open={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title={t('editItem')}
        subtitle={
          editingItem
            ? `${editingItem.name} · ${editingItem.nameUr}`
            : ''
        }
        footer={
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setEditingItem(null)}
              className="flex-1 min-h-[44px] rounded-xl border border-[#CBD2CC] bg-white text-sm font-semibold cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              form="item-edit-form"
              className="flex-1 min-h-[44px] rounded-xl bg-[#C26A12] hover:bg-[#A4570D] text-white text-sm font-semibold cursor-pointer"
            >
              {t('save')}
            </button>
          </div>
        }
      >
        <form id="item-edit-form" onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
              {t('totalStock')} ({t('itemsCount')})
            </label>
            <input
              type="number"
              min="0"
              dir="ltr"
              required
              value={stockInput}
              onChange={(e) => setStockInput(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-base font-mono tabular-nums focus:outline-none focus:border-[#0F2F2E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
              {t('defaultRate')} (PKR)
            </label>
            <input
              type="number"
              min="0"
              step="any"
              dir="ltr"
              required
              value={rateInput}
              onChange={(e) => setRateInput(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-base font-mono tabular-nums focus:outline-none focus:border-[#0F2F2E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
              {t('notes')} ({t('optional')})
            </label>
            <textarea
              rows={2}
              value={notesInput}
              onChange={(e) => setNotesInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD2CC] text-sm focus:outline-none focus:border-[#0F2F2E] resize-none"
            />
          </div>
        </form>
      </Sheet>

      {/* Item Ledger Sheet */}
      <Sheet
        open={Boolean(selectedLedgerStat)}
        onClose={() => setLedgerItemId(null)}
        title={
          selectedLedgerStat
            ? `${lang === 'ur' ? selectedLedgerStat.item.nameUr : selectedLedgerStat.item.name} — ${t('itemLedger')}`
            : ''
        }
        subtitle={
          selectedLedgerStat
            ? `${t('totalStock')}: ${formatNumber(selectedLedgerStat.item.totalStock)} · ${t('currentlyOut')}: ${formatNumber(selectedLedgerStat.currentlyRented)} · ${t('availableStock')}: ${formatNumber(selectedLedgerStat.availableStock)}`
            : ''
        }
        maxWidthClass="sm:max-w-xl"
      >
        {selectedLedgerStat && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-3 rounded-xl bg-[#FAFBF9] border border-[#EEF0EC]">
                <p className="text-[11px] text-[#52606D]">{t('totalIssued')}</p>
                <p className="text-base font-bold font-mono tabular-nums text-[#0F2F2E]">
                  {formatNumber(selectedLedgerStat.totalIssued)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#FAFBF9] border border-[#EEF0EC]">
                <p className="text-[11px] text-[#52606D]">{t('totalReturned')}</p>
                <p className="text-base font-bold font-mono tabular-nums text-[#15803D]">
                  {formatNumber(selectedLedgerStat.totalReturned)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#FAFBF9] border border-[#EEF0EC]">
                <p className="text-[11px] text-[#52606D]">{t('totalEarnings')}</p>
                <p className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#C26A12]">
                  {formatPKR(selectedLedgerStat.totalRentEarned, lang)}
                </p>
              </div>
            </div>

            {ledgerRentals.length === 0 ? (
              <p className="text-sm text-[#52606D] text-center py-6">{t('noData')}</p>
            ) : (
              <ul className="divide-y divide-[#EEF0EC] border border-[#E2E5DF] rounded-xl overflow-hidden">
                {ledgerRentals.map((r) => {
                  const s = computeRentalSummary(r);
                  const cust = customerMap.get(r.customerId);
                  return (
                    <li key={r.id} className="p-3.5 bg-white">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0F2F2E] truncate">
                            {cust?.name || 'Customer'}
                          </p>
                          <p className="text-xs text-[#52606D] tabular-nums mt-0.5">
                            {formatNumber(r.quantity)} × Rs. {r.ratePerDay}/{lang === 'ur' ? 'دن' : 'day'}
                            {' · '}
                            {formatShortDate(r.issueDate, lang)}
                          </p>
                        </div>
                        <p className="text-sm font-bold font-mono tabular-nums text-[#0F2F2E] shrink-0">
                          {formatPKR(s.totalAccruedRent, lang)}
                        </p>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs text-[#52606D] tabular-nums">
                        <span>
                          {t('returnedQty')}: {formatNumber(s.returnedQty)} · {t('remainingQty')}:{' '}
                          <strong className={s.remainingQty > 0 ? 'text-[#B45309]' : 'text-[#15803D]'}>
                            {formatNumber(s.remainingQty)}
                          </strong>
                        </span>
                        {s.remainingQty > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setLedgerItemId(null);
                              onOpenReturnForRental(r.id);
                            }}
                            className="inline-flex items-center gap-1 font-semibold text-[#C26A12] cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{t('recordReturn')}</span>
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </Sheet>
    </div>
  );
};
