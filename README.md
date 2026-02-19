# Gmail Expense Tracker Project

This repository contains the **Gmail Expense Tracker**, a Chrome Extension (Manifest V3) designed to help users track their expenses directly from their Gmail inbox.

## Project Structure

The repository is organized as follows:

- **`expense-tracker-extension/`**: The core Chrome Extension source code.
  - `manifest.json`: Extension configuration and OAuth scopes.
  - `background.js`: Gmail API interaction, parsing logic, and categorization.
  - `popup.html` / `popup.js`: User interface and logic.
  - `styles.css`: Extension styling.
  - `icons/`: Extension icons.
- **`src/`**: Contains auxiliary source code (e.g., Java samples).
- **`README.md`**: This high-level overview.

## Getting Started

To explore the extension, please refer to the detailed documentation and installation instructions located in the [extension directory](./expense-tracker-extension/README.md).

### Quick Setup (Extension)
1. Navigate to `chrome://extensions/` in your Chrome browser.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the `expense-tracker-extension` folder.

## Features
- **Gmail Scanning**: Extracts transactional data from emails.
- **Auto-Categorization**: Keywords-based classification (Food, Shopping, etc.).
- **Credit/Debit Detection**: Identifies refunds versus payments.
- **Visual Highlighting**: Color-coded spend tracking in the UI.

---
> [!NOTE]
> This project is currently in an experimental state. Refer to the [Extension README](./expense-tracker-extension/README.md) for full details on OAuth setup and development.
