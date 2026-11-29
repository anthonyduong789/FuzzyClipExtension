chrome.action.onClicked.addListener((tab) => {
  // tab.id is the active tab the user clicked the icon while on
  chrome.tabs.sendMessage(tab.id, { type: "TOGGLE_PANEL" });
});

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
  }
  async refresh() {
    // In case refresh() is called multiple times before chrome.bookmarks.getTree() completes, only
    // call chrome.bookmarks.getTree() once.
    if (this.bookmarksTreePromise) {
      await this.bookmarksTreePromise;
      console.log("already bookmarksTreePromise");
      return;
    }
    this.bookmarksTreePromise = await chrome.bookmarks.getTree();

    const bookmarksTree = await this.bookmarksTreePromise;
    this.bookmarks = this.traverseBookmarks(bookmarksTree).filter(
      (b) => b.url != null,
    );
    this.bookmarksTreePromise = null;
    console.log("refresh called");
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

let bookmarkNode;
if (!bookmarkNode) {
  bookmarkNode = new BookmarkCompleter();
}

const SAFE_URL_PROTOCOLS = new Set(["http:", "https:", "file:", "ftp:"]);

function isSafeUrl(url) {
  try {
    return SAFE_URL_PROTOCOLS.has(new URL(url).protocol);
  } catch {
    return false;
  }
}

// Only extension pages (the fuzzy.html iframe) may request bookmarks or
// navigation. Content scripts run inside web pages' renderer processes and
// have no need for either.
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
    if (bookmarkNode.bookmarks.length == 0) {
      bookmarkNode.refresh().then(() => {
        sendResponse({ bookmarks: bookmarkNode.bookmarks });
      });
    } else {
      sendResponse({ bookmarks: bookmarkNode.bookmarks });
    }
    return true; // <-- required for async sendResponse
  }
});
