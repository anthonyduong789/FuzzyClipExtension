/** @import { Bookmark, Note, Tag} from "../type" */



// ============================================================
// STORAGE
// responsible for loading in data
// ============================================================
//
// All data lives in chrome.storage.local. chrome.storage.sync caps each key
// at 8 KB (100 KB total), which the notes array outgrows quickly, so saves
// would silently fail. Data from older versions is copied over from sync by
// the background worker (see migrateSyncToLocal in background.js).

function storeData(key, value) {
  chrome.storage.local.set({ [key]: value }).catch((err) =>
    console.error("FuzzyClip: failed to save", key, err),
  );
}

async function loadData(key) {
  try {
    const local = await chrome.storage.local.get(key);
    if (local[key] !== undefined) return local[key];
    // Fallback for the first run after updating, before migration finishes.
    const legacy = await chrome.storage.sync.get(key);
    return legacy[key];
  } catch (error) {
    console.error("FuzzyClip: failed to load", key, error);
    return undefined;
  }
}

// Bookmarks are requested by the extension iframe (fuzzy/main.js), not by
// the content script, so they are never held in the host page's process.
