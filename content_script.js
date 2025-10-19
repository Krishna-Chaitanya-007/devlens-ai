// This listener now runs immediately when the script is injected.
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

function createModal() {
  const modal = document.createElement("div");
  modal.id = "devlens-ai-modal";
  modal.innerHTML = `
    <div id="devlens-header">
      <h3>DevLens AI</h3>
      <button id="devlens-close-btn">&times;</button>
    </div>
    <div id="devlens-content-wrapper">
      <div id="devlens-content"></div>
      <div id="devlens-buttons-container"></div>
    </div>
  `;

  modal.querySelector("#devlens-close-btn").addEventListener("click", () => {
    modal.remove();
  });

  return modal;
}

function updateModalContent({ explanation, buttons, originalText }) {
  const contentDiv = document.getElementById("devlens-content");
  const buttonsContainer = document.getElementById("devlens-buttons-container");

  // Simple markdown-to-HTML conversion
  contentDiv.innerHTML = explanation
    .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code>$2</code></pre>') // Code blocks
    .replace(/`([^`]+)`/g, '<code>$1</code>') // Inline code
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>'); // Bold text

  buttonsContainer.innerHTML = '';
  if (buttons && buttons.length > 0) {
    buttons.forEach(btnText => {
      const button = document.createElement("button");
      button.textContent = btnText;
      button.onclick = () => {
        contentDiv.innerHTML = "<p>Thinking...</p>";
        buttonsContainer.innerHTML = '';
        chrome.runtime.sendMessage({
          type: "get_follow_up",
          data: `Regarding the code/error "${originalText}", ${btnText}`
        });
      };
      buttonsContainer.appendChild(button);
    });
  }
}

// Draggable modal function
function dragElement(elmnt) {
  let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
  const header = document.getElementById("devlens-header");
  header.onmousedown = dragMouseDown;

  function dragMouseDown(e) {
    e.preventDefault();
    pos3 = e.clientX;
    pos4 = e.clientY;
    document.onmouseup = closeDragElement;
    document.onmousemove = elementDrag;
  }

  function elementDrag(e) {
    e.preventDefault();
    pos1 = pos3 - e.clientX;
    pos2 = pos4 - e.clientY;
    pos3 = e.clientX;
    pos4 = e.clientY;
    elmnt.style.top = (elmnt.offsetTop - pos2) + "px";
    elmnt.style.left = (elmnt.offsetLeft - pos1) + "px";
  }

  function closeDragElement() {
    document.onmouseup = null;
    document.onmousemove = null;
  }
}