// Keep our original listener for the right-click menu
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === "show_explanation") {
    let modal = document.getElementById("devlens-ai-modal");
    if (!modal) {
      modal = createModal();
      document.body.appendChild(modal);
      dragElement(modal);
    }
    updateModalContent(request.data);
  }
});

// --- NEW "PR REVIEWER" LOGIC ---

// Function to check if we're on a PR "Files Changed" tab
function isPRFilesPage() {
  return window.location.pathname.includes('/pull/') && window.location.pathname.includes('/files');
}

// Function to inject our icons into the code lines
function injectIcons() {
  // Find all code lines in the diff
  // GitHub's class for code lines is 'blob-code-inner'
  const codeLines = document.querySelectorAll('.blob-code-inner');
  
  codeLines.forEach(line => {
    // Avoid adding icons to lines that already have one
    if (line.querySelector('.devlens-icon')) {
      return;
    }

    // Get the code from the line
    const codeText = line.textContent;

    // We only care about lines with actual code, especially new code
    if (codeText.trim().length > 1 && codeText.trim().startsWith('+')) {
      // Create our icon
      const icon = document.createElement('img');
      icon.src = chrome.runtime.getURL('icons/icon16.png');
      icon.className = 'devlens-icon';
      icon.style.cssText = 'cursor: pointer; margin-left: 8px; vertical-align: middle;';

      // When the icon is clicked, send the code to the background for explanation
      icon.onclick = (e) => {
        e.stopPropagation(); // Stop the click from doing anything else
        
        // Show a temporary "Thinking..." message
        const thinkingEl = document.createElement('div');
        thinkingEl.className = 'devlens-inline-response';
        thinkingEl.innerText = 'DevLens AI is thinking...';
        line.parentElement.insertAdjacentElement('afterend', thinkingEl);

        // Send to background
        chrome.runtime.sendMessage({
          type: "get_follow_up", // We can reuse our existing follow-up logic
          data: `This code is from a Pull Request. Explain it concisely and check for any potential bugs or style issues: \n\n ${codeText}`
        });
      };
      
      line.appendChild(icon);
    }
  });
}

// Function to handle the response from the background script
function showInlineResponse(data) {
  // Remove the "Thinking..." message
  const thinkingEl = document.querySelector('.devlens-inline-response');
  if (thinkingEl) {
    thinkingEl.innerHTML = `
      <div class="devlens-ai-bubble">
        <strong>DevLens AI says:</strong>
        <p>${data.explanation.replace(/\n/g, '<br>')}</p>
      </div>
    `;
    // We won't add follow-up buttons for this inline view to keep it simple
  }
}

// --- MODAL CODE (Unchanged) ---
// (All the createModal, updateModalContent, and dragElement functions remain here)

// ... (paste all the modal functions from your previous content_script.js here) ...

// --- MAIN EXECUTION ---

// Run the injector when the page loads
if (isPRFilesPage()) {
  // We use a slight delay and an observer to handle GitHub's dynamic page loading
  setTimeout(injectIcons, 2000); // Initial scan
  
  // Observe for changes (when user scrolls and new files load)
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.addedNodes.length > 0) {
        injectIcons();
      }
    }
  });

  // Start observing the main diff container
  const diffContainer = document.querySelector('.js-diff-progressive-container');
  if (diffContainer) {
    observer.observe(diffContainer, { childList: true, subtree: true });
  }
}