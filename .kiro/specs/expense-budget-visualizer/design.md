# Design Document: Expense and Budget Visualizer

## Overview

The Expense and Budget Visualizer is a self-contained, client-side single-page application (SPA) built with Vanilla JavaScript, HTML, and CSS. It allows users to record expense transactions, view spending distribution as a pie chart, set a budget limit with a visual warning, sort transactions, and toggle between light and dark themes — all without a backend. All data is persisted to the browser's `localStorage`.

The application is delivered as a static file set:

```
expense-budget-visualizer/
├── index.html
├── css/
│   └── style.css
└── js/
    └── app.js
```

Chart.js is loaded via CDN (`https://cdn.jsdelivr.net/npm/chart.js`). There is no build system, no bundler, and no server-side dependency.

---

## Architecture

### Layered Module Pattern (single-file JS)

Because there is no build system, all JavaScript lives in `js/app.js`. The file is organized into clearly separated logical modules using plain JS objects / closures:

```
┌──────────────────────────────────────────────────┐
│                    app.js                         │
│                                                   │
│  ┌─────────────┐   ┌──────────────────────────┐  │
│  │  Storage    │   │       State              │  │
│  │  Module     │◄──│  (single source of truth)│  │
│  └─────────────┘   └──────────────────────────┘  │
│         ▲                    ▲                    │
│         │                    │                    │
│  ┌─────────────┐   ┌──────────────────────────┐  │
│  │  Formatter  │   │   Event Handlers         │  │
│  │  (IDR)      │   │   (user interactions)    │  │
│  └─────────────┘   └──────────────────────────┘  │
│         ▲                    │                    │
│         │                    ▼                    │
│  ┌──────────────────────────────────────────────┐ │
│  │              Render Module                   │ │
│  │  (DOM updates: list, totals, chart, banner)  │ │
│  └──────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────┘
```

Data flows in one direction: user event → handler → mutate state → persist to storage → render. Render functions are pure side-effect functions that read from the central state object and update the DOM.

### Initialization Flow

```mermaid
flowchart TD
    A[DOMContentLoaded] --> B[StorageModule.load]
    B --> C{Parse OK?}
    C -- yes --> D[Populate State]
    C -- no --> E[Log warning, use defaults]
    E --> D
    D --> F[Apply Theme]
    F --> G[renderAll]
    G --> H[renderTransactionList]
    G --> I[renderTotals]
    G --> J[renderChart]
    G --> K[renderBudgetWarning]
```

---

## Components and Interfaces

### 1. `StorageModule`

Responsible for all `localStorage` I/O. Isolates error handling so the rest of the app never needs to catch storage exceptions.

| Method | Description |
|---|---|
| `load()` | Reads and parses all keys; returns a State snapshot; falls back to defaults on error |
| `saveTransactions(transactions)` | Serialises and writes the transactions array |
| `saveBudgetLimit(limit)` | Writes the budget limit (or removes the key when `null`) |
| `saveTheme(theme)` | Writes `"light"` or `"dark"` |
| `saveSortOrder(order)` | Writes the sort order string |

Storage keys:

| Key | Value type |
|---|---|
| `ebv_transactions` | JSON array of Transaction objects |
| `ebv_budget_limit` | Numeric string or absent |
| `ebv_theme` | `"light"` \| `"dark"` |
| `ebv_sort_order` | `"amount-asc"` \| `"amount-desc"` \| `"category-asc"` \| `"category-desc"` |

### 2. `IDRFormatter`

A stateless utility object with a single public method:

```js
IDRFormatter.format(amount: number): string
// 1000      → "Rp 1.000"
// 1500000   → "Rp 1.500.000"
// 0         → "Rp 0"
```

Implementation uses `Intl.NumberFormat` with locale `id-ID` and `style: 'decimal'`, then prepends `"Rp "`. Falls back to manual period-separated grouping if `Intl` is unavailable.

### 3. `State`

A plain JS object (module-level singleton) acting as the single source of truth:

```js
{
  transactions: Transaction[],   // in insertion order
  budgetLimit: number | null,    // null when unset
  theme: "light" | "dark",
  sortOrder: SortOrder
}
```

State is never mutated directly by the render layer; only event handlers mutate state then call render.

### 4. `Transaction` (data model — see Data Models section)

### 5. `EventHandlers`

Each user-facing interaction maps to a named handler:

| Handler | Trigger |
|---|---|
| `handleAddTransaction(event)` | Form submit |
| `handleDeleteTransaction(id)` | Delete button click |
| `handleSortChange(event)` | Sort select change |
| `handleBudgetLimitChange(event)` | Budget input change / blur |
| `handleThemeToggle()` | Theme toggle button click |

Each handler validates input, mutates state, persists via `StorageModule`, then calls the relevant render functions.

### 6. `RenderModule`

Pure DOM-mutation functions — they never read from `localStorage` and never modify `State`. They receive data as arguments or read from the module-level `State` reference.

| Function | Responsibility |
|---|---|
| `renderTransactionList(transactions, sortOrder)` | Re-renders the `<ul>` of transactions |
| `renderTotals(transactions)` | Updates Total_Spending display |
| `renderChart(transactions)` | Creates/updates Chart.js pie chart |
| `renderBudgetWarning(total, limit)` | Shows/hides the warning banner |
| `renderTheme(theme)` | Toggles `data-theme` attribute on `<html>` |
| `renderAll()` | Calls all of the above with current state |

### 7. Chart Integration

Chart.js is instantiated once and stored in a module-level variable. Subsequent updates call `chart.data.datasets[0].data = [...]` and `chart.update()` rather than destroying and recreating the instance, which avoids animation glitches.

Category color map (fixed):

| Category | Color |
|---|---|
| Food | `#F97316` (orange) |
| Transport | `#3B82F6` (blue) |
| Fun | `#A855F7` (purple) |

---

## Data Models

### Transaction

```js
{
  id: string,          // crypto.randomUUID() or Date.now().toString() fallback
  name: string,        // 1–100 characters
  amount: number,      // integer, 1–999_999_999
  category: "Food" | "Transport" | "Fun",
  createdAt: number    // Date.now() timestamp for insertion-order tie-breaking
}
```

### SortOrder (enum-like string union)

```
"amount-asc"     // amount low-to-high
"amount-desc"    // amount high-to-low
"category-asc"   // category A-Z
"category-desc"  // category Z-A
```

Default: `"amount-asc"`

### AppState

```js
{
  transactions: Transaction[],
  budgetLimit: number | null,
  theme: "light" | "dark",
  sortOrder: SortOrder
}
```

### Validation Rules (used by handlers)

| Field | Rule |
|---|---|
| `name` | Non-empty after trim; max 100 chars |
| `amount` | Integer, 1 ≤ amount ≤ 999_999_999 |
| `category` | Must be one of `"Food"`, `"Transport"`, `"Fun"` |
| `budgetLimit` | Integer, 1 ≤ limit ≤ 999_999_999; empty/zero clears the limit |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: IDR formatting round-trip structure

*For any* integer amount in the range [0, 999,999,999], `IDRFormatter.format(amount)` SHALL produce a string that starts with `"Rp "` and whose numeric suffix, when all period separators are removed, equals the original integer as a string.

**Validates: Requirements 1.7**

---

### Property 2: Valid transaction addition grows the list

*For any* transaction list and any valid transaction input (non-empty name ≤ 100 chars, amount in [1, 999,999,999], valid category), adding the transaction SHALL produce a new list whose length is exactly one greater than the original.

**Validates: Requirements 1.2**

---

### Property 3: Invalid inputs are rejected without mutation

*For any* transaction list, submitting a form with an invalid input (empty/whitespace-only name, out-of-range amount, missing category) SHALL leave the transaction list unchanged.

**Validates: Requirements 1.3, 1.4, 1.5**

---

### Property 4: Total spending equals sum of amounts

*For any* set of transactions, `computeTotal(transactions)` SHALL equal the arithmetic sum of all `transaction.amount` values, regardless of category, sort order, or insertion order.

**Validates: Requirements 2.3, 2.4**

---

### Property 5: Delete removes exactly one transaction

*For any* transaction list containing a transaction with a given `id`, deleting by that `id` SHALL produce a list whose length is exactly one less than the original and that contains no transaction with the deleted `id`.

**Validates: Requirements 3.2**

---

### Property 6: Sort stability and completeness

*For any* transaction list and any valid sort order, applying the sort SHALL produce a list containing exactly the same transactions (same `id` set), with no additions or removals, ordered according to the selected key; ties SHALL be broken by `createdAt` ascending.

**Validates: Requirements 5.2, 5.3**

---

### Property 7: Budget warning predicate

*For any* total spending value and any non-null budget limit, the warning banner SHALL be visible if and only if `total > limit`.

**Validates: Requirements 6.3, 6.4**

---

### Property 8: Local Storage round-trip preserves state

*For any* valid AppState, serialising it to `localStorage` via `StorageModule.save*` then immediately reading it back via `StorageModule.load()` SHALL produce a state object that is deeply equal to the original (same transactions, budgetLimit, theme, sortOrder).

**Validates: Requirements 8.1, 8.2, 8.3**

---

### Property 9: Corrupted storage falls back to safe defaults

*For any* malformed JSON string stored under any `ebv_*` key, `StorageModule.load()` SHALL return the safe-default state (empty transaction list, null budget limit, light theme, `"amount-asc"` sort order) without throwing an unhandled exception.

**Validates: Requirements 8.5**

---

### Property 10: Category totals partition Total_Spending

*For any* non-empty transaction list, the sum of per-category totals (Food + Transport + Fun) SHALL equal `computeTotal(transactions)`.

**Validates: Requirements 4.1, 4.2**

---

## Error Handling

| Scenario | Handling Strategy |
|---|---|
| `localStorage` unavailable (quota / access denied) | `StorageModule` catches the exception; a non-blocking toast notification is shown at the top of viewport; in-memory state is NOT rolled back |
| `localStorage` write failure during delete | Transaction remains in in-memory list; non-blocking error notification displayed (Req 3.5) |
| JSON parse failure on load | Discard corrupt keys, use safe defaults, log `console.warn` (Req 8.5) |
| Chart.js CDN load failure | `window.onerror` / `<script onerror>` handler sets a flag; `renderChart` checks the flag and renders the fallback message instead of constructing a Chart instance |
| Non-numeric / missing amount in stored transaction | Excluded from `Total_Spending` calculation; error indication rendered on that list item (Req 2.5) |
| `crypto.randomUUID` unavailable | Falls back to `Date.now().toString() + Math.random()` for transaction ID generation |

All user-facing errors are either inline validation messages (adjacent to the invalid field) or non-blocking toast notifications. No `alert()` or page-blocking modals are used.

---

## Testing Strategy

### Unit Tests

Unit tests cover pure logic functions that have no DOM or `localStorage` dependency. They use concrete examples and edge cases.

Recommended framework: **Vitest** (or Jest) — though the app has no build system for production, tests can be authored as ES modules and run with `vitest --run`.

Key unit test targets:

| Target | Test focus |
|---|---|
| `IDRFormatter.format` | Boundary values (1, 1000, 1_500_000, 999_999_999, 0), non-integer inputs |
| `computeTotal(transactions)` | Empty array, single item, multiple items, non-numeric amount exclusion |
| `sortTransactions(list, order)` | All four sort orders, tie-breaking by `createdAt`, empty list, single item |
| `validateTransactionInput(name, amount, category)` | Each invalid field in isolation, all fields valid, boundary amounts |
| `validateBudgetLimitInput(value)` | Zero, negative, non-numeric, upper bound, empty string |
| `StorageModule.load` | Happy path, missing keys, malformed JSON, unexpected types |
| `buildCategoryTotals(transactions)` | Only Food, mixed categories, empty list |
| Budget warning predicate | `total > limit`, `total === limit`, `total < limit`, `limit === null` |

### Property-Based Tests

The correctness properties defined above are implemented as property-based tests. Use **fast-check** (JavaScript PBT library) with a minimum of 100 iterations per property.

Each test is tagged with a comment in the format:
`// Feature: expense-budget-visualizer, Property N: <property_text>`

| Property | Generator sketch |
|---|---|
| P1 – IDR formatting | `fc.integer({ min: 0, max: 999_999_999 })` |
| P2 – Valid addition grows list | `fc.array(transactionArb)` + `validTransactionInputArb` |
| P3 – Invalid inputs rejected | `fc.array(transactionArb)` + `invalidTransactionInputArb` |
| P4 – Total equals sum | `fc.array(transactionArb, { minLength: 0 })` |
| P5 – Delete removes exactly one | `fc.array(transactionArb, { minLength: 1 })` + pick a random `id` from the array |
| P6 – Sort stability & completeness | `fc.array(transactionArb)` + `fc.constantFrom(...sortOrders)` |
| P7 – Budget warning predicate | `fc.integer({ min: 0 })` (total) + `fc.integer({ min: 1 })` (limit) |
| P8 – localStorage round-trip | `appStateArb` (composite arbitrary covering all fields) |
| P9 – Corrupt storage → safe defaults | `fc.string()` (random garbage JSON) |
| P10 – Category totals partition total | `fc.array(transactionArb, { minLength: 1 })` |

### Integration / Smoke Tests

Because the application has no backend, integration tests focus on the browser environment using **Playwright** or **jsdom**:

- App loads without JS errors when `localStorage` is empty
- App loads without JS errors when `localStorage` contains valid persisted data
- Chart.js unavailable: fallback message is rendered
- `localStorage` quota exceeded: toast notification appears, in-memory state intact
- End-to-end: add transaction → list updates → chart updates → total updates → persist → reload → data restored

### Accessibility

- All interactive controls meet the 44×44 CSS px tap target requirement (Req 9.4)
- Color contrast for light and dark themes passes WCAG 2.1 AA (4.5:1 for text)
- Budget warning banner uses `role="alert"` so screen readers announce it
- Toast notifications use `role="status"` (live region, polite)
- Form fields have associated `<label>` elements
- Delete buttons have accessible names (`aria-label="Delete [item name]"`)
- Theme toggle button label reflects current state (`aria-pressed`)

> **Note**: Full WCAG compliance requires manual testing with assistive technologies and expert accessibility review beyond automated checks.

### CSS / Theming

Light and dark mode are driven entirely by CSS custom properties on the `:root` and `[data-theme="dark"]` selectors. No JavaScript color values — the theme toggle only sets `document.documentElement.setAttribute('data-theme', theme)`.

```css
:root {
  --color-bg: #ffffff;
  --color-surface: #f4f4f5;
  --color-text: #18181b;
  --color-accent: #3b82f6;
  --color-warning-bg: #fef2f2;
  --color-warning-text: #dc2626;
}

[data-theme="dark"] {
  --color-bg: #18181b;
  --color-surface: #27272a;
  --color-text: #fafafa;
  --color-accent: #60a5fa;
  --color-warning-bg: #450a0a;
  --color-warning-text: #f87171;
}
```

Responsive breakpoints:

| Breakpoint | Layout |
|---|---|
| < 768px | Single column: form → chart area → transaction list |
| ≥ 768px | Two columns (form + chart side-by-side), transaction list full width below |

CSS Grid is used for the two-column layout; Flexbox is used for individual component internals.
