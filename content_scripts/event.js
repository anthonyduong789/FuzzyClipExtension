// ============================================================
// EVENT LISTENER REGISTRATION
// ============================================================
//
// All permanent listeners should be registered here.
//
// This makes it much easier to see:
// - What listeners exist
// - Where they are registered
// - Whether something is accidentally registered twice
//
// The initialization guard at the top of the file makes sure
// this function cannot be reached twice by the same content
// script instance.
// ============================================================

function setupEventListeners() {
  // ----------------------------------------------------------
  // Window / iframe messages
  // ----------------------------------------------------------

  window.addEventListener("message", handleWindowMessage);

  // ----------------------------------------------------------
  // Keyboard shortcuts
  // ----------------------------------------------------------

  document.addEventListener("keydown", handleKeydown);

  // ----------------------------------------------------------
  // Dragging
  // ----------------------------------------------------------

  topBar.addEventListener("mousedown", handleTopBarMouseDown);

  // ----------------------------------------------------------
  // Window resize
  // ----------------------------------------------------------

  window.addEventListener("resize", handleWindowResize);

  // ----------------------------------------------------------
  // Outside click
  // ----------------------------------------------------------

  // document.addEventListener("click", handleDocumentClick);

  // ----------------------------------------------------------
  // Chrome extension messages
  // ----------------------------------------------------------

  chrome.runtime.onMessage.addListener(handleRuntimeMessage);

  // ----------------------------------------------------------
  // Keep local settings in sync when the iframe saves them,
  // so drag/resize saves don't overwrite newer settings.
  // ----------------------------------------------------------

  chrome.storage.onChanged.addListener(handleStorageChanged);
}

function handleStorageChanged(changes, areaName) {
  if (areaName !== "local" || !changes.personal_settings) return;
  const next = changes.personal_settings.newValue;
  if (next && typeof next === "object") {
    personal_settings = { ...personal_settings, ...next };
  }
}

// ============================================================
// WINDOW MESSAGE HANDLER
// ============================================================
//
// Handles messages coming from the iframe.
//
// Previously there were two separate window "message"
// listeners. They are now consolidated into one listener.
// ============================================================

// Exact origin of this extension, e.g. "chrome-extension://<id>".
const EXTENSION_ORIGIN = new URL(chrome.runtime.getURL("")).origin;

function handleWindowMessage(event) {
  // Accept messages only from our own iframe. Checking the origin alone
  // would also let other extensions' frames through.
  if (event.origin !== EXTENSION_ORIGIN) return;
  if (event.source !== iframe.contentWindow) return;

  // These are UI-only signals. User data (notes, tags, bookmarks) is read and
  // written by the iframe via chrome.storage and never passes through here.
  switch (event.data?.action) {
    // --------------------------------------------------------
    // Hide iframe
    // --------------------------------------------------------

    case "hide-iframe":
      wrapper.style.display = "none";
      break;

    // --------------------------------------------------------
    // Toggle minimal UI
    // --------------------------------------------------------

    case "minmal-ui":
      if (topBar.style.opacity == 0) {
        topBar.style.opacity = 1;
      } else {
        topBar.style.opacity = 0;
      }

      break;

    // Bookmark navigation is done by the iframe itself via chrome.tabs
    // (see openBookmark in fuzzy/utils.js), not here.
    case "toggleResizeMode":
      toggleBookmarkModeLayout();
      break;

    default:
      break;
  }
}

// ============================================================
// KEYBOARD HANDLER
// ============================================================

function handleKeydown(event) {
  if (!wrapper) {
    return;
  }

  if (event.ctrlKey && event.key === "q") {
    toggleIframe();
  }
  if (event.ctrlKey && event.key === "b") {
    // toggleBookmarkModeLayout(true);
    toggleBookmarkMode();
  }
  if (event.key === "Escape" && wrapper.style.display !== "none") {
    wrapper.style.display = "none";
  }
}

// ============================================================
// TOP BAR MOUSE DOWN
// ============================================================

function handleTopBarMouseDown(event) {
  if (!resizeModeOn) {
    return;
  }
  makeDraggable(event);
}

// ============================================================
// TOGGLE IFRAME Display bookmark mode
// ============================================================

function toggleBookmarkMode() {
  if (wrapper.style.display == "none") {
    wrapper.style.display = "flex";

    iframe.focus();

    iframe.contentWindow.postMessage(
      {
        type: "SHOW_BOOKMARKMODE",
      },
      EXTENSION_ORIGIN,
    );
  }
}

// ============================================================
// TOGGLE IFRAME
// ============================================================

function toggleIframe(displayIFrame) {
  if (wrapper.style.display == "none") {
    wrapper.style.display = "flex";

    iframe.focus();

    iframe.contentWindow.postMessage(
      {
        type: "TOGGLE_IFRAME",
      },
      EXTENSION_ORIGIN,
    );
  } else {
    wrapper.style.display = "none";
  }
}

// ============================================================
// WINDOW RESIZE
// ============================================================

function handleWindowResize() {
  setWrapperPosition(personal_settings.left, personal_settings.top);

  const newH = clampHeight(personal_settings.height);

  const newW = clampWidth(personal_settings.width);

  wrapper.style.height = `${newH}px`;
  wrapper.style.width = `${newW}px`;
}

// ============================================================
// OUTSIDE CLICK
// ============================================================

function handleDocumentClick(event) {
  // Check if popup is open AND the click is outside the popup.
  if (wrapper.style.display === "flex" && !wrapper.contains(event.target)) {
    wrapper.style.display = "none";
  }
}

// ============================================================
// CHROME RUNTIME MESSAGE
// ============================================================

function handleRuntimeMessage(message, sender, sendResponse) {
  if (sender.id !== chrome.runtime.id) return;
  if (message?.type === "TOGGLE_PANEL") {
    if (wrapper) {
      toggleIframe();
    }
  }
}

/**
 * on
 * @param {Boolean} bookmarkModeOn
 */
function toggleBookmarkModeLayout(bookmarkModeOn) {
  // will toggle resize to stretchMode
  resizeModeOn = !resizeModeOn;
  if (resizeModeOn) {
    wrapper.style.height = `${clampHeight(personal_settings.height)}px`;
    wrapper.style.width = `${clampWidth(personal_settings.width)}px`;
    setWrapperPosition(personal_settings.left, personal_settings.top);
    // requestAnimationFrame(() => {
    resizeLeftBar.style.cursor = "ew-resize";
    resizeBottomBar.style.cursor = "ns-resize";
    resizeLeftBottomBar.style.cursor = "nesw-resize";
    topBar.style.cursor = "grab";
    // });
  } else {
    wrapper.style.height = `${window.innerHeight}px`;
    wrapper.style.width = `${window.innerWidth * 0.8 - 70}px`;
    wrapper.style.top = "0px";
    wrapper.style.left = `${(window.innerWidth - (window.innerWidth * 0.8 - 70)) / 2}px`;
    // 2. Clear inline cursor styles so they cleanly fall back to your CSS file rules
    // requestAnimationFrame forces the browser to paint this right after the layout shift
    // requestAnimationFrame(() => {
    resizeLeftBar.style.cursor = "default";
    resizeBottomBar.style.cursor = "default";
    resizeLeftBottomBar.style.cursor = "default";
    topBar.style.cursor = "default";
    // });
  }

  // if (resizeModeOn) {
  //   resizeLeftBar.style.cursor = 'ew-resize';
  //   resizeBottomBar.style.cursor = 'ns-resize';
  //   resizeLeftBottomBar.style.cursor = 'nesw-resize';
  // }
  // else {
  //   // Clear the overrides completely
  //   resizeLeftBar.style.cursor = '';
  //   resizeBottomBar.style.cursor = '';
  //   resizeLeftBottomBar.style.cursor = '';
  // }
}

//
