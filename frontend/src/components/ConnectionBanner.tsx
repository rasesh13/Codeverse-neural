import React from 'react';
import { useWebSocket } from '../context/WebSocketContext';
import { AlertTriangle, Clock, RefreshCw, WifiOff } from 'lucide-react';

export const ConnectionBanner: React.FC = () => {
  const { connectionStatus, isStale, stalenessSeconds, reconnect } = useWebSocket();

  if (connectionStatus === 'connected' && !isStale) {
    return null;
  }

  if (connectionStatus === 'connecting' || connectionStatus === 'reconnecting') {
    return (
      <div className="mx-auto mt-2 w-full max-w-[1600px] px-4 sm:px-6 lg:px-8">
        <div className="surya-neu-surface flex items-center justify-between border-l-4 border-l-amber-500 px-4 py-2.5 text-xs font-semibold text-[#78350f]">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#d97706]" strokeWidth={1.5} />
            <span>Connecting to real-time WebSocket telemetry stream...</span>
          </div>
        </div>
      </div>
    );
  }

  if (connectionStatus === 'disconnected' || connectionStatus === 'error') {
    return (
      <div className="mx-auto mt-2 w-full max-w-[1600px] px-4 sm:px-6 lg:px-8">
        <div className="surya-neu-surface flex flex-wrap items-center justify-between gap-2 border-l-4 border-l-rose-500 px-4 py-2.5 text-xs font-medium text-[#881337]">
          <div className="flex items-center gap-2">
            <WifiOff className="h-4 w-4 flex-shrink-0 text-[#e11d48]" strokeWidth={1.5} />
            <span>
              <strong>Live Stream Disconnected:</strong> Real-time updates paused. Fail-safe hold active.
            </span>
          </div>
          <button
            onClick={reconnect}
            className="surya-neu-pill-light flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-[#0f172a]"
          >
            <RefreshCw className="h-3 w-3" strokeWidth={1.5} />
            <span>Reconnect Now</span>
          </button>
        </div>
      </div>
    );
  }

  if (isStale) {
    return (
      <div className="mx-auto mt-2 w-full max-w-[1600px] px-4 sm:px-6 lg:px-8">
        <div className="surya-neu-surface flex flex-wrap items-center justify-between gap-2 border-l-4 border-l-amber-500 px-4 py-2.5 text-xs font-medium text-[#78350f]">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 flex-shrink-0 animate-pulse text-[#d97706]" strokeWidth={1.5} />
            <span>
              <strong>Telemetry Stale ({stalenessSeconds}s elapsed):</strong> No measurement packet
              received recently. Conservative reserve floors engaged.
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#b45309]">
            <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Adapter degraded</span>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
