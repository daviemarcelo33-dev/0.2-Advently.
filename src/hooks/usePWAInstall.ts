import {useCallback, useEffect, useState} from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

// Keep the captured prompt at module scope so switching tabs never loses it
let cachedDeferredPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<() => void>();

function notifyListeners() {
  for (const fn of promptListeners) fn();
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    cachedDeferredPrompt = e as BeforeInstallPromptEvent;
    notifyListeners();
  });
  window.addEventListener('appinstalled', () => {
    cachedDeferredPrompt = null;
    notifyListeners();
  });
}

export function usePWAInstall() {
  const [hasPrompt, setHasPrompt] = useState<boolean>(Boolean(cachedDeferredPrompt));
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isInIframe, setIsInIframe] = useState(false);

  useEffect(() => {
    const checkStandalone = () => {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as {standalone?: boolean}).standalone === true;
      setIsInstalled(standalone);
    };

    checkStandalone();
    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));
    try {
      setIsInIframe(window.self !== window.top);
    } catch {
      setIsInIframe(true);
    }

    const sync = () => {
      setHasPrompt(Boolean(cachedDeferredPrompt));
      checkStandalone();
    };
    promptListeners.add(sync);

    const handleInstalled = () => {
      setIsInstalled(true);
      cachedDeferredPrompt = null;
      setHasPrompt(false);
    };
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      promptListeners.delete(sync);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!cachedDeferredPrompt) return 'unavailable';
    try {
      await cachedDeferredPrompt.prompt();
      const {outcome} = await cachedDeferredPrompt.userChoice;
      cachedDeferredPrompt = null;
      notifyListeners();
      if (outcome === 'accepted') {
        setIsInstalled(true);
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      cachedDeferredPrompt = null;
      notifyListeners();
      return 'unavailable';
    }
  }, []);

  return {
    isInstallable: hasPrompt,
    isInstalled,
    isIOS,
    isInIframe,
    install,
  };
}
