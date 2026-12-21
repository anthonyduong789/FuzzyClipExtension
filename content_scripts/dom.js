// ============================================================
// DOM ELEMENTS
// ============================================================

// Top Bar
const wrapper = document.createElement("div");

wrapper.style.cssText = `
  display: none;
  flex-direction: column;
  position: fixed;
  height: 700px;
  width: 500px;
  border-radius: 10px;
  z-index: 2147483647;
  will-change: transform;
  transition: transform 0.6s linear(0, 0.08, 0.52, 1.1, 0.98, 1);
`;

wrapper.classList.add("wrapper");

// ------------------------------------------------------------
// Top Bar
// ------------------------------------------------------------

const topBar = document.createElement("div");

topBar.style.cssText = `
  display: flex;
  width: 100%;
  height: 20px;
  background-color: rgb(244, 241, 235);
  border-radius: 10px 10px 0px 0px;
  cursor: grab;
  justify-content: center;
  align-items: center;
`;

topBar.innerHTML = `
  <div style="
    width: 40px;
    height: 4px;
    background: rgba(0, 0, 0, 0.25);
    border-radius: 2px;
  "></div>
`;

// ------------------------------------------------------------
// Iframe
// ------------------------------------------------------------

const iframe = document.createElement("iframe");

iframe.allow = "clipboard-write";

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

// Size, position and look come from the .h-sw class in styles/content-script.css.
// Don't add clip-path here: it would clip the ::after grip.
resizeLeftBottomBar.style.cssText = `
    position: absolute;
    cursor: nesw-resize;
  `;

// resizeLeftBottomBar.classList.add("handle-se");
resizeLeftBottomBar.classList.add("h-sw");
resizeLeftBottomBar.innerHTML = `
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="#0b0a0a" viewBox="0 0 256 256"><path d="M216.49,136.49l-80,80a12,12,0,1,1-17-17l80-80a12,12,0,1,1,17,17Zm-16-105a12,12,0,0,0-17,0l-152,152a12,12,0,0,0,17,17l152-152A12,12,0,0,0,200.49,31.51Z"></path></svg>
`;

wrapper.appendChild(resizeLeftBottomBar);

// ----------------------------------------------------------
// Attach resize behavior
// ----------------------------------------------------------

makeHandle(resizeLeftBar, true, false);

makeHandle(resizeBottomBar, false, true);

makeHandle(resizeLeftBottomBar, true, true);

// ============================================================
// RESIZING
// ============================================================

function makeHandle(element, resizeW, resizeH) {
  // This listener is permanent.
  //
  // The pointermove and pointerup listeners created inside
  // this handler are temporary and removed when resizing ends.

  element.addEventListener("pointerdown", function handleResizeStart(event) {
    if (!resizeModeOn) {
      return;
    }
    event.preventDefault();

    element.setPointerCapture(event.pointerId);

    // ------------------------------------------------------
    // Starting values
    // ------------------------------------------------------

    const startX = event.clientX;
    const startY = event.clientY;

    const startW = wrapper.offsetWidth;

    const startH = wrapper.offsetHeight;

    // ------------------------------------------------------
    // Position
    // ------------------------------------------------------

    const wrapperRect = wrapper.getBoundingClientRect();

    startRight = window.innerWidth - wrapper.getBoundingClientRect().right;

    wrapper.style.right = startRight + "px";

    wrapper.style.left = "unset";

    // ------------------------------------------------------
    // Visual state
    // ------------------------------------------------------

    wrapper.style.willChange = "width";

    wrapper.classList.add("active");

    // ------------------------------------------------------
    // Temporary pointer move
    // ------------------------------------------------------

    function onMove(event) {
      if (resizeW) {
        const newW = clampWidth(startW + (startX - event.clientX));

        wrapper.style.width = newW + "px";

        wrapper.style.right = startRight + "px";
      }

      if (resizeH) {
        const newH = clampHeight(startH + (event.clientY - startY));

        wrapper.style.height = newH + "px";
      }
    }

    // ------------------------------------------------------
    // Resize complete
    // ------------------------------------------------------

    function onUp() {
      // Remove temporary listeners first.
      //
      // This makes sure repeated resizing doesn't leave
      // old pointermove/pointerup handlers behind.

      element.removeEventListener("pointermove", onMove);

      element.removeEventListener("pointerup", onUp);

      // ----------------------------------------------------
      // Restore visual state
      // ----------------------------------------------------

      wrapper.style.willChange = "auto";

      wrapper.classList.remove("active");

      // ----------------------------------------------------
      // Save new dimensions
      // ----------------------------------------------------

      const rect = wrapper.getBoundingClientRect();

      personal_settings.height = Number(
        String(wrapper.style.height).replace(/[^\d.-]/g, ""),
      );

      personal_settings.width = Number(
        String(wrapper.style.width).replace(/[^\d.-]/g, ""),
      );

      personal_settings.top = rect.top;

      personal_settings.left = rect.left;

      storeData("personal_settings", personal_settings);
    }

    // ------------------------------------------------------
    // Register temporary resize listeners
    // ------------------------------------------------------

    element.addEventListener("pointermove", onMove);

    element.addEventListener("pointerup", onUp);
  });
}

// ============================================================
// toggle on and off pointer for resizing / mode
// ============================================================

function enablePointersForHandles(resizeModeOn) {
  if (enabled) {
    resizeLeftBar.style.cursor = "ew-resize";
    resizeBottomBar.style.cursor = "ns-resize";
    resizeLeftBottomBar.style.cursor = "nesw-resize";
  } else {
    resizeLeftBar.style.cursor = "default";
    resizeBottomBar.style.cursor = "default";
    resizeLeftBottomBar.style.cursor = "default";
  }
}
