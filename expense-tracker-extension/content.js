console.log("Expense Tracker content script loaded");

// Example: Add a button to Gmail UI (simple version)
function injectScanButton() {
  const target = document.querySelector('.aqK'); // Gmail compose area or similar
  if (target && !document.getElementById('gmail-expense-scan-btn')) {
    const btn = document.createElement('button');
    btn.id = 'gmail-expense-scan-btn';
    btn.innerText = 'Scan for Expenses';
    btn.style.margin = '10px';
    btn.style.padding = '5px 10px';
    btn.style.backgroundColor = '#27ae60';
    btn.style.color = 'white';
    btn.style.border = 'none';
    btn.style.borderRadius = '4px';
    btn.style.cursor = 'pointer';
    
    btn.onclick = () => {
      chrome.runtime.sendMessage({ action: 'scanEmails' }, (response) => {
        alert(response.success ? 'Scan triggered successfully!' : 'Scan failed: ' + response.error);
      });
    };
    
    target.appendChild(btn);
  }
}

// Observe for changes in Gmail UI to inject button
const observer = new MutationObserver(injectScanButton);
observer.observe(document.body, { childList: true, subtree: true });
