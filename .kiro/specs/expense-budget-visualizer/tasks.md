# Implementation Plan: Expense and Budget Visualizer

## Overview

Build a self-contained, client-side SPA using Vanilla JavaScript, HTML, and CSS. All logic lives in three files: `index.html`, `css/style.css`, and `js/app.js`. Chart.js is loaded via CDN. Data is persisted to `localStorage`. The implementation follows the layered module pattern defined in the design: StorageModule → State → EventHandlers → RenderModule.

## Tasks

- [x] 1. Scaffold project structure and HTML shell
  - [x] 1.1 Create the directory structure and `index.html`
    - Create `expense-budget-visualizer/index.html`, `css/style.css`, and `js/app.js` (empty stubs)
    - In `index.html`: set `lang`, `charset`, `viewport` meta, link `style.css`, load Chart.js CDN `<script>` with `onerror` handler, load `app.js` as `defer`
    - Add semantic HTML skeleton: header with theme-toggle button, main layout sections (form panel, chart panel, transaction-list panel, budget panel), empty-state message placeholder, budget warning banner (`role="alert"`), toast notification container (`role="status"`)
    - All interactive controls must have associated `<label>` elements; delete buttons will get `aria-label` dynamically
    - _Requirements: 1.1, 9.1, 9.2, 9.3, 10.3_

- [x] 2. Implement CSS — layout, theming, and component styles
  - [x] 2.1 Write CSS custom properties and responsive layout
    - Define `:root` custom properties: `--color-bg`, `--color-surface`, `--color-text`, `--color-accent`, `--color-warning-bg`, `--color-warning-text` (light values)
    - Define `[data-theme="dark"]` overrides for the same properties (dark values from design)
    - Implement CSS Grid two-column layout for viewports ≥ 768px (form + chart side-by-side, transaction list full-width below); single-column stack for < 768px
    - Ensure all interactive controls (buttons, inputs, dropdowns) have a minimum tap target of 44×44 CSS pixels
    - Style the budget warning banner as visually distinct (contrasting color, hidden by default via `display: none`)
    - Style the toast notification container (fixed position, top of viewport, hidden by default)
    - Style the empty-state message (hidden by default)
    - _Requirements: 7.1, 7.2, 9.1, 9.2, 9.3, 9.4, 6.3_

- [x] 3. Implement `StorageModule` in `js/app.js`
  - [x] 3.1 Write `StorageModule` with all load/save methods
    - Implement `StorageModule.load()`: reads `ebv_transactions`, `ebv_budget_limit`, `ebv_theme`, `ebv_sort_order`; parses JSON; on any parse error or unexpected type, discards that key, logs `console.warn`, returns safe defaults (empty array, null, `"light"`, `"amount-asc"`)
    - Implement `StorageModule.saveTransactions(transactions)`: serialises and writes `ebv_transactions`; wraps in try/catch
    - Implement `StorageModule.saveBudgetLimit(limit)`: writes numeric string or removes key when `null`
    - Implement `StorageModule.saveTheme(theme)`: writes `"light"` or `"dark"`
    - Implement `StorageModule.saveSortOrder(order)`: writes the sort order string
    - All write methods catch storage exceptions and expose the error for callers (return `false` / throw) so event handlers can show the toast
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 10.1_

  - [ ]* 3.2 Write property test — P8: localStorage round-trip preserves state
    - **Property 8: Local Storage round-trip preserves state**
    - **Validates: Requirements 8.1, 8.2, 8.3**
    - Use `fast-check` with `appStateArb` (composite arbitrary covering transactions, budgetLimit, theme, sortOrder); call `StorageModule.save*` methods then `StorageModule.load()` and assert deep equality
    - Tag: `// Feature: expense-budget-visualizer, Property 8: localStorage round-trip`

  - [ ]* 3.3 Write property test — P9: Corrupted storage falls back to safe defaults
    - **Property 9: Corrupted storage falls back to safe defaults**
    - **Validates: Requirements 8.5**
    - Use `fc.string()` as arbitrary malformed JSON; store under each `ebv_*` key; call `StorageModule.load()` and assert default state is returned without throwing
    - Tag: `// Feature: expense-budget-visualizer, Property 9: corrupt storage`

- [x] 4. Implement pure logic functions in `js/app.js`
  - [x] 4.1 Implement `IDRFormatter`, `computeTotal`, `buildCategoryTotals`, `sortTransactions`, and `validateTransactionInput` / `validateBudgetLimitInput`
    - `IDRFormatter.format(amount)`: use `Intl.NumberFormat` with locale `id-ID`, `style: 'decimal'`, prepend `"Rp "`; manual period-grouping fallback if `Intl` unavailable
    - `computeTotal(transactions)`: sum `amount` values; exclude entries where `amount` is non-numeric/missing
    - `buildCategoryTotals(transactions)`: return `{ Food, Transport, Fun }` partial sums
    - `sortTransactions(list, order)`: implement all four sort orders (`amount-asc`, `amount-desc`, `category-asc`, `category-desc`); tie-break by `createdAt` ascending; return a new array (do not mutate)
    - `validateTransactionInput(name, amount, category)`: return `{ valid, errors }` per design validation rules
    - `validateBudgetLimitInput(value)`: return `{ valid, error }`
    - _Requirements: 1.3, 1.4, 1.5, 1.7, 2.3, 2.5, 5.2, 5.3, 6.1, 6.6_

  - [ ]* 4.2 Write property test — P1: IDR formatting round-trip structure
    - **Property 1: IDR formatting round-trip structure**
    - **Validates: Requirements 1.7**
    - Use `fc.integer({ min: 0, max: 999_999_999 })`; assert output starts with `"Rp "` and numeric suffix without periods equals the original integer
    - Tag: `// Feature: expense-budget-visualizer, Property 1: IDR formatting`

  - [ ]* 4.3 Write property test — P4: Total spending equals sum of amounts
    - **Property 4: Total spending equals sum of amounts**
    - **Validates: Requirements 2.3, 2.4**
    - Use `fc.array(transactionArb, { minLength: 0 })`; assert `computeTotal(list)` equals `list.reduce((s, t) => s + t.amount, 0)`
    - Tag: `// Feature: expense-budget-visualizer, Property 4: total equals sum`

  - [ ]* 4.4 Write property test — P6: Sort stability and completeness
    - **Property 6: Sort stability and completeness**
    - **Validates: Requirements 5.2, 5.3**
    - Use `fc.array(transactionArb)` + `fc.constantFrom("amount-asc", "amount-desc", "category-asc", "category-desc")`; assert same `id` set before/after; assert ordering rule holds; assert ties resolved by `createdAt` ascending
    - Tag: `// Feature: expense-budget-visualizer, Property 6: sort stability`

  - [ ]* 4.5 Write property test — P10: Category totals partition Total_Spending
    - **Property 10: Category totals partition Total_Spending**
    - **Validates: Requirements 4.1, 4.2**
    - Use `fc.array(transactionArb, { minLength: 1 })`; assert `Food + Transport + Fun === computeTotal(transactions)`
    - Tag: `// Feature: expense-budget-visualizer, Property 10: category totals partition`

- [x] 5. Checkpoint — pure logic verified
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement `State` singleton and initialise from storage
  - [x] 6.1 Define the `State` singleton and `initApp` boot function
    - Define the module-level `State` object: `{ transactions, budgetLimit, theme, sortOrder }`
    - Implement `initApp()`: called on `DOMContentLoaded`; calls `StorageModule.load()`, populates `State`, applies theme via `renderTheme`, then calls `renderAll()`
    - Set up `window.onerror` / Chart.js `<script onerror>` flag so `renderChart` can detect CDN failure
    - _Requirements: 7.4, 8.3, 8.4, 10.2_

- [x] 7. Implement `RenderModule` in `js/app.js`
  - [x] 7.1 Implement all render functions
    - `renderTheme(theme)`: sets `document.documentElement.setAttribute('data-theme', theme)`; updates `aria-pressed` on theme-toggle button
    - `renderTransactionList(transactions, sortOrder)`: sorts via `sortTransactions`, builds `<li>` elements (name, category, IDR-formatted amount, delete button with `aria-label="Delete [name]"`), toggles empty-state message; non-numeric amount entries get an error indication
    - `renderTotals(transactions)`: updates Total_Spending display using `IDRFormatter.format(computeTotal(transactions))`
    - `renderChart(transactions)`: builds category totals via `buildCategoryTotals`; if Chart.js unavailable shows fallback text; if no transactions hides canvas and shows "No spending data to display"; otherwise creates/updates Chart.js instance with fixed category colors (Food `#F97316`, Transport `#3B82F6`, Fun `#A855F7`), tooltip showing IDR-formatted category total
    - `renderBudgetWarning(total, limit)`: shows warning banner (`display: block`) if and only if `limit !== null && total > limit`; hides otherwise
    - `renderAll()`: calls all of the above with current `State`
    - _Requirements: 2.1, 2.2, 3.3, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 6.3, 6.4, 7.1, 7.2, 10.2_

  - [ ]* 7.2 Write property test — P7: Budget warning predicate
    - **Property 7: Budget warning predicate**
    - **Validates: Requirements 6.3, 6.4**
    - Use `fc.integer({ min: 0 })` (total) + `fc.integer({ min: 1 })` (limit); assert warning is shown iff `total > limit`; also assert no warning when `limit === null`
    - Tag: `// Feature: expense-budget-visualizer, Property 7: budget warning predicate`

- [~] 8. Implement `EventHandlers` in `js/app.js`
  - [-] 8.1 Implement `handleAddTransaction`
    - Bind to form `submit` event; call `validateTransactionInput`; on failure display inline error messages adjacent to each invalid field and return; on success generate `id` via `crypto.randomUUID()` (fallback `Date.now().toString() + Math.random()`), set `createdAt: Date.now()`, push to `State.transactions`, call `StorageModule.saveTransactions` (show toast on failure), reset form fields, call `renderTransactionList`, `renderTotals`, `renderChart`, `renderBudgetWarning`
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 8.1_

  - [ ]* 8.2 Write property test — P2: Valid transaction addition grows the list
    - **Property 2: Valid transaction addition grows the list**
    - **Validates: Requirements 1.2**
    - Use `fc.array(transactionArb)` + `validTransactionInputArb`; call the add-transaction logic (extracted pure function) and assert `newList.length === oldList.length + 1`
    - Tag: `// Feature: expense-budget-visualizer, Property 2: valid addition grows list`

  - [ ]* 8.3 Write property test — P3: Invalid inputs are rejected without mutation
    - **Property 3: Invalid inputs are rejected without mutation**
    - **Validates: Requirements 1.3, 1.4, 1.5**
    - Use `fc.array(transactionArb)` + `invalidTransactionInputArb`; call the add-transaction logic and assert list reference/length is unchanged
    - Tag: `// Feature: expense-budget-visualizer, Property 3: invalid inputs rejected`

  - [~] 8.4 Implement `handleDeleteTransaction`
    - Bind to delete button `click` (event delegation on the list); filter `State.transactions` by `id`; attempt `StorageModule.saveTransactions` — on failure show toast and DO NOT remove from in-memory state; on success update state and call `renderTransactionList`, `renderTotals`, `renderChart`, `renderBudgetWarning`; update must complete within 300ms
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [ ]* 8.5 Write property test — P5: Delete removes exactly one transaction
    - **Property 5: Delete removes exactly one transaction**
    - **Validates: Requirements 3.2**
    - Use `fc.array(transactionArb, { minLength: 1 })`; pick a random `id` from the array; call delete logic; assert `newList.length === oldList.length - 1` and no entry with deleted `id` remains
    - Tag: `// Feature: expense-budget-visualizer, Property 5: delete removes exactly one`

  - [~] 8.6 Implement `handleSortChange`, `handleBudgetLimitChange`, and `handleThemeToggle`
    - `handleSortChange`: update `State.sortOrder`, call `StorageModule.saveSortOrder`, re-render transaction list — _Requirements: 5.1, 5.2, 5.3, 5.5_
    - `handleBudgetLimitChange`: call `validateBudgetLimitInput`; on invalid input show inline error and return; on empty/zero clear `State.budgetLimit` and remove from storage; on valid update `State.budgetLimit`, call `StorageModule.saveBudgetLimit`, clear inline error, call `renderBudgetWarning` — _Requirements: 6.1, 6.2, 6.5, 6.6_
    - `handleThemeToggle`: toggle `State.theme`, call `StorageModule.saveTheme`, call `renderTheme`; transition within 200ms — _Requirements: 7.1, 7.2, 7.3_

- [~] 9. Checkpoint — full feature wired end-to-end
  - Ensure all tests pass, ask the user if questions arise.

- [~] 10. Wire everything together and validate integration
  - [~] 10.1 Register all event listeners and finalise `initApp`
    - In `initApp`, attach all event listeners: form submit → `handleAddTransaction`; sort select change → `handleSortChange`; budget input change/blur → `handleBudgetLimitChange`; theme toggle click → `handleThemeToggle`; transaction list click (delegation) → `handleDeleteTransaction`
    - Ensure `initApp` is called on `DOMContentLoaded`
    - _Requirements: 1.2, 3.2, 5.1, 6.2, 7.1, 8.3_

  - [ ]* 10.2 Write integration smoke tests (jsdom / Playwright)
    - App loads without JS errors when `localStorage` is empty (empty-state message visible, chart area in empty state)
    - App loads without JS errors when `localStorage` contains valid persisted data (transactions rendered, totals correct)
    - Chart.js unavailable: fallback text "Chart unavailable. Please check your internet connection." rendered
    - Add transaction → list updates, chart updates, total updates, data persisted → reload → data restored
    - _Requirements: 8.3, 10.2, 10.3_

- [~] 11. Final checkpoint — all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Property tests use `fast-check` with a minimum of 100 iterations per property; tag each with `// Feature: expense-budget-visualizer, Property N: ...`
- Unit tests (not listed as separate tasks but encouraged within implementation tasks) use Vitest: run with `vitest --run`
- Checkpoints ensure incremental validation before moving to the next layer
- The `RenderModule` never reads from `localStorage` and never mutates `State` — this invariant must be maintained
- The Chart.js instance is created once and updated via `chart.data.datasets[0].data = [...]` + `chart.update()` — do not destroy/recreate

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["2.1", "3.1"] },
    { "id": 2, "tasks": ["3.2", "3.3", "4.1"] },
    { "id": 3, "tasks": ["4.2", "4.3", "4.4", "4.5", "6.1"] },
    { "id": 4, "tasks": ["7.1"] },
    { "id": 5, "tasks": ["7.2", "8.1", "8.4", "8.6"] },
    { "id": 6, "tasks": ["8.2", "8.3", "8.5", "10.1"] },
    { "id": 7, "tasks": ["10.2"] }
  ]
}
```
