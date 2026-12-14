// p5.js + OpenCV.js: webcam color tracking
//
// Pipeline, run every frame:
//   webcam (p5) -> cv.Mat -> cvtColor (RGB -> HSV) -> inRange (mask)
//   -> findContours (blobs) -> moments (center of each blob) -> draw with p5
//
// Click on an object in the left-hand video to choose the color to track.

const W = 320; // processing size: small is faster
const H = 240;

let video;
let maskImg;        // p5.Image showing the black-and-white mask

// Color to track, in OpenCV's HSV ranges: H 0-179, S 0-255, V 0-255
let target = { h: 100, s: 200, v: 200 }; // start with a blue-ish color
let hueTol = 12;    // how far the hue may be from the target
const MIN_SAT = 70; // ignore grayish pixels
const MIN_VAL = 50; // ignore very dark pixels
const MIN_AREA = 300; // ignore blobs smaller than this many pixels

let blobs = []; // results: [{ x, y, area, points: [{x, y}, ...] }]
let debug = { contours: 0, largest: 0 };

// In p5 2.x, setup() can be async: draw() won't start until it finishes.
async function setup() {
  createCanvas(W * 2, H);
  pixelDensity(1);

  // Start the webcam now, so the permission prompt appears while OpenCV loads
  video = createCapture(VIDEO);
  video.size(W, H);
  video.hide();

  maskImg = createImage(W, H);

  background(30);
  fill(255);
  textAlign(CENTER, CENTER);
  if (typeof cv === 'undefined') {
    text('Could not load OpenCV.js (check your connection)', width / 2, height / 2);
    noLoop();
    return;
  }
  text('Starting OpenCV.js…', width / 2, height / 2);

  await waitForOpenCV();
  console.log('OpenCV.js ready');
}

function draw() {
  background(30);

  if (video.width === 0) return; // camera not started yet

  trackColor();

  // Left: the webcam with the blobs drawn on top
  image(video, 0, 0, W, H);
  drawBlobs();

  // Right: the mask from inRange
  image(maskImg, W, 0);

  // Swatch of the target color, plus info text
  push();
  colorMode(HSB, 180, 255, 255);
  fill(target.h, target.s, target.v);
  stroke(255);
  rect(W + 10, 10, 24, 24);
  pop();
  fill(255);
  noStroke();
  textAlign(LEFT, CENTER);
  text(`hue ${target.h} ± ${hueTol}   blobs: ${blobs.length}`, W + 42, 22);
  // Debug line: how many outlines OpenCV found before the MIN_AREA filter,
  // and the area of the biggest one
  text(`contours: ${debug.contours}   largest: ${round(debug.largest)} px (min ${MIN_AREA})`, W + 10, H - 14);
}

// ---------------------------------------------------------------------------
// The OpenCV part
// ---------------------------------------------------------------------------

function trackColor() {
  // Every cv.Mat lives in WebAssembly memory, which JavaScript does not
  // clean up for you. Anything you create with new or get back from OpenCV
  // must be freed with .delete(), or the tab will slowly run out of memory.
  let src = p5ImageToMat(video);  // RGBA
  let rgb = new cv.Mat();
  let hsv = new cv.Mat();
  let mask = new cv.Mat();
  let contours = new cv.MatVector();
  let hierarchy = new cv.Mat();

  // 1. cvtColor: RGBA -> RGB -> HSV. HSV keeps the "which color" part (hue)
  //    apart from brightness, so tracking works better when the lighting changes.
  cv.cvtColor(src, rgb, cv.COLOR_RGBA2RGB);
  // Blur a little first: webcam noise otherwise breaks the mask into speckles
  cv.GaussianBlur(rgb, rgb, new cv.Size(5, 5), 0);
  cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);

  // 2. inRange: white where the pixel is inside the range, black elsewhere.
  //    In OpenCV.js the lower and upper bounds have to be Mats the same size as the input.
  let lo = new cv.Mat(H, W, hsv.type(), [max(target.h - hueTol, 0), MIN_SAT, MIN_VAL, 0]);
  let hi = new cv.Mat(H, W, hsv.type(), [min(target.h + hueTol, 179), 255, 255, 255]);
  cv.inRange(hsv, lo, hi, mask);

  // Clean up the mask: "close" fills small holes and gaps, so nearby
  // fragments of the same object join into one solid region.
  let kernel = cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(9, 9));
  cv.morphologyEx(mask, mask, cv.MORPH_CLOSE, kernel);

  // 3. findContours: outlines of each white region in the mask.
  //    RETR_EXTERNAL: outer outlines only. CHAIN_APPROX_SIMPLE: drop redundant points.
  cv.findContours(mask, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

  // 4. moments: m00 is the area; (m10/m00, m01/m00) is the center.
  blobs = [];
  debug = { contours: contours.size(), largest: 0 };
  for (let i = 0; i < contours.size(); i++) {
    let c = contours.get(i);
    let m = cv.moments(c);
    debug.largest = max(debug.largest, m.m00);
    if (m.m00 > MIN_AREA) {
      blobs.push({
        x: m.m10 / m.m00,
        y: m.m01 / m.m00,
        area: m.m00,
        points: contourToPoints(c),
      });
    }
    c.delete();
  }
  blobs.sort((a, b) => b.area - a.area); // biggest first

  // Copy the mask into a p5.Image so we can draw it
  matToP5Image(mask, maskImg);

  // Free everything we created this frame
  [src, rgb, hsv, mask, lo, hi, kernel, contours, hierarchy].forEach((m) => m.delete());
}

function drawBlobs() {
  for (let i = 0; i < blobs.length; i++) {
    let b = blobs[i];
    noFill();
    stroke(i === 0 ? color(255, 220, 0) : color(0, 255, 120));
    strokeWeight(2);
    beginShape();
    for (let p of b.points) vertex(p.x, p.y);
    endShape(CLOSE);

    noStroke();
    fill(255, 0, 80);
    circle(b.x, b.y, 10);
  }
}

// Click a pixel in the video to track its hue
function mousePressed() {
  if (mouseX < 0 || mouseX >= W || mouseY < 0 || mouseY >= H) return;

  // Make a 1x1 Mat from the clicked pixel and convert it with cvtColor
  let c = video.get(floor(mouseX), floor(mouseY)); // [r, g, b, a]
  let px = cv.matFromArray(1, 1, cv.CV_8UC3, [c[0], c[1], c[2]]);
  let pxHsv = new cv.Mat();
  cv.cvtColor(px, pxHsv, cv.COLOR_RGB2HSV);
  target = { h: pxHsv.data[0], s: pxHsv.data[1], v: pxHsv.data[2] };
  px.delete();
  pxHsv.delete();
}

function keyPressed() {
  if (keyCode === UP_ARROW) hueTol = min(hueTol + 2, 90);
  if (keyCode === DOWN_ARROW) hueTol = max(hueTol - 2, 2);
}

// ---------------------------------------------------------------------------
// Helpers: p5 <-> OpenCV
// ---------------------------------------------------------------------------

// Use with `await waitForOpenCV()`. Finishes once OpenCV's WebAssembly is running.
// Why not just `await cv`? The opencv.org build makes `cv` an object with its
// own .then() that hands back `cv` itself. `await` would keep unwrapping it and
// never finish, so we call cv.then() and resolve with nothing.
function waitForOpenCV() {
  return new Promise((resolve) => cv.then(() => resolve()));
}

// p5.Image / video / graphics -> new RGBA cv.Mat (call .delete() when done)
function p5ImageToMat(img) {
  img.loadPixels();
  let mat = new cv.Mat(img.height, img.width, cv.CV_8UC4);
  mat.data.set(img.pixels.subarray(0, img.width * img.height * 4));
  return mat;
}

// cv.Mat (gray, RGB or RGBA) -> p5.Image. Pass an image to reuse it.
function matToP5Image(mat, img = createImage(mat.cols, mat.rows)) {
  let rgba = new cv.Mat();
  if (mat.channels() === 1) cv.cvtColor(mat, rgba, cv.COLOR_GRAY2RGBA);
  else if (mat.channels() === 3) cv.cvtColor(mat, rgba, cv.COLOR_RGB2RGBA);
  else mat.copyTo(rgba);

  img.loadPixels();
  img.pixels.set(rgba.data);
  img.updatePixels();
  rgba.delete();
  return img;
}

// One contour (a Mat of int x,y pairs) -> [{x, y}, ...] for drawing with p5
function contourToPoints(contour) {
  let d = contour.data32S;
  let pts = [];
  for (let i = 0; i < d.length; i += 2) pts.push({ x: d[i], y: d[i + 1] });
  return pts;
}
