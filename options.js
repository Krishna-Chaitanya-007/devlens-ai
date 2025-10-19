document.addEventListener('DOMContentLoaded', () => {
  const apiKeyInput = document.getElementById('apiKey');
  const saveBtn = document.getElementById('saveBtn');
  const statusDiv = document.getElementById('status');

  // Load any saved API key when the page opens
  chrome.storage.local.get(['geminiApiKey'], (result) => {
    if (result.geminiApiKey) {
      apiKeyInput.value = result.geminiApiKey;
    }
  });

  // Save the key when the button is clicked
  saveBtn.addEventListener('click', () => {
    const apiKey = apiKeyInput.value.trim();
    if (apiKey) {
      chrome.storage.local.set({ geminiApiKey: apiKey }, () => {
        statusDiv.textContent = 'API Key saved!';
        setTimeout(() => {
          statusDiv.textContent = '';
        }, 2000); // Message disappears after 2 seconds
      });
    } else {
      statusDiv.textContent = 'Please enter an API key.';
      statusDiv.style.color = 'red';
    }
  });
});