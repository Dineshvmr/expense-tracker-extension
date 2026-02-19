// Mock data for development
const MOCK_SPENDS = [
  { id: '1', amount: 450.00, merchant: 'Amazon', date: new Date().toISOString(), category: 'Shopping' },
  { id: '2', amount: 120.50, merchant: 'Swiggy', date: new Date().toISOString(), category: 'Food' },
  { id: '3', amount: 600.00, merchant: 'Uber', date: new Date().toISOString(), category: 'Transport' }
];

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'scanEmails') {
    handleScanEmails(request.daysToScan || 30, sendResponse);
    return true; // Keep message channel open for async response
  }
});

async function handleScanEmails(daysToScan, sendResponse) {
  try {
    const token = await getAuthToken();
    if (!token) {
      console.warn('No OAuth token found or login cancelled. Using mock data.');
      // Add 'mock-' prefix to IDs to differentiate them
      const mockSpendsWithIds = MOCK_SPENDS.map(s => ({ ...s, id: 'mock-' + s.id, type: 'Debit' }));
      const spends = await processSpends(mockSpendsWithIds, true);
      sendResponse({ 
        success: true, 
        spends: spends, 
        isMock: true,
        error: "Could not authenticate with Gmail. Showing mock data."
      });
      return;
    }

    const messages = await listMessages(token, daysToScan);
    const parsedSpends = [];

    for (const msg of messages) {
      const details = await getMessageDetails(token, msg.id);
      const parsed = parseEmail(details);
      if (parsed) {
        parsedSpends.push(parsed);
      }
    }

    const finalSpends = await processSpends(parsedSpends, false);
    sendResponse({ success: true, spends: finalSpends });

  } catch (error) {
    console.error('Scan failed:', error);
    if (error.message.includes('OAuth')) {
        const mockSpendsWithIds = MOCK_SPENDS.map(s => ({ ...s, id: 'mock-' + s.id, type: 'Debit' }));
        const spends = await processSpends(mockSpendsWithIds, true);
        sendResponse({ success: true, spends: spends, error: error.message + " (Showing mock data)" });
    } else {
        sendResponse({ success: false, error: error.message });
    }
  }
}

function getAuthToken() {
  return new Promise((resolve, reject) => {
    chrome.identity.getAuthToken({ interactive: true }, (token) => {
      if (chrome.runtime.lastError) {
        resolve(null); // Return null instead of rejecting to allow mock fallback
      } else {
        resolve(token);
      }
    });
  });
}

async function listMessages(token, daysToScan) {
  // Calculate date for 'after:' filter
  const date = new Date();
  date.setDate(date.getDate() - daysToScan);
  const dateStr = date.toISOString().split('T')[0].replace(/-/g, '/');

  // Refined search query: handle both credit and debit keywords
  const q = encodeURIComponent(`(subject:(debit OR credit OR paid OR payment OR spent OR transaction OR "order confirmed" OR "order placed" OR "bill" OR "received") OR "debited" OR "credited") AND ("₹" OR "Rs" OR "INR" OR "$") after:${dateStr}`);
  const response = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${q}&maxResults=50`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await response.json();
  return data.messages || [];
}

async function getMessageDetails(token, id) {
  const response = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return await response.json();
}

function parseEmail(details) {
  const snippet = details.snippet || "";
  const payload = details.payload;
  const headers = payload.headers;
  
  const subject = headers.find(h => h.name === 'Subject')?.value || "";
  const from = headers.find(h => h.name === 'From')?.value || "";
  const dateStr = headers.find(h => h.name === 'Date')?.value || "";

  // 1. Transactional check: Ensure the email actually sounds like a spend or income
  const debitKeywords = ['debit', 'paid', 'spent', 'payment', 'transaction', 'charged', 'purchased', 'order confirmed', 'order placed', 'receipt'];
  const creditKeywords = ['credit', 'received', 'refund', 'added', 'credited'];
  
  const content = (subject + " " + snippet).toLowerCase();
  
  let type = 'Debit';
  const isDebit = debitKeywords.some(kw => content.includes(kw));
  const isCredit = creditKeywords.some(kw => content.includes(kw));
  
  if (isCredit) {
    type = 'Credit';
  } else if (!isDebit) {
    return null; // Not a transaction we care about
  }

  // 2. Try to find the amount
  const amountRegex = /(?:₹|Rs\.?|INR|\$)\s?([\d,]+\.?\d{0,2})/i;
  const textToScan = content.replace(/\s+/g, ' ');
  const match = textToScan.match(amountRegex);
  
  if (!match) {
    // Fallback: search for "Total: 123.45" style if keywords are strong
    const fallbackRegex = /(?:total|amount|price|received)[:\s]*(?:₹|Rs\.?|INR|\$)?\s?([\d,]+\.\d{2})/i;
    const fallbackMatch = textToScan.match(fallbackRegex);
    if (fallbackMatch) {
      return createSpendObject(details.id, fallbackMatch[1], from, subject, dateStr, type);
    }
    return null;
  }

  return createSpendObject(details.id, match[1], from, subject, dateStr, type);
}

function createSpendObject(id, amountStr, from, subject, dateStr, type = 'Debit') {
  const amount = parseFloat(amountStr.replace(/,/g, ''));
  if (isNaN(amount) || amount === 0) return null;

  const merchant = extractMerchant(from, subject);
  const category = categorizeMerchant(merchant, subject);

  return {
    id: id,
    amount,
    merchant,
    date: new Date(dateStr).toISOString(),
    category,
    type
  };
}

function extractMerchant(from, subject) {
  const combined = (from + " " + subject).toLowerCase();
  
  if (combined.includes('amazon')) return 'Amazon';
  if (combined.includes('swiggy')) return 'Swiggy';
  if (combined.includes('zomato')) return 'Zomato';
  if (combined.includes('uber')) return 'Uber';
  if (combined.includes('ola')) return 'Ola';
  if (combined.includes('flipkart')) return 'Flipkart';
  if (combined.includes('blinkit')) return 'Blinkit';
  if (combined.includes('bigbasket')) return 'BigBasket';
  if (combined.includes('netflix')) return 'Netflix';
  if (combined.includes('spotify')) return 'Spotify';
  if (combined.includes('apple')) return 'Apple';
  if (combined.includes('google')) return 'Google';
  
  // Try to extract name from "Name <email@addr.com>"
  const nameMatch = from.match(/^"?(.*?)"?\s?<.*?>$/);
  let name = nameMatch ? nameMatch[1] : from;
  
  // Clean up common suffixes
  name = name.replace(/no-?reply/gi, '').replace(/support/gi, '').trim();
  
  return name || 'Unknown Merchant';
}

function categorizeMerchant(merchant, subject) {
  const m = merchant.toLowerCase();
  const s = subject.toLowerCase();
  const combined = m + " " + s;
  
  // Categorization Rules
  const categories = {
    'Food': ['swiggy', 'zomato', 'blinkit', 'bigbasket', 'food', 'restaurant', 'grocery', 'pizza', 'kfc', 'mcdonald', 'starbucks', 'dunzo', 'zepto'],
    'Shopping': ['amazon', 'flipkart', 'order', 'shopping', 'purchase', 'myntra', 'ajio', 'nykaa', 'meesho', 'fashion', 'retail'],
    'Transport': ['uber', 'ola', 'ride', 'trip', 'cab', 'taxi', 'rapido', 'indigo', 'airasia', 'irctc', 'railway', 'metro', 'petrol', 'fuel', 'shell'],
    'Subscriptions': ['netflix', 'spotify', 'apple', 'google', 'subscription', 'youtube', 'prime video', 'disney', 'hotstar', 'microsoft', 'adobe', 'icloud', 'bill'],
    'Entertainment': ['pvr', 'bookmyshow', 'movies', 'theatre', 'gaming', 'steam', 'playstation', 'xbox'],
    'Health': ['pharmacy', 'hospital', 'doctor', 'apollo', 'pharmeasy', '1mg', 'health', 'medical']
  };

  for (const [category, keywords] of Object.entries(categories)) {
    if (keywords.some(kw => combined.includes(kw))) {
      return category;
    }
  }
  
  return 'General';
}

async function processSpends(newSpends, isMock = false) {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['spendLimit', 'spends'], (data) => {
      const limit = data.spendLimit || 500;
      let existingSpends = data.spends || [];
      
      // If we've got REAL spends now, remove any MOCK data that was previously stored
      if (!isMock) {
        existingSpends = existingSpends.filter(s => !s.id.startsWith('mock-'));
      }
      
      // Merge unique spends
      const allSpendsMap = new Map();
      existingSpends.forEach(s => allSpendsMap.set(s.id, s));
      
      // Add new ones and check for overspends
      newSpends.forEach(spend => {
        // We use the ID to check if it's new. If it's not in our map, it's a NEW spend.
        const isAlreadyStored = allSpendsMap.has(spend.id);
        
        if (!isAlreadyStored) {
          allSpendsMap.set(spend.id, spend);
          
          // Trigger alert if it's REAL and exceeds the limit
          if (!isMock && spend.amount > limit) {
            console.log(`Alert: ${spend.merchant} amount ${spend.amount} > limit ${limit}`);
            triggerNotification(spend);
          }
        }
      });
      
      const allSpends = Array.from(allSpendsMap.values());
      
      chrome.storage.sync.set({ spends: allSpends }, () => {
        resolve(allSpends);
      });
    });
  });
}

function triggerNotification(spend) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: 'Overspend Alert!',
    message: `You spent ₹${spend.amount} at ${spend.merchant}, which exceeds your limit!`,
    priority: 2
  });
}
