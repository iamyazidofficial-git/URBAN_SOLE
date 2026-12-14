import { useSyncExternalStore } from "react";
import { toast } from "react-toastify";
import "./MinimalToast.css";

const DEFAULT_DURATION_MS = 3500;
const EXIT_DURATION_MS = 160;
const DEDUP_WINDOW_MS = 1200;
const SESSION_CASCADE_WINDOW_MS = 800;
const MAX_VISIBLE_TOASTS = 3;

let toasts = [];
let toastSeq = 0;
let lastSessionToastAt = 0;

const listeners = new Set();
const dismissTimers = new Map();
const exitTimers = new Map();
const recentToasts = new Map();

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return toasts;
}

function clearTimersFor(id) {
  const dTimer = dismissTimers.get(id);
  if (dTimer) {
    clearTimeout(dTimer);
    dismissTimers.delete(id);
  }
  const eTimer = exitTimers.get(id);
  if (eTimer) {
    clearTimeout(eTimer);
    exitTimers.delete(id);
  }
}

function removeToastImmediate(id) {
  clearTimersFor(id);
  const next = toasts.filter((t) => t.id !== id);
  if (next.length !== toasts.length) {
    toasts = next;
    notify();
  }
}

function startToastExit(id) {
  const dTimer = dismissTimers.get(id);
  if (dTimer) {
    clearTimeout(dTimer);
    dismissTimers.delete(id);
  }

  const target = toasts.find((t) => t.id === id);
  if (!target) return;

  if (!target.exiting) {
    toasts = toasts.map((t) => (t.id === id ? { ...t, exiting: true } : t));
    notify();
  }

  if (!exitTimers.has(id)) {
    const eTimer = setTimeout(() => {
      removeToastImmediate(id);
    }, EXIT_DURATION_MS);
    exitTimers.set(id, eTimer);
  }
}

function scheduleDismiss(id, duration) {
  clearTimersFor(id);
  const ms = typeof duration === "number" && duration > 0 ? duration : DEFAULT_DURATION_MS;
  const timer = setTimeout(() => {
    startToastExit(id);
  }, ms);
  dismissTimers.set(id, timer);
}

function normalizeText(content) {
  if (typeof content === "string" || typeof content === "number") {
    return String(content).trim();
  }
  return "";
}

function resolveDuration(options) {
  if (typeof options?.autoClose === "number" && options.autoClose > 0) {
    return options.autoClose;
  }
  return DEFAULT_DURATION_MS;
}

function enqueueToast(rawVariant, content, options = {}) {
  // Map all non-success variants (error, warn, warning, info, default) to "error"
  const variant = rawVariant === "success" ? "success" : "error";
  const text = normalizeText(content);
  const lowerText = text.toLowerCase();
  const now = Date.now();
  const duration = resolveDuration(options);

  if (!text && !content) {
    return null;
  }

  const isSessionMessage =
    options?.toastId === "session-expired" ||
    lowerText.includes("session expired") ||
    lowerText.includes("invalid or expired token") ||
    lowerText.includes("jwt expired") ||
    lowerText.includes("account has been blocked");

  // Prevent duplicate session-expired toasts
  if (
    isSessionMessage &&
    (toasts.some((t) => t.id === "session-expired" && !t.exiting) ||
      now - lastSessionToastAt < DEDUP_WINDOW_MS)
  ) {
    return "session-expired";
  }

  // Suppress secondary cascading errors immediately after a session-expired failure
  if (!isSessionMessage && variant === "error" && now - lastSessionToastAt < SESSION_CASCADE_WINDOW_MS) {
    return "session-expired";
  }

  if (isSessionMessage) {
    lastSessionToastAt = now;
  }

  const dedupKey = options?.toastId
    ? `id::${options.toastId}`
    : isSessionMessage
      ? "session-expired"
      : `${variant}::${lowerText}`;

  // Clean stale deduplication records
  for (const [k, entry] of recentToasts.entries()) {
    if (now - entry.timestamp > 10000) {
      recentToasts.delete(k);
    }
  }

  const activeMatch = toasts.find(
    (t) =>
      !t.exiting &&
      ((options?.toastId && t.id === options.toastId) || t.dedupKey === dedupKey)
  );

  // If the exact same toast is already on screen, refresh its timer instead of spawning a duplicate
  if (activeMatch) {
    recentToasts.set(dedupKey, { timestamp: now, id: activeMatch.id });
    scheduleDismiss(activeMatch.id, duration);
    return activeMatch.id;
  }

  const recent = recentToasts.get(dedupKey);
  if (recent && now - recent.timestamp < DEDUP_WINDOW_MS) {
    return recent.id;
  }

  const id =
    options?.toastId ||
    (isSessionMessage ? "session-expired" : `us-toast-${++toastSeq}`);

  recentToasts.set(dedupKey, { timestamp: now, id });

  let nextToasts = [...toasts, { id, variant, message: content, dedupKey, exiting: false }];
  if (nextToasts.length > MAX_VISIBLE_TOASTS) {
    const overflow = nextToasts.slice(0, nextToasts.length - MAX_VISIBLE_TOASTS);
    overflow.forEach((old) => clearTimersFor(old.id));
    nextToasts = nextToasts.slice(nextToasts.length - MAX_VISIBLE_TOASTS);
  }

  toasts = nextToasts;
  notify();
  scheduleDismiss(id, duration);

  return id;
}

function installToastManager() {
  if (toast.__usCustomManager) return;
  toast.__usCustomManager = true;

  toast.success = (content, options) => enqueueToast("success", content, options);
  toast.error = (content, options) => enqueueToast("error", content, options);
  toast.warn = (content, options) => enqueueToast("error", content, options);
  toast.warning = (content, options) => enqueueToast("error", content, options);
  toast.info = (content, options) => enqueueToast("error", content, options);
  toast.isActive = (id) => toasts.some((t) => t.id === id && !t.exiting);
  toast.dismiss = (id) => {
    if (id == null) {
      toasts.forEach((t) => clearTimersFor(t.id));
      toasts = [];
      notify();
      return;
    }
    removeToastImmediate(id);
  };
  toast.update = (id, options = {}) => {
    const target = toasts.find((t) => t.id === id);
    if (!target) return;
    const nextVariant = options.type === "success" ? "success" : target.variant;
    const nextMessage = options.render !== undefined ? options.render : target.message;
    toasts = toasts.map((t) =>
      t.id === id ? { ...t, variant: nextVariant, message: nextMessage, exiting: false } : t
    );
    notify();
    scheduleDismiss(id, resolveDuration(options));
  };
}

installToastManager();

function ToastVariantIcon({ variant }) {
  if (variant === "success") {
    return (
      <svg className="us-toast-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" stroke="#111111" strokeWidth="1.75" />
        <path
          d="M8.5 12.25L10.8 14.55L15.6 9.55"
          stroke="#111111"
          strokeWidth="1.85"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg className="us-toast-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" stroke="#111111" strokeWidth="1.75" />
      <path
        d="M9.25 9.25L14.75 14.75M14.75 9.25L9.25 14.75"
        stroke="#111111"
        strokeWidth="1.85"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function MinimalToastContainer() {
  const activeToasts = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  if (activeToasts.length === 0) {
    return null;
  }

  return (
    <div className="us-toast-region" aria-live="polite" aria-atomic="false">
      {activeToasts.map((item) => (
        <div
          key={item.id}
          role="alert"
          className={`us-toast-card ${item.exiting ? "exiting" : ""}`}
        >
          <div className="us-toast-icon-wrap">
            <ToastVariantIcon variant={item.variant} />
          </div>

          <div className="us-toast-content">
            <div className="us-toast-title">
              {item.variant === "success" ? "SUCCESS" : "ERROR"}
            </div>
            <div className="us-toast-message">{item.message}</div>
          </div>

          <button
            type="button"
            className="us-toast-close-btn"
            aria-label="Close notification"
            onClick={() => removeToastImmediate(item.id)}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M4 4L12 12M12 4L4 12"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}

