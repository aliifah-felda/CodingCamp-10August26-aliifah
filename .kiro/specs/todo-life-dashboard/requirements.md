 # Requirements Document

## Introduction

The To-Do List Life Dashboard is a client-side web application that serves as a personal productivity hub. It combines a greeting panel with real-time date and time, a Pomodoro focus timer, a task manager, a quick-links launcher, and a light/dark mode toggle — all within a single HTML page. All user data is persisted using the browser's Local Storage API with no backend server required. The application is built with plain HTML, CSS, and Vanilla JavaScript, and must run in any modern browser.

## Glossary

- **Dashboard**: The single-page web application described in this document.
- **Greeting_Panel**: The UI section that displays the current time, date, and a time-of-day greeting.
- **Focus_Timer**: The Pomodoro-style countdown timer component.
- **Pomodoro_Session**: A single countdown interval configured by the user (default: 25 minutes).
- **Task_Manager**: The UI section that allows the user to create, edit, complete, sort, and delete tasks.
- **Task**: A single to-do item stored in Local Storage with at least a title and a completion status.
- **Quick_Links**: The UI section that displays user-defined shortcut buttons linking to external URLs.
- **Link**: A single shortcut entry consisting of a label and a URL.
- **Theme**: The visual color scheme of the Dashboard, either Light or Dark.
- **Local_Storage**: The browser's `localStorage` API used for all client-side data persistence.
- **User**: The person interacting with the Dashboard in a browser.

---

## Requirements

### Requirement 1: Real-Time Greeting Panel

**User Story:** As a user, I want to see the current time, date, and a contextual greeting when I open the Dashboard, so that I have an immediate sense of the time of day without checking elsewhere.

#### Acceptance Criteria

1. THE Greeting_Panel SHALL display the current local time in HH:MM format, updated every 60 seconds.
2. THE Greeting_Panel SHALL display the current local date including the full weekday name, day, month, and year (e.g., "Monday, 10 August 2026").
3. WHEN the local hour is between 05:00 and 11:59 (inclusive), THE Greeting_Panel SHALL display the greeting "Good Morning".
4. WHEN the local hour is between 12:00 and 17:59 (inclusive), THE Greeting_Panel SHALL display the greeting "Good Afternoon".
5. WHEN the local hour is between 18:00 and 21:59 (inclusive), THE Greeting_Panel SHALL display the greeting "Good Evening".
6. WHEN the local hour is between 22:00 and 04:59 (inclusive), THE Greeting_Panel SHALL display the greeting "Good Night".
7. WHEN the Dashboard page is loaded or reloaded, THE Greeting_Panel SHALL render the current time, date, and greeting immediately without requiring any user interaction.
8. IF the browser cannot retrieve local time (e.g., Date API throws), THEN THE Greeting_Panel SHALL display a static fallback message (e.g., "Time unavailable") and continue rendering the rest of the Dashboard normally.

---

### Requirement 2: Focus Timer (Pomodoro)

**User Story:** As a user, I want a Pomodoro-style countdown timer with Start, Stop, and Reset controls, so that I can manage focused work sessions and stay productive.

#### Acceptance Criteria

1. THE Focus_Timer SHALL display the remaining time in MM:SS format, where MM is zero-padded to two digits (range 00–99) and SS is zero-padded to two digits (range 00–59).
2. THE Focus_Timer SHALL initialise showing "25:00" when the page is first loaded and no saved Pomodoro_Session duration exists in Local_Storage.
3. WHEN the user activates the Start control, THE Focus_Timer SHALL begin counting down one second per real second, updating the display every second.
4. WHEN the user activates the Stop control during an active countdown, THE Focus_Timer SHALL pause the countdown and retain the remaining time displayed.
5. WHEN the user activates the Start control while the countdown is already active, THE Focus_Timer SHALL ignore the activation and continue counting without resetting.
6. WHEN the user activates the Reset control, THE Focus_Timer SHALL stop any active countdown and restore the display to the currently configured Pomodoro_Session duration.
7. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL stop automatically, display an on-screen alert banner within the Dashboard viewport, and — where the browser Notification API is permitted — also send a browser notification. The alert SHALL remain visible until dismissed by the user.
8. WHEN the user changes the Pomodoro_Session duration using the duration input field and confirms the change, THE Focus_Timer SHALL stop any active countdown, update the configured duration, and reset the display to the new duration.
9. IF the user enters a Pomodoro_Session duration less than 1 minute or greater than 120 minutes, THEN THE Focus_Timer SHALL reject the input, retain the previously configured duration, and display an inline validation message indicating the accepted range (1–120 minutes).
10. IF the user enters a non-integer value (e.g., "1.5") for the Pomodoro_Session duration, THEN THE Focus_Timer SHALL reject the input, retain the previously configured duration, and display an inline validation message indicating that only whole-minute values are accepted.

---

### Requirement 3: Task Manager — Adding and Displaying Tasks

**User Story:** As a user, I want to add tasks and see them listed on the Dashboard, so that I can track what needs to be done.

#### Acceptance Criteria

1. THE Task_Manager SHALL provide a text input field (maximum 255 characters) and an Add button for creating new tasks.
2. WHEN the user submits a task title containing at least 1 non-whitespace character via the Add button or the Enter key, THE Task_Manager SHALL append the new Task to the bottom of the task list and persist it to Local_Storage within 500 milliseconds.
3. IF the user attempts to submit an empty task title or a whitespace-only title, THEN THE Task_Manager SHALL reject the submission, display an inline validation message below the input field, and not add a Task.
4. THE Task_Manager SHALL display each Task showing its title as plain text and its completion status as a checkbox (checked = complete, unchecked = incomplete).
5. WHEN the page is loaded or reloaded, THE Task_Manager SHALL read tasks from Local_Storage and restore them in their original insertion order within 500 milliseconds.
6. IF Local_Storage is unavailable or contains unparseable task data on load, THEN THE Task_Manager SHALL display an empty task list and show a non-blocking error message informing the user that saved tasks could not be restored.

---

### Requirement 4: Task Manager — Editing Tasks

**User Story:** As a user, I want to edit existing task titles inline, so that I can correct mistakes or update task descriptions without deleting and re-adding tasks.

#### Acceptance Criteria

1. WHEN the user activates the Edit control on a Task, THE Task_Manager SHALL replace the task title display with an editable text input pre-filled with the current title and set focus to that input field.
2. WHEN the user confirms the edit (by pressing Enter or activating a Save control) and the new title contains 1 to 255 non-whitespace characters, THE Task_Manager SHALL update the Task title, return to the display view, and persist the change to Local_Storage.
3. WHEN the user cancels the edit (by pressing Escape or activating a Cancel control), THE Task_Manager SHALL discard changes and return the Task to its display view without modifying Local_Storage.
4. IF the user attempts to confirm an edit with an empty or whitespace-only title, THEN THE Task_Manager SHALL reject the change, retain the input field in its active state, and display an inline validation message indicating the title cannot be empty.
5. IF the user attempts to confirm an edit with a title exceeding 255 characters, THEN THE Task_Manager SHALL reject the change, retain the input field in its active state, and display an inline validation message indicating the maximum allowed length.

---

### Requirement 5: Task Manager — Completing and Deleting Tasks

**User Story:** As a user, I want to mark tasks as done and delete tasks I no longer need, so that I can keep my list current and decluttered.

#### Acceptance Criteria

1. WHEN the user activates the completion control (checkbox) on an incomplete Task, THE Task_Manager SHALL set the Task's status to complete, apply strikethrough styling to the task title, and persist the updated status to Local_Storage within 500 milliseconds.
2. WHEN the user activates the completion control (checkbox) on a completed Task, THE Task_Manager SHALL set the Task's status to incomplete, remove the strikethrough styling from the task title, and persist the updated status to Local_Storage within 500 milliseconds.
3. WHEN the user activates the Delete control on a Task, THE Task_Manager SHALL remove the Task from the displayed list and from Local_Storage within 500 milliseconds.
4. IF a Local_Storage write fails during a completion toggle or deletion, THEN THE Task_Manager SHALL display a non-blocking error message, revert the Task to its previous state in the UI, and leave Local_Storage unchanged.

---

### Requirement 6: Task Manager — Sorting Tasks

**User Story:** As a user, I want to sort my task list, so that I can organise tasks in the order most useful to me.

#### Acceptance Criteria

1. THE Task_Manager SHALL provide a sort control with the following options: "Default (Date Added)", "Alphabetical (A–Z)", "Alphabetical (Z–A)", "Completed Last", and "Completed First".
2. WHEN the user selects "Default (Date Added)", THE Task_Manager SHALL order the displayed task list from the earliest-added Task to the most-recently-added Task (ascending by insertion timestamp).
3. WHEN the user selects "Alphabetical (A–Z)" or "Alphabetical (Z–A)", THE Task_Manager SHALL order the displayed task list using case-insensitive lexicographic comparison of task titles; tasks with identical titles SHALL be ordered by insertion timestamp ascending as a tiebreaker.
4. WHEN the user selects "Completed Last", THE Task_Manager SHALL display all incomplete tasks before all complete tasks; within each group tasks SHALL be ordered by insertion timestamp ascending.
5. WHEN the user selects "Completed First", THE Task_Manager SHALL display all complete tasks before all incomplete tasks; within each group tasks SHALL be ordered by insertion timestamp ascending.
6. WHEN any sort option is applied, THE Task_Manager SHALL reorder only the displayed task list without modifying the stored task data in Local_Storage.

---

### Requirement 7: Quick Links

**User Story:** As a user, I want to save and launch favourite website shortcuts from the Dashboard, so that I can reach my most-used sites with a single click.

#### Acceptance Criteria

1. THE Quick_Links SHALL provide an input form with a label field (1–50 characters) and a URL field (1–2048 characters) for adding a new Link.
2. WHEN the user submits the form with a valid label and a valid URL (starting with `http://` or `https://`), THE Quick_Links SHALL add the Link as a visible button displaying the label text and persist it to Local_Storage.
3. IF the user submits the form with an empty label, a label exceeding 50 characters, an empty URL, or a URL not starting with `http://` or `https://`, THEN THE Quick_Links SHALL reject the submission, preserve the entered values in the form fields, and display a per-field inline validation message indicating the specific error.
4. WHEN the user activates a Link button, THE Quick_Links SHALL open the associated URL in a new browser tab, leaving the Dashboard open in the current tab.
5. THE Quick_Links SHALL provide a Delete control for each Link that, when activated, removes the Link from the display and from Local_Storage within 300 milliseconds.
6. WHEN the page is loaded, THE Quick_Links SHALL restore all persisted Links from Local_Storage and display them as buttons.
7. IF Local_Storage is unavailable or a write operation fails when adding or deleting a Link, THEN THE Quick_Links SHALL display a non-blocking error message and not apply any partial state changes to Local_Storage.

---

### Requirement 8: Light and Dark Mode Toggle

**User Story:** As a user, I want to switch between a light and a dark colour scheme, so that I can choose the visual style that suits my environment or preference.

#### Acceptance Criteria

1. THE Dashboard SHALL provide a toggle control that switches the Theme between Light and Dark, and SHALL display a visual indicator (e.g., icon or label) reflecting the currently active Theme.
2. WHEN the user activates the toggle, THE Dashboard SHALL apply the selected Theme to all UI components within 100 milliseconds without a page reload.
3. WHEN the page is loaded, THE Dashboard SHALL restore the persisted Theme preference from Local_Storage and apply it to all UI components within 200 milliseconds.
4. WHEN no Theme preference is found in Local_Storage, THE Dashboard SHALL apply the Theme that matches the user's operating system preference (via `prefers-color-scheme` media query).
5. WHEN no Theme preference is found in Local_Storage and the `prefers-color-scheme` media query is unavailable or returns no preference, THE Dashboard SHALL default to the Light Theme.
6. IF a Local_Storage write fails when saving the Theme preference, THE Dashboard SHALL apply the selected Theme for the current session without showing an error message, and attempt no further writes for that session.

---

### Requirement 9: Data Persistence and Storage

**User Story:** As a user, I want my tasks, links, timer settings, and theme preference to survive page reloads, so that I never lose my data unexpectedly.

#### Acceptance Criteria

1. THE Dashboard SHALL store all Task data, Link data, Pomodoro_Session duration, and Theme preference in Local_Storage using distinct, namespaced keys (e.g., `dashboard_tasks`, `dashboard_links`, `dashboard_timer_duration`, `dashboard_theme`) to avoid collisions with other applications.
2. WHEN any Task, Link, Pomodoro_Session duration, or Theme preference is created, updated, or deleted, THE Dashboard SHALL persist the change to Local_Storage within 500 milliseconds of the triggering action.
3. WHEN the page is loaded, THE Dashboard SHALL read all persisted data from Local_Storage and restore the UI to reflect the last saved state within 1000 milliseconds.
4. IF Local_Storage is unavailable or throws an error during a read or write operation, THEN THE Dashboard SHALL display a non-blocking warning message that does not prevent access to any Dashboard functionality, and continue operating with in-memory state for the current session.
5. IF data retrieved from Local_Storage fails schema validation (e.g., is not valid JSON or is missing required fields), THEN THE Dashboard SHALL discard the corrupted data, initialise that data type to its default empty state, and display a non-blocking warning message informing the user that the data could not be restored.

---

### Requirement 10: Single-File Asset Structure

**User Story:** As a developer, I want the project to follow a strict single-file-per-asset-type rule, so that the codebase stays clean, readable, and easy to maintain.

#### Acceptance Criteria

1. THE Dashboard SHALL reference exactly one external CSS file using a `<link>` element in the `<head>`, with the path `css/style.css` relative to `index.html`.
2. THE Dashboard SHALL reference exactly one external JavaScript file using a `<script>` element, with the path `js/app.js` relative to `index.html`.
3. THE Dashboard SHALL be delivered as a single `index.html` file that links the CSS and JavaScript files described above.
4. THE `index.html` file SHALL NOT contain any `<style>` elements or inline `style` attributes for visual presentation rules.
5. THE `index.html` file SHALL NOT contain any `<script>` elements with inline JavaScript code.

---

### Requirement 11: Browser Compatibility

**User Story:** As a user, I want the Dashboard to work correctly in any modern browser without additional plugins or configuration, so that I can use it regardless of which browser I prefer.

#### Acceptance Criteria

1. THE Dashboard SHALL function correctly in the latest stable release of Chrome, Firefox, Edge, and Safari without requiring browser plugins or extensions.
2. THE Dashboard SHALL use only Web APIs available natively in Chrome, Firefox, Edge, and Safari (Local Storage, `Date`, `setInterval`, and the `Notification` API where supported).
3. WHERE the browser Notification API is not permitted or not available, THE Dashboard SHALL fall back to a visible on-screen alert banner within the Dashboard viewport when a Pomodoro_Session ends.
4. WHERE any Web API used by the Dashboard is not supported by a listed browser, THE Dashboard SHALL degrade gracefully by disabling only the affected feature and displaying a non-blocking informational message, leaving all other features fully operational.

---

### Requirement 12: Performance

**User Story:** As a user, I want the Dashboard to load instantly and respond to my interactions without any perceptible delay, so that it never slows down my workflow.

#### Acceptance Criteria

1. THE Dashboard SHALL complete initial page load and render all UI components within 2 seconds on a connection with a minimum download speed of 10 Mbps.
2. WHEN the user interacts with any control (add task, toggle theme, start timer, etc.), THE Dashboard SHALL reflect the change in the UI within 100 milliseconds of the interaction event.
3. THE Dashboard SHALL NOT make any external network requests during normal operation; all scripts, styles, fonts, and other assets SHALL be served from local or bundled sources.
4. IF the initial page load exceeds 2 seconds, THE Dashboard SHALL display a loading indicator within the viewport and recover to a fully functional state without requiring a manual page reload.
