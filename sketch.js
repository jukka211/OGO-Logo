// sketch.js
// p5.js (WEBGL): 3 grids drawing O, G, O
// Canvas is full window. UI is HTML/CSS.
// Update: center OGO composition both horizontally + vertically.
// Update: add "2D: Rect" as default option.

const gap = 0;
const margin = 40;

let myFont;
let tileImg;

// DOM handles
let elCols, elRows, elSize, elShape, elMode;
let elColsVal, elRowsVal, elSizeVal;

let drawGrids = null;
let randomGrids = null;
let lastCols = null;
let lastRows = null;
let lastGridMode = null;
let currentGridMode = "default";

function preload() {
  myFont = loadFont("neuehaasgrotdisp-95black-trial.otf");
  tileImg = loadImage("image-001.png");
}

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  textFont(myFont);

  // Grab HTML controls
  elCols = document.getElementById("cols");
  elRows = document.getElementById("rows");
  elSize = document.getElementById("size");
  elShape = document.getElementById("shape");
  elMode = document.getElementById("mode");

  elColsVal = document.getElementById("colsVal");
  elRowsVal = document.getElementById("rowsVal");
  elSizeVal = document.getElementById("sizeVal");

  // Default shape to RECT (ensure your HTML has an option with value="rect")
  if (elShape) elShape.value = "rect";
  if (elMode) elMode.value = "default";

  const sync = () => {
    elColsVal.textContent = elCols.value;
    elRowsVal.textContent = elRows.value;
    elSizeVal.textContent = elSize.value;
  };

  ["input", "change"].forEach(evt => {
    elCols.addEventListener(evt, sync);
    elRows.addEventListener(evt, sync);
    elSize.addEventListener(evt, sync);
    if (elShape) elShape.addEventListener(evt, sync);
    if (elMode) elMode.addEventListener(evt, sync);
  });
  sync();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function draw() {
  const COLS = parseInt(elCols.value, 10);
  const ROWS = min(5, parseInt(elRows.value, 10));
  const requestedSize = parseInt(elSize.value, 10);
  const shapeMode = elShape.value;
  const gridMode = elMode ? elMode.value : "default";
  currentGridMode = gridMode;

  background(255);

  // Top-left coordinate system in WEBGL
  push();
  translate(-width / 2, -height / 2, 0);

  // Ensure font set before text calls (WEBGL)
  textFont(myFont);

  // Compute UI height (HTML overlay) so we can center in remaining viewport.
  const uiH = getControlsHeight() + 16;

  // Keep cells perfectly square while fitting the 3-letter grid in view
  const availW = width - 2 * margin;
  const availH = (height - uiH) - 2 * margin;

  // Block spans full width; letters share it equally
  const letterW = (width - 2 * margin - 2 * gap) / 3;
  const cellSize = letterW / COLS;
  const gridW = letterW;
  const gridH = ROWS * cellSize;


  const sizeChanged = COLS !== lastCols || ROWS !== lastRows;
  if (sizeChanged) {
    if (drawGrids && gridMode === "draw") {
      drawGrids = resizeLetters(drawGrids, COLS, ROWS);
    } else {
      drawGrids = null;
    }
    randomGrids = null;
  }

  let letters;
  if (gridMode === "draw") {
    if (!drawGrids) drawGrids = makeEmptyLetters(COLS, ROWS);
    letters = drawGrids;
  } else if (gridMode === "random") {
    if (!randomGrids || lastGridMode !== "random") randomGrids = makeRandomLetters(COLS, ROWS);
    letters = randomGrids;
  } else {
    letters = [
      makeLetter("O", COLS, ROWS),
      makeLetter("G", COLS, ROWS),
      makeLetter("O", COLS, ROWS, { openLeft: true }),
    ];
  }

  if (shapeMode === "sphere" || shapeMode === "box") {
    ambientLight(180);
    directionalLight(255, 255, 255, -0.5, 0.6, -1);
  }

  // --- Center composition in the remaining content area (below UI) ---
  const totalW = 3 * gridW + 2 * gap;
  const totalH = gridH;

  const contentW = width - 2 * margin;
  const contentH = height - uiH - 2 * margin;

  const startX = margin + (contentW - totalW) / 2;
  const startY = uiH + margin + (contentH - totalH) / 2;

  for (let i = 0; i < 3; i++) {
    const x0 = startX + i * (gridW + gap);
    const y0 = startY;
    drawGrid(x0, y0, gridW, gridH, letters[i], COLS, ROWS, shapeMode);
  }

  if (gridMode === "draw" && mouseIsPressed) {
    paintCell(mouseX, mouseY, startX, startY, gridW, gridH, cellSize, COLS, ROWS);
  }

  lastCols = COLS;
  lastRows = ROWS;
  lastGridMode = gridMode;

  pop();
}

function getControlsHeight() {
  const el = document.getElementById("controls");
  if (!el) return 0;
  return el.getBoundingClientRect().height;
}

function emptyGrid(COLS, ROWS) {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(false));
}

function makeEmptyLetters(COLS, ROWS) {
  return [emptyGrid(COLS, ROWS), emptyGrid(COLS, ROWS), emptyGrid(COLS, ROWS)];
}

function resizeGrid(g, newCols, newRows) {
  const resized = emptyGrid(newCols, newRows);
  const oldRows = g.length;
  const oldCols = g[0] ? g[0].length : 0;
  const maxR = min(oldRows, newRows);
  const maxC = min(oldCols, newCols);
  for (let r = 0; r < maxR; r++) {
    for (let c = 0; c < maxC; c++) resized[r][c] = g[r][c];
  }
  return resized;
}

function resizeLetters(letters, newCols, newRows) {
  return letters.map(g => resizeGrid(g, newCols, newRows));
}

function randomLineGrid(COLS, ROWS) {
  const g = emptyGrid(COLS, ROWS);
  const lines = max(4, floor(random(4, 9)));
  const startR = floor(random(ROWS));
  const startC = floor(random(COLS));
  g[startR][startC] = true;
  const cells = [[startR, startC]];

  for (let i = 0; i < lines; i++) {
    const [r, c] = cells[floor(random(cells.length))];
    const horizontal = random() < 0.5;
    if (horizontal) {
      const len = max(2, floor(random(COLS * 0.65, COLS + 0.01)));
      const minStart = max(0, c - len + 1);
      const maxStart = min(c, COLS - len);
      const start = floor(random(minStart, maxStart + 1));
      for (let x = start; x < start + len; x++) {
        g[r][x] = true;
        cells.push([r, x]);
      }
    } else {
      const len = max(2, floor(random(ROWS * 0.65, ROWS + 0.01)));
      const minStart = max(0, r - len + 1);
      const maxStart = min(r, ROWS - len);
      const start = floor(random(minStart, maxStart + 1));
      for (let y = start; y < start + len; y++) {
        g[y][c] = true;
        cells.push([y, c]);
      }
    }
  }
  return g;
}

function makeRandomLetters(COLS, ROWS) {
  return [
    randomLineGrid(COLS, ROWS),
    randomLineGrid(COLS, ROWS),
    randomLineGrid(COLS, ROWS),
  ];
}

function setCell(g, c, r, v = true) {
  if (r >= 0 && r < g.length && c >= 0 && c < g[0].length) g[r][c] = v;
}

function paintCell(mx, my, startX, startY, gridW, gridH, cellSize, COLS, ROWS) {
  if (!drawGrids) return;
  if (my < startY || my >= startY + gridH) return;
  for (let i = 0; i < 3; i++) {
    const x0 = startX + i * (gridW + gap);
    if (mx >= x0 && mx < x0 + gridW) {
      const c = floor((mx - x0) / cellSize);
      const r = floor((my - startY) / cellSize);
      if (r >= 0 && r < ROWS && c >= 0 && c < COLS) setCell(drawGrids[i], c, r, true);
      break;
    }
  }
}

function mousePressed() {
  if (currentGridMode === "random" && lastCols && lastRows) {
    randomGrids = makeRandomLetters(lastCols, lastRows);
  }
}

function thickness(COLS, ROWS) {
  return 1;
}

function makeLetter(type, COLS, ROWS, opts = {}) {
  const g = emptyGrid(COLS, ROWS);
  const t = thickness(COLS, ROWS);

  if (type === "O") {
    const midR = floor(ROWS / 2);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const onBorder = r < t || r >= ROWS - t || c < t || c >= COLS - t;
        const openLeft = opts.openLeft && c < t && r > 0 && r < midR;
        if (onBorder) setCell(g, c, r, true);
        if (openLeft) setCell(g, c, r, false);
      }
    }
    return g;
  }

  if (type === "G") {
    const topR = 0;
    const midR = floor(ROWS / 2);
    const botR = ROWS - 1;

    for (let c = 0; c < COLS; c++) {
      setCell(g, c, topR, true);
      setCell(g, c, botR, true);
    }

    const midSpan = max(1, floor(COLS * 0.7));
    const midStart = COLS - midSpan;
    for (let c = midStart; c < min(COLS, midStart + midSpan); c++) {
      setCell(g, c, midR, true);
    }
    return g;
  }

  return g;
}

function drawGrid(x0, y0, gridW, gridH, gridOn, COLS, ROWS, mode) {
  const cellW = gridW / COLS;
  const cellH = gridH / ROWS;

  noStroke();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = x0 + c * cellW;
      const y = y0 + r * cellH;
      const isOn = gridOn[r][c];

      fill(255);
      rect(x, y, cellW, cellH);
      stroke(255,0,0);
      noStroke();
      if (isOn) drawCellShape(mode, x, y, cellW, cellH);
    }
  }
}

function drawCellShape(mode, x, y, cellW, cellH) {
  const cx = x + cellW / 2;
  const cy = y + cellH / 2;
  const s = min(cellW, cellH);

  // NEW: rect option (default)
  if (mode === "rect") {
    fill(0);
    noStroke();
    rect(x, y, cellW, cellH);
    return;
  }

  if (mode === "ellipse") {
    fill(0);
    noStroke();
    ellipse(cx, cy, cellW * 0.9, cellH * 0.9);
    return;
  }

  if (mode === "line") {
    stroke(0);
    strokeWeight(max(1, s * 0.12));
    line(x + cellW * 0.15, y + cellH * 0.85, x + cellW * 0.85, y + cellH * 0.15);
    noStroke();
      strokeCap(SQUARE);
    return;
  }

  if (mode === "arc") {
    noFill();
    stroke(0);
    strokeWeight(max(1, s * 0.12));
    arc(cx, cy, cellW * 0.9, cellH * 0.9, 0, PI + QUARTER_PI);
    noStroke();
    return;
  }

  if (mode === "textO") {
    textFont(myFont);
    fill(0);
    noStroke();
    textAlign(CENTER, CENTER);
    textSize(s * 0.9);
    text("!!!", cx, cy + s * 0.09);
    return;
  }

  if (mode === "image") {
    image(tileImg, x, y, cellW, cellH);
    return;
  }

  // Mouse-driven rotation for 3D shapes
  const a = map(mouseX, 0, width, -PI, PI);

  if (mode === "sphere") {
    push();
    translate(cx, cy, 20);
    rotateX(a);
    rotateY(a * 0.8);
    stroke(0);
    strokeWeight(0.2);
    fill(155);
    sphere(s * 0.5);
    pop();
    return;
  }

  if (mode === "box") {
    push();
    translate(cx, cy, 20);
    rotateX(a);
    rotateY(a * 0.8);
    stroke(0);
    strokeWeight(0.2);
    fill(155);
    box(s * 0.75, s * 0.75, s * 0.75);
    pop();
    return;
  }
}
