# Design Document: To-Do List Life Dashboard

## Overview

The To-Do List Life Dashboard is a fully client-side, single-page web application built with plain HTML5, CSS3, and Vanilla JavaScript — no frameworks, no build tools, no external network requests. The entire application is delivered as three files: `index.html`, `css/style.css`, and `js/app.js`.

The application is structured as a collection of independent, loosely-coupled UI modules that share a central state object and a unified Local Storage layer. Each module owns its own DOM subtree, event listeners, and render logic. Modules communicate only through the shared state and explicit function calls — there is no global event bus or pub/sub system.

**Key design decisions:**

- **No framework**: Vanilla JS keeps the bundle size at zero and removes all external dependencies, satisfying the "no external network requests" and "load within 2 seconds" constraints.
- **Module pattern via IIFEs / named objects**: Code is organized into logical module objects (e.g., `GreetingModule`, `TimerModule`, `TaskModule`) within the single `js/app.js` file, providing clear namespacing without a module bundler.
- **CSS custom properties for theming**: A single `:root` block defines all color tokens. Switching themes is a single `data-theme` attribute change on `<html>`, avoiding any JS style manipulation.
- **Event delegation**: A small number of top-level event listeners handle all dynamic UI interactions, keeping listener management trivial.
- **Defensive Local Storage**: All reads and writes are wrapped in `try/catch`; corrupted data is discarded and defaults are applied.

---

## Architecture

### High-Level Structure

```
index.html              ← single entry point, semantic HTML skeleton
css/
  style.css             ← all visual rules, CSS custom properties, responsive layout
js/
  app.js                ← all application logic, organized into module objects
```

### Module Dependency Graph

```
app.js
│
├── StorageModule         ← low-level Local Storage read/write with error handling
│
├── GreetingModule        ← clock tick, date format, greeting logic
│   └── depends on: StorageModule (none — reads only from Date API)
│
├── TimerModule           ← countdown timer, notifications, duration config
│   └── depends on: StorageModule, NotificationModule
│
├── TaskModule            ← CRUD, sort, inline edit
│   └── depends on: StorageModule
│
├── LinksModule           ← add/delete quick links
│   └── depends on: StorageModule
│
├── ThemeModule           ← light/dark toggle, OS preference detection
│   └── depends on: StorageModule
│
├── NotificationModule    ← Notification API with alert banner fallback
│
└── AppInit               ← bootstrap: calls init() on every module in order
```

### Initialization Flow

```
DOMContentLoaded
  └── AppInit.init()
        ├── StorageModule.init()        (no-op, validates availability)
        ├── ThemeModule.init()          (apply saved/OS theme)
        ├── GreetingModule.init()       (render + start 60s tick)
        ├── TimerModule.init()          (restore saved duration, render)
        ├── TaskModule.init()           (load tasks, render list)
        └── LinksModule.init()          (load links, render buttons)
```

All `init()` calls complete synchronously within the same microtask queue tick. Local Storage reads happen once at startup. There are no async module initializations that could create race conditions.

---

## Components and Interfaces

### 1. Greeting Module (`GreetingModule`)

**Responsibility:** Display time, date, and time-of-day greeting. Refresh every 60 seconds.

**DOM target:** `#greeting-panel`

**Public interface:**
```js
GreetingModule = {
  init(),          // first render + start interval
  render(),        // reads Date, updates DOM (called by interval)
  stop(),          // clears interval (for testing/cleanup)
}
```

**Internal logic:**
- `getGreeting(hour)` → maps hour (0–23) to greeting string
- `formatTime(date)` → `HH:MM` with `padStart(2, '0')`
- `formatDate(date)` → `"Weekday, DD Month YYYY"` using `toLocaleDateString` with explicit options to avoid locale ambiguity
- `setInterval(render, 60_000)` started in `init()`
- Entire `render()` wrapped in `try/catch`; on error renders fallback text

**Greeting mapping:**
```
05–11 → "Good Morning"
12–17 → "Good Afternoon"
18–21 → "Good Evening"
22–23, 00–04 → "Good Night"
```

---

### 2. Timer Module (`TimerModule`)

**Responsibility:** Pomodoro countdown with Start/Stop/Reset controls and configurable duration.

**DOM target:** `#focus-timer`

**Public interface:**
```js
TimerModule = {
  init(),             // restore saved duration, render initial display
  start(),            // begin countdown (idempotent if already running)
  stop(),             // pause countdown
  reset(),            // stop + restore to configured duration
  setDuration(mins),  // validate, update config, stop + reset, persist
  tick(),             // internal: decrement, update display, check 00:00
}
```

**Internal state:**
```js
{
  intervalId: null,       // setInterval handle; null means stopped
  remainingSeconds: 1500, // current countdown value
  configuredMinutes: 25,  // user-set duration in minutes
}
```

**Key behaviors:**
- `start()` checks `intervalId !== null` — if already running, returns immediately (idempotent)
- `tick()` decrements `remainingSeconds`; when it reaches 0, calls `stop()` then `NotificationModule.notify('Pomodoro complete!')`
- `setDuration(mins)` validates range 1–120 and integer-only; on failure renders validation message and returns without side effects
- Duration persisted via `StorageModule.set('dashboard_timer_duration', mins)` on every successful `setDuration()` call

**Display format:** `Math.floor(remaining / 60).toString().padStart(2,'0') + ':' + (remaining % 60).toString().padStart(2,'0')`

---

### 3. Task Module (`TaskModule`)

**Responsibility:** Full CRUD for tasks, inline editing, completion toggle, sort.

**DOM target:** `#task-manager`

**Public interface:**
```js
TaskModule = {
  init(),                      // load from storage, render
  addTask(title),              // validate, create Task object, persist, render
  editTask(id, newTitle),      // validate, update in-memory + storage, render
  deleteTask(id),              // remove from array + storage, render
  toggleComplete(id),          // flip completed, persist, render
  setSortMode(mode),           // update currentSort, re-render (no storage write)
  renderList(),                // re-render entire list based on currentSort
}
```

**Internal state:**
```js
{
  tasks: Task[],          // canonical in-memory array (insertion order)
  currentSort: 'default', // current sort mode key
  editingId: null,        // id of task currently in edit mode (null = none)
}
```

**Task creation:** `addTask` trims input, validates non-empty after trim and ≤255 chars, then creates a `Task` object with a UUID and current timestamp, pushes to `tasks`, calls `StorageModule.set('dashboard_tasks', tasks)`, calls `renderList()`.

**Edit flow:** Clicking Edit sets `editingId`, re-renders the row with an `<input>` pre-filled with the current title. Save validates and calls `editTask()`. Escape calls a cancel that resets `editingId` and re-renders.

**Sort:** `renderList()` builds a display copy via `getSortedTasks(tasks, currentSort)` — this copy is only used for rendering; the `tasks` array itself is never mutated by sorting.

---

### 4. Links Module (`LinksModule`)

**Responsibility:** Add/delete quick-link buttons that open in a new tab.

**DOM target:** `#quick-links`

**Public interface:**
```js
LinksModule = {
  init(),             // load from storage, render
  addLink(label, url), // validate, persist, render
  deleteLink(id),      // remove, persist, render
  renderLinks(),       // re-render all link buttons
}
```

**Validation:**
- `label`: trimmed, 1–50 characters
- `url`: must start with `http://` or `https://`, max 2048 characters
- Per-field inline validation messages shown below each field

---

### 5. Theme Module (`ThemeModule`)

**Responsibility:** Apply and persist light/dark theme.

**DOM target:** Toggle button `#theme-toggle`; theme applied to `document.documentElement`

**Public interface:**
```js
ThemeModule = {
  init(),       // read storage → OS preference → default Light, apply
  toggle(),     // flip theme, apply, persist
  apply(theme), // sets data-theme="light"|"dark" on <html>
}
```

**Priority chain (init):**
1. `StorageModule.get('dashboard_theme')` — if valid value (`'light'` or `'dark'`), use it
2. `window.matchMedia('(prefers-color-scheme: dark)').matches` — if true, use `'dark'`
3. Default: `'light'`

**Apply mechanism:** `document.documentElement.setAttribute('data-theme', theme)` — pure CSS does the rest via `[data-theme="dark"]` selectors. No JS style manipulation.

---

### 6. Storage Module (`StorageModule`)

**Responsibility:** Centralized, safe Local Storage access with schema validation.

**Public interface:**
```js
StorageModule = {
  init(),                // test availability, set isAvailable flag
  get(key),              // JSON.parse with try/catch; returns null on failure
  set(key, value),       // JSON.stringify + localStorage.setItem with try/catch
  remove(key),           // localStorage.removeItem with try/catch
  isAvailable: Boolean,  // set during init()
}
```

**Availability test (init):**
```js
try {
  localStorage.setItem('__test__', '1');
  localStorage.removeItem('__test__');
  isAvailable = true;
} catch {
  isAvailable = false;
  UIModule.showWarning('Local Storage is unavailable. Data will not be persisted.');
}
```

**Schema validation:** Each module is responsible for validating the shape of data returned by `StorageModule.get()`. StorageModule only guarantees valid JSON parsing or `null`.

---

### 7. Notification Module (`NotificationModule`)

**Responsibility:** Send browser notification when timer completes; fall back to alert banner.

**Public interface:**
```js
NotificationModule = {
  init(),             // request permission if supported
  notify(message),    // send browser notification OR show alert banner
  showBanner(msg),    // create/display dismissible banner in DOM
  dismissBanner(),    // remove banner from DOM
}
```

**Flow:**
```
notify(message)
  ├── if Notification not supported → showBanner(message)
  ├── if permission === 'granted'   → new Notification(message) + showBanner(message)
  └── if permission !== 'granted'  → showBanner(message)
```

The alert banner is always shown (even alongside a browser notification) so it is visible within the Dashboard viewport regardless of whether the browser tab is in focus.

---

### 8. Event Handling Architecture (Event Delegation)

Rather than attaching listeners to each dynamic element, two top-level delegated listeners handle all UI interactions within the task list and link list:

```js
// Task list delegation
document.getElementById('task-list').addEventListener('click', (e) => {
  const taskId = e.target.closest('[data-task-id]')?.dataset.taskId;
  if (!taskId) return;
  if (e.target.matches('.task-edit-btn'))     TaskModule.startEdit(taskId);
  if (e.target.matches('.task-delete-btn'))   TaskModule.deleteTask(taskId);
  if (e.target.matches('.task-checkbox'))     TaskModule.toggleComplete(taskId);
  if (e.target.matches('.task-save-btn'))     TaskModule.saveEdit(taskId);
  if (e.target.matches('.task-cancel-btn'))   TaskModule.cancelEdit(taskId);
});

// Quick links delegation
document.getElementById('links-list').addEventListener('click', (e) => {
  const linkId = e.target.closest('[data-link-id]')?.dataset.linkId;
  if (!linkId) return;
  if (e.target.matches('.link-delete-btn'))   LinksModule.deleteLink(linkId);
});
```

Keyboard events (`keydown`) on `input` elements within the task list are handled with a single delegated listener on `#task-list` checking `e.key === 'Enter'` and `e.key === 'Escape'`.

Static controls (add buttons, sort select, theme toggle, timer buttons) get direct listeners attached once during each module's `init()`.

---

## Data Models

### Task

```js
/**
 * @typedef {Object} Task
 * @property {string}  id          - UUID v4 (crypto.randomUUID() or fallback)
 * @property {string}  title       - Task text (1–255 chars, trimmed)
 * @property {boolean} completed   - Completion status
 * @property {number}  createdAt   - Unix timestamp ms (Date.now()) — insertion order
 */
```

**Storage key:** `dashboard_tasks`
**Storage format:** JSON array of Task objects
**Schema validation on load:**
```js
function isValidTaskArray(data) {
  if (!Array.isArray(data)) return false;
  return data.every(t =>
    typeof t.id === 'string' && t.id.length > 0 &&
    typeof t.title === 'string' && t.title.length >= 1 && t.title.length <= 255 &&
    typeof t.completed === 'boolean' &&
    typeof t.createdAt === 'number'
  );
}
```
If validation fails, the entire array is discarded and initialized to `[]`.

---

### Link

```js
/**
 * @typedef {Object} Link
 * @property {string} id        - UUID v4
 * @property {string} label     - Display text (1–50 chars, trimmed)
 * @property {string} url       - Full URL starting with http:// or https:// (max 2048 chars)
 * @property {number} createdAt - Unix timestamp ms
 */
```

**Storage key:** `dashboard_links`
**Storage format:** JSON array of Link objects
**Schema validation on load:**
```js
function isValidLinkArray(data) {
  if (!Array.isArray(data)) return false;
  return data.every(l =>
    typeof l.id === 'string' && l.id.length > 0 &&
    typeof l.label === 'string' && l.label.length >= 1 && l.label.length <= 50 &&
    typeof l.url === 'string' && /^https?:\/\//.test(l.url) && l.url.length <= 2048 &&
    typeof l.createdAt === 'number'
  );
}
```

---

### TimerConfig

```js
/**
 * @typedef {Object} TimerConfig
 * @property {number} durationMinutes - Integer, 1–120
 */
```

**Storage key:** `dashboard_timer_duration`
**Storage format:** Plain JSON number (not an object wrapper)
**Schema validation on load:**
```js
function isValidTimerDuration(value) {
  return typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 120;
}
```
On failure, default is `25`.

---

### Theme

```js
/**
 * @typedef {'light' | 'dark'} Theme
 */
```

**Storage key:** `dashboard_theme`
**Storage format:** JSON string `"light"` or `"dark"`
**Schema validation on load:**
```js
function isValidTheme(value) {
  return value === 'light' || value === 'dark';
}
```
On failure, fall through to OS preference detection.

---

### Local Storage Key Summary

| Key                       | Type           | Default    |
|---------------------------|----------------|------------|
| `dashboard_tasks`         | Task[]         | `[]`       |
| `dashboard_links`         | Link[]         | `[]`       |
| `dashboard_timer_duration`| number (1–120) | `25`       |
| `dashboard_theme`         | `'light'`\|`'dark'` | OS preference → `'light'` |

---

## CSS Architecture (`css/style.css`)

### Custom Properties (Tokens)

All color, spacing, and typography values are defined as CSS custom properties on `:root`. Theme switching is achieved by overriding color tokens under `[data-theme="dark"]`:

```css
:root {
  /* Colors — Light theme defaults */
  --color-bg:           #f5f5f5;
  --color-surface:      #ffffff;
  --color-text-primary: #1a1a1a;
  --color-text-muted:   #666666;
  --color-accent:       #4f46e5;
  --color-accent-hover: #4338ca;
  --color-border:       #e0e0e0;
  --color-error:        #dc2626;
  --color-success:      #16a34a;
  --color-complete-fg:  #9ca3af;

  /* Spacing scale */
  --space-xs: 0.25rem;
  --space-sm: 0.5rem;
  --space-md: 1rem;
  --space-lg: 1.5rem;
  --space-xl: 2rem;

  /* Typography */
  --font-family:      system-ui, -apple-system, sans-serif;
  --font-size-sm:     0.875rem;
  --font-size-base:   1rem;
  --font-size-lg:     1.25rem;
  --font-size-xl:     1.5rem;
  --font-size-timer:  3rem;

  /* Effects */
  --transition-theme: background-color 100ms ease, color 100ms ease;
  --radius-sm:        0.25rem;
  --radius-md:        0.5rem;
  --shadow-card:      0 1px 3px rgba(0,0,0,0.12);
}

[data-theme="dark"] {
  --color-bg:           #121212;
  --color-surface:      #1e1e1e;
  --color-text-primary: #e8e8e8;
  --color-text-muted:   #a0a0a0;
  --color-accent:       #818cf8;
  --color-accent-hover: #6366f1;
  --color-border:       #333333;
  --color-error:        #f87171;
  --color-success:      #4ade80;
  --color-complete-fg:  #4b5563;
}
```

The `transition: var(--transition-theme)` applied to `body` ensures theme changes happen within 100ms as required.

### Layout

The main dashboard uses **CSS Grid** for the panel layout:

```css
.dashboard-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: var(--space-lg);
  padding: var(--space-xl);
  max-width: 1200px;
  margin: 0 auto;
}
```

Within each panel, **Flexbox** handles internal alignment (header row, form rows, task items, link buttons).

### Responsive Design

- `auto-fit` + `minmax(320px, 1fr)` causes the grid to collapse from multi-column to single-column automatically at narrow viewports — no explicit breakpoints needed for the basic layout.
- The timer display uses `font-size: var(--font-size-timer)` which scales via `clamp()` at small screens.
- Touch targets for all interactive controls are sized to a minimum of 44×44px per WCAG 2.5.5.

### Strikethrough for Completed Tasks

```css
.task-item.completed .task-title {
  text-decoration: line-through;
  color: var(--color-complete-fg);
}
```

---

## Error Handling

### Taxonomy of Error Conditions

| Scenario | Handling | User Feedback |
|---|---|---|
| `localStorage` unavailable | Set `isAvailable = false`; operate in-memory | Non-blocking warning banner |
| JSON parse failure on load | Discard data, use default | Non-blocking warning banner per data type |
| Schema validation failure on load | Discard data, use default | Non-blocking warning banner per data type |
| `localStorage.setItem` throws (e.g., quota) | Catch error, revert UI to previous state | Non-blocking error banner |
| Timer duration out of range | Reject input, keep previous value | Inline validation message |
| Task/Link validation failure | Reject input, keep form values | Inline validation messages per field |
| Date API unavailable | Render fallback text | Static message in Greeting Panel |
| Notification API unavailable | Skip notification request | No message — silent degradation |
| Page load > 2s (slow device) | Show loading indicator | Loading spinner in viewport |

### Non-Blocking Error/Warning Banner

A reusable `UIModule.showMessage(text, level)` function creates a dismissible banner at the top of the viewport:

```js
UIModule = {
  showMessage(text, level = 'error') {
    // level: 'error' | 'warning' | 'info'
    const banner = document.createElement('div');
    banner.className = `message-banner message-banner--${level}`;
    banner.setAttribute('role', 'alert');
    banner.setAttribute('aria-live', 'polite');
    banner.textContent = text;
    // add dismiss button
    document.body.prepend(banner);
    // auto-dismiss after 6s for non-error levels
  }
}
```

The banner uses `role="alert"` so screen readers announce it without keyboard focus disruption.

### Local Storage Write Failure — Revert Pattern

```js
async function toggleComplete(id) {
  const task = tasks.find(t => t.id === id);
  const previousCompleted = task.completed;
  task.completed = !task.completed;   // optimistic update
  renderList();                       // show change immediately
  try {
    StorageModule.set('dashboard_tasks', tasks);
  } catch {
    task.completed = previousCompleted; // revert in-memory
    renderList();                       // re-render reverted state
    UIModule.showMessage('Could not save. Please try again.', 'error');
  }
}
```

---

## Testing Strategy

### Overview

The application uses a dual testing approach:
- **Unit tests**: Verify specific behaviors with concrete examples, edge cases, and validation logic
- **Property-based tests**: Verify universal properties across randomly generated inputs

Given that core logic (task sorting, greeting selection, timer formatting, URL validation, schema validation) consists of pure functions with clear input/output behavior, property-based testing is well-suited for this feature.

### Recommended Libraries

| Type | Library | Rationale |
|---|---|---|
| Test runner | [Vitest](https://vitest.dev/) | Zero-config, fast, native ESM support |
| Property-based testing | [fast-check](https://fast-check.io/) | Mature JS PBT library with rich arbitraries |

### File Structure

```
js/
  app.js
tests/
  unit/
    greeting.test.js        ← getGreeting(), formatTime(), formatDate()
    timer.test.js           ← setDuration validation, formatDisplay()
    task.test.js            ← addTask validation, sortTasks(), isValidTaskArray()
    links.test.js           ← addLink validation, isValidLinkArray()
    storage.test.js         ← get/set/schema validation helpers
  property/
    greeting.property.js    ← Property 1 (greeting coverage)
    timer.property.js       ← Property 2 (timer display format)
    task.property.js        ← Properties 3, 4, 5, 6, 7 (task operations)
    links.property.js       ← Property 8 (link validation invariants)
    storage.property.js     ← Property 9 (storage round-trip)
```

### Pure Functions Under Test

The following functions in `js/app.js` are designed as pure functions with no DOM or storage side effects, making them directly testable:

| Function | Module |
|---|---|
| `getGreeting(hour)` | GreetingModule |
| `formatTime(date)` | GreetingModule |
| `formatDate(date)` | GreetingModule |
| `formatTimerDisplay(seconds)` | TimerModule |
| `isValidTimerDuration(value)` | TimerModule |
| `isValidTaskTitle(title)` | TaskModule |
| `isValidTaskArray(data)` | TaskModule |
| `getSortedTasks(tasks, mode)` | TaskModule |
| `isValidLinkLabel(label)` | LinksModule |
| `isValidLinkUrl(url)` | LinksModule |
| `isValidLinkArray(data)` | LinksModule |
| `isValidTheme(value)` | ThemeModule |

### Property Test Configuration

Each property test runs a minimum of **100 iterations** (fast-check default is 100). Each test is tagged with a comment referencing the design property.

Example:
```js
// Feature: todo-life-dashboard, Property 1: Greeting coverage is exhaustive and partition-complete
it('Property 1: greeting covers all 24 hours', () => {
  fc.assert(
    fc.property(fc.integer({ min: 0, max: 23 }), (hour) => {
      const greeting = getGreeting(hour);
      return ['Good Morning', 'Good Afternoon', 'Good Evening', 'Good Night']
        .includes(greeting);
    }),
    { numRuns: 100 }
  );
});
```

### Unit Test Focus Areas

- Specific validation boundary values (e.g., duration = 1, 120, 0, 121, 1.5)
- DOM interaction snapshots (Greeting Panel renders correct structure)
- Local Storage unavailable scenario (mock `localStorage` to throw)
- Timer completion callback fires at exactly `remainingSeconds === 0`
- Sort stability: tasks with identical titles keep insertion-order relative order

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

---

### Property 1: Greeting Exhaustive Coverage

*For any* integer hour in the range 0–23, `getGreeting(hour)` SHALL return exactly one of the four valid greeting strings ("Good Morning", "Good Afternoon", "Good Evening", "Good Night"), and the returned greeting SHALL match the correct time-of-day partition: hours 5–11 → "Good Morning", hours 12–17 → "Good Afternoon", hours 18–21 → "Good Evening", hours 22–23 and 0–4 → "Good Night".

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 2: Time Display Format Invariant

*For any* valid `Date` object, `formatTime(date)` SHALL return a string matching the pattern `HH:MM` where HH is a zero-padded integer in the range 00–23 and MM is a zero-padded integer in the range 00–59.

**Validates: Requirements 1.1**

---

### Property 3: Timer Display Format Invariant

*For any* integer number of seconds in the range 0–7200 (representing 0 to 120 minutes), `formatTimerDisplay(seconds)` SHALL return a string matching the pattern `MM:SS` where MM is a zero-padded integer in the range 00–99 and SS is a zero-padded integer in the range 00–59, and the numeric value represented SHALL equal the input seconds (i.e., `MM * 60 + SS === seconds`).

**Validates: Requirements 2.1**

---

### Property 4: Timer Duration Validation

*For any* value, `isValidTimerDuration(value)` SHALL return `true` if and only if the value is an integer in the closed range [1, 120], and SHALL return `false` for all values outside this range (including non-integers, non-numbers, values less than 1, and values greater than 120).

**Validates: Requirements 2.9, 2.10**

---

### Property 5: Task Title Validation

*For any* string, `isValidTaskTitle(title)` SHALL return `true` if and only if the trimmed string contains at least 1 non-whitespace character and the trimmed length is at most 255 characters, and SHALL return `false` for any whitespace-only string, empty string, or string whose trimmed length exceeds 255 characters.

**Validates: Requirements 3.3, 4.2, 4.4, 4.5**

---

### Property 6: Adding a Task Grows the List by One

*For any* task list of length N and *any* valid task title (passing `isValidTaskTitle`), calling `addTask(title)` SHALL produce a task list of length N+1, and the final element of the new list SHALL have a title equal to the trimmed input title.

**Validates: Requirements 3.2**

---

### Property 7: Task Storage Round-Trip Preserves Content and Order

*For any* array of valid Task objects, serializing via `StorageModule.set('dashboard_tasks', tasks)` and then deserializing via `StorageModule.get('dashboard_tasks')` followed by schema validation SHALL produce an array that is deep-equal to the original array, with all fields (`id`, `title`, `completed`, `createdAt`) intact and the original insertion order preserved.

**Validates: Requirements 3.5, 9.2, 9.3**

---

### Property 8: Completion Toggle Is an Involution

*For any* Task object, applying `toggleComplete` twice SHALL return the Task to its original `completed` value — i.e., `toggle(toggle(task)).completed === task.completed`. Furthermore, a single toggle on an incomplete task SHALL produce `completed = true`, and a single toggle on a complete task SHALL produce `completed = false`.

**Validates: Requirements 5.1, 5.2**

---

### Property 9: Deleting a Task Removes It From the List

*For any* non-empty task list containing a Task with a given `id`, calling `deleteTask(id)` SHALL produce a new task list that contains no Task with that `id`, and the resulting list length SHALL be exactly N−1 where N was the original length.

**Validates: Requirements 5.3**

---

### Property 10: Default Sort Orders by Insertion Timestamp Ascending

*For any* array of Task objects with distinct `createdAt` values, `getSortedTasks(tasks, 'default')` SHALL return an array where for every consecutive pair of tasks at indices i and i+1, `tasks[i].createdAt <= tasks[i+1].createdAt`.

**Validates: Requirements 6.2**

---

### Property 11: Alphabetical Sort Uses Case-Insensitive Lexicographic Order with Timestamp Tiebreaker

*For any* array of Task objects, `getSortedTasks(tasks, 'az')` SHALL return an array where for every consecutive pair at indices i and i+1, `tasks[i].title.toLowerCase() <= tasks[i+1].title.toLowerCase()`, and for tasks with identical lowercase titles, `tasks[i].createdAt <= tasks[i+1].createdAt`. The `'za'` mode SHALL produce the reverse ordering of titles while preserving the same tiebreaker.

**Validates: Requirements 6.3**

---

### Property 12: Completion-Based Sort Groups Correctly by Status and Timestamp

*For any* array of Task objects, `getSortedTasks(tasks, 'completedLast')` SHALL return an array where all tasks with `completed = false` appear before all tasks with `completed = true`, and within each group tasks are ordered by `createdAt` ascending. `getSortedTasks(tasks, 'completedFirst')` SHALL return the symmetric arrangement where `completed = true` tasks appear first.

**Validates: Requirements 6.4, 6.5**

---

### Property 13: Sort Does Not Mutate the Source Array

*For any* array of Task objects and *any* valid sort mode, calling `getSortedTasks(tasks, mode)` SHALL NOT modify the original `tasks` array — the original array's length, element order, and element field values SHALL be identical before and after the call.

**Validates: Requirements 6.6**

---

### Property 14: Link Validation Invariants

*For any* value, `isValidLinkLabel(label)` SHALL return `true` if and only if the trimmed label is a string with length 1–50, and `isValidLinkUrl(url)` SHALL return `true` if and only if the url is a string starting with `http://` or `https://` with total length at most 2048 characters. Both functions SHALL return `false` for any input that violates these constraints.

**Validates: Requirements 7.3**

---

### Property 15: Adding a Link Grows the List by One

*For any* links list of length N and *any* valid label/URL pair (both passing their respective validators), calling `addLink(label, url)` SHALL produce a links list of length N+1, and the new link SHALL have a `label` and `url` matching the trimmed inputs.

**Validates: Requirements 7.2**

---

### Property 16: Deleting a Link Removes It From the List

*For any* non-empty links list containing a Link with a given `id`, calling `deleteLink(id)` SHALL produce a new list that contains no Link with that `id`, and the resulting list length SHALL be exactly N−1.

**Validates: Requirements 7.5**

---

### Property 17: Theme Toggle Is an Involution

*For any* valid theme value (`'light'` or `'dark'`), applying the toggle operation twice SHALL return the original theme value. A single toggle on `'light'` SHALL produce `'dark'`, and a single toggle on `'dark'` SHALL produce `'light'`.

**Validates: Requirements 8.1, 8.2**

---

### Property 18: Schema Validators Reject Invalid Data and Accept Valid Data

*For any* object with missing required fields, wrong field types, or out-of-range values, the corresponding schema validator (`isValidTaskArray`, `isValidLinkArray`, `isValidTimerDuration`, `isValidTheme`) SHALL return `false`. *For any* object that satisfies all field type constraints and value range constraints defined in the data models, the validator SHALL return `true`.

**Validates: Requirements 9.4, 9.5**
