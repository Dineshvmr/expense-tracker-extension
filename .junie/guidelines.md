# Project Guidelines & Workflows

## 1. Project Overview
A Chrome Extension (Manifest V3) for tracking expenses by scanning Gmail.
- **Core Stack:** Vanilla JS, HTML/CSS (No external libraries due to MV3 CSP).
- **Key Files:** 
  - `manifest.json`: Configuration and OAuth scopes.
  - `background.js`: Gmail API interaction, parsing logic, categorization.
  - `popup.js`: UI logic, storage management.
  - `styles.css`: Extension styling and overspend highlighting.

## 2. Workflows

### A. Scanning Workflow
1. User clicks "Scan Emails".
2. **Clear Action:** `popup.js` clears `chrome.storage.sync` for `spends`.
3. **Parameters:** User can specify `daysToScan` (default 30) in the UI.
4. **Auth:** `background.js` requests OAuth token.
5. **Fetch:** Query Gmail for transactional emails (debit, credit, paid, received, etc.) filtering by date (`after:YYYY/MM/DD`).
6. **Parse:** Extract merchant, amount, date, category, and **Type** (Credit/Debit).
7. **Store:** Save to storage and update UI.

### B. Categorization & Classification Logic
- **Categorization:** Uses a keyword-based dictionary for categories (Food, Shopping, etc.).
- **Classification:** Identifies "Credit" vs "Debit" based on keywords like "received/refund" vs "paid/spent/debit".
- **Highlighting:** Debits > Limit are highlighted in **Red**; Credits are highlighted in **Green**.

## 3. Best Practices

### A. Manifest V3 Security (CSP)
- **No CDNs:** All scripts and libraries must be local.
- **No Inline Scripts:** All JavaScript must be in separate `.js` files.
- **No Eval:** Use standard logic; do not use `eval()` or `new Function()`.

### B. Code Quality
- **Error Handling:** Always wrap API calls (Gmail, Storage) in try-catch blocks.
- **Modularity:** Keep parsing logic, UI updates, and storage logic in distinct functions.
- **Data Integrity:** Use unique IDs (Gmail message IDs) to prevent duplicate entries (though current workflow clears data on each scan as per user request).

### C. Performance
- **Batch Processing:** Limit scans to the last 50 emails to maintain responsiveness.
- **Efficient Storage:** Use `chrome.storage.sync` for small settings and `chrome.storage.local` if data grows large (currently using `sync` for simplicity).

## 4. Maintenance
- To update categorization, modify the `categories` object in `background.js`.
- To update the UI highlight, modify the `.overspend` class in `styles.css`.
