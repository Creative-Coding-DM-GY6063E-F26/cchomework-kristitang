/*
 * Pull a Chair: step 1, find the two red chairs
 * Based on the class p5-opencv example (week15 recap/addendum).
 *
 * Left: camera with the two chairs marked. Right: the red mask
 * (white = "this pixel is red"). Tune the sliders until only the
 * chairs are white. Settings are remembered in this browser.
 *
 * Closeness (0 = far apart or a chair is missing, 1 = together):
 * put the chairs far apart and click "set FAR", then put them close
 * and click "set NEAR". Calibrate the floor first (see floor.js), so the
 * distance is in cm and the same in every direction.
 */

const W = 320; // size OpenCV works on
const H = 240;
const VIEW = 1.25; // how much bigger it is drawn

let video;
let maskImg;
let cvReady = false;
let cameraSelect;
let sliders = {};
let chairs = [null, null]; // A and B: { x, y, box } in camera pixels
let lastSeen = [null, null]; // used to keep A and B from swapping

// far / near distances: in cm once the floor is calibrated, else in camera pixels
const UNITS = {
  cm: { farKey: "farCm", nearKey: "nearCm", far: 20, near: 6 },
  px: { farKey: "farDist", nearKey: "nearDist", far: 200, near: 60 },
};
let closeness = 0; // 0..1, smoothed: the visuals will use this
let target = 0; // closeness before smoothing
let missingFor = 0; // seconds since both chairs were last seen
let touching = false; // the two chairs read as one red shape
let ignored = loadIgnored(); // pixels that are red even with no chairs: never counted
let learnIgnored = false;
let tuning = []; // the sliders, hidden until "show settings"

async function setup() {
  createCanvas(W * VIEW * 2, H * VIEW).parent("view");
  pixelDensity(1);
  maskImg = createImage(W, H);

  // red sits at both ends of OpenCV's hue scale (0-179).
  // Under bluish light the chairs look purple, so that side reaches further.
  makeSlider("purpleSide", "red from (purple side)", 120, 176, 138);
  makeSlider("orangeSide", "red to (orange side)", 0, 25, 8);
  makeSlider("minSat", "min saturation", 0, 255, 130);
  makeSlider("minVal", "min brightness", 0, 255, 30);
  makeSlider("area", "min blob size", 10, 1500, 80);

  startCamera(localStorage.getItem("cameraId"));
  makeCameraMenu();
  createButton("set FAR").parent("controls").mousePressed(() => saveDistance("farKey"));
  createButton("set NEAR").parent("controls").mousePressed(() => saveDistance("nearKey"));
  makeFloorControls();
  createButton("open projector window").parent("controls").mousePressed(() => window.open("projection.html", "projector", "width=900,height=600"));
  createButton("no chairs now: ignore the red I see").parent("controls").mousePressed(() => (learnIgnored = true));
  createButton("stop ignoring").parent("controls").mousePressed(() => {
    ignored = null;
    localStorage.removeItem("ignoredRed");
  });
  tuning.forEach((t) => t.hide());
  let open = false;
  let toggle = createButton("show settings").parent("controls");
  toggle.mousePressed(() => {
    open = !open;
    tuning.forEach((t) => (open ? t.show() : t.hide()));
    toggle.html(open ? "hide settings" : "show settings");
  });

  if (typeof cv === "undefined") return;
  await new Promise((resolve) => cv.then(() => resolve()));
  cvReady = true;
  updateFloorMatrix();
}

function draw() {
  background(30);
  fill(255);
  noStroke();
  drawRoom(); // the animation preview, from preview.js

  // a camera that is still starting has no frames yet
  let waiting = video.elt.readyState !== undefined && video.elt.readyState < 2;
  if (!cvReady || waiting) {
    textAlign(CENTER, CENTER);
    text(cvReady ? "Waiting for the camera (allow it in the browser)" : "Loading OpenCV.js…", width / 2, height / 2);
    return;
  }

  findChairs();
  chairs = steadyChairs(chairs);
  updateCloseness();
  updateGrowth();

  image(video, 0, 0, W * VIEW, H * VIEW);
  image(maskImg, W * VIEW, 0, W * VIEW, H * VIEW);
  drawChairs();
  drawCloseness();
  drawFloor();
}

function findChairs() {
  let frame = readFrame(video);
  let rgb = new cv.Mat();
  let hsv = new cv.Mat();
  let low = new cv.Mat();
  let high = new cv.Mat();
  let mask = new cv.Mat();
  let contours = new cv.MatVector();
  let hierarchy = new cv.Mat();

  cv.cvtColor(frame, rgb, cv.COLOR_RGBA2RGB);
  cv.GaussianBlur(rgb, rgb, new cv.Size(3, 3), 0);
  cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);

  // two ranges, one at each end of the hue scale, then merge them
  inHueRange(hsv, 0, sliders.orangeSide.value(), low);
  inHueRange(hsv, sliders.purpleSide.value(), 179, high);
  cv.bitwise_or(low, high, mask);

  // fill the gaps that glare leaves on the acrylic
  let kernel = cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(9, 9));
  cv.morphologyEx(mask, mask, cv.MORPH_CLOSE, kernel);

  if (learnIgnored) {
    // remember what is red right now, with a margin around it
    let grown = new cv.Mat();
    let margin = cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(15, 15));
    cv.dilate(mask, grown, margin);
    ignored = new Uint8Array(grown.data);
    grown.delete();
    margin.delete();
    saveIgnored();
    learnIgnored = false;
    tracks = [null, null];
    lastSeen = [null, null];
  }
  if (ignored) {
    let px = mask.data;
    for (let i = 0; i < px.length; i++) if (ignored[i]) px[i] = 0;
  }

  cv.findContours(mask, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

  let found = [];
  for (let i = 0; i < contours.size(); i++) {
    let c = contours.get(i);
    let area = cv.contourArea(c);
    if (area > sliders.area.value()) {
      let box = cv.boundingRect(c);
      // bottom-centre of the box = where the legs meet the floor
      found.push({ x: box.x + box.width / 2, y: box.y + box.height, box, area });
    }
    c.delete();
  }
  found.sort((a, b) => b.area - a.area);
  touching = isMerged(found);
  if (touching) chairs = [null, null]; // keep where each one was last seen
  else assignChairs(found.slice(0, 2));

  showMask(mask);

  [frame, rgb, hsv, low, high, mask, kernel, contours, hierarchy].forEach((m) => m.delete());
}

function saveIgnored() {
  let text = "";
  for (let v of ignored) text += v ? "1" : "0";
  localStorage.setItem("ignoredRed", text);
}

function loadIgnored() {
  let text = localStorage.getItem("ignoredRed");
  return text && text.length === W * H ? Uint8Array.from(text, (c) => Number(c)) : null;
}

function inHueRange(hsv, from, to, out) {
  let lo = new cv.Mat(hsv.rows, hsv.cols, hsv.type(), [from, sliders.minSat.value(), sliders.minVal.value(), 0]);
  let hi = new cv.Mat(hsv.rows, hsv.cols, hsv.type(), [to, 255, 255, 255]);
  cv.inRange(hsv, lo, hi, out);
  lo.delete();
  hi.delete();
}

// give each blob to the chair (A or B) that was last closest to it
function assignChairs(found) {
  let gap = (blob, i) => (lastSeen[i] ? dist(blob.x, blob.y, lastSeen[i].x, lastSeen[i].y) : 0);
  chairs = [null, null];

  if (found.length === 2) {
    let [p, q] = found;
    let keep = gap(p, 0) + gap(q, 1) <= gap(p, 1) + gap(q, 0);
    chairs = keep ? [p, q] : [q, p];
  } else if (found.length === 1) {
    let [p] = found;
    let i = lastSeen[1] && (!lastSeen[0] || gap(p, 1) < gap(p, 0)) ? 1 : 0;
    chairs[i] = p;
  }
}

// Chairs that touch make one blob. It counts as both of them if they were
// close just before, it covers both old spots and it is bigger than one chair.
function isMerged(found) {
  if (found.length !== 1 || target < 0.5 || !lastSeen[0] || !lastSeen[1]) return false;
  let { box, area } = found[0];
  let covers = lastSeen.every(
    (c) => c.x > box.x - 10 && c.x < box.x + box.width + 10 && c.y > box.y - 10 && c.y < box.y + box.height + 10
  );
  return covers && area > 1.25 * max(lastSeen[0].area, lastSeen[1].area);
}

function updateCloseness() {
  let dt = min(deltaTime / 1000, 0.1);
  let [a, b] = chairs;

  if (touching) {
    target = 1;
    missingFor = 0;
  } else if (a && b) {
    let { far, near } = limits();
    target = constrain(map(gapBetween(a, b), far, near, 0, 1), 0, 1);
    missingFor = 0;
  } else {
    // wait a moment, so a passing hand or a flicker doesn't reset it
    missingFor += dt;
    if (missingFor > 0.5) target = 0;
  }
  closeness = lerp(closeness, target, 1 - exp(-dt / 0.3));
}

// distance between two chairs, on the floor if it is calibrated
function gapBetween(a, b) {
  let p = toFloor(a.x, a.y) ?? a;
  let q = toFloor(b.x, b.y) ?? b;
  return dist(p.x, p.y, q.x, q.y);
}

function unit() {
  return floorMatrix ? "cm" : "px";
}

function limits() {
  let u = UNITS[unit()];
  return {
    far: Number(localStorage.getItem(u.farKey) ?? u.far),
    near: Number(localStorage.getItem(u.nearKey) ?? u.near),
  };
}

function saveDistance(which) {
  let [a, b] = chairs;
  if (!a || !b) return; // needs both chairs, separate
  localStorage.setItem(UNITS[unit()][which], gapBetween(a, b).toFixed(1));
}

function drawCloseness() {
  let [a, b] = chairs;
  let y = H * VIEW - 16;
  noStroke();
  fill(0, 150);
  rect(0, y - 26, W * VIEW, 42);
  fill(255, 185, 110);
  rect(10, y, (W * VIEW - 20) * closeness, 8);
  fill(255);
  textAlign(LEFT, BASELINE);
  let now = touching ? "touching" : a && b ? nf(gapBetween(a, b), 0, 1) + " " + unit() : "-";
  let { far, near } = limits();
  text(`closeness ${closeness.toFixed(2)}   together ${together.toFixed(2)}   distance ${now}   (far ${far}, near ${near})`, 10, y - 8);
}

function drawChairs() {
  chairs.forEach((c, i) => {
    if (!c) return;
    let tint = i === 0 ? color(80, 160, 255) : color(60, 240, 170);
    noFill();
    stroke(tint);
    strokeWeight(2);
    rect(c.box.x * VIEW, c.box.y * VIEW, c.box.width * VIEW, c.box.height * VIEW);
    fill(tint);
    noStroke();
    circle(c.x * VIEW, c.y * VIEW, 10);
    text(`${i === 0 ? "A" : "B"}  (${round(c.x)}, ${round(c.y)})`, c.box.x * VIEW, c.box.y * VIEW - 6);
  });

  fill(255);
  noStroke();
  textAlign(LEFT, BASELINE);
  text(`chairs found: ${chairs.filter(Boolean).length}   fps: ${round(frameRate())}`, 10, 20);
}

// ---------- camera ----------

function startCamera(id) {
  if (video) video.remove();
  let constraints = id ? { video: { deviceId: { ideal: id } }, audio: false } : VIDEO;
  video = createCapture(constraints);
  video.size(W, H);
  video.hide();
}

// lists the webcam, iPhone (Continuity Camera), etc.
async function makeCameraMenu() {
  let holder = createDiv("camera ").parent("controls");
  cameraSelect = createSelect().parent(holder);

  async function refresh() {
    let devices = await navigator.mediaDevices.enumerateDevices();
    cameraSelect.elt.innerHTML = "";
    devices
      .filter((d) => d.kind === "videoinput")
      .forEach((d, i) => cameraSelect.elt.add(new Option(d.label || `camera ${i + 1}`, d.deviceId)));
    let saved = localStorage.getItem("cameraId");
    if ([...cameraSelect.elt.options].some((o) => o.value === saved)) cameraSelect.elt.value = saved;
  }

  cameraSelect.changed(() => {
    localStorage.setItem("cameraId", cameraSelect.value());
    startCamera(cameraSelect.value());
  });
  navigator.mediaDevices.addEventListener("devicechange", refresh);

  // camera names only show up after permission is given
  try {
    let stream = await navigator.mediaDevices.getUserMedia({ video: true });
    stream.getTracks().forEach((t) => t.stop());
  } catch (e) {
    console.warn("camera permission:", e.message);
  }
  refresh();
}

// ---------- helpers ----------

function makeSlider(key, label, lowest, highest, start) {
  let holder = createDiv(label + " ").parent("controls");
  let saved = Number(localStorage.getItem(key) ?? start);
  let slider = createSlider(lowest, highest, saved).parent(holder);
  let readout = createSpan(" " + saved).parent(holder);
  slider.input(() => {
    readout.html(" " + slider.value());
    localStorage.setItem(key, slider.value());
  });
  sliders[key] = slider;
  tuning.push(holder);
}

// p5 video -> OpenCV image
function readFrame(source) {
  source.loadPixels();
  let mat = new cv.Mat(H, W, cv.CV_8UC4);
  mat.data.set(source.pixels.subarray(0, W * H * 4));
  return mat;
}

// OpenCV black-and-white mask -> p5 image
function showMask(mask) {
  let rgba = new cv.Mat();
  cv.cvtColor(mask, rgba, cv.COLOR_GRAY2RGBA);
  maskImg.loadPixels();
  maskImg.pixels.set(rgba.data);
  maskImg.updatePixels();
  rgba.delete();
}
