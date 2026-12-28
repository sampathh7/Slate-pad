import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export default function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      id="offlineIndicatorBanner"
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[120] flex items-center gap-2 px-4 py-2 rounded-xl bg-[#182821] border border-[#E8C468]/40 text-[#F5F1E6] text-xs font-medium shadow-xl"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#E8C468] shrink-0" />
      <span>Offline mode &mdash; your cached chalkboard stays usable. Online tutoring needs internet.</span>
    </div>
  );
}
