import { Download, Smartphone } from 'lucide-react';
import React, { useState } from 'react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { getT } from '../../i18n';
import { Language } from '../../types';
import { Sheet } from './Sheet';

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'primary' | 'subtle' | 'header';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang,
  variant = 'primary',
}) => {
  const t = getT(lang);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled && variant === 'header') {
    return null;
  }

  if (isInstalled) {
    return (
      <div className="flex items-center gap-2 text-sm font-medium text-[#15803D]">
        <Smartphone className="w-4 h-4 shrink-0" />
        <span>{t('alreadyInstalled')}</span>
      </div>
    );
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  const buttonClasses =
    variant === 'primary'
      ? 'inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#C26A12] hover:bg-[#A4570D] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : variant === 'header'
        ? 'inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg bg-[#FFFFFF]/12 hover:bg-[#FFFFFF]/20 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        : 'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[#CBD2CC] bg-white hover:bg-[#F4F5F2] text-[#0F2F2E] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClasses}>
        <Download className="w-4 h-4 shrink-0" />
        <span>{t('installNow')}</span>
      </button>

      <Sheet
        open={showGuide}
        onClose={() => setShowGuide(false)}
        title={t('installAndroidTitle')}
        subtitle={isIOS ? 'iPhone / iPad Safari' : 'Android Google Chrome'}
        footer={
          <button
            type="button"
            onClick={() => setShowGuide(false)}
            className="w-full min-h-[44px] rounded-xl bg-[#0F2F2E] text-white text-sm font-semibold hover:bg-[#164442] transition-colors cursor-pointer"
          >
            {t('close')}
          </button>
        }
      >
        {isIOS ? (
          <ol className="space-y-3 text-sm text-[#1F2933] leading-relaxed list-decimal list-inside">
            <li>{lang === 'ur' ? 'سفاری میں نیچے Share بٹن دبائیں۔' : 'Tap the Share button in the Safari toolbar.'}</li>
            <li>{lang === 'ur' ? '"Add to Home Screen" منتخب کریں۔' : 'Scroll down and tap "Add to Home Screen".'}</li>
            <li>{lang === 'ur' ? 'اوپر کونے میں Add دبائیں۔' : 'Tap "Add" in the top corner to confirm.'}</li>
          </ol>
        ) : (
          <ol className="space-y-3 text-sm text-[#1F2933] leading-relaxed list-decimal list-inside">
            <li>{t('installStep1')}</li>
            <li>{t('installStep2')}</li>
            <li>{t('installStep3')}</li>
            <li>{t('installStep4')}</li>
          </ol>
        )}
      </Sheet>
    </>
  );
};
