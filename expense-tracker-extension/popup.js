document.addEventListener('DOMContentLoaded', () => {
  const spendLimitInput = document.getElementById('spendLimit');
  const daysToScanInput = document.getElementById('daysToScan');
  const saveLimitBtn = document.getElementById('saveLimit');
  const scanEmailsBtn = document.getElementById('scanEmails');
  const clearDataBtn = document.getElementById('clearData');
  const statusMessage = document.getElementById('statusMessage');
  const spendsTableBody = document.querySelector('#spendsTable tbody');

  // Load saved limit and spends
  chrome.storage.sync.get(['spendLimit', 'daysToScan', 'spends'], (result) => {
    if (result.spendLimit) {
      spendLimitInput.value = result.spendLimit;
    }
    if (result.daysToScan) {
      daysToScanInput.value = result.daysToScan;
    } else {
      daysToScanInput.value = 30; // Default
    }
    if (result.spends) {
      updateUI(result.spends);
    }
  });

  saveLimitBtn.addEventListener('click', () => {
    const limit = parseFloat(spendLimitInput.value);
    const days = parseInt(daysToScanInput.value);
    
    if (isNaN(limit) || isNaN(days)) {
      showMessage('Please enter valid numbers', 'error');
      return;
    }

    chrome.storage.sync.set({ 
      spendLimit: limit,
      daysToScan: days
    }, () => {
      showMessage('Settings saved successfully!', 'success');
      // Re-update UI to apply new limit highlighting if data exists
      chrome.storage.sync.get(['spends'], (res) => {
        if (res.spends) updateUI(res.spends);
      });
    });
  });

  scanEmailsBtn.addEventListener('click', () => {
    showMessage('Clearing old data and scanning...', 'info');
    
    const days = parseInt(daysToScanInput.value) || 30;

    // Automatically clear existing spends before starting a new scan
    chrome.storage.sync.set({ spends: [] }, () => {
      chrome.runtime.sendMessage({ action: 'scanEmails', daysToScan: days }, (response) => {
        if (chrome.runtime.lastError) {
          showMessage('Error connecting to background script', 'error');
          console.error(chrome.runtime.lastError);
          return;
        }
        if (response && response.success) {
          if (response.isMock) {
            showMessage('Mock Data: Set Client ID in manifest.json for real data', 'error');
          } else {
            showMessage('Scan complete!', 'success');
          }
          updateUI(response.spends);
        } else {
          const errorMsg = response ? response.error : 'Unknown error';
          showMessage('Scan failed: ' + errorMsg, 'error');
        }
      });
    });
  });

  clearDataBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to clear all stored data? This will remove both mock and real scans.')) {
      chrome.storage.sync.set({ spends: [] }, () => {
        showMessage('Data cleared!', 'success');
        updateUI([]);
      });
    }
  });

  function showMessage(msg, type) {
    statusMessage.textContent = msg;
    statusMessage.style.color = type === 'error' ? '#e74c3c' : (type === 'success' ? '#27ae60' : '#3498db');
  }

  function updateUI(spends) {
    chrome.storage.sync.get(['spendLimit'], (data) => {
      const limit = data.spendLimit || 500;
      
      // Update Table
      spendsTableBody.innerHTML = '';
      const sortedSpends = [...spends].sort((a, b) => new Date(b.date) - new Date(a.date));
      
      sortedSpends.forEach(spend => {
        const row = document.createElement('tr');
        
        // Highlight row if amount exceeds limit and it's a DEBIT
        if (spend.type === 'Debit' && spend.amount > limit) {
          row.classList.add('overspend');
        } else if (spend.type === 'Credit') {
          row.classList.add('credit');
        }

        row.innerHTML = `
          <td>${new Date(spend.date).toLocaleDateString()}</td>
          <td style="font-weight: bold;">${spend.type || 'Debit'}</td>
          <td>${spend.merchant}</td>
          <td>₹${spend.amount.toFixed(2)}</td>
          <td>${spend.category}</td>
        `;
        spendsTableBody.appendChild(row);
      });

      // Update Chart
      updateChart(spends);
    });
  }

  function updateChart(spends) {
    const chartContainer = document.getElementById('nativeChart');
    chartContainer.innerHTML = '';
    
    if (!spends || spends.length === 0) {
      chartContainer.innerHTML = '<div style="margin: auto; color: #999;">No data to display</div>';
      return;
    }

    // Aggregate by category
    const categories = {};
    spends.forEach(s => {
      categories[s.category] = (categories[s.category] || 0) + s.amount;
    });

    const labels = Object.keys(categories);
    const data = Object.values(categories);
    const maxVal = Math.max(...data, 1); // Avoid division by zero

    const colors = ['#3498db', '#2ecc71', '#e67e22', '#9b59b6', '#f1c40f'];

    labels.forEach((label, index) => {
      const amount = categories[label];
      const heightPercent = (amount / maxVal) * 100;
      
      const barWrapper = document.createElement('div');
      barWrapper.style.cssText = 'display: flex; flex-direction: column; align-items: center; flex: 1; max-width: 60px;';
      
      const bar = document.createElement('div');
      bar.style.cssText = `
        width: 30px; 
        height: ${heightPercent}%; 
        background-color: ${colors[index % colors.length]}; 
        border-radius: 4px 4px 0 0; 
        transition: height 0.3s ease;
        position: relative;
      `;
      bar.title = `${label}: ₹${amount.toFixed(2)}`;

      const labelEl = document.createElement('div');
      labelEl.style.cssText = 'font-size: 0.7rem; color: #666; margin-top: 5px; text-align: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; width: 100%;';
      labelEl.textContent = label;

      const amountEl = document.createElement('div');
      amountEl.style.cssText = 'font-size: 0.6rem; font-weight: bold; margin-bottom: 2px;';
      amountEl.textContent = '₹' + Math.round(amount);

      barWrapper.appendChild(amountEl);
      barWrapper.appendChild(bar);
      barWrapper.appendChild(labelEl);
      chartContainer.appendChild(barWrapper);
    });
  }
});
