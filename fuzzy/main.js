// main.js
import { createInitialState } from "./state.js";
import {
  initKeyboardInputs,
  initDeleteMode,
  attachItemListeners,
  initSettings,
  initEventListeners,
  closeIframe,
  triggerRender,
} from "./events.js";
import { searchNotes } from "./search.js";
import { render, displayProjectTags, toggleBookmarkMode } from "./view.js";

function getDomRefs() {
  return {
    input: document.getElementById("search-input"),
    closeIframe: document.getElementById("closeInjected"),
    resultsEl: document.getElementById("results"),
    _itemlistenerController: null,
    addNotesButton: document.getElementById("addNotesButton"),
    numberOfResults: document.getElementById("ff-count"),
    deleteEl: document.getElementById("deleteNotesButton"),
    deleteGroupEl: document.getElementById("deleteGroup"),
    selectToDelete: document.getElementById("selectAllDeleteMode"),
    deleteConfirmBtn: document.getElementById("deleteSelectedElements"),
    bookmarksBtn: document.getElementById("toggleBookmarkModeBtn"),
    actionBtnsSelectDelete: document.getElementById("actionBtnsSelectDelete"),
    cancelDeleteSelectBtn: document.getElementById("cancelDeleteSelectBtn"),
    confirmDeleteSelectedBtn: document.getElementById("confirmDeleteSelected"),
    defaultOverlayContainer: document.getElementById("default-overlay"),
    hotkeyOverlayContainer: document.getElementById("hotkey-overlay"),
    settingOverlayContainer: document.getElementById("setting-overlay"),
    showSettingsButton: document.getElementById("showSettings"),
    showKeyMapsButton: document.getElementById("showKeymaps"),
    saveSettingsButton: document.getElementById("saveSettingsButton"),
    returnFromSettingsButton: document.getElementById("returnFromSettings"),
    returnFromKeymapsButton: document.getElementById("returnFromKeymaps"),
    tagDropDown: document.getElementById("tagDropdown"),
    toggleProjectTags: document.getElementById("toggleProjectTags"),
    tagPopup: document.getElementById("popover"),
    currentTagsBox: document.getElementById("tagsAdded"),
    listProjectTags: document.getElementById("itemList"),
    addTagInput: document.getElementById("addTagInput"),
    addInputTagError: document.getElementById("tagError"),
    confirmTagInput: document.getElementById("confirmAddTagButton"),
    switchUI: document.getElementById("toggleUIButton"),
    switchUISettings: document.getElementById("toggle_hide_ui_settings"),
    switchBookmarkSettings: document.getElementById("toggle_startOn_bookmark"),
    addNotesTag: null,
    resetButton: document.getElementById("resetData"),
    leftButtonContainer: document.getElementById("leftButtonContainer"),
    resizeButton: document.getElementById("resizeButton"),
  };
}

const STORED_KEYS = ["notes", "tags", "personal_settings"];

// Reads from chrome.storage.local. If nothing is there yet (first run after
// updating from a version that used chrome.storage.sync), falls back to sync
// and copies the data into local so it isn't lost.
async function loadStoredData() {
  try {
    const local = await chrome.storage.local.get(STORED_KEYS);
    if (STORED_KEYS.some((k) => local[k] !== undefined)) return local;

    const legacy = await chrome.storage.sync.get(STORED_KEYS);
    if (STORED_KEYS.some((k) => legacy[k] !== undefined)) {
      await chrome.storage.local.set(legacy);
    }
    return legacy;
  } catch (err) {
    console.error("FuzzyClip: failed to load data", err);
    return {};
  }
}

function initializeApp() {
  const domRefs = getDomRefs();
  let state = createInitialState(); // fallback initialization

  // Only UI signals (focus / mode switch) arrive via postMessage. They carry
  // no data, and only the embedding window may send them. The host page shares
  // that window with the content script, so treat them as untrusted hints.
  window.addEventListener("message", (event) => {
    if (event.source !== window.parent) return;
    if (!event.data || typeof event.data !== "object") return;

    if (event.data.type === "SHOW_BOOKMARKMODE") {
      toggleBookmarkMode(state, domRefs, "bookmark");
      domRefs.input.focus();
    }

    if (event.data.type === "TOGGLE_IFRAME") {
      domRefs.input.focus();
    }
  });

  // Data is loaded straight from extension storage / the background worker,
  // never from postMessage, so the host page can neither read nor forge it.
  window.addEventListener("DOMContentLoaded", async () => {
    const [stored, bookmarks] = await Promise.all([
      loadStoredData(),
      chrome.runtime
        .sendMessage({ action: "getBookMarks" })
        .then((res) => res?.bookmarks ?? [])
        .catch(() => []),
    ]);

    {
      state = createInitialState(
        stored.notes ?? [],
        stored.personal_settings,
        stored.tags ?? [],
        bookmarks,
      );
      if (state.settings.start_on_bookmarkmode) {
        state.mode = "bookmark";
      }

      // Initialize App Events & Features
      initKeyboardInputs(state, domRefs);
      initDeleteMode(state, domRefs);
      initSettings(state, domRefs);
      initEventListeners(state, domRefs);

      // Setup initial view UI
      displayProjectTags(state, domRefs);
      const results = searchNotes(
        domRefs.input.value,
        state.notes,
        state.ui.currentAlgo,
      );

      if (state.settings.start_on_bookmarkmode) {
        toggleBookmarkMode(state, domRefs, "bookmark");
        // if bookmarkMode is true on startup will be start expanded
        if (domRefs.resizeButton.classList.contains("expandMode")) {
          domRefs.resizeButton.classList.remove("expandMode");
          domRefs.resizeButton.classList.add("resizeMode");
        }
      } else triggerRender(state, domRefs);
    }
  });
}

initializeApp();
