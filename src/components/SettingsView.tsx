import {
  CloudOff,
  Download,
  FileSpreadsheet,
  Globe,
  Lock,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useRef, useState } from 'react';
import { getT } from '../i18n';
import { AppDatabase, AppSettings, Language } from '../types';
import { buildCsvReport, formatShortDate, getTodayISO } from '../utils/calculations';
import { PWAInstallButton } from './ui/PWAInstallButton';
import { Sheet } from './ui/Sheet';

interface SettingsViewProps {
  db: AppDatabase;
  onSetLanguage: (lang: Language) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onMarkBackupExported: () => void;
  onRestoreDatabase: (incoming: AppDatabase, mode: 'merge' | 'replace') => void;
  onLoadSampleData: () => void;
  onClearAllData: () => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  db,
  onSetLanguage,
  onUpdateSettings,
  onMarkBackupExported,
  onRestoreDatabase,
  onLoadSampleData,
  onClearAllData,
  onToast,
}) => {
  const lang = db.settings.language;
  const t = getT(lang);

  const [businessName, setBusinessName] = useState(db.settings.businessName);
  const [businessPhone, setBusinessPhone] = useState(db.settings.businessPhone);
  const [businessAddress, setBusinessAddress] = useState(db.settings.businessAddress);
  const [deviceLabel, setDeviceLabel] = useState(db.settings.deviceLabel);
  const [pinDraft, setPinDraft] = useState(db.settings.pinCode || '');
  const [pinEnabledDraft, setPinEnabledDraft] = useState(db.settings.pinEnabled);

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [pendingRestoreMode, setPendingRestoreMode] = useState<'merge' | 'replace'>('merge');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveBusiness = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      businessName: businessName.trim() || 'Ghulam Akber Shuttering Management',
      businessPhone: businessPhone.trim(),
      businessAddress: businessAddress.trim(),
      deviceLabel: deviceLabel.trim() || 'My Phone',
    });
    onToast(t('saveSuccess'));
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinEnabledDraft && !/^\d{4}$/.test(pinDraft)) {
      onToast(lang === 'ur' ? '4 ہندسوں کا پن کوڈ درج کریں' : 'Please enter a 4-digit numeric PIN', 'error');
      return;
    }
    onUpdateSettings({
      pinEnabled: pinEnabledDraft,
      pinCode: pinEnabledDraft ? pinDraft : '',
    });
    onToast(t('saveSuccess'));
  };

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const safeLabel = (db.settings.deviceLabel || 'phone')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    const filename = `ghulam-akber-backup-${safeLabel}-${getTodayISO()}.json`;
    triggerDownload(JSON.stringify(db, null, 2), filename, 'application/json');
    onMarkBackupExported();
    onToast(t('backupSuccess'));
  };

  const handleExportCsv = () => {
    const csv = buildCsvReport(db);
    const filename = `ghulam-akber-ledger-${getTodayISO()}.csv`;
    triggerDownload(csv, filename, 'text/csv;charset=utf-8;');
    onToast(t('backupSuccess'));
  };

  const openImportPicker = (mode: 'merge' | 'replace') => {
    setPendingRestoreMode(mode);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AppDatabase;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !Array.isArray(parsed.customers) ||
        !Array.isArray(parsed.rentals) ||
        !Array.isArray(parsed.payments)
      ) {
        onToast(t('restoreError'), 'error');
        return;
      }
      onRestoreDatabase(parsed, pendingRestoreMode);
      onToast(
        pendingRestoreMode === 'merge'
          ? t('restoreSuccessMerge')
          : t('restoreSuccessReplace')
      );
    } catch {
      onToast(t('restoreError'), 'error');
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-[#0F2F2E] tracking-tight">
          {t('settingsTitle')}
        </h1>
        <p className="text-sm text-[#52606D] mt-0.5">{t('settingsSubtitle')}</p>
      </div>

      {/* Language Switch */}
      <section className="bg-white rounded-2xl border border-[#E2E5DF] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F4F5F2] text-[#0F2F2E] flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F2F2E]">{t('languageLabel')}</h2>
              <p className="text-xs text-[#52606D] mt-0.5">
                English (LTR) · اردو (RTL)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#E7EAE5] rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => onSetLanguage('en')}
              className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                lang === 'en'
                  ? 'bg-white text-[#0F2F2E] shadow-xs'
                  : 'text-[#52606D] hover:text-[#0F2F2E]'
              }`}
            >
              {t('english')}
            </button>
            <button
              type="button"
              onClick={() => onSetLanguage('ur')}
              className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                lang === 'ur'
                  ? 'bg-white text-[#0F2F2E] shadow-xs'
                  : 'text-[#52606D] hover:text-[#0F2F2E]'
              }`}
            >
              {t('urdu')}
            </button>
          </div>
        </div>
      </section>

      {/* Install on Android Phones */}
      <section className="bg-white rounded-2xl border border-[#E2E5DF] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] text-[#C26A12] flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F2F2E]">{t('installAndroidTitle')}</h2>
              <p className="text-sm text-[#52606D] mt-0.5 leading-relaxed">
                {t('installAndroidDesc')}
              </p>
            </div>
          </div>
          <PWAInstallButton lang={lang} variant="primary" />
        </div>

        <ol className="pt-3 border-t border-[#EEF0EC] space-y-2 text-xs sm:text-sm text-[#1F2933] list-decimal list-inside leading-relaxed">
          <li>{t('installStep1')}</li>
          <li>{t('installStep2')}</li>
          <li>{t('installStep3')}</li>
          <li>{t('installStep4')}</li>
        </ol>
      </section>

      {/* Backup & Two-Phone Transfer */}
      <section className="bg-white rounded-2xl border border-[#E2E5DF] p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#0F2F2E]">{t('backupRestoreTitle')}</h2>
          <p className="text-sm text-[#52606D] mt-1 leading-relaxed">
            {t('backupRestoreDesc')}
          </p>
          <p className="text-xs text-[#52606D] mt-2">
            {t('lastBackup')}:{' '}
            <strong className="font-mono text-[#0F2F2E]">
              {db.settings.lastBackupAt
                ? formatShortDate(db.settings.lastBackupAt.slice(0, 10), lang)
                : t('neverBackedUp')}
            </strong>
            {' · '}
            {db.customers.length} {t('navCustomers')} · {db.rentals.length} {t('navRentals')} · {db.payments.length} {t('navPayments')}
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleFileChange}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 rounded-xl bg-[#0F2F2E] hover:bg-[#164442] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{t('exportBackup')}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 rounded-xl border border-[#CBD2CC] bg-white hover:bg-[#F4F5F2] text-[#0F2F2E] text-sm font-semibold transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span>{t('exportCsv')}</span>
          </button>

          <button
            type="button"
            onClick={() => openImportPicker('merge')}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 rounded-xl bg-[#C26A12] hover:bg-[#A4570D] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>{t('importMerge')}</span>
          </button>

          <button
            type="button"
            onClick={() => openImportPicker('replace')}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 rounded-xl border border-[#CBD2CC] bg-white hover:bg-[#F4F5F2] text-[#1F2933] text-sm font-semibold transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>{t('importReplace')}</span>
          </button>
        </div>
      </section>

      {/* Honest Storage & Cloud Sync Status */}
      <section className="bg-white rounded-2xl border border-[#E2E5DF] p-5 flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-[#F4F5F2] text-[#52606D] flex items-center justify-center shrink-0">
          <CloudOff className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 className="text-base font-bold text-[#0F2F2E]">{t('cloudSyncTitle')}</h2>
            <span className="text-xs font-medium text-[#B45309]">
              · {t('cloudSyncLocalBadge')}
            </span>
          </div>
          <p className="text-sm text-[#52606D] mt-1 leading-relaxed">
            {t('cloudSyncDesc')}
          </p>
        </div>
      </section>

      {/* Business Details */}
      <section className="bg-white rounded-2xl border border-[#E2E5DF] p-5">
        <h2 className="text-base font-bold text-[#0F2F2E] mb-4">{t('businessProfile')}</h2>
        <form onSubmit={handleSaveBusiness} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
                {t('businessName')}
              </label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-sm focus:outline-none focus:border-[#0F2F2E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
                {t('businessPhone')}
              </label>
              <input
                type="tel"
                dir="ltr"
                value={businessPhone}
                onChange={(e) => setBusinessPhone(e.target.value)}
                placeholder="0300-0000000"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-sm font-mono focus:outline-none focus:border-[#0F2F2E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
              {t('businessAddress')}
            </label>
            <input
              type="text"
              value={businessAddress}
              onChange={(e) => setBusinessAddress(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-sm focus:outline-none focus:border-[#0F2F2E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2F2E] mb-1.5">
              {t('deviceLabel')}
            </label>
            <input
              type="text"
              value={deviceLabel}
              onChange={(e) => setDeviceLabel(e.target.value)}
              placeholder={lang === 'ur' ? 'والد کا فون / میرا فون' : "Father's Phone / My Phone"}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-sm focus:outline-none focus:border-[#0F2F2E]"
            />
            <p className="text-[11px] text-[#52606D] mt-1">{t('deviceLabelHelp')}</p>
          </div>

          <button
            type="submit"
            className="min-h-[44px] px-6 rounded-xl bg-[#0F2F2E] hover:bg-[#164442] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {t('save')}
          </button>
        </form>
      </section>

      {/* Optional Local PIN Lock */}
      <section className="bg-white rounded-2xl border border-[#E2E5DF] p-5">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-[#F4F5F2] text-[#0F2F2E] flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0F2F2E]">{t('pinLockTitle')}</h2>
            <p className="text-xs text-[#52606D] mt-0.5">{t('pinLockDesc')}</p>
          </div>
        </div>

        <form onSubmit={handleSavePin} className="space-y-3">
          <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
            <input
              type="checkbox"
              checked={pinEnabledDraft}
              onChange={(e) => setPinEnabledDraft(e.target.checked)}
              className="w-5 h-5 accent-[#0F2F2E]"
            />
            <span className="text-sm font-medium text-[#1F2933]">{t('enablePin')}</span>
          </label>

          {pinEnabledDraft && (
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              dir="ltr"
              value={pinDraft}
              onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder={t('setPinPlaceholder')}
              className="w-full max-w-[200px] min-h-[44px] px-3.5 rounded-xl border border-[#CBD2CC] text-base font-mono tracking-widest focus:outline-none focus:border-[#0F2F2E]"
            />
          )}

          <div>
            <button
              type="submit"
              className="min-h-[44px] px-6 rounded-xl border border-[#CBD2CC] bg-white hover:bg-[#F4F5F2] text-[#0F2F2E] text-sm font-semibold transition-colors cursor-pointer"
            >
              {t('save')}
            </button>
          </div>
        </form>
      </section>

      {/* Sample data & Reset */}
      <section className="bg-white rounded-2xl border border-[#E2E5DF] p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#0F2F2E]">{t('dangerZone')}</h2>
          <p className="text-xs text-[#52606D] mt-0.5">
            {lang === 'ur'
              ? 'نمونہ ڈیٹا لوڈ کریں یا تمام ریکارڈ صاف کریں۔'
              : 'Load example shuttering records or clear local records.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {db.customers.length === 0 && (
            <button
              type="button"
              onClick={() => {
                onLoadSampleData();
                onToast(t('saveSuccess'));
              }}
              className="min-h-[42px] px-4 rounded-xl border border-[#CBD2CC] bg-white hover:bg-[#F4F5F2] text-xs font-semibold text-[#0F2F2E] cursor-pointer"
            >
              {t('loadSampleData')}
            </button>
          )}
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl border border-[#FECACA] text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t('resetAllData')}</span>
          </button>
        </div>
      </section>

      <Sheet
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title={t('resetAllData')}
        footer={
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="flex-1 min-h-[44px] rounded-xl border border-[#CBD2CC] bg-white text-sm font-semibold cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              onClick={() => {
                onClearAllData();
                setConfirmResetOpen(false);
                onToast(t('resetSuccess'));
              }}
              className="flex-1 min-h-[44px] rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-semibold cursor-pointer"
            >
              {t('confirm')}
            </button>
          </div>
        }
      >
        <p className="text-sm text-[#1F2933] leading-relaxed">{t('resetConfirm')}</p>
      </Sheet>
    </div>
  );
};
