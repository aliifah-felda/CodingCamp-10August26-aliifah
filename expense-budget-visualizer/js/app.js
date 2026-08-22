/* =========================================================
   Expense & Budget Visualizer — Application Logic
   Modules implemented across tasks 3–10:
     StorageModule  (task 3.1)
     IDRFormatter   (task 4.1)
     State          (task 6.1)
     RenderModule   (task 7.1)
     EventHandlers  (tasks 8.1, 8.4, 8.6)
     initApp        (task 10.1)
   ========================================================= */

/* ---------------------------------------------------------
   StorageModule — all localStorage I/O (task 3.1)
   Keys:
     ebv_transactions  — JSON array of Transaction objects
     ebv_budget_limit  — numeric string or absent
     ebv_theme         — "light" | "dark"
     ebv_sort_order    — "amount-asc" | "amount-desc" |
                         "category-asc" | "category-desc"
   --------------------------------------------------------- */
const StorageModule = (() => {
  const KEYS = {
    transactions: 'ebv_transactions',
    budgetLimit:  'ebv_budget_limit',
    theme:        'ebv_theme',
    sortOrder:    'ebv_sort_order',
  };

  const VALID_THEMES     = new Set(['light', 'dark']);
  const VALID_SORT_ORDERS = new Set(['amount-asc', 'amount-desc', 'category-asc', 'category-desc']);
  const VALID_CATEGORIES  = new Set(['Food', 'Transport', 'Fun']);

  /** Safe defaults returned when data is missing or corrupt. */
  const defaults = () => ({
    transactions: [],
    budgetLimit:  null,
    theme:        'light',
    sortOrder:    'amount-asc',
  });

  /**
   * Validate a single transaction object.
   * Returns true only when all required fields have the correct shape.
   */
  function isValidTransaction(t) {
    return (
      t !== null &&
      typeof t === 'object' &&
      typeof t.id === 'string' && t.id.length > 0 &&
      typeof t.name === 'string' && t.name.length > 0 && t.name.length <= 100 &&
      typeof t.amount === 'number' && Number.isFinite(t.amount) &&
      t.amount >= 1 && t.amount <= 999_999_999 &&
      VALID_CATEGORIES.has(t.category) &&
      typeof t.createdAt === 'number' && Number.isFinite(t.createdAt)
    );
  }

  /**
   * load() — reads all four keys from localStorage, validates types,
   * falls back to safe defaults for any missing or corrupt value.
   * Never throws.
   *
   * @returns {{ transactions: Array, budgetLimit: number|null, theme: string, sortOrder: string }}
   */
  function load() {
    const state = defaults();

    // --- transactions ---
    try {
      const raw = localStorage.getItem(KEYS.transactions);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
          console.warn('[StorageModule] ebv_transactions: expected Array, got', typeof parsed, '— using default');
        } else {
          // Keep only entries that pass shape validation; warn about bad ones
          const valid = parsed.filter((t, i) => {
            if (isValidTransaction(t)) return true;
            console.warn('[StorageModule] ebv_transactions[' + i + ']: invalid shape, entry discarded', t);
            return false;
          });
          state.transactions = valid;
        }
      }
    } catch (err) {
      console.warn('[StorageModule] ebv_transactions: parse error —', err.message, '— using default');
    }

    // --- budgetLimit ---
    try {
      const raw = localStorage.getItem(KEYS.budgetLimit);
      if (raw !== null) {
        const num = Number(raw);
        if (!Number.isFinite(num) || num < 1 || num > 999_999_999) {
          console.warn('[StorageModule] ebv_budget_limit: unexpected value "' + raw + '" — using default');
        } else {
          state.budgetLimit = num;
        }
      }
    } catch (err) {
      console.warn('[StorageModule] ebv_budget_limit: read error —', err.message, '— using default');
    }

    // --- theme ---
    try {
      const raw = localStorage.getItem(KEYS.theme);
      if (raw !== null) {
        if (!VALID_THEMES.has(raw)) {
          console.warn('[StorageModule] ebv_theme: unexpected value "' + raw + '" — using default');
        } else {
          state.theme = raw;
        }
      }
    } catch (err) {
      console.warn('[StorageModule] ebv_theme: read error —', err.message, '— using default');
    }

    // --- sortOrder ---
    try {
      const raw = localStorage.getItem(KEYS.sortOrder);
      if (raw !== null) {
        if (!VALID_SORT_ORDERS.has(raw)) {
          console.warn('[StorageModule] ebv_sort_order: unexpected value "' + raw + '" — using default');
        } else {
          state.sortOrder = raw;
        }
      }
    } catch (err) {
      console.warn('[StorageModule] ebv_sort_order: read error —', err.message, '— using default');
    }

    return state;
  }

  /**
   * saveTransactions(transactions) — serialises and writes the transactions array.
   * @param {Array} transactions
   * @returns {boolean} true on success, false on failure
   */
  function saveTransactions(transactions) {
    try {
      localStorage.setItem(KEYS.transactions, JSON.stringify(transactions));
      return true;
    } catch (err) {
      console.warn('[StorageModule] saveTransactions failed —', err.message);
      return false;
    }
  }

  /**
   * saveBudgetLimit(limit) — writes numeric string, or removes key when null.
   * @param {number|null} limit
   * @returns {boolean} true on success, false on failure
   */
  function saveBudgetLimit(limit) {
    try {
      if (limit === null) {
        localStorage.removeItem(KEYS.budgetLimit);
      } else {
        localStorage.setItem(KEYS.budgetLimit, String(limit));
      }
      return true;
    } catch (err) {
      console.warn('[StorageModule] saveBudgetLimit failed —', err.message);
      return false;
    }
  }

  /**
   * saveTheme(theme) — writes "light" or "dark".
   * @param {"light"|"dark"} theme
   * @returns {boolean} true on success, false on failure
   */
  function saveTheme(theme) {
    try {
      localStorage.setItem(KEYS.theme, theme);
      return true;
    } catch (err) {
      console.warn('[StorageModule] saveTheme failed —', err.message);
      return false;
    }
  }

  /**
   * saveSortOrder(order) — writes one of the four valid sort-order strings.
   * @param {string} order
   * @returns {boolean} true on success, false on failure
   */
  function saveSortOrder(order) {
    try {
      localStorage.setItem(KEYS.sortOrder, order);
      return true;
    } catch (err) {
      console.warn('[StorageModule] saveSortOrder failed —', err.message);
      return false;
    }
  }

  return { load, saveTransactions, saveBudgetLimit, saveTheme, saveSortOrder };
})();

/* ---------------------------------------------------------
   IDRFormatter — Indonesian Rupiah formatting (task 4.1)
   --------------------------------------------------------- */
const IDRFormatter = (() => {
  /**
   * format(amount) — converts a numeric amount to an IDR string.
   * Uses Intl.NumberFormat with locale "id-ID" and style "decimal"
   * (no decimal places), then prepends "Rp ".
   * Falls back to manual period-separated grouping if Intl is unavailable.
   *
   * @param {number} amount
   * @returns {string}  e.g. 1500000 → "Rp 1.500.000"
   */
  function format(amount) {
    const n = Math.floor(Number(amount)) || 0;

    // Primary path: use Intl.NumberFormat
    if (typeof Intl !== 'undefined' && typeof Intl.NumberFormat === 'function') {
      try {
        return 'Rp ' + new Intl.NumberFormat('id-ID', {
          style: 'decimal',
          maximumFractionDigits: 0,
          minimumFractionDigits: 0,
        }).format(n);
      } catch (_) {
        // fall through to manual path
      }
    }

    // Fallback: manual period-separated thousands grouping
    const str = String(n);
    let result = '';
    let count = 0;
    for (let i = str.length - 1; i >= 0; i--) {
      if (count > 0 && count % 3 === 0) result = '.' + result;
      result = str[i] + result;
      count++;
    }
    return 'Rp ' + result;
  }

  return { format };
})();

/* ---------------------------------------------------------
   computeTotal(transactions) — sum of valid amounts (task 4.1)
   Excludes entries where amount is non-numeric or missing.
   Requirements: 2.3, 2.5
   --------------------------------------------------------- */
function computeTotal(transactions) {
  if (!Array.isArray(transactions)) return 0;
  return transactions.reduce((sum, t) => {
    const amt = t && t.amount;
    if (typeof amt === 'number' && Number.isFinite(amt)) {
      return sum + amt;
    }
    return sum;
  }, 0);
}

/* ---------------------------------------------------------
   buildCategoryTotals(transactions) — per-category sums (task 4.1)
   Returns { Food: number, Transport: number, Fun: number }.
   Categories with no matching transactions get 0.
   Requirements: 4.1, 4.2
   --------------------------------------------------------- */
function buildCategoryTotals(transactions) {
  const totals = { Food: 0, Transport: 0, Fun: 0 };
  if (!Array.isArray(transactions)) return totals;
  transactions.forEach(t => {
    if (
      t &&
      Object.prototype.hasOwnProperty.call(totals, t.category) &&
      typeof t.amount === 'number' && Number.isFinite(t.amount)
    ) {
      totals[t.category] += t.amount;
    }
  });
  return totals;
}

/* ---------------------------------------------------------
   sortTransactions(list, order) — immutable sort (task 4.1)
   Returns a NEW array; does not mutate the input.
   Tie-breaking is by createdAt ascending.
   Requirements: 5.2, 5.3
   --------------------------------------------------------- */
function sortTransactions(list, order) {
  if (!Array.isArray(list)) return [];

  const copy = list.slice(); // shallow clone — no mutation

  copy.sort((a, b) => {
    let primary = 0;

    switch (order) {
      case 'amount-asc':
        primary = a.amount - b.amount;
        break;
      case 'amount-desc':
        primary = b.amount - a.amount;
        break;
      case 'category-asc':
        primary = a.category.localeCompare(b.category);
        break;
      case 'category-desc':
        primary = b.category.localeCompare(a.category);
        break;
      default:
        // Unknown order: fall back to amount-asc
        primary = a.amount - b.amount;
    }

    // Tie-break: earlier createdAt first
    return primary !== 0 ? primary : a.createdAt - b.createdAt;
  });

  return copy;
}

/* ---------------------------------------------------------
   validateTransactionInput(name, amount, category)
   Returns { valid: boolean, errors: { name?, amount?, category? } }
   Requirements: 1.3, 1.4, 1.5
   --------------------------------------------------------- */
function validateTransactionInput(name, amount, category) {
  const errors = {};

  // --- name ---
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  if (trimmedName.length === 0) {
    errors.name = 'Item name is required.';
  } else if (trimmedName.length > 100) {
    errors.name = 'Item name must be 100 characters or fewer.';
  }

  // --- amount ---
  // Accept string or number; must be a finite integer in [1, 999_999_999]
  const numAmount = Number(amount);
  if (amount === '' || amount === null || amount === undefined) {
    errors.amount = 'Amount is required.';
  } else if (
    !Number.isFinite(numAmount) ||
    !Number.isInteger(numAmount) ||
    numAmount < 1 ||
    numAmount > 999_999_999
  ) {
    errors.amount = 'Amount must be a whole number between 1 and 999,999,999.';
  }

  // --- category ---
  const VALID_CATEGORIES = new Set(['Food', 'Transport', 'Fun']);
  if (!category || !VALID_CATEGORIES.has(category)) {
    errors.category = 'Please select a valid category (Food, Transport, or Fun).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/* ---------------------------------------------------------
   validateBudgetLimitInput(value)
   Returns { valid: boolean, error: string|null }
   Empty or zero → signals "clear the limit" (valid: true, cleared: true)
   Requirements: 6.1, 6.6
   --------------------------------------------------------- */
function validateBudgetLimitInput(value) {
  // Empty string or zero → clear the budget limit (treated as a valid "unset" signal)
  if (value === '' || value === null || value === undefined) {
    return { valid: true, cleared: true, error: null };
  }

  const num = Number(value);

  if (num === 0) {
    return { valid: true, cleared: true, error: null };
  }

  if (
    !Number.isFinite(num) ||
    !Number.isInteger(num) ||
    num < 1 ||
    num > 999_999_999
  ) {
    return {
      valid: false,
      cleared: false,
      error: 'Budget limit must be a whole number between 1 and 999,999,999.',
    };
  }

  return { valid: true, cleared: false, error: null };
}

/* ---------------------------------------------------------
   State — single source of truth (task 6.1)
   Populated by initApp() from StorageModule.load() on boot.
   Only event handlers mutate state; render functions only read it.
   --------------------------------------------------------- */
const State = {
  transactions: [],
  budgetLimit:  null,
  theme:        'light',
  sortOrder:    'amount-asc',
};

/* ---------------------------------------------------------
   Chart.js CDN failure detection (task 6.1)
   index.html sets window.__chartJsFailed = true via onerror.
   renderChart (task 7.1) checks this flag before instantiating.
   --------------------------------------------------------- */
// (flag is read from window.__chartJsFailed inside renderChart)

/* ---------------------------------------------------------
   renderTheme(theme) — stub (task 6.1 / full impl task 7.1)
   Sets data-theme attribute and updates aria-pressed on the
   theme-toggle button.
   Requirements: 7.1, 7.2, 7.4
   --------------------------------------------------------- */
function renderTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    const isDark = theme === 'dark';
    btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    // Update visible label text
    const label = btn.querySelector('.theme-label');
    if (label) label.textContent = isDark ? 'Light Mode' : 'Dark Mode';
  }
}

/* ---------------------------------------------------------
   renderAll() — stub (task 6.1 / full impl task 7.1)
   Will call renderTransactionList, renderTotals, renderChart,
   and renderBudgetWarning with the current State.
   --------------------------------------------------------- */
function renderAll() {
  // Fully implemented in task 7.1
  // renderTransactionList(State.transactions, State.sortOrder);
  // renderTotals(State.transactions);
  // renderChart(State.transactions);
  // renderBudgetWarning(computeTotal(State.transactions), State.budgetLimit);
}

/* ---------------------------------------------------------
   initApp() — boot function (task 6.1)
   Called once on DOMContentLoaded.
   Reads persisted state, populates State, applies theme, renders.
   Requirements: 7.4, 8.3, 8.4, 10.2
   --------------------------------------------------------- */
function initApp() {
  const saved = StorageModule.load();
  State.transactions = saved.transactions;
  State.budgetLimit  = saved.budgetLimit;
  State.theme        = saved.theme;
  State.sortOrder    = saved.sortOrder;

  // Restore sort selector to match saved sort order
  const sortSelect = document.getElementById('sort-order');
  if (sortSelect) sortSelect.value = State.sortOrder;

  // Restore budget limit input
  const budgetInput = document.getElementById('budget-limit');
  if (budgetInput && State.budgetLimit !== null) {
    budgetInput.value = String(State.budgetLimit);
  }

  renderTheme(State.theme);
  renderAll();
}

document.addEventListener('DOMContentLoaded', initApp);
