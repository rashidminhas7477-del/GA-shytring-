import { Check, Copy, Printer, Share2, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { getT } from '../i18n';
import {
  CustomerStats,
  Language,
  Payment,
  Rental,
  ShutteringItem,
} from '../types';
import {
  buildStatementText,
  computeRentalSummary,
  formatNumber,
  formatPKR,
  formatShortDate,
  getPaymentMethodLabel,
  getTodayISO,
} from '../utils/calculations';

interface StatementModalProps {
  lang: Language;
  businessName: string;
  businessPhone: string;
  businessAddress: string;
  stats: CustomerStats | null;
  rentals: Rental[];
  payments: Payment[];
  items: ShutteringItem[];
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const StatementModal: React.FC<StatementModalProps> = ({
  lang,
  businessName,
  businessPhone,
  businessAddress,
  stats,
  rentals,
  payments,
  items,
  onClose,
  onToast,
}) => {
  const t = getT(lang);
  const [copied, setCopied] = useState(false);

  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  if (!stats) return null;

  const customerRentals = rentals
    .filter((r) => r.customerId === stats.customer.id)
    .sort((a, b) => a.issueDate.localeCompare(b.issueDate));

  const customerPayments = payments
    .filter((p) => p.customerId === stats.customer.id)
    .sort((a, b) => a.date.localeCompare(b.date));

  const statementText = buildStatementText(
    businessName,
    businessPhone,
    stats,
    customerRentals,
    customerPayments,
    items,
    lang
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(statementText);
      setCopied(true);
      onToast(t('copied'));
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast(t('copied'));
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${businessName} - ${stats.customer.name}`,
          text: statementText,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F2F2E]/60 backdrop-blur-[2px] flex items-center justify-center p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t('statementTitle')}
    >
      <div className="print-area w-full sm:max-w-3xl max-h-dvh sm:max-h-[92vh] bg-white sm:rounded-2xl shadow-2xl border border-[#E2E5DF] flex flex-col overflow-hidden">
        {/* Toolbar (hidden when printing) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-[#E2E5DF] bg-[#FAFBF9] shrink-0">
          <h2 className="text-sm font-bold text-[#0F2F2E]">{t('statementTitle')}</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-[#CBD2CC] bg-white hover:bg-[#F4F5F2] text-xs font-semibold text-[#0F2F2E] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{t('copySummary')}</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{t('shareWhatsApp')}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-[#0F2F2E] hover:bg-[#164442] text-white text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('print')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('close')}
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[#52606D] hover:bg-[#EEF0EC] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Statement Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-8 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b-2 border-[#0F2F2E]">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#0F2F2E]">{businessName}</h1>
              {businessAddress && (
                <p className="text-xs text-[#52606D] mt-1">{businessAddress}</p>
              )}
              {businessPhone && (
                <p className="text-xs font-mono text-[#52606D] mt-0.5" dir="ltr">
                  {businessPhone}
                </p>
              )}
            </div>
            <div className="text-start sm:text-end">
              <p className="text-sm font-bold text-[#C26A12]">{t('statementTitle')}</p>
              <p className="text-xs text-[#52606D] mt-1">
                {t('generatedOn')}: {formatShortDate(getTodayISO(), lang)}
              </p>
            </div>
          </div>

          {/* Customer Block */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-[11px] font-semibold text-[#52606D]">{t('customerName')}</p>
              <p className="text-base font-bold text-[#0F2F2E] mt-0.5">{stats.customer.name}</p>
              {stats.customer.mobile && (
                <p className="text-xs font-mono text-[#52606D]" dir="ltr">
                  {stats.customer.mobile}
                </p>
              )}
              {stats.customer.address && (
                <p className="text-xs text-[#52606D]">{stats.customer.address}</p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 text-center bg-[#FAFBF9] border border-[#E2E5DF] rounded-xl p-3">
              <div>
                <p className="text-[11px] text-[#52606D]">{t('totalRent')}</p>
                <p className="text-sm font-bold font-mono tabular-nums text-[#0F2F2E]">
                  {formatPKR(stats.totalRent, lang)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#52606D]">{t('totalPaid')}</p>
                <p className="text-sm font-bold font-mono tabular-nums text-[#15803D]">
                  {formatPKR(stats.totalPaid, lang)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#52606D]">
                  {stats.balance < 0 ? t('advanceCredit') : t('remainingBalance')}
                </p>
                <p
                  className={`text-sm font-bold font-mono tabular-nums ${
                    stats.balance > 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'
                  }`}
                >
                  {formatPKR(Math.abs(stats.balance), lang)}
                </p>
              </div>
            </div>
          </div>

          {/* Rentals Table */}
          <div>
            <h3 className="text-sm font-bold text-[#0F2F2E] mb-2">
              {t('rentalSummarySection')}
            </h3>
            {customerRentals.length === 0 ? (
              <p className="text-xs text-[#52606D] py-2">{t('noData')}</p>
            ) : (
              <div className="overflow-x-auto border border-[#E2E5DF] rounded-xl">
                <table className="w-full text-xs text-start">
                  <thead className="bg-[#F4F5F2] text-[#0F2F2E]">
                    <tr>
                      <th className="px-3 py-2.5 text-start font-semibold">{t('selectItem')}</th>
                      <th className="px-3 py-2.5 text-start font-semibold">{t('issueDate')}</th>
                      <th className="px-3 py-2.5 text-end font-semibold">{t('quantity')}</th>
                      <th className="px-3 py-2.5 text-end font-semibold">{t('returnedQty')}</th>
                      <th className="px-3 py-2.5 text-end font-semibold">{t('remainingQty')}</th>
                      <th className="px-3 py-2.5 text-end font-semibold">{lang === 'ur' ? 'ریٹ' : 'Rate'}</th>
                      <th className="px-3 py-2.5 text-end font-semibold">{t('amount')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF0EC]">
                    {customerRentals.map((r) => {
                      const s = computeRentalSummary(r);
                      const it = itemMap.get(r.itemId);
                      return (
                        <tr key={r.id}>
                          <td className="px-3 py-2.5 font-medium text-[#1F2933]">
                            {lang === 'ur' ? it?.nameUr : it?.name}
                          </td>
                          <td className="px-3 py-2.5 text-[#52606D] whitespace-nowrap">
                            {formatShortDate(r.issueDate, lang)}
                          </td>
                          <td className="px-3 py-2.5 text-end font-mono tabular-nums">
                            {formatNumber(r.quantity)}
                          </td>
                          <td className="px-3 py-2.5 text-end font-mono tabular-nums text-[#15803D]">
                            {formatNumber(s.returnedQty)}
                          </td>
                          <td className="px-3 py-2.5 text-end font-mono tabular-nums text-[#B45309]">
                            {formatNumber(s.remainingQty)}
                          </td>
                          <td className="px-3 py-2.5 text-end font-mono tabular-nums">
                            Rs. {r.ratePerDay}
                          </td>
                          <td className="px-3 py-2.5 text-end font-mono font-bold tabular-nums text-[#0F2F2E] whitespace-nowrap">
                            {formatPKR(s.totalAccruedRent, lang)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Payments Table */}
          <div>
            <h3 className="text-sm font-bold text-[#0F2F2E] mb-2">
              {t('paymentsSection')}
            </h3>
            {customerPayments.length === 0 ? (
              <p className="text-xs text-[#52606D] py-2">{t('noData')}</p>
            ) : (
              <div className="overflow-x-auto border border-[#E2E5DF] rounded-xl">
                <table className="w-full text-xs text-start">
                  <thead className="bg-[#F4F5F2] text-[#0F2F2E]">
                    <tr>
                      <th className="px-3 py-2.5 text-start font-semibold">{t('date')}</th>
                      <th className="px-3 py-2.5 text-start font-semibold">{t('paymentMethod')}</th>
                      <th className="px-3 py-2.5 text-start font-semibold">{t('referenceNo')}</th>
                      <th className="px-3 py-2.5 text-end font-semibold">{t('amount')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF0EC]">
                    {customerPayments.map((p) => (
                      <tr key={p.id}>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          {formatShortDate(p.date, lang)}
                        </td>
                        <td className="px-3 py-2.5">
                          {getPaymentMethodLabel(p.method, lang)}
                        </td>
                        <td className="px-3 py-2.5 text-[#52606D]">
                          {p.reference || p.note || '—'}
                        </td>
                        <td className="px-3 py-2.5 text-end font-mono font-bold tabular-nums text-[#15803D] whitespace-nowrap">
                          {formatPKR(p.amount, lang)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Footer Balance Box */}
          <div className="flex items-center justify-between pt-4 border-t-2 border-[#0F2F2E]">
            <span className="text-base font-bold text-[#0F2F2E]">
              {stats.balance < 0 ? t('advanceCredit') : t('remainingBalance')}
            </span>
            <span
              className={`text-2xl font-bold font-mono tabular-nums ${
                stats.balance > 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'
              }`}
            >
              {formatPKR(Math.abs(stats.balance), lang)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
