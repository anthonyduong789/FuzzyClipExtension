// ============================================================
// TOOLBAR ICON
// ============================================================
//
// Tabs that were open before the extension was installed/updated (and pages
// where content scripts are blocked) have no content script listening, so
// sendMessage rejects with "Receiving end does not exist". In that case,
// inject the content script into the tab (allowed by activeTab, which the
// click grants) and ask it to open once it has initialized.

chrome.action.onClicked.addListener(async (tab) => {
  if (tab.id == null) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "TOGGLE_PANEL" });
  } catch {
    await injectPanel(tab.id);
  }
});

async function injectPanel(tabId) {
  const [contentScript] = chrome.runtime.getManifest().content_scripts ?? [];
  if (!contentScript) return;
  try {
    // Runs in the content script's isolated world; init.js reads it.
    await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        window.__fuzzyOpenOnInit = true;
      },
    });
    if (contentScript.css?.length) {
      await chrome.scripting.insertCSS({
        target: { tabId },
        files: contentScript.css,
      });
    }
    await chrome.scripting.executeScript({
      target: { tabId },
      files: contentScript.js,
    });
  } catch {
    // Restricted page (chrome://, Chrome Web Store, PDF viewer, ...).
    // Nothing can be injected there, so do nothing.
  }
}

// ============================================================
// STORAGE MIGRATION (sync -> local)
// ============================================================
//
// Versions before 1.0.0 kept data in chrome.storage.sync, whose 8 KB-per-key
// limit the notes array outgrows. Copy that data into local once. Sync is left
// untouched as a backup.

const STORED_KEYS = ["notes", "tags", "personal_settings"];

async function migrateSyncToLocal() {
  try {
    const local = await chrome.storage.local.get(STORED_KEYS);
    if (STORED_KEYS.some((k) => local[k] !== undefined)) return;
    const legacy = await chrome.storage.sync.get(STORED_KEYS);
    if (STORED_KEYS.some((k) => legacy[k] !== undefined)) {
      await chrome.storage.local.set(legacy);
    }
  } catch (err) {
    console.error("FuzzyClip: storage migration failed", err);
  }
}

chrome.runtime.onInstalled.addListener(migrateSyncToLocal);

// ============================================================
// BOOKMARKS
// ============================================================

// If these names occur as top-level bookmark names, then they are not included in the names of
// bookmark folders.
const ignoredTopLevelBookmarks = {
  "Other Bookmarks": true,
  "Mobile Bookmarks": true,
  "Bookmarks Bar": true,
};

const folderSeparator = "/";
class BookmarkCompleter {
  constructor() {
    this.bookmarks = [];
    this.loaded = false;
    this.refreshPromise = null;
  }

  // Concurrent callers share one in-flight getTree() call.
  refresh() {
    if (!this.refreshPromise) {
      this.refreshPromise = chrome.bookmarks
        .getTree()
        .then((tree) => {
          this.bookmarks = this.traverseBookmarks(tree).filter(
            (b) => b.url != null,
          );
          this.loaded = true;
        })
        .finally(() => {
          this.refreshPromise = null;
        });
    }
    return this.refreshPromise;
  }

  // Drop the cache so the next request reloads the tree.
  invalidate() {
    this.loaded = false;
  }

  // Traverses the bookmark hierarchy, and returns a flattened list of all bookmarks.
  traverseBookmarks(bookmarks) {
    const results = [];
    for (const folder of bookmarks) {
      this.traverseBookmarksRecursive(folder, results);
    }
    return results;
  }

  // Recursive helper for `traverseBookmarks`.
  traverseBookmarksRecursive(bookmark, results, parent) {
    if (parent == null) {
      parent = { pathAndTitle: "" };
    }
    if (
      bookmark.title &&
      !(parent.pathAndTitle === "" && ignoredTopLevelBookmarks[bookmark.title])
    ) {
      bookmark.pathAndTitle =
        parent.pathAndTitle + folderSeparator + bookmark.title;
    } else {
      bookmark.pathAndTitle = parent.pathAndTitle;
    }
    results.push(bookmark);
    if (bookmark.children) {
      for (const child of bookmark.children) {
        this.traverseBookmarksRecursive(child, results, bookmark);
      }
    }
  }
}

const bookmarkNode = new BookmarkCompleter();

// Keep the cache in step with the user's bookmarks.
for (const event of [
  chrome.bookmarks.onCreated,
  chrome.bookmarks.onRemoved,
  chrome.bookmarks.onChanged,
  chrome.bookmarks.onMoved,
  chrome.bookmarks.onChildrenReordered,
  chrome.bookmarks.onImportEnded,
]) {
  event?.addListener(() => bookmarkNode.invalidate());
}

// ============================================================
// MESSAGES
// ============================================================

// Only extension pages (the fuzzy.html iframe) may request bookmarks.
// Content scripts run inside web pages' renderer processes and have no need
// for them.
function isFromExtensionPage(sender) {
  return (
    sender.id === chrome.runtime.id &&
    typeof sender.url === "string" &&
    sender.url.startsWith(chrome.runtime.getURL(""))
  );
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!isFromExtensionPage(sender) || !message || typeof message !== "object") {
    return;
  }

  if (message.action === "getBookMarks") {
    const ready = bookmarkNode.loaded
      ? Promise.resolve()
      : bookmarkNode.refresh();
    ready
      .then(() => sendResponse({ bookmarks: bookmarkNode.bookmarks }))
      .catch(() => sendResponse({ bookmarks: [] }));
    return true; // <-- required for async sendResponse
  }
});
