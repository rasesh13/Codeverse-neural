import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  level: 'info' | 'warning' | 'critical' | 'success';
  timestamp: string;
  read: boolean;
  actionUrl?: string;
}

class NotificationService {
  private isNative: boolean = false;
  private permissionsGranted: boolean = false;
  private sentNotificationIds: Set<string> = new Set();
  private listeners: ((notification: AppNotification) => void)[] = [];
  private audioCtx: AudioContext | null = null;

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    this.initNativeChannels();
  }

  private async initNativeChannels() {
    if (!this.isNative) return;

    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display === 'granted') {
        this.permissionsGranted = true;
      }

      await LocalNotifications.createChannel({
        id: 'surya_critical_alerts',
        name: 'SURYA Critical Alerts',
        description: 'Instant notifications for BESS safety, grid frequency anomalies, and microgrid emergencies',
        importance: 5,
        visibility: 1,
        vibration: true,
        lights: true,
        lightColor: '#ef4444',
      });

      await LocalNotifications.createChannel({
        id: 'surya_dispatch_updates',
        name: 'SURYA Dispatch & Generation',
        description: 'Real-time updates on automated battery dispatch and renewable generation peaks',
        importance: 3,
        visibility: 1,
        vibration: false,
      });
    } catch (e) {
      console.warn('Native notification channel init error:', e);
    }
  }

  public async requestPermissions(): Promise<boolean> {
    if (this.isNative) {
      try {
        const result = await LocalNotifications.requestPermissions();
        this.permissionsGranted = result.display === 'granted';
        return this.permissionsGranted;
      } catch (e) {
        console.warn('Failed to request native notification permissions:', e);
        return false;
      }
    } else if ('Notification' in window) {
      try {
        const result = await Notification.requestPermission();
        return result === 'granted';
      } catch {
        return false;
      }
    }
    return false;
  }

  public playAudioBeep(level: AppNotification['level']) {
    try {
      if (!this.audioCtx) {
        const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtxClass) {
          this.audioCtx = new AudioCtxClass();
        }
      }
      if (!this.audioCtx) return;

      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }

      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      const now = this.audioCtx.currentTime;
      if (level === 'critical') {
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.setValueAtTime(440, now + 0.1);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
      } else if (level === 'warning') {
        osc.frequency.setValueAtTime(660, now);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
      } else {
        osc.frequency.setValueAtTime(520, now);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      }
    } catch {
      // Audio autoplay policy or silent mode
    }
  }

  public async notify(params: {
    id?: string;
    title: string;
    body: string;
    level?: AppNotification['level'];
    actionUrl?: string;
  }) {
    const id = params.id || `notif_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const level = params.level || 'info';

    // Prevent immediate duplicate alerts
    if (this.sentNotificationIds.has(id)) {
      return;
    }
    this.sentNotificationIds.add(id);

    const notification: AppNotification = {
      id,
      title: params.title,
      body: params.body,
      level,
      timestamp: new Date().toISOString(),
      read: false,
      actionUrl: params.actionUrl,
    };

    // Store in localStorage notification history
    try {
      const historyStr = localStorage.getItem('surya_notification_history');
      const history: AppNotification[] = historyStr ? JSON.parse(historyStr) : [];
      history.unshift(notification);
      // Keep maximum 50 notifications
      if (history.length > 50) history.pop();
      localStorage.setItem('surya_notification_history', JSON.stringify(history));
    } catch {
      // Local storage unavailable
    }

    // Play subtle audio indicator
    this.playAudioBeep(level);

    // Vibration on mobile
    if (navigator.vibrate) {
      if (level === 'critical') {
        navigator.vibrate([200, 100, 200, 100, 300]);
      } else if (level === 'warning') {
        navigator.vibrate([150, 80, 150]);
      } else {
        navigator.vibrate(80);
      }
    }

    // Trigger in-app listeners
    this.listeners.forEach((fn) => fn(notification));

    // Native Capacitor Push / Local Notification
    if (this.isNative) {
      try {
        const channelId = level === 'critical' ? 'surya_critical_alerts' : 'surya_dispatch_updates';
        const numericId = Math.abs(this.hashString(id)) % 2147483647;

        await LocalNotifications.schedule({
          notifications: [
            {
              id: numericId,
              title: params.title,
              body: params.body,
              channelId,
              smallIcon: 'ic_stat_surya',
              schedule: { at: new Date(Date.now() + 100) },
              extra: { actionUrl: params.actionUrl, level },
            },
          ],
        });
      } catch (err) {
        console.warn('Failed to schedule native local notification:', err);
      }
    } else if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(params.title, {
          body: params.body,
          icon: '/favicon.ico',
        });
      } catch {
        // Fallback for browsers with restricted service worker notifications
      }
    }
  }

  public getHistory(): AppNotification[] {
    try {
      const historyStr = localStorage.getItem('surya_notification_history');
      return historyStr ? JSON.parse(historyStr) : [];
    } catch {
      return [];
    }
  }

  public clearHistory(): void {
    try {
      localStorage.removeItem('surya_notification_history');
    } catch {
      // Ignore
    }
  }

  public subscribe(fn: (notification: AppNotification) => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return hash;
  }
}

export const notificationService = new NotificationService();
