import {
  Boxes,
  ClipboardList,
  Globe,
  LayoutDashboard,
  Settings,
  Users,
  Wallet,
  WifiOff,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { CustomersView } from './components/CustomersView';
import { DashboardView } from './components/DashboardView';
import { ItemsView } from './components/ItemsView';
import { PaymentsView } from './components/PaymentsView';
import { PinLockScreen } from './components/PinLockScreen';
import { RentalsView } from './components/RentalsView';
import { SettingsView } from './components/SettingsView';
import { StatementModal } from './components/StatementModal';
import { PWAInstallButton } from './components/ui/PWAInstallButton';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { useStore } from './hooks/useStore';
import { getT } from './i18n';
import { NavTab } from './types';
import {
  buildRecentTransactions,
  computeCustomerStats,
  computeItemStats,
  getTodayISO,
} from './utils/calculations';

export default function App() {
  const {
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
  } = useStore();

  const lang = db.settings.language;
  const t = getT(lang);
  const isOnline = useOnlineStatus();

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [unlocked, setUnlocked] = useState(() => !db.settings.pinEnabled || !db.settings.pinCode);

  // Cross-view triggers
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [showAddCustomerSheet, setShowAddCustomerSheet] = useState(false);
  const [rentalCreateTrigger, setRentalCreateTrigger] = useState<{
    customerId?: string;
    itemId?: string;
  } | null>(null);
  const [returnRentalIdTrigger, setReturnRentalIdTrigger] = useState<string | null>(null);
  const [paymentAddCustomerId, setPaymentAddCustomerId] = useState<string | null>(null);
  const [statementCustomerId, setStatementCustomerId] = useState<string | null>(null);

  const todayISO = getTodayISO();

  const itemStats = useMemo(
    () => computeItemStats(db.items, db.rentals, todayISO),
    [db.items, db.rentals, todayISO]
  );

  const customerStats = useMemo(
    () => computeCustomerStats(db.customers, db.rentals, db.payments, todayISO),
    [db.customers, db.rentals, db.payments, todayISO]
  );

  const recentTransactions = useMemo(
    () => buildRecentTransactions(db.customers, db.items, db.rentals, db.payments),
    [db.customers, db.items, db.rentals, db.payments]
  );

  const totalStockItems = useMemo(
    () => db.items.reduce((sum, it) => sum + it.totalStock, 0),
    [db.items]
  );
  const totalCurrentlyRented = useMemo(
    () => itemStats.reduce((sum, s) => sum + s.currentlyRented, 0),
    [itemStats]
  );
  const totalRentReceived = useMemo(
    () => db.payments.reduce((sum, p) => sum + p.amount, 0),
    [db.payments]
  );
  const totalOutstandingRent = useMemo(
    () => customerStats.reduce((sum, cs) => sum + Math.max(0, cs.balance), 0),
    [customerStats]
  );

  const statementStats = statementCustomerId
    ? customerStats.find((s) => s.customer.id === statementCustomerId) || null
    : null;

  // Optional local PIN Lock gate
  if (db.settings.pinEnabled && /^\d{4}$/.test(db.settings.pinCode) && !unlocked) {
    return (
      <PinLockScreen
        expectedPin={db.settings.pinCode}
        lang={lang}
        businessName={db.settings.businessName}
        onUnlock={() => setUnlocked(true)}
      />
    );
  }

  const navItems: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: t('navDashboard'), icon: LayoutDashboard },
    { id: 'customers', label: t('navCustomers'), icon: Users },
    { id: 'items', label: t('navItems'), icon: Boxes },
    { id: 'rentals', label: t('navRentals'), icon: ClipboardList },
    { id: 'payments', label: t('navPayments'), icon: Wallet },
    { id: 'settings', label: t('navSettings'), icon: Settings },
  ];

  // Mobile bottom navigation uses 5 clean primary destinations
  const mobileTabs: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: t('navDashboard'), icon: LayoutDashboard },
    { id: 'customers', label: t('navCustomers'), icon: Users },
    { id: 'items', label: t('navItems'), icon: Boxes },
    { id: 'rentals', label: t('navRentals'), icon: ClipboardList },
    { id: 'payments', label: t('navPayments'), icon: Wallet },
  ];

  const handleOpenQuickAddCustomer = () => {
    setActiveTab('customers');
    setShowAddCustomerSheet(true);
  };

  const handleOpenNewRental = (opts: { customerId?: string; itemId?: string } = {}) => {
    if (db.customers.length === 0) {
      handleOpenQuickAddCustomer();
      return;
    }
    setActiveTab('rentals');
    setRentalCreateTrigger(opts);
  };

  const handleOpenReturn = (rentalId: string) => {
    setActiveTab('rentals');
    setReturnRentalIdTrigger(rentalId);
  };

  const handleOpenAddPayment = (customerId = '__new__') => {
    if (db.customers.length === 0) {
      handleOpenQuickAddCustomer();
      return;
    }
    setActiveTab('payments');
    setPaymentAddCustomerId(customerId);
  };

  return (
    <div className="min-h-dvh bg-[#F4F5F2] text-[#1F2933] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:start-0 bg-[#0F2F2E] text-white border-e border-[#0A2221] z-30">
        <div className="px-5 py-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <img
              src="/icon.svg"
              alt="Ghulam Akber logo"
              className="w-9 h-9 rounded-xl shrink-0"
            />
            <div className="min-w-0">
              <p className="text-base font-bold leading-tight truncate">
                {t('appName')}
              </p>
              <p className="text-xs text-[#CBD5D4] truncate">{t('appSubtitle')}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#C26A12] text-white font-semibold'
                    : 'text-[#DCE3E2] hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2.5">
          <button
            type="button"
            onClick={() => setLanguage(lang === 'en' ? 'ur' : 'en')}
            className="w-full flex items-center justify-center gap-2 min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Globe className="w-4 h-4" />
            <span>{lang === 'en' ? 'اردو میں دیکھیں' : 'Switch to English'}</span>
          </button>
          <div className="flex justify-center">
            <PWAInstallButton lang={lang} variant="header" />
          </div>
        </div>
      </aside>

      {/* Mobile Compact Top Bar (56px height) */}
      <header className="no-print lg:hidden sticky top-0 z-30 h-14 bg-[#0F2F2E] text-white px-4 flex items-center justify-between gap-3 pt-safe shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className="flex items-center gap-2.5 min-w-0 text-start cursor-pointer"
        >
          <img
            src="/icon.svg"
            alt="Ghulam Akber logo"
            className="w-7 h-7 rounded-lg shrink-0"
          />
          <span className="text-base font-bold tracking-tight truncate whitespace-nowrap">
            {t('appName')}
          </span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setLanguage(lang === 'en' ? 'ur' : 'en')}
            className="min-h-[36px] px-2.5 rounded-lg bg-white/12 hover:bg-white/20 text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            {lang === 'en' ? 'اردو' : 'EN'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            aria-label={t('navSettings')}
            className={`min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
              activeTab === 'settings' ? 'bg-[#C26A12] text-white' : 'text-white hover:bg-white/12'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="no-print flex-1 lg:ms-64 pb-24 lg:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
          {activeTab === 'dashboard' && (
            <DashboardView
              lang={lang}
              businessName={db.settings.businessName}
              customerStats={customerStats}
              itemStats={itemStats}
              recentTransactions={recentTransactions}
              totalRentReceived={totalRentReceived}
              totalOutstandingRent={totalOutstandingRent}
              totalStockItems={totalStockItems}
              totalCurrentlyRented={totalCurrentlyRented}
              isSampleLoaded={Boolean(db.isSampleLoaded)}
              onNavigate={setActiveTab}
              onQuickAddCustomer={handleOpenQuickAddCustomer}
              onQuickNewRental={() => handleOpenNewRental()}
              onQuickAddPayment={() => handleOpenAddPayment()}
              onLoadSampleData={() => {
                loadSampleData();
                showToast(t('saveSuccess'));
              }}
              onClearSampleData={() => {
                clearAllData(true);
                showToast(t('deletedSuccess'));
              }}
              onSelectCustomer={(id) => {
                setActiveTab('customers');
                setSelectedCustomerId(id);
              }}
            />
          )}

          {activeTab === 'customers' && (
            <CustomersView
              lang={lang}
              customerStats={customerStats}
              items={db.items}
              rentals={db.rentals}
              payments={db.payments}
              selectedCustomerId={selectedCustomerId}
              onSelectCustomer={setSelectedCustomerId}
              onAddCustomer={addCustomer}
              onUpdateCustomer={updateCustomer}
              onDeleteCustomer={deleteCustomer}
              onOpenNewRentalForCustomer={(cid) => handleOpenNewRental({ customerId: cid })}
              onOpenReturnForRental={handleOpenReturn}
              onOpenAddPaymentForCustomer={(cid) => handleOpenAddPayment(cid)}
              onOpenStatement={(cid) => setStatementCustomerId(cid)}
              showAddSheetExternal={showAddCustomerSheet}
              onCloseAddSheetExternal={() => setShowAddCustomerSheet(false)}
              onToast={showToast}
            />
          )}

          {activeTab === 'items' && (
            <ItemsView
              lang={lang}
              itemStats={itemStats}
              customers={db.customers}
              rentals={db.rentals}
              onUpdateItem={updateItem}
              onOpenNewRentalForItem={(itemId) => handleOpenNewRental({ itemId })}
              onOpenReturnForRental={handleOpenReturn}
              onToast={showToast}
            />
          )}

          {activeTab === 'rentals' && (
            <RentalsView
              lang={lang}
              customers={db.customers}
              items={db.items}
              itemStats={itemStats}
              rentals={db.rentals}
              onAddRental={addRental}
              onUpdateRental={updateRental}
              onDeleteRental={deleteRental}
              onRecordReturn={recordReturn}
              onDeleteReturnEntry={deleteReturnEntry}
              onQuickAddCustomer={handleOpenQuickAddCustomer}
              externalCreateTrigger={rentalCreateTrigger}
              onClearExternalCreate={() => setRentalCreateTrigger(null)}
              externalReturnRentalId={returnRentalIdTrigger}
              onClearExternalReturn={() => setReturnRentalIdTrigger(null)}
              onToast={showToast}
            />
          )}

          {activeTab === 'payments' && (
            <PaymentsView
              lang={lang}
              customers={db.customers}
              customerStats={customerStats}
              payments={db.payments}
              onAddPayment={addPayment}
              onUpdatePayment={updatePayment}
              onDeletePayment={deletePayment}
              onOpenStatement={(cid) => setStatementCustomerId(cid)}
              onQuickAddCustomer={handleOpenQuickAddCustomer}
              externalAddCustomerId={paymentAddCustomerId}
              onClearExternalAdd={() => setPaymentAddCustomerId(null)}
              onToast={showToast}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              db={db}
              onSetLanguage={setLanguage}
              onUpdateSettings={updateSettings}
              onMarkBackupExported={markBackupExported}
              onRestoreDatabase={restoreDatabase}
              onLoadSampleData={loadSampleData}
              onClearAllData={() => clearAllData(true)}
              onToast={showToast}
            />
          )}
        </div>
      </main>

      {/* Mobile Fixed Bottom Tab Bar (64px height) */}
      <nav
        aria-label="Mobile Navigation"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E2E5DF] pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors cursor-pointer ${
                  active ? 'text-[#C26A12]' : 'text-[#52606D]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold tracking-tight truncate max-w-[68px]">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Customer Account Statement (printable & shareable) */}
      <StatementModal
        lang={lang}
        businessName={db.settings.businessName}
        businessPhone={db.settings.businessPhone}
        businessAddress={db.settings.businessAddress}
        stats={statementStats}
        rentals={db.rentals}
        payments={db.payments}
        items={db.items}
        onClose={() => setStatementCustomerId(null)}
        onToast={showToast}
      />

      {/* Offline Banner */}
      {!isOnline && (
        <div className="no-print fixed bottom-20 lg:bottom-5 start-4 z-50 flex items-center gap-2 rounded-xl bg-[#92400E] px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>{t('offlineBanner')}</span>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`no-print fixed top-16 lg:top-5 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-xl text-sm font-semibold shadow-lg whitespace-nowrap animate-sheet-up ${
            toast.type === 'error'
              ? 'bg-[#B91C1C] text-white'
              : 'bg-[#0F2F2E] text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
