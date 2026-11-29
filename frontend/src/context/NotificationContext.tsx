import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { notificationService, AppNotification } from '../services/notificationService';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  toast: AppNotification | null;
  dismissToast: () => void;
  markAllAsRead: () => void;
  clearAll: () => void;
  requestPermission: () => Promise<boolean>;
  sendTestNotification: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<AppNotification[]>(() => notificationService.getHistory());
  const [toast, setToast] = useState<AppNotification | null>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    // Request permission automatically on launch
    notificationService.requestPermissions();

    // Subscribe to new notifications
    const unsubscribe = notificationService.subscribe((newNotif) => {
      setNotifications((prev) => [newNotif, ...prev.slice(0, 49)]);
      setToast(newNotif);

      // Auto dismiss toast after 5 seconds
      setTimeout(() => {
        setToast((current) => (current?.id === newNotif.id ? null : current));
      }, 5000);
    });

    return () => unsubscribe();
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => {
      const updated = prev.map((n) => ({ ...n, read: true }));
      localStorage.setItem('surya_notification_history', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const clearAll = useCallback(() => {
    notificationService.clearHistory();
    setNotifications([]);
  }, []);

  const requestPermission = useCallback(async () => {
    return await notificationService.requestPermissions();
  }, []);

  const sendTestNotification = useCallback(() => {
    notificationService.notify({
      title: '⚡ SURYA Grid Dispatch Update',
      body: 'BESS Unit-1 optimal discharge scheduled at 118 kW for peak shaving at VIT Bhopal campus.',
      level: 'success',
    });
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        toast,
        dismissToast,
        markAllAsRead,
        clearAll,
        requestPermission,
        sendTestNotification,
      }}
    >
      {children}
      {/* Toast Notification Banner */}
      {toast && (
        <div className="fixed top-4 left-4 right-4 z-50 flex justify-center pointer-events-none animate-in fade-in slide-in-from-top-4 duration-300">
          <div
            className={`pointer-events-auto max-w-md w-full p-4 rounded-2xl shadow-2xl border backdrop-blur-md transition-all flex items-start gap-3.5 ${
              toast.level === 'critical'
                ? 'bg-rose-50/95 border-rose-200 text-rose-900 shadow-rose-500/20'
                : toast.level === 'warning'
                ? 'bg-amber-50/95 border-amber-200 text-amber-900 shadow-amber-500/20'
                : toast.level === 'success'
                ? 'bg-emerald-50/95 border-emerald-200 text-emerald-900 shadow-emerald-500/20'
                : 'bg-white/95 border-slate-200 text-slate-800 shadow-sky-500/10'
            }`}
          >
            <div className="mt-0.5 flex-shrink-0">
              {toast.level === 'critical' && <AlertCircle className="w-5 h-5 text-rose-600" />}
              {toast.level === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-600" />}
              {toast.level === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
              {toast.level === 'info' && <Info className="w-5 h-5 text-sky-600" />}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-semibold tracking-tight">{toast.title}</h4>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed line-clamp-2">{toast.body}</p>
            </div>
            <button
              onClick={dismissToast}
              className="text-slate-400 hover:text-slate-600 p-1 -mr-1 rounded-lg transition-colors"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
