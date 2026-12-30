import {Download, ExternalLink, X} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {useAdvently} from '../context/AdventlyContext';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({compact = false}) => {
  const {isInstallable, isInstalled, isIOS, isInIframe, install} = usePWAInstall();
  const {showToast} = useAdvently();
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (!showGuide) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showGuide]);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const result = await install();
      if (result === 'accepted') {
        showToast('ADVENTLY installed to your device!', 'success');
        return;
      }
      if (result === 'dismissed') {
        showToast('Install cancelled. You can install anytime from Profile.', 'info');
        return;
      }
    }
    setShowGuide(true);
  };

  const installUrl =
    typeof window !== 'undefined' ? window.location.origin + '/' : '/';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          isInstallable
            ? 'adv-primary-bg'
            : 'border adv-border adv-surface hover:adv-surface-subtle'
        } ${compact ? 'px-3 py-2 text-xs min-h-[40px]' : 'px-4 py-2.5 text-sm min-h-[44px]'}`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{isIOS ? 'Install on iOS' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl adv-surface border adv-border p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img src="/pwa-192x192.png" alt="ADVENTLY" className="h-11 w-11 rounded-xl" />
                <div>
                  <h3 id="pwa-guide-title" className="font-display font-semibold text-base">
                    Install ADVENTLY
                  </h3>
                  <p className="text-xs adv-muted">Add to your home screen for fast access</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:adv-surface-subtle cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isInIframe && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs space-y-2">
                <p className="text-[var(--adv-text)]">
                  Browsers block app installation inside an embedded preview frame. Open ADVENTLY directly in its own tab to install.
                </p>
                <a
                  href={installUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold adv-primary-text hover:underline"
                >
                  Open ADVENTLY in full tab <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}

            {isIOS ? (
              <ol className="space-y-2 text-sm adv-muted list-decimal list-inside">
                <li>Tap the <strong>Share</strong> icon in Safari.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> to place ADVENTLY on your home screen.</li>
              </ol>
            ) : (
              <ol className="space-y-2 text-sm adv-muted list-decimal list-inside">
                <li>Tap your browser menu (<strong>⋮</strong> in Chrome) or the address bar install icon.</li>
                <li>Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
                <li>Launch ADVENTLY directly from your home screen or app drawer.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-xl adv-primary-bg text-sm font-medium cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
