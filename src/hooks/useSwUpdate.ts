import { useCallback, useEffect, useState } from 'react';

export function useSwUpdate() {
  const [waitingReg, setWaitingReg] = useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    const onUpdate = (e: Event) => {
      const reg = (e as CustomEvent<ServiceWorkerRegistration>).detail;
      if (reg) setWaitingReg(reg);
    };
    window.addEventListener('sw-update-available', onUpdate);
    return () => window.removeEventListener('sw-update-available', onUpdate);
  }, []);

  const applyUpdate = useCallback(() => {
    if (!waitingReg?.waiting) {
      window.location.reload();
      return;
    }
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      () => {
        window.location.reload();
      },
      { once: true }
    );
    waitingReg.waiting.postMessage({ type: 'SKIP_WAITING' });
  }, [waitingReg]);

  return {
    updateAvailable: Boolean(waitingReg),
    applyUpdate,
  };
}
