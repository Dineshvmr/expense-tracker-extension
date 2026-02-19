# Gmail Expense Tracker Chrome Extension (Manifest V3)

> [!WARNING]
> **Ongoing Experimental Code:** This project is a work in progress and is currently in an experimental state. It is not intended for production use and may contain bugs or incomplete features.

A Chrome extension that scans your Gmail for receipts/invoices, categorizes spends, and notifies you if a single spend exceeds your set limit.

## Core Features
- **Gmail Scan:** Automatically fetches recent emails related to payments/receipts.
- **Auto-Categorization:** Uses keywords to categorize spends into Food, Shopping, Transport, etc.
- **Overspend Notifications:** Real-time Chrome notifications when a limit is breached.
- **Dashboard:** Simple UI with a summary table and a bar chart (Chart.js).
- **India-Focused:** Default currency is ₹ (Rupees).

## Installation Instructions
1.  **Download/Clone** this project to your local machine.
2.  Open Chrome and navigate to `chrome://extensions/`.
3.  Enable **Developer mode** (toggle in the top right).
4.  Click **Load unpacked** and select the `expense-tracker-extension` folder.
5.  (Optional but Recommended) Pin the extension for easy access.

## OAuth Setup (Required for Real Gmail Access)
To use actual Gmail data instead of mock data:
1.  Go to the [Google Cloud Console](https://console.cloud.google.com/).
2.  Create a new project.
3.  Navigate to **APIs & Services > Library** and enable **Gmail API**.
4.  Navigate to **APIs & Services > OAuth consent screen**. Configure it (Internal for testing).
5.  Navigate to **APIs & Services > Credentials**.
6.  Click **Create Credentials > OAuth client ID**.
7.  Select **Chrome extension** as the application type.
8.  Get your Extension ID from `chrome://extensions/` and paste it into the "Item ID" field.
9.  Copy the generated **Client ID** and paste it into `manifest.json` under `oauth2.client_id`.
10. Reload the extension.

## Development & Mock Data
If no OAuth token is available (e.g., during initial setup), the extension will automatically fall back to **Mock Data** so you can see the UI and functionality immediately.

## Files
- `manifest.json`: Extension configuration.
- `popup.html/js/css`: The main user interface.
- `background.js`: Handles API calls, parsing, and notifications.
- `content.js`: (Optional) Injects a scan button directly into Gmail.
- `icons/`: Extension icons.
