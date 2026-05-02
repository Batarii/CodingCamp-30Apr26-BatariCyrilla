# Design Document — Expense & Budget Visualizer

## Overview

The Expense & Budget Visualizer is a fully client-side single-page application (SPA) built with HTML, CSS, and Vanilla JavaScript. It requires no build step, no server, and no framework. All state is held in memory during a session and persisted to the browser's `localStorage` API between sessions.

The application lets users:
- Record expense transactions (name, amount, category)
- Review and sort a scrollable transaction list
- Monitor a live total balance
- Visualize category spending via a Chart.js pie chart
- Configure a per-transaction spending limit with visual highlights
- Toggle between dark and light themes

The entire UI is delivered from a single `index.html` file, styled by `css/style.css`, and driven by `js/app.js`.

---

## Architecture

The application follows a **unidirectional data-flow** pattern without a framework:

```
User Action
    │
    ▼
Event Handler (js/app.js)
    │
    ├─► State Mutation  (in-memory array + limit + theme)
    │
    ├─► Storage Write   (localStorage)
    │
    └─► UI Render       (DOM update + Chart.js update)
```

There is no virtual DOM. Every state change triggers a targeted re-render of the affected UI regions (transaction list, balance display, chart). Full re-renders are avoided where possible to stay within the 200 ms update budget.

### Module Boundaries (within js/app.js)

Although everything lives in one file, the code is organized into clearly separated logical sections:

| Section | Responsibility |
|---|---|
| `StorageService` | Read/write/parse localStorage; surface errors gracefully |
| `State` | In-memory single source of truth (transactions array, limit, theme) |
| `Validator` | Pure input validation functions |
| `TransactionService` | Add / delete / sort transactions; keeps State and Storage in sync |
| `BalanceRenderer` | Compute and render the total balance |
| `ListRenderer` | Render the transaction list DOM; apply spending-limit highlights |
| `ChartRenderer` | Manage the Chart.js instance; update on data change |
| `ThemeController` | Apply and persist theme preference |
| `SpendingLimitController` | Read, persist, and apply the spending limit |
| `FormController` | Handle form submission, validation feedback, and reset |
| `SortController` | Handle sort-option changes and trigger list re-render |

---

## Components and Interfaces

### index.html — DOM Structure

```
<body>
  ├── #theme-toggle          (button)
  ├── #balance-display       (section > span#balance-amount)
  ├── #input-form            (form)
  │     ├── #item-name       (input[type=text])
  │     ├── #item-amount     (input[type=number])
  │     ├── #item-category   (select: Food | Transport | Fun)
  │     ├── #form-error      (div, validation messages)
  │     └── [submit button]
  ├── #spending-limit-section
  │     ├── #limit-input     (input[type=number])
  │     └── #limit-clear     (button)
  ├── #sort-controls         (fieldset > radio inputs)
  ├── #transaction-list      (ul, scrollable)
  │     └── .transaction-item (li × N)
  │           ├── .item-name
  │           ├── .item-amount
  │           ├── .item-category
  │           └── .delete-btn (button[data-id])
  └── #chart-container
        ├── #spending-chart  (canvas)
        └── #chart-placeholder (p, shown when empty)
</body>
```

### Public Function Signatures (js/app.js)

```js
// StorageService
StorageService.load()                  // → { transactions: Transaction[], limit: number|null, theme: string }
StorageService.save(state)             // → void  (writes full state snapshot)

// Validator
Validator.validateForm(name, amount, category)  // → { valid: boolean, errors: string[] }

// TransactionService
TransactionService.add(name, amount, category)  // → Transaction
TransactionService.delete(id)                   // → void
TransactionService.sort(criterion)              // → Transaction[]  (sorted copy, does not mutate stored order)

// BalanceRenderer
BalanceRenderer.render(transactions)            // → void

// ListRenderer
ListRenderer.render(transactions, limit)        // → void

// ChartRenderer
ChartRenderer.update(transactions)              // → void

// ThemeController
ThemeController.apply(theme)                    // → void
ThemeController.toggle()                        // → void

// SpendingLimitController
SpendingLimitController.set(value)              // → void
SpendingLimitController.clear()                 // → void

// FormController
FormController.handleSubmit(event)              // → void
FormController.reset()                          // → void
FormController.showErrors(errors)               // → void
```

---

## Data Models

### Transaction

```js
/**
 * @typedef {Object} Transaction
 * @property {string}  id        - UUID v4 generated at creation time (crypto.randomUUID())
 * @property {string}  name      - Item name (non-empty, trimmed)
 * @property {number}  amount    - Positive number (stored as float, displayed as currency)
 * @property {string}  category  - One of: "Food" | "Transport" | "Fun"
 * @property {number}  createdAt - Unix timestamp (Date.now()) for stable ordering
 */
```

### AppState (in-memory)

```js
/**
 * @typedef {Object} AppState
 * @property {Transaction[]} transactions - Master list in insertion order
 * @property {number|null}   limit        - Spending limit threshold; null = not set
 * @property {string}        theme        - "light" | "dark"
 */
```

### localStorage Schema

All data is stored under a single key `"expense_visualizer_state"` as a JSON string:

```json
{
  "transactions": [
    {
      "id": "uuid-v4",
      "name": "Coffee",
      "amount": 4.50,
      "category": "Food",
      "createdAt": 1700000000000
    }
  ],
  "limit": 20,
  "theme": "light"
}
```

Using a single key simplifies atomic writes and avoids partial-state corruption across multiple keys.

### Category Aggregation (for Chart)

```js
/**
 * @typedef {Object} CategorySummary
 * @property {string}   label  - Category name
 * @property {number}   total  - Sum of amounts for this category
 * @property {string}   color  - Hex color assigned to this category
 */
```

Category colors are fixed constants:

| Category  | Color   |
|-----------|---------|
| Food      | #FF6384 |
| Transport | #36A2EB |
| Fun       | #FFCE56 |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Transaction persistence round-trip

*For any* valid transaction added to the app, serializing the state to localStorage and then deserializing it should produce a transaction list that contains an entry with the same name, amount, and category as the original.

**Validates: Requirements 5.1, 5.3**

---

### Property 2: Balance equals sum of amounts

*For any* non-empty list of transactions, the value displayed by the Balance_Display shall equal the arithmetic sum of all transaction amounts in that list.

**Validates: Requirements 3.1, 3.2, 3.3**

---

### Property 3: Validation rejects invalid inputs

*For any* form submission where the name is empty, the amount is non-positive, or the category is unset, the validator shall return `valid: false` and the transaction list shall remain unchanged.

**Validates: Requirements 1.3, 1.4**

---

### Property 4: Delete removes exactly one transaction

*For any* transaction list containing a transaction with a given id, deleting that id shall produce a list that does not contain that id and whose length is exactly one less than the original.

**Validates: Requirements 2.4, 5.2**

---

### Property 5: Sort does not mutate stored order

*For any* transaction list and any sort criterion, applying a sort shall return a reordered copy such that the master stored list remains in its original insertion order.

**Validates: Requirements 2.5**

---

### Property 6: Spending-limit highlight invariant

*For any* transaction list and any configured spending limit L, every transaction whose amount > L shall be marked as over-limit, and every transaction whose amount ≤ L shall not be marked as over-limit.

**Validates: Requirements 2.6, 6.2**

---

### Property 7: Chart category totals match transaction data

*For any* transaction list, the sum of all category totals used to render the chart shall equal the sum of all transaction amounts.

**Validates: Requirements 4.1, 4.2, 4.3**

---

### Property 8: Theme toggle is idempotent per value

*For any* theme value T applied twice in succession, the resulting theme shall equal T (applying the same theme twice does not cycle to a different theme).

**Validates: Requirements 7.2**

---

## Error Handling

| Scenario | Handling |
|---|---|
| localStorage unavailable (private browsing, quota exceeded) | `StorageService.load()` catches the exception, returns default empty state; a non-blocking banner is shown to the user |
| localStorage contains malformed JSON | `JSON.parse` error is caught; app initializes with empty state and shows warning banner |
| `crypto.randomUUID()` unavailable (very old browser) | Fallback: `Math.random().toString(36).slice(2)` used as id |
| Amount field receives non-numeric input | HTML `type="number"` prevents most cases; `Validator` additionally checks `isNaN` and `<= 0` |
| Chart.js CDN unavailable | `<canvas>` remains visible but chart is not rendered; no JS error propagates to break other features |
| User enters a spending limit of 0 or negative | Treated as "no limit" — highlights are cleared |

