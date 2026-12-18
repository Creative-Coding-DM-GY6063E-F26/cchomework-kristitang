/*
 * Floor calibration: turns a point in the camera picture into a position
 * on the floor in cm, as if seen from above.
 *
 * Click "calibrate floor", then click the floor's 4 corners in the camera
 * view: back-left, back-right, front-right, front-left.
 */

let floorCorners = JSON.parse(localStorage.getItem("floorCorners") ?? "null"); // camera pixels
let picking = null; // corners clicked so far, while calibrating
let floorMatrix = null; // 9 numbers, camera pixels -> floor cm
let floorInputs = {};
let floorMessage = "";

const CORNER_NAMES = ["back-left", "back-right", "front-right", "front-left"];

function makeFloorControls() {
  createButton("calibrate floor").parent("controls").mousePressed(() => {
    picking = [];
    floorMessage = "";
  });
  createButton("clear floor").parent("controls").mousePressed(() => {
    picking = floorCorners = floorMatrix = null;
    localStorage.removeItem("floorCorners");
  });

  // measure your floor and type it in
  [["w", "floor width cm", 30], ["d", "floor depth cm", 20]].forEach(([key, label, start]) => {
    let holder = createDiv(label + " ").parent("controls");
    let input = createInput(localStorage.getItem("floor_" + key) ?? String(start), "number").parent(holder);
    input.size(50);
    input.input(() => {
      localStorage.setItem("floor_" + key, input.value());
      updateFloorMatrix();
    });
    floorInputs[key] = input;
  });
}

function floorSize() {
  return { w: Number(floorInputs.w.value()) || 30, d: Number(floorInputs.d.value()) || 20 };
}

function updateFloorMatrix() {
  floorMatrix = null;
  if (!floorCorners || !cvReady) return;
  let { w, d } = floorSize();
  let from = cv.matFromArray(4, 1, cv.CV_32FC2, floorCorners.flatMap((p) => [p.x, p.y]));
  let to = cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, w, 0, w, d, 0, d]);
  let m = cv.getPerspectiveTransform(from, to);
  floorMatrix = Array.from(m.data64F);
  [from, to, m].forEach((x) => x.delete());
}

// camera pixel -> floor position in cm (null before calibration)
function toFloor(x, y) {
  if (!floorMatrix) return null;
  let [a, b, c, d, e, f, g, h, i] = floorMatrix;
  let s = g * x + h * y + i;
  return { x: (a * x + b * y + c) / s, y: (d * x + e * y + f) / s };
}

function mousePressed() {
  if (!picking || mouseX < 0 || mouseY < 0 || mouseX >= W * VIEW || mouseY >= H * VIEW) return;
  picking.push({ x: mouseX / VIEW, y: mouseY / VIEW });
  if (picking.length < 4) return;

  // the 4 clicks must go clockwise around the floor
  let clockwise = picking.every((p, i) => {
    let q = picking[(i + 1) % 4];
    let r = picking[(i + 2) % 4];
    return (q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x) > 0;
  });
  if (clockwise) {
    floorCorners = picking;
    localStorage.setItem("floorCorners", JSON.stringify(floorCorners));
    updateFloorMatrix();
  } else {
    floorMessage = "wrong order, click \"calibrate floor\" again";
  }
  picking = null;
}

// corners over the camera view, plus the map seen from above
function drawFloor() {
  let shown = picking ?? floorCorners ?? [];
  // plain lines: p5 2 crashes on a shape that has no points yet
  stroke(255, 220, 0);
  strokeWeight(1);
  shown.forEach((p, i) => {
    if (picking && i === shown.length - 1) return; // not closed yet
    let q = shown[(i + 1) % shown.length];
    line(p.x * VIEW, p.y * VIEW, q.x * VIEW, q.y * VIEW);
  });
  fill(255, 220, 0);
  noStroke();
  shown.forEach((p) => circle(p.x * VIEW, p.y * VIEW, 6));

  textAlign(LEFT, BASELINE);
  if (picking) text(`click the ${CORNER_NAMES[picking.length]} floor corner`, 10, 40);
  else if (floorMessage) text(floorMessage, 10, 40);

  if (!floorMatrix) return;
  let { w, d } = floorSize();
  let k = min(150 / w, 110 / d);
  let left = W * VIEW * 2 - w * k - 10;
  let top = H * VIEW - d * k - 10;
  fill(40);
  stroke(255, 220, 0);
  rect(left, top, w * k, d * k);
  noStroke();
  fill(255);
  text("floor from above", left, top - 6);
  chairs.forEach((c, i) => {
    if (!c) return;
    let p = toFloor(c.x, c.y);
    fill(i === 0 ? color(80, 160, 255) : color(60, 240, 170));
    circle(left + constrain(p.x, 0, w) * k, top + constrain(p.y, 0, d) * k, 10);
  });
}
