// ============================================================
// STATE
// ============================================================

let height = 700;
let width = 500;

let position = {
  left: 0,
  top: 0,
};

let personal_settings = {
  highlightColor: "amber",
  height: 700,
  width: 500,
  top: 5,
  left: 5,
  hide_ui: false,
  start_on_bookmarkmode: false,
  start_on_resizeModeOn: false
};

let notes = [];
let tags = [];
let bookmarks = [];

let offsetX;
let offsetY;

let startRight;

const MIN_W = 160;
const MIN_H = 90;

const bookmarkModeLayout = {
  width: 'calc(80% + 20px)',
  height: 'calc(100% - 70px)',
  left: '50%',
  margin: '0 0 0 -40%;'
};


// when on will allow you to adjust size otherwise default mode will be 
// width: 80% - 70px
// height: 100% innerHeight
// when false will make handle for resizing null

let resizeModeOn = true