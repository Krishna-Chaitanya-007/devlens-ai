// Function to create the context menu
function setupContextMenu() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "explainWithDevLens",
      title: "Explain with DevLens AI",
      contexts: ["selection"]
    });
  });
}

chrome.runtime.onInstalled.addListener(setupContextMenu);

// Listen for a click on our context menu item
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "explainWithDevLens" && info.selectionText) {
    generateExplanation(info.selectionText, tab.id);
  }
});

// Listener for follow-up questions
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === "get_follow_up") {
    generateExplanation(request.data, sender.tab.id, true);
  }
  return true;
});


// Main function to handle all API calls
async function generateExplanation(text, tabId, isFollowUp = false) {
  console.log("--- START: Generating explanation ---");
  try {
    const { geminiApiKey: apiKey } = await chrome.storage.local.get('geminiApiKey');
    if (!apiKey) {
      throw new Error("API Key not found.");
    }
    console.log("Step 1: API Key retrieved successfully.");

    const apiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
// ... inside your generateExplanation function ...

    // --- PROMPT ENGINEERING ---
    const mainPrompt = isFollowUp ? text :
      `You are an expert developer assistant. The user highlighted some text.
      1.  Briefly explain what it is (e.g., "This is a Java function...").
      2.  If it's code, provide a concise, one-sentence explanation of its purpose.
      3.  If it's an error, briefly explain the cause and one common way to fix it.
      Use simple markdown for formatting.

      Text: "${text}"`;

    const buttonPrompt = `Analyze the following snippet. Generate a JSON array of three short, relevant follow-up questions a developer might ask. Output ONLY the JSON array.
      Snippet: "${text}"`;
// ... rest of the function ...    console.log("Step 2: Prompts created. Sending API requests...");

    const mainRequest = fetch(apiEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: mainPrompt }] }] })
    });

    const buttonRequest = !isFollowUp ? fetch(apiEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: buttonPrompt }] }] })
    }) : Promise.resolve(null);

    const [mainResponse, buttonResponse] = await Promise.all([mainRequest, buttonRequest]);
    console.log("Step 3: API responses received.");

    if (!mainResponse.ok) throw new Error(`Main API Error: ${mainResponse.status}`);
    const mainData = await mainResponse.json();
    const explanation = mainData.candidates[0].content.parts[0].text;
    console.log("Step 4: Main explanation parsed successfully.");

    let buttons = [];
    if (buttonResponse && buttonResponse.ok) {
      const buttonData = await buttonResponse.json();
      const buttonText = buttonData.candidates[0].content.parts[0].text;
      try {
        const cleanedJsonString = buttonText.replace(/```json\n?|\n?```/g, '');
        buttons = JSON.parse(cleanedJsonString);
        console.log("Step 5: Follow-up buttons parsed successfully.");
      } catch (e) {
        console.warn("Could not parse button suggestions:", e);
      }
    }

    console.log("Step 6: Preparing to send message to content script...");
    chrome.tabs.sendMessage(tabId, {
      type: "show_explanation",
      data: {
        explanation: explanation,
        buttons: buttons,
        originalText: text
      }
    });
    console.log("Step 7: Message sent successfully!");

  } catch (error) {
    console.error("--- ERROR in generateExplanation ---:", error);
    chrome.tabs.sendMessage(tabId, {
      type: "show_explanation",
      data: { explanation: `Error: ${error.message}`, buttons: [] }
    }).catch(err => console.error("Failed to send error message to content script:", err));
  }
}