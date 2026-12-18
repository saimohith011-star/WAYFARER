const DEFAULT_DURATION_MS = 2500;
const EXIT_ANIMATION_MS = 180;
const DEDUPE_WINDOW_MS = 1200;
const MAX_QUEUE_SIZE = 3;

const PRIORITY = {
  error: 4,
  warning: 3,
  info: 2,
  success: 1,
};

const VALID_TYPES = new Set(['success', 'error', 'warning', 'info']);

/**
 * Redact potential API keys, bearer tokens, or payment secrets before rendering.
 */
function sanitizeToastMessage(rawMessage) {
  if (rawMessage === null || rawMessage === undefined) return '';
  let msg = typeof rawMessage === 'string' ? rawMessage : rawMessage?.message || String(rawMessage);
  msg = msg
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/\bAIza[0-9A-Za-z\-_]{20,}\b/g, '[REDACTED_KEY]')
    .replace(/\b(?:pk|sk)\.[A-Za-z0-9\-_.]{16,}\b/g, '[REDACTED_TOKEN]')
    .replace(/\b(?:sk|pk|rk)_(?:live|test)_[0-9A-Za-z]{8,}\b/gi, '[REDACTED_KEY]')
    .replace(/\brzp_(?:live|test)_[0-9A-Za-z]{6,}\b/gi, '[REDACTED_KEY]')
    .trim();

  if (!msg) return '';
  return msg.length > 260 ? `${msg.slice(0, 257)}...` : msg;
}

class ToastStore {
  constructor() {
    this.current = null; // { id, type, message, duration, priority, isExiting, createdAt }
    this.queue = [];
    this.listeners = new Set();
    this.recentHistory = new Map(); // `${type}:${message}` -> timestamp
    this.exitStartTimer = null;
    this.removeTimer = null;
    this.idCounter = 0;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot() {
    return this.current ? { ...this.current } : null;
  }

  notifyListeners() {
    const snapshot = this.getSnapshot();
    this.listeners.forEach((listener) => {
      try {
        listener(snapshot);
      } catch (err) {
        console.error('Toast listener error:', err);
      }
    });
  }

  clearTimers() {
    if (this.exitStartTimer) {
      clearTimeout(this.exitStartTimer);
      this.exitStartTimer = null;
    }
    if (this.removeTimer) {
      clearTimeout(this.removeTimer);
      this.removeTimer = null;
    }
  }

  scheduleAutoDismiss(toastItem) {
    this.clearTimers();
    const duration = Math.max(400, Number(toastItem.duration) || DEFAULT_DURATION_MS);
    const exitLead = Math.min(EXIT_ANIMATION_MS, Math.floor(duration / 3));
    const exitDelay = Math.max(0, duration - exitLead);

    this.exitStartTimer = setTimeout(() => {
      if (!this.current || this.current.id !== toastItem.id) return;
      this.current = { ...this.current, isExiting: true };
      this.notifyListeners();
    }, exitDelay);

    this.removeTimer = setTimeout(() => {
      if (!this.current || this.current.id !== toastItem.id) return;
      this.advanceQueue();
    }, duration);
  }

  advanceQueue() {
    this.clearTimers();
    if (this.queue.length > 0) {
      const next = this.queue.shift();
      this.current = { ...next, isExiting: false };
      this.notifyListeners();
      this.scheduleAutoDismiss(this.current);
    } else {
      this.current = null;
      this.notifyListeners();
    }
  }

  pruneHistory(now) {
    for (const [key, ts] of this.recentHistory.entries()) {
      if (now - ts > DEDUPE_WINDOW_MS) {
        this.recentHistory.delete(key);
      }
    }
  }

  show(message, type = 'info', options = {}) {
    const normalizedType = VALID_TYPES.has(type) ? type : 'info';
    const cleanMessage = sanitizeToastMessage(message);
    if (!cleanMessage) return null;

    const now = Date.now();
    this.pruneHistory(now);

    const dedupeKey = `${normalizedType}:${cleanMessage.toLowerCase()}`;
    const isCurrentlyVisible =
      this.current &&
      !this.current.isExiting &&
      this.current.type === normalizedType &&
      this.current.message.toLowerCase() === cleanMessage.toLowerCase();

    const isAlreadyQueued = this.queue.some(
      (item) =>
        item.type === normalizedType &&
        item.message.toLowerCase() === cleanMessage.toLowerCase()
    );

    const lastShownAt = this.recentHistory.get(dedupeKey);
    const isWithinDedupeWindow =
      typeof lastShownAt === 'number' && now - lastShownAt < DEDUPE_WINDOW_MS;

    if (isCurrentlyVisible || isAlreadyQueued || isWithinDedupeWindow) {
      return this.current?.id || null;
    }

    this.recentHistory.set(dedupeKey, now);

    const item = {
      id: ++this.idCounter,
      type: normalizedType,
      message: cleanMessage,
      duration: options.duration ?? DEFAULT_DURATION_MS,
      priority: PRIORITY[normalizedType] ?? PRIORITY.info,
      isExiting: false,
      createdAt: now,
    };

    if (!this.current || this.current.isExiting) {
      this.current = item;
      this.notifyListeners();
      this.scheduleAutoDismiss(item);
      return item.id;
    }

    // Priority rules:
    // - Higher-priority notifications (e.g. error over success) preempt immediately and discard stale queued success messages.
    // - Same-priority notifications replace current immediately so rapid actions reflect the latest feedback cleanly.
    // - Lower-priority notifications never silently overwrite an active higher-priority toast (e.g. error stays visible).
    if (item.priority > this.current.priority) {
      this.queue = this.queue.filter((q) => q.priority >= item.priority);
      this.current = item;
      this.notifyListeners();
      this.scheduleAutoDismiss(item);
      return item.id;
    }

    if (item.priority === this.current.priority) {
      this.current = item;
      this.notifyListeners();
      this.scheduleAutoDismiss(item);
      return item.id;
    }

    // Active toast has strictly higher priority (e.g. error is visible, success arrives).
    if (this.queue.length < MAX_QUEUE_SIZE) {
      this.queue.push(item);
      this.queue.sort((a, b) => b.priority - a.priority || a.createdAt - b.createdAt);
    }
    return item.id;
  }

  dismiss(id) {
    if (id !== undefined && id !== null && (!this.current || this.current.id !== id)) {
      this.queue = this.queue.filter((item) => item.id !== id);
      return;
    }
    if (!this.current) return;
    this.advanceQueue();
  }

  clear() {
    this.clearTimers();
    this.queue = [];
    this.current = null;
    this.notifyListeners();
  }
}

const store = new ToastStore();

export const TOAST_CONFIG = {
  duration: DEFAULT_DURATION_MS,
  dedupeWindowMs: DEDUPE_WINDOW_MS,
  maxQueueSize: MAX_QUEUE_SIZE,
};

export const toast = {
  success: (message, options) => store.show(message, 'success', options),
  error: (message, options) => store.show(message, 'error', options),
  warning: (message, options) => store.show(message, 'warning', options),
  info: (message, options) => store.show(message, 'info', options),
  show: (message, type = 'info', options) => store.show(message, type, options),
  dismiss: (id) => store.dismiss(id),
  clear: () => store.clear(),
  subscribe: (listener) => store.subscribe(listener),
  getSnapshot: () => store.getSnapshot(),
};

export default toast;
