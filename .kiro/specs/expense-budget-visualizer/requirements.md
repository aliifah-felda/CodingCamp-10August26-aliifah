# Requirements Document

## Introduction

The Expense and Budget Visualizer is a client-side web application that enables users to track personal expense transactions, visualize spending by category, and manage a spending limit — all without a backend. The application stores data in browser Local Storage, supports light and dark themes, and is accessible on desktop, tablet, and mobile devices. It uses Vanilla JavaScript, Chart.js (via CDN) for the pie chart, and displays all monetary values in Indonesian Rupiah (IDR).

## Glossary

- **App**: The Expense and Budget Visualizer single-page web application.
- **Transaction**: A recorded expense entry consisting of an item name, a monetary amount, and a category.
- **Category**: One of three fixed classifications for a transaction: Food, Transport, or Fun.
- **Budget_Limit**: A user-defined maximum total spending amount in IDR.
- **Transaction_List**: The rendered list of all saved transactions visible in the UI.
- **Pie_Chart**: The Chart.js-based donut/pie chart displaying spending distribution by category.
- **Total_Spending**: The sum of all transaction amounts currently stored.
- **Local_Storage**: The browser's Web Storage API used to persist transactions and settings between sessions.
- **Sort_Order**: The currently selected ordering applied to the Transaction_List (amount ascending, amount descending, category A-Z, category Z-A).
- **Theme**: The active visual mode of the App, either light or dark.
- **IDR_Formatter**: The formatting utility responsible for displaying amounts as Indonesian Rupiah strings.

---

## Requirements

### Requirement 1: Add Expense Transaction

**User Story:** As a user, I want to add an expense transaction with an item name, amount, and category, so that I can record my spending.

#### Acceptance Criteria

1. THE App SHALL provide an input form containing a text field for item name (maximum 100 characters), a numeric field for amount (accepting values from 1 to 999,999,999), and a dropdown selector for category (Food, Transport, Fun).
2. WHEN the user submits the form with a non-empty item name, an amount between 1 and 999,999,999 inclusive, and a selected category, THE App SHALL add the transaction to the Transaction_List and persist it to Local_Storage.
3. WHEN the user submits the form with an empty item name, THE App SHALL display an inline validation error message and SHALL NOT add the transaction.
4. WHEN the user submits the form with an amount that is zero, negative, non-numeric, or greater than 999,999,999, THE App SHALL display an inline validation error message and SHALL NOT add the transaction.
5. WHEN the user submits the form with no category selected, THE App SHALL display an inline validation error message and SHALL NOT add the transaction.
6. WHEN a transaction is successfully added, THE App SHALL reset the item name field to empty, reset the amount field to empty, and reset the category selector to its unselected placeholder state.
7. THE IDR_Formatter SHALL format all monetary amount values as Indonesian Rupiah strings using the prefix "Rp" followed by the integer amount with period-separated thousands groups and no decimal places (e.g., 1000 → "Rp 1.000", 1500000 → "Rp 1.500.000").

---

### Requirement 2: View Transactions

**User Story:** As a user, I want to view all my recorded transactions in a list, so that I can review my spending history.

#### Acceptance Criteria

1. WHEN the user opens the transaction view, THE App SHALL render all stored transactions in the Transaction_List in reverse chronological order, each displaying item name, category, and amount formatted by the IDR_Formatter.
2. WHEN no transactions exist, THE App SHALL display an empty-state message informing the user that no transactions have been recorded.
3. WHEN the user opens the transaction view, THE App SHALL display the Total_Spending as the sum of all transaction amounts, formatted by the IDR_Formatter, in a designated summary area.
4. WHEN a transaction is added or deleted, THE App SHALL recalculate and update the Total_Spending to reflect the current sum of all remaining transaction amounts.
5. IF a transaction amount is non-numeric or missing, THEN THE App SHALL exclude that entry from the Total_Spending calculation and display an error indication on that transaction entry.

---

### Requirement 3: Delete Transaction

**User Story:** As a user, I want to delete a transaction, so that I can remove incorrect or unwanted entries.

#### Acceptance Criteria

1. THE App SHALL render a visible delete button for each transaction in the Transaction_List.
2. WHEN the user activates the delete button for a transaction, THE App SHALL remove that transaction from the Transaction_List and from Local_Storage.
3. WHEN a transaction is deleted, THE App SHALL update the Total_Spending and the Pie_Chart to reflect the removal within 300ms.
4. WHEN the last transaction is deleted, THE App SHALL display the empty-state message in the Transaction_List.
5. IF Local_Storage write fails during a delete operation, THEN THE App SHALL display a non-blocking error notification and SHALL NOT remove the transaction from the in-memory Transaction_List.

---

### Requirement 4: Spending Distribution Pie Chart

**User Story:** As a user, I want to see a pie chart of my spending by category, so that I can understand where my money goes.

#### Acceptance Criteria

1. THE App SHALL render a Pie_Chart using Chart.js (loaded via CDN) that displays one slice per category (Food, Transport, Fun), where each slice size represents that category's proportion of Total_Spending; categories with zero spending SHALL be omitted from the chart.
2. WHEN a transaction is added or deleted, THE App SHALL recalculate category totals from the current transaction set and update the Pie_Chart slices and legend without requiring a page reload.
3. WHEN no transactions exist, THE App SHALL hide the Pie_Chart canvas and display the text "No spending data to display" in the Pie_Chart area.
4. THE Pie_Chart SHALL assign a distinct, fixed color to each category: Food, Transport, and Fun.
5. THE Pie_Chart SHALL display a legend identifying each category and its corresponding color.
6. WHEN the user hovers over or taps a Pie_Chart slice, THE App SHALL display a tooltip showing the category name and its IDR-formatted total amount.

---

### Requirement 5: Sort Transactions

**User Story:** As a user, I want to sort my transactions by amount or category, so that I can find and analyze entries more easily.

#### Acceptance Criteria

1. THE App SHALL provide a sort control offering four Sort_Order options: amount low-to-high, amount high-to-low, category A-Z, and category Z-A.
2. WHEN the user selects a Sort_Order, THE App SHALL re-render the Transaction_List in the chosen order; for transactions with equal sort keys, THE App SHALL break ties by insertion order (earliest first).
3. WHILE a Sort_Order is active, THE App SHALL apply that same Sort_Order to all subsequently added transactions when rendering the Transaction_List.
4. THE App SHALL default the Sort_Order to amount low-to-high when no previous sort preference is stored.
5. WHEN the user selects a Sort_Order, THE App SHALL persist the selected Sort_Order to Local_Storage.

---

### Requirement 6: Spending Limit and Warning

**User Story:** As a user, I want to set a spending limit and receive a visual warning when I exceed it, so that I can stay within my budget.

#### Acceptance Criteria

1. THE App SHALL provide a numeric input field that allows the user to set a Budget_Limit in IDR, accepting values between 1 and 999,999,999 inclusive.
2. WHEN the user sets a Budget_Limit, THE App SHALL persist the value to Local_Storage.
3. WHILE the Total_Spending exceeds the Budget_Limit and a Budget_Limit has been set, THE App SHALL display a visually distinct warning banner in a contrasting color that is separate from the normal UI, informing the user that the spending limit has been exceeded.
4. WHILE the Total_Spending is equal to or less than the Budget_Limit, THE App SHALL NOT display the budget exceeded warning indicator.
5. WHEN the Budget_Limit input field is empty or set to zero, THE App SHALL remove the budget exceeded warning indicator and clear the stored Budget_Limit from Local_Storage.
6. IF the user enters a value that is non-numeric, zero, or negative as the Budget_Limit, THEN THE App SHALL display an inline validation error adjacent to the input field and SHALL NOT update the stored Budget_Limit.

---

### Requirement 7: Light and Dark Mode

**User Story:** As a user, I want to switch between light and dark mode, so that I can use the app comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE App SHALL provide a toggle control that switches the Theme between light and dark mode and visually indicates the currently active Theme at all times.
2. WHEN the user activates the Theme toggle, THE App SHALL apply the selected Theme to all visible UI components within 200ms and without a page reload.
3. WHEN the user activates the Theme toggle, THE App SHALL persist the active Theme selection to Local_Storage.
4. WHEN the App loads, THE App SHALL restore the previously saved Theme from Local_Storage; IF no saved Theme exists, THEN THE App SHALL apply the light Theme by default.

---

### Requirement 8: Data Persistence

**User Story:** As a user, I want my transactions and settings to be saved automatically, so that my data is available when I return to the app.

#### Acceptance Criteria

1. WHEN a transaction is added or deleted, THE App SHALL write the updated Transaction_List to Local_Storage before returning control to the user.
2. WHEN the Budget_Limit is updated, THE App SHALL write the new Budget_Limit value to Local_Storage immediately after the update.
3. WHEN the App loads, THE App SHALL read all transactions, the Budget_Limit, the active Theme, and the active Sort_Order from Local_Storage and restore the UI to the previously saved state.
4. IF Local_Storage data is missing on load, THEN THE App SHALL initialize with an empty Transaction_List, no Budget_Limit, light Theme, and default Sort_Order.
5. IF Local_Storage data fails JSON parsing or contains values of unexpected types on load, THEN THE App SHALL discard the corrupted data, initialize with safe defaults, and log a console warning without throwing an unhandled error.

---

### Requirement 9: Responsive Layout

**User Story:** As a user, I want the app to work on desktop, tablet, and mobile screens, so that I can track expenses on any device.

#### Acceptance Criteria

1. THE App SHALL use a responsive CSS layout that adapts the UI for viewport widths of 320px and above.
2. WHILE the viewport width is below 768px, THE App SHALL stack the form and Transaction_List sections vertically in a single column.
3. WHILE the viewport width is 768px or above, THE App SHALL display the form and Pie_Chart side by side in a two-column arrangement, with the Transaction_List spanning the full width below.
4. THE App SHALL ensure all interactive controls (buttons, inputs, dropdowns) have a minimum tap target size of 44x44 CSS pixels.

---

### Requirement 10: Error and Empty State Handling

**User Story:** As a user, I want the app to handle unexpected situations gracefully, so that errors do not disrupt my workflow.

#### Acceptance Criteria

1. IF Local_Storage is unavailable (e.g., storage quota exceeded or access denied), THEN THE App SHALL display a non-blocking toast notification at the top of the viewport informing the user that data cannot be saved, without interrupting the current user interaction.
2. IF Chart.js fails to load from CDN, THEN THE App SHALL display the text "Chart unavailable. Please check your internet connection." in the Pie_Chart area.
3. WHEN the App initializes with no transactions in Local_Storage, THE App SHALL display the empty-state message in the Transaction_List and display the Pie_Chart area in its empty state as defined in Requirement 4, criterion 3.
