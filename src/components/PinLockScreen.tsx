import { Delete, Lock } from 'lucide-react';
import React, { useState } from 'react';
import { getT } from '../i18n';
import { Language } from '../types';

interface PinLockScreenProps {
  expectedPin: string;
  lang: Language;
  businessName: string;
  onUnlock: () => void;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({
  expectedPin,
  lang,
  businessName,
  onUnlock,
}) => {
  const t = getT(lang);
  const [entered, setEntered] = useState('');
  const [error, setError] = useState(false);

  const pressDigit = (d: string) => {
    setError(false);
    const next = (entered + d).slice(0, 4);
    setEntered(next);
    if (next.length === 4) {
      if (next === expectedPin) {
        onUnlock();
      } else {
        setError(true);
        window.setTimeout(() => setEntered(''), 250);
      }
    }
  };

  const backspace = () => {
    setError(false);
    setEntered((prev) => prev.slice(0, -1));
  };

  return (
    <div className="min-h-dvh bg-[#0F2F2E] text-white flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-xs flex flex-col items-center text-center">
        <div className="w-14 h-14 rounded-2xl bg-[#C26A12]/20 border border-[#C26A12]/40 flex items-center justify-center mb-5">
          <Lock className="w-6 h-6 text-[#F59E0B]" />
        </div>
        <h1 className="text-xl font-bold tracking-tight">{businessName}</h1>
        <p className="text-sm text-[#CBD5D4] mt-1.5">{t('enterPinTitle')}</p>

        {/* PIN slots */}
        <div className="flex items-center justify-center gap-3 my-7">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < entered.length;
            return (
              <div
                key={idx}
                className={`w-12 h-12 rounded-xl border flex items-center justify-center font-mono text-2xl transition-colors ${
                  error
                    ? 'border-[#F87171] bg-[#7F1D1D]/40'
                    : filled
                      ? 'border-[#C26A12] bg-[#C26A12]/25'
                      : 'border-white/20 bg-white/5'
                }`}
              >
                {filled ? '•' : ''}
              </div>
            );
          })}
        </div>

        {error && (
          <p className="text-xs font-medium text-[#FCA5A5] mb-4">{t('wrongPin')}</p>
        )}

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-3 w-full" dir="ltr">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => pressDigit(digit)}
              className="h-14 rounded-xl bg-white/10 hover:bg-white/20 active:scale-[0.97] text-xl font-semibold font-mono tabular-nums transition cursor-pointer"
            >
              {digit}
            </button>
          ))}
          <div />
          <button
            type="button"
            onClick={() => pressDigit('0')}
            className="h-14 rounded-xl bg-white/10 hover:bg-white/20 active:scale-[0.97] text-xl font-semibold font-mono tabular-nums transition cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            onClick={backspace}
            aria-label="Delete digit"
            className="h-14 rounded-xl bg-white/5 hover:bg-white/15 active:scale-[0.97] flex items-center justify-center transition cursor-pointer"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
