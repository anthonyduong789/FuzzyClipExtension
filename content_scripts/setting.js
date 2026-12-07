// ============================================================
// APPLY PERSONAL SETTINGS
// ============================================================

function applyPersonalSettings() {
  // ----------------------------------------------------------
  // UI visibility
  // ----------------------------------------------------------

  if (personal_settings.hide_ui !== undefined) {
    if (personal_settings.hide_ui == false) {
      topBar.style.opacity = 1;
    } else {
      topBar.style.opacity = 0;
    }
  }

  // ----------------------------------------------------------
  // Bookmark mode
  // ----------------------------------------------------------

  // ----------------------------------------------------------
  // Size
  // ----------------------------------------------------------

  if (
    personal_settings.height !== undefined &&
    personal_settings.width !== undefined &&
    !personal_settings.start_on_bookmarkmode
  ) {
    wrapper.style.height = `${clampHeight(personal_settings.height)}px`;

    wrapper.style.width = `${clampWidth(personal_settings.width)}px`;

    // if on bookmarkMode on true when starting we will have everything expanded
  } else if (personal_settings.start_on_bookmarkmode) {
    toggleBookmarkModeLayout(true);
  } else {
    wrapper.style.height = `${clampHeight(700)}px`;

    wrapper.style.width = `${clampWidth(500)}px`;
  }

  // ----------------------------------------------------------
  // Position
  // ----------------------------------------------------------

  if (
    personal_settings.top !== undefined &&
    personal_settings.left !== undefined &&
    !personal_settings.start_on_bookmarkmode
  ) {
    setWrapperPosition(personal_settings.left, personal_settings.top);
  } else if (personal_settings.start_on_bookmarkmode) {
    wrapper.style.top = "0px";
    wrapper.style.left = `${window.innerWidth * 0.1}px`;
  } else {
    setWrapperPosition(5, 5);
  }
}

// ============================================================
// POSITION / SIZE HELPERS
// ============================================================

/**
 * Clamp a requested position to the viewport.
 *
 * @param {number} left
 * @param {number} top
 * @returns {{left: number, top: number}}
 */

function clampPosition(left, top) {
  const maxLeft = Math.max(4, window.innerWidth - personal_settings.width - 2);

  const maxTop = Math.max(2, window.innerHeight - personal_settings.height - 2);

  return {
    left: Math.min(Math.max(0, left), maxLeft),

    top: Math.min(Math.max(0, top), maxTop),
  };
}

// ------------------------------------------------------------
// Set wrapper position
// ------------------------------------------------------------

function setWrapperPosition(left, top) {
  const pos = clampPosition(left, top);

  wrapper.style.left = `${pos.left}px`;

  wrapper.style.top = `${pos.top}px`;
}

// ------------------------------------------------------------
// Clamp height
// ------------------------------------------------------------

function clampHeight(newHeight) {
  return Math.min(Math.max(MIN_H, newHeight), window.innerHeight - 10);
}

// ------------------------------------------------------------
// Clamp width
// ------------------------------------------------------------

function clampWidth(newWidth) {
  return Math.min(Math.max(MIN_W, newWidth), window.innerWidth - 5);
}
