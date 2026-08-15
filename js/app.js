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
function getGreeting(hour) {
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
function formatTime(date) {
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
function formatDate(date) {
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
const NotificationModule = {};

// ------------------------------------------------------------
// TimerModule — Pomodoro countdown timer
// ------------------------------------------------------------
const TimerModule = {};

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
