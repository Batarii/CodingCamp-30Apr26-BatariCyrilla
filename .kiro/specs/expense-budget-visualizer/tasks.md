# Implementation Plan: Expense & Budget Visualizer

## Overview

Build a fully client-side SPA using HTML, CSS, and Vanilla JavaScript. The app is delivered from a single `index.html`, styled by `css/style.css`, and driven by `js/app.js`. All state is held in memory and persisted to `localStorage`. Implementation follows the unidirectional data-flow architecture defined in the design document.

## Tasks

- [x] 1. Set up project structure and static HTML skeleton
  - Create `index.html` with the full DOM structure: `#theme-toggle`, `#balance-display`, `#input-form`, `#spending-limit-section`, `#sort-controls`, `#transaction-list`, and `#chart-container` as specified in the design
  - Create `css/style.css` with base styles, CSS custom properties for light/dark themes, and layout
  - Create `js/app.js` as an empty module with section comment stubs for each logical module (`StorageService`, `State`, `Validator`, `TransactionService`, `BalanceRenderer`, `ListRenderer`, `ChartRenderer`, `ThemeController`, `SpendingLimitController`, `FormController`, `SortController`)
  - Add Chart.js via CDN `<script>` tag in `index.html`
  - _Requirements: 8.4_

- [x] 2. Implement `StorageService` and `State`
  - [x] 2.1 Implement `StorageService.load()` and `StorageService.save(state)`
    - `load()` reads and JSON-parses `"expense_visualizer_state"` from `localStorage`; returns default empty state `{ transactions: [], limit: null, theme: "light" }` on any error and shows a non-blocking warning banner
    - `save(state)` serializes the full state snapshot to `localStorage` under the single key; catches quota/unavailable errors gracefully
    - _Requirements: 5.1, 5.2, 5.3, 5.4_


  - [x] 2.3 Initialize `State` object and wire `StorageService.load()` on app startup
    - Populate `State.transactions`, `State.limit`, and `State.theme` from the loaded snapshot
    - _Requirements: 5.3, 6.4, 7.3, 7.4_

- [x] 3. Implement `Validator` and `FormController`
  - [x] 3.1 Implement `Validator.validateForm(name, amount, category)`
    - Returns `{ valid: boolean, errors: string[] }`
    - Rejects empty/whitespace-only name, non-positive or NaN amount, and unset/invalid category
    - _Requirements: 1.3, 1.4_

  - [x] 3.3 Implement `FormController.handleSubmit(event)`, `FormController.reset()`, and `FormController.showErrors(errors)`
    - `handleSubmit` calls `Validator.validateForm`; on failure calls `showErrors` and returns without adding a transaction; on success delegates to `TransactionService.add` and calls `reset()`
    - `showErrors` populates `#form-error` with the error messages
    - `reset()` clears all form fields and `#form-error`
    - Attach `handleSubmit` to the `#input-form` submit event
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 4. Implement `TransactionService`
  - [x] 4.1 Implement `TransactionService.add(name, amount, category)`
    - Creates a `Transaction` object with `crypto.randomUUID()` (fallback to `Math.random` string), `createdAt: Date.now()`, trimmed name, parsed float amount, and validated category
    - Pushes to `State.transactions`, calls `StorageService.save(State)`, then triggers `BalanceRenderer.render`, `ListRenderer.render`, and `ChartRenderer.update`
    - _Requirements: 1.2, 5.1_

  - [x] 4.2 Implement `TransactionService.delete(id)`
    - Filters `State.transactions` to remove the entry with the matching `id`; calls `StorageService.save(State)`, then triggers all three renderers
    - _Requirements: 2.4, 5.2_


  - [x] 4.4 Implement `TransactionService.sort(criterion)`
    - Returns a sorted copy of `State.transactions` without mutating the stored array
    - Supports criteria: `"amount-asc"`, `"amount-desc"`, `"category-alpha"`
    - _Requirements: 2.5_


- [-] 5. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [~] 6. Implement `BalanceRenderer`
  - [~] 6.1 Implement `BalanceRenderer.render(transactions)`
    - Computes the sum of all `amount` values and writes it to `#balance-amount` formatted as a currency string (e.g., `$0.00`)
    - Handles empty list by displaying `$0.00`
    - _Requirements: 3.1, 3.2, 3.3, 3.4_


- [~] 7. Implement `ListRenderer` and `SortController`
  - [~] 7.1 Implement `ListRenderer.render(transactions, limit)`
    - Clears and rebuilds `#transaction-list` with one `<li class="transaction-item">` per transaction containing `.item-name`, `.item-amount`, `.item-category`, and a `.delete-btn[data-id]`
    - Applies an `over-limit` CSS class to any `<li>` whose `amount > limit` when `limit` is set; removes the class otherwise
    - Attaches click handlers on `.delete-btn` elements to call `TransactionService.delete(id)`
    - Shows all stored transactions on initial render (satisfies page-load requirement)
    - _Requirements: 2.1, 2.2, 2.3, 2.6_


  - [~] 7.3 Implement `SortController`
    - Attach change handlers to the sort radio inputs in `#sort-controls`
    - On change, call `TransactionService.sort(criterion)` and pass the result to `ListRenderer.render` with the current limit
    - _Requirements: 2.5_

- [~] 8. Implement `ChartRenderer`
  - [~] 8.1 Implement `ChartRenderer.update(transactions)`
    - Aggregates transactions into `CategorySummary` objects (label, total, color) using the fixed color constants from the design
    - Creates or updates a Chart.js pie chart on `#spending-chart` with category labels and totals
    - Shows `#chart-placeholder` and hides the canvas when `transactions` is empty; reverses when data exists
    - Handles Chart.js CDN unavailability without throwing errors that break other features
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_


- [~] 9. Implement `ThemeController` and `SpendingLimitController`
  - [~] 9.1 Implement `ThemeController.apply(theme)` and `ThemeController.toggle()`
    - `apply(theme)` sets a `data-theme` attribute on `<body>` (or equivalent CSS class) and updates `State.theme`; calls `StorageService.save(State)`
    - `toggle()` reads the current theme and calls `apply` with the opposite value
    - Attach `toggle()` to the `#theme-toggle` button click event
    - On startup, call `apply(State.theme)` to restore the saved theme (defaults to `"light"`)
    - _Requirements: 7.1, 7.2, 7.3, 7.4_


  - [~] 9.3 Implement `SpendingLimitController.set(value)` and `SpendingLimitController.clear()`
    - `set(value)` parses the numeric value; treats `<= 0` as "no limit"; updates `State.limit`, calls `StorageService.save(State)`, and re-renders `ListRenderer.render(State.transactions, State.limit)`
    - `clear()` sets `State.limit = null`, saves, and re-renders to remove all highlights
    - Attach `set` to the `#limit-input` change/input event and `clear` to the `#limit-clear` button click
    - On startup, restore `State.limit` and apply highlights via `ListRenderer.render`
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [~] 10. Apply CSS theming, layout, and visual polish
  - Write CSS custom properties for light and dark themes (`--bg`, `--text`, `--card-bg`, etc.) toggled via `[data-theme="dark"]` selector
  - Style `.transaction-item.over-limit` with a distinct highlight color (e.g., red border or background tint)
  - Ensure `#transaction-list` is scrollable (`overflow-y: auto` with a max-height)
  - Ensure all interactive controls are keyboard-accessible and have visible focus indicators
  - _Requirements: 2.3, 2.6, 7.1, 7.2, 8.3_

- [~] 11. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at logical milestones
- Property tests validate universal correctness properties defined in the design document
- Unit tests validate specific examples and edge cases
- The entire application is delivered from three files: `index.html`, `css/style.css`, `js/app.js`
