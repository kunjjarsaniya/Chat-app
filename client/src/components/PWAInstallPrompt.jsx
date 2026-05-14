import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const PWAInstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Show after 3s delay so it doesn't interrupt initial load
      setTimeout(() => setShow(true), 3000);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const install = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setShow(false);
    setDeferredPrompt(null);
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className="fixed bottom-20 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 md:bottom-6"
        >
          <div className="surface-panel-strong rounded-[20px] border border-[rgb(var(--border-subtle)/0.14)] p-4 shadow-2xl flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[rgb(var(--brand-primary)/0.15)]">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--brand-primary))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v13M5 9l7 7 7-7" /><path d="M3 20h18" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[rgb(var(--text-primary))]">Install MitraX</p>
              <p className="text-xs text-[rgb(var(--text-secondary))]">Add to home screen for the best experience</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={install} className="ui-button-primary !min-h-9 !rounded-full !px-4 !text-xs">Install</button>
              <button onClick={() => setShow(false)} className="ui-button-secondary !min-h-9 !rounded-full !px-3 !text-xs">✕</button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PWAInstallPrompt;
