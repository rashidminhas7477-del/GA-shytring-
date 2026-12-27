import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Package,
  Plus,
  RotateCcw,
  Trash2,
  UserPlus,
  Wallet,
} from 'lucide-react';
import React from 'react';
import { getT } from '../i18n';
import {
  CustomerStats,
  ItemStats,
  Language,
  NavTab,
  TransactionRow,
} from '../types';
import {
  formatNumber,
  formatPKR,
  formatShortDate,
  getPaymentMethodLabel,
} from '../utils/calculations';

const HERO_IMG = '/src/assets/images/shuttering_yard_hero_1798343894626.jpg';

interface DashboardViewProps {
  lang: Language;
  businessName: string;
  customerStats: CustomerStats[];
  itemStats: ItemStats[];
  recentTransactions: TransactionRow[];
  totalRentReceived: number;
  totalOutstandingRent: number;
  totalStockItems: number;
  totalCurrentlyRented: number;
  isSampleLoaded: boolean;
  onNavigate: (tab: NavTab) => void;
  onQuickAddCustomer: () => void;
  onQuickNewRental: () => void;
  onQuickAddPayment: () => void;
  onLoadSampleData: () => void;
  onClearSampleData: () => void;
  onSelectCustomer: (customerId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  lang,
  businessName,
  customerStats,
  itemStats,
  recentTransactions,
  totalRentReceived,
  totalOutstandingRent,
  totalStockItems,
  totalCurrentlyRented,
  isSampleLoaded,
  onNavigate,
  onQuickAddCustomer,
  onQuickNewRental,
  onQuickAddPayment,
  onLoadSampleData,
  onClearSampleData,
  onSelectCustomer,
}) => {
  const t = getT(lang);
  const availableInYard = Math.max(0, totalStockItems - totalCurrentlyRented);
  const isEmpty =
    customerStats.length === 0 && recentTransactions.length === 0;

  return (
    <div className="space-y-6">
      {/* Sample data notice */}
      {isSampleLoaded && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/40 text-sm text-[#78350F]">
          <p className="leading-snug">{t('sampleBanner')}</p>
          <button
            type="button"
            onClick={onClearSampleData}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#78350F] text-white text-xs font-semibold hover:bg-[#5C280B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t('clearSampleData')}</span>
          </button>
        </div>
      )}

      {/* Yard Banner Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0F2F2E] text-white border border-[#0F2F2E]">
        <img
          src={HERO_IMG}
          alt="Stacked steel shuttering plates and formwork yard"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
        />
        <div
          className={`absolute inset-0 ${
            lang === 'ur'
              ? 'bg-gradient-to-l from-[#0F2F2E]/95 via-[#0F2F2E]/82 to-[#0F2F2E]/35'
              : 'bg-gradient-to-r from-[#0F2F2E]/95 via-[#0F2F2E]/82 to-[#0F2F2E]/35'
          }`}
        />
        <div className="relative z-10 p-5 sm:p-7 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-[#F5C58B] tracking-wide">
              {t('heroKicker')}
            </p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-balance">
              {lang === 'ur' ? t('fullAppName') : businessName}
            </h1>
            <p className="mt-2 text-sm text-[#E0E7E6] leading-relaxed max-w-md">
              {t('tagline')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onQuickNewRental}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#C26A12] hover:bg-[#A4570D] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{t('newRental')}</span>
            </button>
            <button
              type="button"
              onClick={onQuickAddPayment}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Wallet className="w-4 h-4 shrink-0" />
              <span>{t('recordPayment')}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Primary KPI Grid — 5 exact requested dashboard metrics + Yard Available */}
      <section
        aria-label="Business summary"
        className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4"
      >
        <div className="bg-white rounded-2xl border border-[#E2E5DF] p-4 sm:p-5">
          <p className="text-xs font-medium text-[#52606D]">{t('totalCustomers')}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#0F2F2E] font-mono tabular-nums">
            {formatNumber(customerStats.length)}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('customers')}
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#C26A12] hover:text-[#A4570D] cursor-pointer"
          >
            <span>{t('viewAll')}</span>
            <ChevronRight className={`w-3.5 h-3.5 ${lang === 'ur' ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E5DF] p-4 sm:p-5">
          <p className="text-xs font-medium text-[#52606D]">{t('totalItemsStock')}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#0F2F2E] font-mono tabular-nums">
            {formatNumber(totalStockItems)}
          </p>
          <p className="mt-2 text-xs text-[#52606D] tabular-nums">
            {t('availableInYard')}: <span className="font-mono font-semibold text-[#15803D]">{formatNumber(availableInYard)}</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E5DF] p-4 sm:p-5">
          <p className="text-xs font-medium text-[#52606D]">{t('itemsCurrentlyRented')}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#B45309] font-mono tabular-nums">
            {formatNumber(totalCurrentlyRented)}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('rentals')}
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#0F2F2E] hover:text-[#C26A12] cursor-pointer"
          >
            <span>{t('recordReturn')}</span>
            <ChevronRight className={`w-3.5 h-3.5 ${lang === 'ur' ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E5DF] p-4 sm:p-5">
          <p className="text-xs font-medium text-[#52606D]">{t('totalRentReceived')}</p>
          <p className="mt-2 text-xl sm:text-2xl font-bold text-[#15803D] font-mono tabular-nums truncate">
            {formatPKR(totalRentReceived, lang)}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('payments')}
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#52606D] hover:text-[#0F2F2E] cursor-pointer"
          >
            <span>{t('paymentHistory')}</span>
            <ChevronRight className={`w-3.5 h-3.5 ${lang === 'ur' ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <div className="col-span-2 lg:col-span-2 bg-white rounded-2xl border border-[#E2E5DF] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#52606D]">{t('totalOutstandingRent')}</p>
            <p
              className={`mt-2 text-2xl sm:text-3xl font-bold font-mono tabular-nums ${
                totalOutstandingRent > 0 ? 'text-[#B91C1C]' : 'text-[#0F2F2E]'
              }`}
            >
              {formatPKR(totalOutstandingRent, lang)}
            </p>
            <p className="mt-1 text-xs text-[#52606D]">
              {lang === 'ur'
                ? 'آج تک تمام جاری اور مکمل کرایوں کی بقایا رقم'
                : 'Net balance due across all active and completed rentals'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onQuickAddCustomer}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl border border-[#CBD2CC] bg-[#FAFBF9] hover:bg-[#F4F5F2] text-[#0F2F2E] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{t('addCustomer')}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('payments')}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2F2E] hover:bg-[#164442] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Wallet className="w-4 h-4" />
              <span>{t('navPayments')}</span>
            </button>
          </div>
        </div>
      </section>

      {/* First-time empty state helper */}
      {isEmpty && (
        <section className="bg-white rounded-2xl border border-[#E2E5DF] p-6 sm:p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F4F5F2] text-[#0F2F2E] flex items-center justify-center mx-auto mb-3">
            <Package className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-[#0F2F2E]">{t('emptyDashboardTitle')}</h2>
          <p className="mt-1.5 text-sm text-[#52606D] max-w-lg mx-auto leading-relaxed">
            {t('emptyDashboardDesc')}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onQuickAddCustomer}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F2F2E] hover:bg-[#164442] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{t('addCustomer')}</span>
            </button>
            <button
              type="button"
              onClick={onLoadSampleData}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-[#CBD2CC] bg-white hover:bg-[#F4F5F2] text-[#0F2F2E] text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>{t('loadSampleData')}</span>
            </button>
          </div>
        </section>
      )}

      {/* Lower Split: 8-Item Yard Stock Breakdown + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Recent Transactions */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E5DF] overflow-hidden flex flex-col">
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#E2E5DF]">
            <h2 className="text-base font-bold text-[#0F2F2E]">{t('recentTransactions')}</h2>
            <button
              type="button"
              onClick={() => onNavigate('rentals')}
              className="text-xs font-semibold text-[#C26A12] hover:text-[#A4570D] whitespace-nowrap cursor-pointer"
            >
              {t('viewAll')}
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#52606D]">{t('noData')}</div>
          ) : (
            <ul className="divide-y divide-[#EEF0EC]">
              {recentTransactions.slice(0, 8).map((tx) => {
                const isIssue = tx.type === 'issue';
                const isReturn = tx.type === 'return';
                const itemLabel = lang === 'ur' ? tx.itemNameUr : tx.itemName;
                return (
                  <li key={tx.id}>
                    <button
                      type="button"
                      onClick={() => onSelectCustomer(tx.customerId)}
                      className="w-full px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFBF9] transition-colors text-start min-h-[60px] cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isIssue
                              ? 'bg-[#FEF3C7] text-[#B45309]'
                              : isReturn
                                ? 'bg-[#E0F2FE] text-[#0369A1]'
                                : 'bg-[#DCFCE7] text-[#15803D]'
                          }`}
                        >
                          {isIssue ? (
                            <ArrowUpRight className="w-4 h-4" />
                          ) : isReturn ? (
                            <RotateCcw className="w-4 h-4" />
                          ) : (
                            <ArrowDownLeft className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#1F2933] truncate">
                            {tx.customerName}
                          </p>
                          <p className="text-xs text-[#52606D] truncate mt-0.5">
                            <span>
                              {isIssue
                                ? t('txIssued')
                                : isReturn
                                  ? t('txReturned')
                                  : t('txPayment')}
                            </span>
                            <span aria-hidden="true"> · </span>
                            {tx.type === 'payment' && tx.method ? (
                              <span>{getPaymentMethodLabel(tx.method, lang)}</span>
                            ) : (
                              <span>
                                {formatNumber(tx.quantity || 0)} {itemLabel}
                              </span>
                            )}
                            <span aria-hidden="true"> · </span>
                            <span>{formatShortDate(tx.date, lang)}</span>
                          </p>
                        </div>
                      </div>

                      <div className="text-end shrink-0">
                        <p
                          className={`text-sm font-semibold font-mono tabular-nums ${
                            tx.type === 'payment'
                              ? 'text-[#15803D]'
                              : isReturn
                                ? 'text-[#0F2F2E]'
                                : 'text-[#B45309]'
                          }`}
                        >
                          {isIssue
                            ? `${formatPKR(tx.amount, lang)}/${lang === 'ur' ? 'دن' : 'day'}`
                            : formatPKR(tx.amount, lang)}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* 8-Item Stock Overview */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E5DF] overflow-hidden flex flex-col">
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#E2E5DF]">
            <h2 className="text-base font-bold text-[#0F2F2E]">{t('itemUtilization')}</h2>
            <button
              type="button"
              onClick={() => onNavigate('items')}
              className="text-xs font-semibold text-[#C26A12] hover:text-[#A4570D] whitespace-nowrap cursor-pointer"
            >
              {t('viewAll')}
            </button>
          </div>

          <ul className="divide-y divide-[#EEF0EC]">
            {itemStats.map(({ item, currentlyRented, availableStock }) => {
              const pct =
                item.totalStock > 0
                  ? Math.min(100, Math.round((currentlyRented / item.totalStock) * 100))
                  : 0;
              return (
                <li key={item.id} className="px-5 py-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-[#1F2933] truncate">
                      {lang === 'ur' ? item.nameUr : item.name}
                      <span className="text-xs font-normal text-[#52606D] ms-1.5">
                        {lang === 'ur' ? item.name : item.nameUr}
                      </span>
                    </span>
                    <span className="text-xs font-mono tabular-nums text-[#52606D] shrink-0">
                      <strong className="text-[#B45309]">{formatNumber(currentlyRented)}</strong>
                      {' / '}
                      {formatNumber(item.totalStock)}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-[#EEF0EC] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-transform origin-left ${
                        availableStock < 0 ? 'bg-[#B91C1C]' : 'bg-[#C26A12]'
                      }`}
                      style={{ width: `${Math.max(currentlyRented > 0 ? 4 : 0, pct)}%` }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-[#52606D] tabular-nums">
                    <span>
                      {t('rentedLabel')}: {formatNumber(currentlyRented)}
                    </span>
                    <span>
                      {t('availableLabel')}:{' '}
                      <span className={availableStock < 0 ? 'text-[#B91C1C] font-semibold' : 'text-[#15803D] font-semibold'}>
                        {formatNumber(availableStock)}
                      </span>
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
};
