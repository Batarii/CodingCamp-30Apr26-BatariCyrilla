# Requirements Document

## Introduction

The Expense & Budget Visualizer is a client-side web application that allows users to track personal expenses, manage a transaction list, and visualize spending distribution by category. The application runs entirely in the browser with no backend server, persisting all data via the browser's Local Storage API. It is built with HTML, CSS, and Vanilla JavaScript, and is usable as a standalone web page or browser extension.

## Glossary

- **App**: The Expense & Budget Visualizer web application.
- **Transaction**: A single expense entry consisting of an item name, a monetary amount, and a category.
- **Category**: A classification label for a transaction. Supported values are: Food, Transport, Fun.
- **Transaction_List**: The scrollable UI component that displays all stored transactions.
- **Balance_Display**: The UI component at the top of the App that shows the total of all transaction amounts.
- **Input_Form**: The UI form component used to enter and submit new transactions.
- **Chart**: The pie chart UI component that visualizes spending distribution by category.
- **Storage**: The browser's Local Storage API used to persist transaction data client-side.
- **Theme_Toggle**: The UI control that switches the App between dark mode and light mode.
- **Spending_Limit**: A user-configurable monetary threshold used to highlight transactions that exceed it.

---

## Requirements

### Requirement 1: Transaction Input

**User Story:** As a user, I want to fill in a form with an item name, amount, and category so that I can record a new expense transaction.

#### Acceptance Criteria

1. THE Input_Form SHALL provide a text field for the item name, a numeric field for the amount, and a dropdown selector for the category (Food, Transport, Fun).
2. WHEN the user submits the Input_Form with all fields filled and a valid positive amount, THE App SHALL add the transaction to the Transaction_List and persist it to Storage.
3. IF the user submits the Input_Form with one or more empty fields, THEN THE Input_Form SHALL display a validation error message identifying the missing fields and SHALL NOT add a transaction.
4. IF the user submits the Input_Form with an amount that is not a positive number, THEN THE Input_Form SHALL display a validation error message and SHALL NOT add a transaction.
5. WHEN a transaction is successfully added, THE Input_Form SHALL reset all fields to their default empty state.

---

### Requirement 2: Transaction List

**User Story:** As a user, I want to see a scrollable list of all my recorded transactions so that I can review my spending history.

#### Acceptance Criteria

1. THE Transaction_List SHALL display each transaction's item name, amount, and category.
2. WHILE transactions are stored in Storage, THE Transaction_List SHALL display all stored transactions on page load.
3. THE Transaction_List SHALL be scrollable when the number of transactions exceeds the visible area.
4. WHEN the user clicks the delete control on a transaction, THE App SHALL remove that transaction from the Transaction_List and from Storage.
5. WHEN the user selects a sort option, THE Transaction_List SHALL reorder transactions by the selected criterion (amount ascending, amount descending, or category alphabetically) without modifying the stored order.
6. WHERE a Spending_Limit has been configured, THE Transaction_List SHALL visually highlight each transaction whose amount exceeds the Spending_Limit.

---

### Requirement 3: Total Balance Display

**User Story:** As a user, I want to see my total spending balance at the top of the page so that I always know how much I have spent in total.

#### Acceptance Criteria

1. THE Balance_Display SHALL show the sum of all transaction amounts, formatted as a currency value.
2. WHEN a transaction is added, THE Balance_Display SHALL update to reflect the new total without requiring a page reload.
3. WHEN a transaction is deleted, THE Balance_Display SHALL update to reflect the new total without requiring a page reload.
4. WHILE no transactions exist, THE Balance_Display SHALL show a total of zero.

---

### Requirement 4: Spending Distribution Chart

**User Story:** As a user, I want to see a pie chart of my spending by category so that I can understand where my money is going.

#### Acceptance Criteria

1. THE Chart SHALL render a pie chart displaying the proportion of total spending for each category that has at least one transaction.
2. WHEN a transaction is added, THE Chart SHALL update to reflect the new spending distribution without requiring a page reload.
3. WHEN a transaction is deleted, THE Chart SHALL update to reflect the new spending distribution without requiring a page reload.
4. WHILE no transactions exist, THE Chart SHALL display an empty or placeholder state.
5. THE Chart SHALL label each segment with its corresponding category name.

---

### Requirement 5: Data Persistence

**User Story:** As a user, I want my transactions to be saved between sessions so that I do not lose my data when I close or refresh the browser.

#### Acceptance Criteria

1. WHEN a transaction is added, THE App SHALL write the updated transaction list to Storage immediately.
2. WHEN a transaction is deleted, THE App SHALL write the updated transaction list to Storage immediately.
3. WHEN the App is loaded, THE App SHALL read all transactions from Storage and restore the Transaction_List, Balance_Display, and Chart to reflect the stored data.
4. IF Storage is unavailable or returns a parse error, THEN THE App SHALL initialize with an empty transaction list and display a non-blocking warning message to the user.

---

### Requirement 6: Spending Limit Configuration

**User Story:** As a user, I want to set a spending limit so that I can visually identify transactions that exceed my budget threshold.

#### Acceptance Criteria

1. THE App SHALL provide an input field where the user can enter a numeric Spending_Limit value.
2. WHEN the user sets a Spending_Limit, THE Transaction_List SHALL immediately apply visual highlighting to all transactions whose amount exceeds the Spending_Limit.
3. WHEN the user clears or resets the Spending_Limit, THE Transaction_List SHALL remove all spending-limit highlights.
4. WHEN the App is loaded, THE App SHALL restore the previously configured Spending_Limit from Storage if one was saved.

---

### Requirement 7: Dark / Light Mode Toggle

**User Story:** As a user, I want to switch between dark and light display modes so that I can use the App comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE App SHALL provide a Theme_Toggle control that switches the visual theme between dark mode and light mode.
2. WHEN the user activates the Theme_Toggle, THE App SHALL apply the selected theme to all visible UI components immediately.
3. WHEN the App is loaded, THE App SHALL restore the previously selected theme from Storage if one was saved.
4. IF no theme preference is stored, THEN THE App SHALL apply the light mode theme by default.

---

### Requirement 8: Performance and Compatibility

**User Story:** As a user, I want the App to load quickly and respond without lag so that my experience is smooth and efficient.

#### Acceptance Criteria

1. THE App SHALL load and render all UI components within 2 seconds on a standard broadband connection.
2. WHEN the user adds or deletes a transaction, THE App SHALL update the Transaction_List, Balance_Display, and Chart within 200 milliseconds.
3. THE App SHALL function correctly in the current stable releases of Chrome, Firefox, Edge, and Safari.
4. THE App SHALL be structured with exactly one CSS file in the css/ directory and exactly one JavaScript file in the js/ directory.
