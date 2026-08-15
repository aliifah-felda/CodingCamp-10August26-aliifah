/* ============================================================
   To-Do List Life Dashboard — app.js
   All application modules live in this single file.
   ============================================================ */

// ------------------------------------------------------------
// StorageModule — centralized, safe Local Storage access
// ------------------------------------------------------------
const StorageModule = {
  isAvailable: false,

  /**
   * Tests localStorage availability by writing and removing a sentinel key.
   * Sets StorageModule.isAvailable accordingly.
   * Warns the user via UIModule if storage is unavailable.
   */
  init() {
    try {
      localStorage.setItem('__test__', '1');
      localStorage.removeItem('__test__');
      this.isAvailable = true;
    } catch (e) {
      this.isAvailable = false;
      UIModule.showMessage(
        'Local Storage is unavailable. Data will not be persisted.',
        'warning'
      );
    }
  },

  /**
   * Retrieves and JSON-parses the value stored under the given key.
   * Returns null on any error (missing key, parse failure, storage error).
   * @param {string} key
   * @returns {*} Parsed value or null
   */
  get(key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  },

  /**
   * JSON-stringifies the value and stores it under the given key.
   * Rethrows any errors so callers can implement optimistic-update/revert.
   * @param {string} key
   * @param {*} value
   */
  set(key, value) {
    try {
      const serialized = JSON.stringify(value);
      localStorage.setItem(key, serialized);
    } catch (e) {
      throw e;
    }
  },

  /**
   * Removes the item stored under the given key.
   * Silently swallows any errors.
   * @param {string} key
   */
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      // silently swallow
    }
  },
};

// ------------------------------------------------------------
// UIModule — shared UI utilities (banners, validation messages)
// ------------------------------------------------------------
const UIModule = {
  /**
   * Creates and prepends a dismissible alert banner to document.body.
   * Auto-dismisses after 6 seconds for 'warning' and 'info' levels.
   * 'error' banners persist until manually dismissed.
   * @param {string} text    Message text to display
   * @param {'error'|'warning'|'info'} level  Severity level
   */
  showMessage(text, level) {
    const banner = document.createElement('div');
    banner.className = `message-banner message-banner--${level}`;
    banner.setAttribute('role', 'alert');
    banner.setAttribute('aria-live', 'polite');
    banner.textContent = text;

    const dismissBtn = document.createElement('button');
    dismissBtn.setAttribute('aria-label', 'Dismiss');
    dismissBtn.textContent = '×';
    dismissBtn.addEventListener('click', () => {
      banner.remove();
    });

    banner.appendChild(dismissBtn);
    document.body.prepend(banner);

    if (level === 'warning' || level === 'info') {
      setTimeout(() => {
        banner.remove();
      }, 6000);
    }
  },

  /**
   * Convenience wrapper: shows a warning-level banner.
   * @param {string} text
   */
  showWarning(text) {
    this.showMessage(text, 'warning');
  },

  /**
   * Convenience wrapper: shows an error-level banner.
   * @param {string} text
   */
  showError(text) {
    this.showMessage(text, 'error');
  },
};

// ------------------------------------------------------------
// GreetingModule — real-time clock, date, and greeting
// ------------------------------------------------------------

/**
 * Maps a local hour (0–23) to a time-of-day greeting string.
 * Pure function — no side effects.
 * @param {number} hour  Integer in range 0–23
 * @returns {'Good Morning'|'Good Afternoon'|'Good Evening'|'Good Night'}
 */
export function getGreeting(hour) {
  if (hour >= 5 && hour <= 11) return 'Good Morning';
  if (hour >= 12 && hour <= 17) return 'Good Afternoon';
  if (hour >= 18 && hour <= 21) return 'Good Evening';
  return 'Good Night'; // 22–23 and 0–4
}

/**
 * Formats the time portion of a Date as "HH:MM" (zero-padded).
 * Pure function — no side effects.
 * @param {Date} date
 * @returns {string}  e.g. "09:05"
 */
export function formatTime(date) {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Formats the date portion of a Date as "Weekday, DD Month YYYY"
 * using toLocaleDateString with explicit options to avoid locale ambiguity.
 * Pure function — no side effects.
 * @param {Date} date
 * @returns {string}  e.g. "Monday, 10 August 2026"
 */
export function formatDate(date) {
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

const GreetingModule = {
  /** @type {number|null} setInterval handle; null means stopped */
  _intervalId: null,

  /**
   * Reads the current Date, updates #greeting-panel with the greeting,
   * time, and date. Wraps the entire body in try/catch — on any error,
   * falls back to displaying "Time unavailable" in #greeting-panel.
   */
  render() {
    try {
      const now = new Date();
      const greeting = getGreeting(now.getHours());
      const time = formatTime(now);
      const date = formatDate(now);

      const panel = document.getElementById('greeting-panel');
      if (!panel) throw new Error('Greeting panel not found');

      const greetingEl = document.getElementById('greeting-text');
      const timeEl = document.getElementById('time-display');
      const dateEl = document.getElementById('date-display');

      if (greetingEl) greetingEl.textContent = greeting;
      if (timeEl) timeEl.textContent = time;
      if (dateEl) dateEl.textContent = date;
    } catch (e) {
      const panel = document.getElementById('greeting-panel');
      if (panel) panel.textContent = 'Time unavailable';
    }
  },

  /**
   * Renders immediately, then starts a 60-second interval to keep the
   * display up to date. Stores the interval handle for stop().
   */
  init() {
    this.render();
    this._intervalId = setInterval(() => this.render(), 60_000);
  },

  /**
   * Clears the refresh interval. Useful for testing and cleanup.
   */
  stop() {
    if (this._intervalId !== null) {
      clearInterval(this._intervalId);
      this._intervalId = null;
    }
  },
};

// ------------------------------------------------------------
// NotificationModule — Notification API with alert banner fallback
// ------------------------------------------------------------
const NotificationModule = {
  /** @type {HTMLElement|null} Reference to the currently displayed banner element */
  _bannerEl: null,

  /**
   * Flag set to true when window.Notification is not supported.
   * When true, only the in-page banner fallback is used.
   * @type {boolean}
   */
  _fallbackOnly: false,

  /**
   * Requests browser notification permission if the Notification API is
   * available and permission has not yet been granted or denied.
   * Sets _fallbackOnly to true when the API is not supported.
   */
  init() {
    if (typeof window.Notification === 'undefined') {
      this._fallbackOnly = true;
      return;
    }
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }
  },

  /**
   * Always shows the in-page alert banner.
   * Additionally sends a browser Notification when permission is 'granted'.
   * @param {string} message
   */
  notify(message) {
    this.showBanner(message);

    if (!this._fallbackOnly && typeof window.Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(message);
    }
  },

  /**
   * Creates a dismissible <div role="alert"> banner with the given message
   * and a dismiss button, then prepends it to #message-container.
   * Stores a reference to the element so dismissBanner() can remove it.
   * @param {string} msg
   */
  showBanner(msg) {
    const banner = document.createElement('div');
    banner.setAttribute('role', 'alert');
    banner.setAttribute('aria-live', 'assertive');
    banner.className = 'notification-banner';
    banner.textContent = msg;

    const dismissBtn = document.createElement('button');
    dismissBtn.setAttribute('aria-label', 'Dismiss notification');
    dismissBtn.textContent = '×';
    dismissBtn.addEventListener('click', () => this.dismissBanner());

    banner.appendChild(dismissBtn);

    const container = document.getElementById('message-container');
    if (container) {
      container.prepend(banner);
    } else {
      document.body.prepend(banner);
    }

    this._bannerEl = banner;
  },

  /**
   * Removes the current banner element from the DOM, if one exists.
   */
  dismissBanner() {
    if (this._bannerEl) {
      this._bannerEl.remove();
      this._bannerEl = null;
    }
  },
};

// ------------------------------------------------------------
// TimerModule — Pomodoro countdown timer
// ------------------------------------------------------------

/**
 * Validates a timer duration value.
 * Returns true only if value is an integer in the closed range [1, 120].
 * Pure function — no side effects.
 * @param {*} value
 * @returns {boolean}
 */
export function isValidTimerDuration(value) {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 120
  );
}

/**
 * Formats a seconds count as a MM:SS display string.
 * MM is zero-padded to 2 digits; SS is zero-padded to 2 digits.
 * Pure function — no side effects.
 * @param {number} seconds  Non-negative integer number of seconds
 * @returns {string}  e.g. "25:00", "01:35"
 */
export function formatTimerDisplay(seconds) {
  const mm = Math.floor(seconds / 60).toString().padStart(2, '0');
  const ss = (seconds % 60).toString().padStart(2, '0');
  return `${mm}:${ss}`;
}

const TimerModule = {
  /** @type {number|null} setInterval handle; null means stopped */
  intervalId: null,

  /** @type {number} Current countdown value in seconds */
  remainingSeconds: 1500,

  /** @type {number} User-configured duration in minutes (1–120) */
  configuredMinutes: 25,

  /**
   * Updates the #timer-display element with the current formatted time.
   */
  renderDisplay() {
    const display = document.getElementById('timer-display');
    if (display) {
      display.textContent = formatTimerDisplay(this.remainingSeconds);
    }
  },

  /**
   * Reads saved duration from storage, validates it, falls back to 25.
   * Sets remainingSeconds and configuredMinutes, renders display,
   * and attaches Start/Stop/Reset/Set listeners.
   */
  init() {
    const saved = StorageModule.get('dashboard_timer_duration');
    if (isValidTimerDuration(saved)) {
      this.configuredMinutes = saved;
    } else {
      this.configuredMinutes = 25;
    }
    this.remainingSeconds = this.configuredMinutes * 60;
    this.renderDisplay();

    // Attach button listeners
    const startBtn = document.getElementById('timer-start-btn');
    const stopBtn = document.getElementById('timer-stop-btn');
    const resetBtn = document.getElementById('timer-reset-btn');
    const setBtn = document.getElementById('timer-duration-set-btn');

    if (startBtn) startBtn.addEventListener('click', () => TimerModule.start());
    if (stopBtn) stopBtn.addEventListener('click', () => TimerModule.stop());
    if (resetBtn) resetBtn.addEventListener('click', () => TimerModule.reset());
    if (setBtn) {
      setBtn.addEventListener('click', () => {
        const input = document.getElementById('timer-duration-input');
        if (input) {
          TimerModule.setDuration(Number(input.value));
        }
      });
    }
  },

  /**
   * Begins the countdown. Idempotent — does nothing if already running.
   */
  start() {
    if (this.intervalId !== null) return; // already running
    this.intervalId = setInterval(() => TimerModule.tick(), 1000);
  },

  /**
   * Pauses the countdown by clearing the interval. Sets intervalId to null.
   */
  stop() {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  },

  /**
   * Stops the countdown and restores the display to the configured duration.
   */
  reset() {
    this.stop();
    this.remainingSeconds = this.configuredMinutes * 60;
    this.renderDisplay();
  },

  /**
   * Decrements remainingSeconds by 1, updates the display.
   * When remainingSeconds reaches 0, stops the timer and fires a notification.
   */
  tick() {
    this.remainingSeconds -= 1;
    this.renderDisplay();
    if (this.remainingSeconds === 0) {
      this.stop();
      NotificationModule.notify('Pomodoro complete!');
    }
  },

  /**
   * Validates the provided minutes value (integer, 1–120).
   * On failure: shows an inline validation message and returns without change.
   * On success: stops the timer, updates configuredMinutes, resets, persists.
   * @param {number} mins
   */
  setDuration(mins) {
    const msgEl = document.getElementById('timer-duration-msg');

    if (!isValidTimerDuration(mins)) {
      if (msgEl) {
        if (typeof mins !== 'number' || !Number.isInteger(mins)) {
          msgEl.textContent = 'Please enter a whole number of minutes (1–120).';
        } else {
          msgEl.textContent = 'Duration must be between 1 and 120 minutes.';
        }
      }
      return;
    }

    // Clear any previous validation message
    if (msgEl) msgEl.textContent = '';

    this.stop();
    this.configuredMinutes = mins;
    this.reset();

    try {
      StorageModule.set('dashboard_timer_duration', mins);
    } catch (e) {
      UIModule.showError('Could not save timer duration. Change applies for this session only.');
    }
  },
};

// ------------------------------------------------------------
// TaskModule — task CRUD, inline edit, sort
// ------------------------------------------------------------
const TaskModule = {};

// ------------------------------------------------------------
// LinksModule — quick-links add/delete/open
// ------------------------------------------------------------
const LinksModule = {};

// ------------------------------------------------------------
// ThemeModule — light/dark theme toggle and persistence
// ------------------------------------------------------------

/**
 * Tracks the currently active theme so toggle() knows what to flip.
 * @type {'light'|'dark'}
 */
let currentTheme = 'light';

const ThemeModule = {
  /**
   * Pure validation function. Returns true only for 'light' or 'dark'.
   * @param {*} value
   * @returns {boolean}
   */
  isValidTheme(value) {
    return value === 'light' || value === 'dark';
  },

  /**
   * Sets data-theme on <html>, updates the toggle button's visual indicator,
   * and tracks the active theme in the module-level currentTheme variable.
   * @param {'light'|'dark'} theme
   */
  apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    currentTheme = theme;

    // Update the visual indicator inside #theme-toggle
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      const icon = btn.querySelector('.theme-icon');
      if (theme === 'dark') {
        btn.setAttribute('aria-label', 'Switch to light theme');
        if (icon) icon.textContent = '☀️';
      } else {
        btn.setAttribute('aria-label', 'Switch to dark theme');
        if (icon) icon.textContent = '🌙';
      }
    }
  },

  /**
   * Reads the saved theme from storage, falls back to OS preference,
   * then falls back to 'light'. Applies the resolved theme and attaches
   * the click listener to #theme-toggle.
   */
  init() {
    // Priority 1: saved preference in Local Storage
    const saved = StorageModule.get('dashboard_theme');
    let theme;

    if (this.isValidTheme(saved)) {
      theme = saved;
    } else if (
      // Priority 2: OS preference via prefers-color-scheme
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      theme = 'dark';
    } else {
      // Priority 3: default to light
      theme = 'light';
    }

    this.apply(theme);

    // Attach click listener to the toggle button
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.addEventListener('click', () => ThemeModule.toggle());
    }
  },

  /**
   * Flips the current theme, applies it, and attempts to persist it.
   * If storage write fails, the theme is still applied for the session
   * and no error message is shown (Requirement 8.6).
   */
  toggle() {
    const next = currentTheme === 'light' ? 'dark' : 'light';
    this.apply(next);
    try {
      StorageModule.set('dashboard_theme', next);
    } catch (e) {
      // Silently swallow — theme is applied for the session only (Req 8.6)
    }
  },
};

// ------------------------------------------------------------
// AppInit — bootstrap: initializes all modules in dependency order
// ------------------------------------------------------------
const AppInit = {};

// ------------------------------------------------------------
// Entry point
// ------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => AppInit.init());
