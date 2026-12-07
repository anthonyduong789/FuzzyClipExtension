// ============================================================
// FUZZY CONTENT SCRIPT
// ============================================================
//
// Responsibilities:
// - Loads and manages the iframe
// - Manages iframe size and position
// - Manages Chrome storage
// - Handles communication with the iframe
// - Handles dragging/resizing
//
// Event listener strategy:
// - Permanent listeners are registered in setupEventListeners()
// - Temporary drag/resize listeners are registered only while
//   the interaction is active and removed when it ends
// - Initialization is guarded so this script cannot initialize
//   twice on the same page
// ============================================================

// ============================================================
// INITIALIZATION
// ============================================================

async function initialize() {
  await intializeData();
  // setupResizeHandles();
  setupEventListeners();
  initializeIframe();
}

async function intializeData() {
  // The content script only needs layout settings. Notes, tags and bookmarks
  // are loaded by the extension iframe itself, so they never sit in (or pass
  // through) the host page.
  const storedSettings = await loadData("personal_settings");

  if (storedSettings) {
    personal_settings = storedSettings;
  }
  applyPersonalSettings();
}

// ============================================================
// IFRAME INITIALIZATION
// loads necessary data from iframe and intializes the data
// ============================================================

function initializeIframe() {
  // Builds the wrapper + iframe. The iframe (fuzzy.html) loads its own
  // notes, tags and bookmarks from chrome.storage / the background worker.

  iframe.style.cssText = `
    all: unset;
    flex-grow: 1;
    background: none;
    border-radius: 0px 0px 10px 10px;
  `;

  iframe.src = chrome.runtime.getURL("fuzzy.html");

  wrapper.appendChild(topBar);
  wrapper.appendChild(iframe);

  document.body.appendChild(wrapper);

  // Set by background.js when it injects this script because the toolbar
  // icon was clicked on a tab that didn't have it yet.
  if (window.__fuzzyOpenOnInit) {
    window.__fuzzyOpenOnInit = false;
    toggleIframe();
  }
}

// ============================================================
// INITIALIZATION GUARD
// ============================================================

if (window.__fuzzyContentInitialized) {
  console.warn("Fuzzy content script already initialized.");
} else {
  window.__fuzzyContentInitialized = true;

  initialize();
}
