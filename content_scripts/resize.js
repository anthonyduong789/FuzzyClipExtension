// ============================================================
// RESIZE HANDLES
// ============================================================

function setupResizeHandles() {
  // ----------------------------------------------------------
  // Resize left
  // ----------------------------------------------------------

  const resizeLeftBar = document.createElement("div");

  resizeLeftBar.style.cssText = `
    position: absolute;
    bottom: 22px;
    left: -2px;
    width: 10px;
    height: 100%;
    cursor: ew-resize;
    border-radius: 10px;
  `;

  resizeLeftBar.classList.add("handle-e");

  wrapper.appendChild(resizeLeftBar);

  // ----------------------------------------------------------
  // Resize bottom
  // ----------------------------------------------------------

  const resizeBottomBar = document.createElement("div");

  resizeBottomBar.style.cssText = `
    position: absolute;
    bottom: -2px;
    left: 22px;
    width: 100%;
    height: 10px;
    cursor: ns-resize;
    border-radius: 10px;
  `;

  resizeBottomBar.classList.add("handle-s");

  wrapper.appendChild(resizeBottomBar);

  // ----------------------------------------------------------
  // Resize bottom-left corner
  // ----------------------------------------------------------

  const resizeLeftBottomBar = document.createElement("div");

  resizeLeftBottomBar.style.cssText = `
    position: absolute;
    bottom: -2px;
    left: -2px;
    width: 25px;
    height: 25px;
    cursor: nesw-resize;
    /* border-radius: 10px; */
    clip-path: polygon(
      25% 0,
      25% 75%,
      100% 75%,
      100% 100%,
      0 100%,
      0 0
    );
  `;

  resizeLeftBottomBar.classList.add("handle-se");

  wrapper.appendChild(resizeLeftBottomBar);

  // ----------------------------------------------------------
  // Attach resize behavior
  // ----------------------------------------------------------

  makeHandle(resizeLeftBar, true, false);

  makeHandle(resizeBottomBar, false, true);

  makeHandle(resizeLeftBottomBar, true, true);
}
