// utils.js
export function generateId() {
  return crypto.randomUUID();
}

export function escHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function highlight(str, positions) {
  if (!positions || positions.length === 0) return escHtml(str);
  const posSet = new Set(positions);
  return str
    .split("")
    .map((c, i) =>
      posSet.has(i) ? `<mark class="match">${escHtml(c)}</mark>` : escHtml(c),
    )
    .join("");
}

export function debounce(fn, ms, state) {
  return (...args) => {
    clearTimeout(state.timers.debounce);
    state.timers.debounce = setTimeout(() => fn(...args), ms);
  };
}

// The iframe is an extension page, so it writes to chrome.storage directly.
// Never route user data through window.parent.postMessage: the parent is the
// host website, and its scripts receive every message posted to it.
export function storageManager(action, key, data) {
  if (action === "update-data") {
    // local, not sync: sync caps each key at 8 KB, which the notes array
    // outgrows quickly.
    chrome.storage.local
      .set({ [key]: data })
      .catch((err) => console.error("FuzzyClip: failed to save", key, err));
  }
}

// UI-only signals to the content script. Must never carry user data,
// because the host page can read anything posted to window.parent.
export function postMessageToParent(action) {
  window.parent.postMessage({ action }, "*");
}

const SAFE_URL_PROTOCOLS = new Set(["http:", "https:", "file:", "ftp:"]);

export function isSafeUrl(url) {
  try {
    return SAFE_URL_PROTOCOLS.has(new URL(url).protocol);
  } catch {
    return false;
  }
}

export async function openBookmark(url, newTab = false) {
  if (!isSafeUrl(url)) {
    console.warn("Blocked unsafe bookmark URL");
    return;
  }
  const [current] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });
  if (newTab) {
    const tab = await chrome.tabs.create({
      url,
      active: true,
      index: current.index + 1,
      windowId: current.windowId,
      openerTabId: current.id,
    });

    // Optional: also bring the window to the front if it isn't focused
    await chrome.windows.update(tab.windowId, { focused: true });
  } else {
    chrome.tabs.update(current.id, { url });
  }
}
