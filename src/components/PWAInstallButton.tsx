import { useState } from 'react';
import { CheckCircle2, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'subtle' | 'card';
  className?: string;
}

export function PWAInstallButton({ variant = 'subtle', className = '' }: PWAInstallButtonProps) {
  const { canPromptInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="p-4 rounded-2xl bg-[#E8F5E9] border border-[#00897B]/30 flex items-center gap-3">
          <CheckCircle2 className="w-6 h-6 text-[#00897B] shrink-0" />
          <div>
            <p className="font-semibold text-[#252238] text-sm">Installed as Mobile App</p>
            <p className="text-xs text-[#5B5366]">
              Senior Citizen Care 360° is running on your device home screen.
            </p>
          </div>
        </div>
      );
    }
    return null;
  }

  const handleClick = async () => {
    if (canPromptInstall) {
      await promptInstall();
    } else {
      setShowGuide(true);
    }
  };

  const buttonStyles =
    variant === 'primary'
      ? 'bg-[#6A1B9A] text-white hover:bg-[#4A148C]'
      : variant === 'card'
      ? 'w-full bg-[#6A1B9A] text-white hover:bg-[#4A148C]'
      : 'bg-white border border-[#E5DFEC] text-[#252238] hover:bg-[#EDE0F7]/50';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-2xl font-semibold text-sm transition-all active:scale-[0.98] ${buttonStyles} ${className}`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Install Mobile App</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-[#252238]/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl border border-[#E5DFEC]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#EDE0F7] text-[#6A1B9A] flex items-center justify-center shrink-0">
                  <Smartphone className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg text-[#252238]">
                    Add Care 360° to Home Screen
                  </h3>
                  <p className="text-xs text-[#5B5366]">Opens full-screen like a native app</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-[#FAF9F6] flex items-center justify-center text-[#5B5366]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-3 text-sm text-[#252238]">
                <li className="flex items-start gap-3 p-3 rounded-2xl bg-[#FAF9F6]">
                  <span className="w-6 h-6 rounded-full bg-[#6A1B9A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    In Safari, tap the <Share className="w-4 h-4 inline text-[#6A1B9A] mx-0.5" />{' '}
                    <strong>Share</strong> button at the bottom of your screen.
                  </span>
                </li>
                <li className="flex items-start gap-3 p-3 rounded-2xl bg-[#FAF9F6]">
                  <span className="w-6 h-6 rounded-full bg-[#6A1B9A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    Scroll down and tap <strong>Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-3 p-3 rounded-2xl bg-[#FAF9F6]">
                  <span className="w-6 h-6 rounded-full bg-[#6A1B9A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    Tap <strong>Add</strong> in the top-right corner.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-3 text-sm text-[#252238]">
                <li className="flex items-start gap-3 p-3 rounded-2xl bg-[#FAF9F6]">
                  <span className="w-6 h-6 rounded-full bg-[#6A1B9A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    Open the browser menu (<strong>⋮</strong> in Chrome or Edge).
                  </span>
                </li>
                <li className="flex items-start gap-3 p-3 rounded-2xl bg-[#FAF9F6]">
                  <span className="w-6 h-6 rounded-full bg-[#6A1B9A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-3 p-3 rounded-2xl bg-[#FAF9F6]">
                  <span className="w-6 h-6 rounded-full bg-[#6A1B9A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    Confirm <strong>Install</strong> to place Care 360° on your home screen.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[48px] rounded-2xl bg-[#6A1B9A] text-white font-semibold text-sm"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
