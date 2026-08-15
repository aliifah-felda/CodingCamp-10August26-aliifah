# Implementation Plan: To-Do List Life Dashboard

## Overview

Implement a fully client-side single-page dashboard using vanilla HTML5, CSS3, and JavaScript. The project delivers exactly three files (`index.html`, `css/style.css`, `js/app.js`) with no frameworks, no build tools, and no external dependencies. Implementation proceeds in dependency order: scaffolding → styling → StorageModule → UIModule → independent modules → TimerModule → TaskModule → LinksModule → AppInit wiring.

## Tasks

- [x] 1. Scaffold project structure and HTML skeleton
  - [x] 1.1 Create `index.html` with correct `<head>`, `<link>` to `css/style.css`, and `<script>` to `js/app.js`
    - Include a single `<link rel="stylesheet" href="css/style.css">` in `<head>` — no other style references
    - Include a single `<script src="js/app.js" defer></script>` — no inline scripts or styles
    - Add semantic landmark elements: `<header>` for `#theme-toggle`, `<main>` wrapping `.dashboard-grid`
    - Add panel sections: `#greeting-panel`, `#focus-timer`, `#task-manager`, `#quick-links`
    - Include `#task-list` (empty `<ul>`) and `#links-list` (empty `<div>`) as delegation targets
    - Add timer controls: Start button, Stop button, Reset button, duration `<input>`, duration form validation message placeholder
    - Add task controls: title `<input>` (maxlength="255"), Add button, sort `<select>` with five `<option>` values
    - Add quick-links form: label `<input>` (maxlength="50"), URL `<input>` (maxlength="2048"), Add Link button
    - Add `#theme-toggle` button with a visual indicator element (e.g., icon span)
    - Add a `<div id="message-container">` at the top of `<body>` as the alert banner mount point
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_
  - [x] 1.2 Create `css/style.css` with CSS custom properties and base reset
    - Define all color tokens on `:root` for the light theme (--color-bg, --color-surface, --color-text-primary, --color-text-muted, --color-accent, --color-accent-hover, --color-border, --color-error, --color-success, --color-complete-fg)
    - Define `[data-theme="dark"]` block overriding all color tokens with dark values
    - Define spacing scale (--space-xs through --space-xl), typography tokens (--font-family, --font-size-sm through --font-size-timer), and effect tokens (--transition-theme, --radius-sm, --radius-md, --shadow-card)
    - Apply `transition: var(--transition-theme)` to `body` so theme changes animate within 100ms
    - Add a minimal CSS reset (box-sizing, margin/padding reset)
    - _Requirements: 8.2, 10.1_
  - [x] 1.3 Create `js/app.js` as an empty module scaffold
    - Add top-level `const` declarations for all module objects (StorageModule, UIModule, GreetingModule, NotificationModule, TimerModule, TaskModule, LinksModule, ThemeModule, AppInit) as empty object literals
    - Wrap AppInit bootstrap in `document.addEventListener('DOMContentLoaded', () => AppInit.init())`
    - _Requirements: 10.2, 10.5_

- [x] 2. Implement CSS layout and panel styling
  - [x] 2.1 Implement `.dashboard-grid` CSS Grid layout and panel card styles
    - Write `.dashboard-grid` with `display: grid`, `grid-template-columns: repeat(auto-fit, minmax(320px, 1fr))`, `gap`, `padding`, `max-width: 1200px`, `margin: 0 auto`
    - Write `.panel` card style using `--color-surface`, `--shadow-card`, `--radius-md`, `padding: var(--space-lg)`
    - Write Flexbox rules for panel header rows (icon + title aligned with `justify-content: space-between`)
    - Apply `background-color: var(--color-bg)` and `color: var(--color-text-primary)` to `body`
    - _Requirements: 12.1_
  - [x] 2.2 Implement timer display, task item, and link button styles
    - Style `#timer-display` with `font-size: var(--font-size-timer)` and `font-variant-numeric: tabular-nums`
    - Style `.task-item` with Flexbox row, checkbox left-aligned, title filling remaining space, action buttons right-aligned
    - Add `.task-item.completed .task-title` rule: `text-decoration: line-through; color: var(--color-complete-fg)`
    - Style `.link-btn` as a pill-shaped button using `--color-accent`; minimum touch target 44×44px
    - Style all interactive controls (buttons, inputs, selects) to minimum 44×44px touch targets
    - _Requirements: 5.1, 5.2, 12.2_
  - [x] 2.3 Implement message banner, inline validation, and responsive styles
    - Style `.message-banner` as a full-width dismissible bar (prepended to `<body>`) with variants: `--error` (red), `--warning` (amber), `--info` (blue)
    - Style `.validation-msg` for inline per-field error text using `--color-error` and `--font-size-sm`
    - Verify responsive collapse: at narrow viewports the grid auto-collapses to single-column via `auto-fit`
    - _Requirements: 2.7, 9.4, 11.3_

- [x] 3. Implement StorageModule
  - [x] 3.1 Implement `StorageModule.init()`, `get()`, `set()`, `remove()`
    - In `init()`: test availability by writing and removing `'__test__'`; set `StorageModule.isAvailable`; call `UIModule.showMessage(...)` warning if unavailable
    - In `get(key)`: wrap `localStorage.getItem` + `JSON.parse` in `try/catch`; return `null` on any error
    - In `set(key, value)`: wrap `JSON.stringify` + `localStorage.setItem` in `try/catch`; rethrow so callers can catch write failures
    - In `remove(key)`: wrap `localStorage.removeItem` in `try/catch`; silently swallow errors
    - _Requirements: 9.1, 9.4_
  - [ ]* 3.2 Write property test for StorageModule round-trip (Property 7)
    - **Property 7: Task Storage Round-Trip Preserves Content and Order**
    - **Validates: Requirements 3.5, 9.2, 9.3**
    - Use fast-check to generate arbitrary valid Task arrays, serialize via `StorageModule.set`, deserialize via `StorageModule.get`, assert deep equality including field values and order
  - [ ]* 3.3 Write property test for schema validators reject/accept (Property 18)
    - **Property 18: Schema Validators Reject Invalid Data and Accept Valid Data**
    - **Validates: Requirements 9.4, 9.5**
    - Use fast-check to generate objects with missing fields, wrong types, and out-of-range values; assert all four validators return `false`; generate valid objects; assert validators return `true`

- [x] 4. Implement UIModule
  - [x] 4.1 Implement `UIModule.showMessage(text, level)` dismissible banner
    - Create a `<div>` with class `message-banner message-banner--${level}` and `role="alert"`, `aria-live="polite"`
    - Append a dismiss `<button>` with `aria-label="Dismiss"` that removes the banner on click
    - Prepend the banner to `document.body` (above all content)
    - Auto-dismiss after 6 seconds for `'warning'` and `'info'` levels; `'error'` banners persist until manually dismissed
    - Expose `UIModule.showWarning(text)` and `UIModule.showError(text)` as convenience wrappers
    - _Requirements: 2.7, 9.4, 11.4_

- [x] 5. Checkpoint — verify scaffolding
  - Ensure `index.html` loads in a browser without console errors, all five panels are visible, and the message banner renders correctly when `UIModule.showMessage` is called from the console. Ask the user if questions arise.

- [x] 6. Implement ThemeModule
  - [x] 6.1 Implement `ThemeModule.init()`, `toggle()`, `apply(theme)`
    - In `apply(theme)`: call `document.documentElement.setAttribute('data-theme', theme)` and update the toggle button's visual indicator
    - In `init()`: read `StorageModule.get('dashboard_theme')`; validate with `isValidTheme`; fall back to `prefers-color-scheme` media query; fall back to `'light'`; call `apply()`
    - In `toggle()`: compute the opposite theme, call `apply()`, attempt `StorageModule.set('dashboard_theme', theme)`; on write failure apply the theme for the session only (no error message per Requirement 8.6)
    - Attach `click` listener to `#theme-toggle` calling `ThemeModule.toggle()`
    - Implement `isValidTheme(value)` as a pure function exported on the module
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 9.1_
  - [ ]* 6.2 Write property test for theme toggle involution (Property 17)
    - **Property 17: Theme Toggle Is an Involution**
    - **Validates: Requirements 8.1, 8.2**
    - Use fast-check with `fc.constantFrom('light', 'dark')`; assert that toggling twice returns the original value; assert single toggle from `'light'` returns `'dark'` and vice versa

- [x] 7. Implement GreetingModule
  - [x] 7.1 Implement pure helper functions `getGreeting(hour)`, `formatTime(date)`, `formatDate(date)`
    - `getGreeting(hour)`: map ranges 5–11 → "Good Morning", 12–17 → "Good Afternoon", 18–21 → "Good Evening", 22–23 and 0–4 → "Good Night"
    - `formatTime(date)`: return `HH:MM` using `padStart(2, '0')` on `getHours()` and `getMinutes()`
    - `formatDate(date)`: return `"Weekday, DD Month YYYY"` using `toLocaleDateString` with explicit options `{ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_
  - [x] 7.2 Implement `GreetingModule.init()`, `render()`, `stop()`
    - In `render()`: wrap entire body in `try/catch`; on error set fallback text "Time unavailable" in `#greeting-panel`
    - In `init()`: call `render()` immediately, then `setInterval(render, 60_000)`; store interval handle for `stop()`
    - _Requirements: 1.7, 1.8_
  - [-] 7.3 Write property test for greeting exhaustive coverage (Property 1)
    - **Property 1: Greeting Exhaustive Coverage**
    - **Validates: Requirements 1.3, 1.4, 1.5, 1.6**
    - Use `fc.integer({ min: 0, max: 23 })`; assert returned greeting is one of the four valid strings and matches the correct partition
  - [~] 7.4 Write property test for time display format (Property 2)
    - **Property 2: Time Display Format Invariant**
    - **Validates: Requirements 1.1**
    - Generate arbitrary valid Date objects; assert `formatTime(date)` matches `/^\d{2}:\d{2}$/` and HH is 00–23, MM is 00–59
  - [~] 7.5 Write unit tests for GreetingModule helpers
    - Test boundary hours: 5 (morning), 11 (morning), 12 (afternoon), 17 (afternoon), 18 (evening), 21 (evening), 22 (night), 0 (night), 4 (night)
    - Test `formatTime` zero-padding: `new Date(...)` with hour=9, min=5 → `"09:05"`
    - Test `formatDate` output includes weekday name, day, month name, year
    - _Requirements: 1.3, 1.4, 1.5, 1.6_

- [~] 8. Implement NotificationModule
  - [~] 8.1 Implement `NotificationModule.init()`, `notify(message)`, `showBanner(msg)`, `dismissBanner()`
    - In `init()`: if `window.Notification` exists and `Notification.permission === 'default'`, call `Notification.requestPermission()`; if API not supported, set a flag for fallback-only mode
    - In `notify(message)`: always call `showBanner(message)`; additionally, if permission is `'granted'`, send `new Notification(message)`
    - In `showBanner(msg)`: create a `<div role="alert">` with the message text and a dismiss button; prepend to `#message-container`; store a reference for `dismissBanner()`
    - In `dismissBanner()`: remove the banner element from the DOM
    - _Requirements: 2.7, 11.3_

- [~] 9. Implement TimerModule
  - [~] 9.1 Implement `isValidTimerDuration(value)` pure function
    - Return `true` only if `typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 120`
    - _Requirements: 2.9, 2.10_
  - [~] 9.2 Write property test for timer duration validation (Property 4)
    - **Property 4: Timer Duration Validation**
    - **Validates: Requirements 2.9, 2.10**
    - Use `fc.integer({ min: 1, max: 120 })` → assert `true`; use `fc.integer().filter(n => n < 1 || n > 120)` → assert `false`; use `fc.float().filter(n => !Number.isInteger(n))` → assert `false`
  - [~] 9.3 Implement `formatTimerDisplay(seconds)` pure function
    - Return `MM:SS` string: `Math.floor(s/60).toString().padStart(2,'0') + ':' + (s % 60).toString().padStart(2,'0')`
    - _Requirements: 2.1_
  - [~] 9.4 Write property test for timer display format (Property 3)
    - **Property 3: Timer Display Format Invariant**
    - **Validates: Requirements 2.1**
    - Use `fc.integer({ min: 0, max: 7200 })`; assert output matches `/^\d{2}:\d{2}$/`; assert `MM * 60 + SS === input`
  - [~] 9.5 Implement `TimerModule.init()`, `start()`, `stop()`, `reset()`, `setDuration()`, `tick()`
    - In `init()`: read saved duration from `StorageModule.get('dashboard_timer_duration')`, validate with `isValidTimerDuration`, default to 25 on failure; set `remainingSeconds` and `configuredMinutes`; call `renderDisplay()`; attach Start/Stop/Reset listeners
    - In `start()`: return immediately if `intervalId !== null` (idempotent); set `intervalId = setInterval(tick, 1000)`
    - In `stop()`: clear interval; set `intervalId = null`
    - In `reset()`: call `stop()`; restore `remainingSeconds = configuredMinutes * 60`; call `renderDisplay()`
    - In `tick()`: decrement `remainingSeconds`; call `renderDisplay()`; if `remainingSeconds === 0`, call `stop()` then `NotificationModule.notify('Pomodoro complete!')`
    - In `setDuration(mins)`: validate input as integer 1–120; on failure show inline validation message and return; on success call `stop()`, update `configuredMinutes`, call `reset()`, persist via `StorageModule.set('dashboard_timer_duration', mins)`
    - _Requirements: 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 9.1_
  - [~] 9.6 Write unit tests for TimerModule
    - Test `start()` idempotency: calling start twice leaves only one interval running
    - Test `reset()` restores to `configuredMinutes * 60`
    - Test `tick()` fires completion at `remainingSeconds === 0`
    - Test `setDuration(0)` and `setDuration(121)` and `setDuration(1.5)` all reject and keep previous duration
    - _Requirements: 2.5, 2.6, 2.9, 2.10_

- [~] 10. Implement TaskModule — data layer and pure functions
  - [~] 10.1 Implement task validation and schema functions
    - Implement `isValidTaskTitle(title)`: trim input; return `true` if trimmed length is 1–255
    - Implement `isValidTaskArray(data)`: validate array shape per design spec (id string, title string 1–255, completed boolean, createdAt number)
    - _Requirements: 3.3, 4.4, 4.5, 9.5_
  - [~] 10.2 Write property test for task title validation (Property 5)
    - **Property 5: Task Title Validation**
    - **Validates: Requirements 3.3, 4.2, 4.4, 4.5**
    - Use `fc.string()` filtered for trimmed length 1–255 → assert `true`; use whitespace-only strings → assert `false`; use strings of trimmed length > 255 → assert `false`
  - [~] 10.3 Implement `getSortedTasks(tasks, mode)` pure function
    - `'default'`: sort ascending by `createdAt`
    - `'az'`: sort by `title.toLowerCase()` ascending; tiebreak by `createdAt` ascending
    - `'za'`: sort by `title.toLowerCase()` descending; tiebreak by `createdAt` ascending
    - `'completedLast'`: incomplete first, then complete; within each group sort by `createdAt` ascending
    - `'completedFirst'`: complete first, then incomplete; within each group sort by `createdAt` ascending
    - MUST NOT mutate the input array (use spread or `.slice()` before sorting)
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_
  - [~] 10.4 Write property tests for sort correctness (Properties 10, 11, 12, 13)
    - **Property 10: Default Sort Orders by Insertion Timestamp Ascending** — Validates: Requirements 6.2
    - **Property 11: Alphabetical Sort Case-Insensitive with Timestamp Tiebreaker** — Validates: Requirements 6.3
    - **Property 12: Completion-Based Sort Groups Correctly** — Validates: Requirements 6.4, 6.5
    - **Property 13: Sort Does Not Mutate the Source Array** — Validates: Requirements 6.6
    - Generate arbitrary Task arrays with fast-check; assert ordering invariants for each sort mode; assert original array is unchanged after each call

- [~] 11. Implement TaskModule — CRUD and rendering
  - [~] 11.1 Implement `TaskModule.init()`, `addTask()`, `deleteTask()`, `toggleComplete()`
    - In `init()`: read `StorageModule.get('dashboard_tasks')`; validate with `isValidTaskArray`; on failure initialize to `[]` and call `UIModule.showWarning(...)`; call `renderList()`
    - In `addTask(title)`: trim input; validate with `isValidTaskTitle`; on failure show inline validation message; on success create Task object with `crypto.randomUUID()` (or timestamp fallback), push to `tasks`, call `StorageModule.set`, call `renderList()`, clear input field
    - In `toggleComplete(id)`: apply optimistic update; call `renderList()`; attempt `StorageModule.set`; on failure revert in-memory state, call `renderList()`, call `UIModule.showError(...)`
    - In `deleteTask(id)`: remove from `tasks` array; attempt `StorageModule.set`; on failure revert; call `renderList()`
    - _Requirements: 3.1, 3.2, 3.3, 3.5, 3.6, 5.1, 5.2, 5.3, 5.4, 9.1_
  - [~] 11.2 Write property test for addTask grows list by one (Property 6)
    - **Property 6: Adding a Task Grows the List by One**
    - **Validates: Requirements 3.2**
    - Generate a valid `tasks` array and a valid title string; call `addTask`; assert length is N+1 and last element title matches trimmed input
  - [~] 11.3 Write property test for toggleComplete involution (Property 8)
    - **Property 8: Completion Toggle Is an Involution**
    - **Validates: Requirements 5.1, 5.2**
    - Generate arbitrary Task objects; assert `toggle(toggle(task)).completed === task.completed`; assert single toggle flips the value correctly
  - [~] 11.4 Write property test for deleteTask removes exactly one (Property 9)
    - **Property 9: Deleting a Task Removes It From the List**
    - **Validates: Requirements 5.3**
    - Generate non-empty Task arrays; pick a random id; call `deleteTask`; assert resulting list has length N-1 and no item with that id
  - [~] 11.5 Implement `TaskModule.startEdit()`, `saveEdit()`, `cancelEdit()`, `renderList()`, `setSortMode()`
    - In `renderList()`: call `getSortedTasks(tasks, currentSort)` to produce display order; rebuild `#task-list` innerHTML; for `editingId !== null`, render the matching row as an `<input>` pre-filled with current title and focused
    - In `startEdit(id)`: set `editingId = id`; call `renderList()`
    - In `saveEdit(id)`: read input value from DOM; validate with `isValidTaskTitle`; on failure show inline validation message; on success call `editTask(id, newTitle)`, reset `editingId`, call `renderList()`
    - In `cancelEdit(id)`: reset `editingId`; call `renderList()`
    - In `setSortMode(mode)`: update `currentSort`; call `renderList()` (no storage write)
    - Attach sort `<select>` `change` listener calling `setSortMode(e.target.value)`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 6.1, 6.6_
  - [~] 11.6 Wire task list event delegation
    - Attach single `click` listener on `#task-list` using `e.target.closest('[data-task-id]')` to extract id
    - Route to: `.task-edit-btn` → `startEdit`, `.task-delete-btn` → `deleteTask`, `.task-checkbox` → `toggleComplete`, `.task-save-btn` → `saveEdit`, `.task-cancel-btn` → `cancelEdit`
    - Attach single `keydown` listener on `#task-list`; route `Enter` to `saveEdit`, `Escape` to `cancelEdit` for inputs within task rows
    - _Requirements: 4.1, 4.2, 4.3, 5.1, 5.2, 5.3_

- [~] 12. Checkpoint — verify task module
  - Ensure all tests pass for TaskModule (task validation, sort functions, CRUD operations). Ask the user if questions arise.

- [~] 13. Implement LinksModule
  - [~] 13.1 Implement link validation functions and `LinksModule.init()`, `addLink()`, `deleteLink()`, `renderLinks()`
    - Implement `isValidLinkLabel(label)`: trimmed length 1–50
    - Implement `isValidLinkUrl(url)`: starts with `http://` or `https://`, total length ≤ 2048
    - Implement `isValidLinkArray(data)`: validate per design spec schema
    - In `init()`: read `StorageModule.get('dashboard_links')`; validate; on failure initialize to `[]` and show warning; call `renderLinks()`
    - In `addLink(label, url)`: validate both fields; on failure show per-field inline messages, preserve form values; on success create Link object, push to `links`, attempt `StorageModule.set`; on storage failure show error and do not push to `links`; call `renderLinks()`, clear form
    - In `deleteLink(id)`: optimistically remove from `links`; attempt `StorageModule.set`; on failure revert; call `renderLinks()`
    - In `renderLinks()`: rebuild `#links-list` with `<button>` elements carrying `data-link-id`; each button opens `link.url` via `window.open(url, '_blank', 'noopener')`; add Delete control per link
    - Attach `click` listener on `#links-list` for `.link-delete-btn` routing to `deleteLink`
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 9.1_
  - [~] 13.2 Write property test for link validation invariants (Property 14)
    - **Property 14: Link Validation Invariants**
    - **Validates: Requirements 7.3**
    - Use fast-check to generate strings violating label/url constraints → assert `false`; generate valid label and url values → assert `true`
  - [~] 13.3 Write property test for addLink grows list by one (Property 15)
    - **Property 15: Adding a Link Grows the List by One**
    - **Validates: Requirements 7.2**
    - Generate a valid `links` array and valid label/url; call `addLink`; assert length is N+1 and new link matches trimmed inputs
  - [~] 13.4 Write property test for deleteLink removes exactly one (Property 16)
    - **Property 16: Deleting a Link Removes It From the List**
    - **Validates: Requirements 7.5**
    - Generate non-empty Link arrays; pick a random id; call `deleteLink`; assert length is N-1 and no item with that id remains

- [~] 14. Implement AppInit bootstrap
  - [~] 14.1 Implement `AppInit.init()` to bootstrap all modules in dependency order
    - Call in order within `DOMContentLoaded` handler: `StorageModule.init()`, `ThemeModule.init()`, `UIModule` (no separate init needed), `GreetingModule.init()`, `NotificationModule.init()`, `TimerModule.init()`, `TaskModule.init()`, `LinksModule.init()`
    - Wrap the entire bootstrap sequence in a `try/catch`; on failure render a fallback error message to `document.body`
    - _Requirements: 9.3, 12.1_
  - [~] 14.2 Verify all module `init()` calls complete and panels render correctly
    - Open `index.html` directly in a browser (file:// or local HTTP server) and confirm: greeting displays current time and date, timer shows "25:00", task list is empty or restored, links are empty or restored, theme matches OS preference or saved preference
    - Confirm no console errors on initial load
    - _Requirements: 1.7, 2.2, 3.5, 7.6, 8.3, 9.3, 12.1_

- [~] 15. Final checkpoint — all tests pass
  - Run all unit and property tests. Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for an initial working version
- Each task references specific requirements for traceability
- Checkpoints at tasks 5, 12, and 15 ensure incremental validation at natural boundaries
- Property tests validate universal correctness properties across randomly generated inputs; unit tests validate specific boundary values and edge cases
- The three-file structure (`index.html`, `css/style.css`, `js/app.js`) must be maintained throughout; no additional files should be created for production code
- All module objects live in the single `js/app.js` file; test files are a separate concern
- `getSortedTasks` must never mutate the source array — use `.slice()` before `.sort()`
- The `StorageModule.set` rethrows on failure so calling modules can implement the optimistic-update/revert pattern

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3"] },
    { "id": 2, "tasks": ["3.1", "4.1"] },
    { "id": 3, "tasks": ["3.2", "3.3", "6.1"] },
    { "id": 4, "tasks": ["6.2", "7.1", "8.1"] },
    { "id": 5, "tasks": ["7.2", "9.1", "9.3"] },
    { "id": 6, "tasks": ["7.3", "7.4", "7.5", "9.2", "9.4"] },
    { "id": 7, "tasks": ["9.5", "10.1", "10.3"] },
    { "id": 8, "tasks": ["9.6", "10.2", "10.4", "11.1"] },
    { "id": 9, "tasks": ["11.2", "11.3", "11.4", "11.5"] },
    { "id": 10, "tasks": ["11.6", "13.1"] },
    { "id": 11, "tasks": ["13.2", "13.3", "13.4", "14.1"] },
    { "id": 12, "tasks": ["14.2"] }
  ]
}
```
