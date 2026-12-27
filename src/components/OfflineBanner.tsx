import { WifiOff, PhoneCall } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print bg-[#252238] text-white px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
    >
      <div className="flex items-center gap-2 min-w-0">
        <WifiOff className="w-4 h-4 text-[#D4AF37] shrink-0" />
        <span className="truncate">
          You are offline. Changes will wait until internet returns.
        </span>
      </div>
      <a
        href="tel:112"
        className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#D32F2F] text-white font-semibold text-xs"
      >
        <PhoneCall className="w-3.5 h-3.5" />
        112
      </a>
    </div>
  );
}
