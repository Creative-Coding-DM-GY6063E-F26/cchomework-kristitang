/**
Recap 03: Animation on projection-mapped surfaces (p5.js 2.x + p5.mapper)

Three animations from 01_animation_basics, each drawn onto one face of a cube.

NO PROJECTOR NEEDED: maps/map.json already warps the three surfaces into
a cube shape, so you can see the mapping right here in the browser.
With a projector the steps are the same, you just drag the corners
until they line up with the real object.

  c - calibration mode on/off (drag the corner dots to warp a surface)
  s - save the corner positions (downloads map.json, move it into maps/)
  l - load maps/map.json again
  f - fullscreen
**/

let pMapper;
let leftFace, rightFace, topFace;

let ballX = 0; // for the linear animation
let angle = 0; // for the clock animation
let calibrating = false; // is calibration mode on? (c key)

let myFont; // WEBGL needs a loaded font to draw text

function setup() {
  // p5.mapper needs a WEBGL canvas
  createCanvas(windowWidth, windowHeight, WEBGL);

  // p5.js 2.0 removed preload(), so the font is loaded here with a callback
  loadFont('assets/Roboto.ttf', (font) => {
    myFont = font;
    textFont(myFont);
  });

  pMapper = createProjectionMapper(this);

  // 400 x 400 is the size of each mini sketch.
  // 10, 10 = a 10 x 10 mesh, the same as in maps/map.json
  leftFace = pMapper.createQuadMap(400, 400, 10, 10);
  rightFace = pMapper.createQuadMap(400, 400, 10, 10);
  topFace = pMapper.createQuadMap(400, 400, 10, 10);

  // load the cube layout. Do this AFTER making every surface,
  // or the saved corners have nowhere to go.
  pMapper.load('maps/map.json');
}

function draw() {
  background(0);

  // each surface runs its own mini sketch function
  leftFace.displaySketch(linearSketch);
  rightFace.displaySketch(oscillationSketch);
  topFace.displaySketch(clockSketch);

  drawLabels();
}

// ---------- mini sketches ----------
// "pg" is the surface's own little canvas.
// COMMON BUG #1: every drawing call needs "pg." in front of it.
//   circle(...)    draws on the main canvas (wrong place!)
//   pg.circle(...) draws on the surface
// COMMON BUG #2: forgetting pg.clear() / pg.background() leaves
//   the last surface's drawing behind, because the surfaces share one canvas.

function linearSketch(pg) {
  pg.clear();
  pg.background(255, 99, 71);

  ballX += 150 * (deltaTime / 1000); // pixels per second
  if (ballX > 400) {
    ballX = 0;
  }

  pg.noStroke();
  pg.fill(255);
  for (let row = 0; row < 4; row++) {
    // each row is offset, so the balls make a diagonal pattern
    let x = (ballX + row * 100) % 400;
    pg.circle(x, 50 + row * 100, 60);
  }
}

function oscillationSketch(pg) {
  pg.clear();
  pg.background(255, 215, 0);
  pg.noStroke();
  pg.fill(20);

  // a row of circles, each one a little later in the wave than the last
  for (let i = 0; i < 8; i++) {
    let wave = sin(frameCount * 0.05 + i * 0.5);
    let y = map(wave, -1, 1, 80, 320);
    pg.circle(25 + i * 50, y, 40);
  }
}

function clockSketch(pg) {
  pg.clear();
  pg.background(70, 130, 180);

  pg.push();
  pg.translate(200, 200);

  // one full turn per 4 seconds, from millis()
  angle = map(millis() % 4000, 0, 4000, 0, TWO_PI);

  pg.stroke(255);
  pg.noFill();
  pg.strokeWeight(8);
  pg.circle(0, 0, 300);

  pg.rotate(angle);
  pg.line(0, 0, 0, -140);
  pg.pop();
}

function keyPressed() {
  switch (key) {
    case 'c':
      pMapper.toggleCalibration();
      calibrating = !calibrating;
      break;
    case 'f':
      let fs = fullscreen();
      fullscreen(!fs);
      break;
    case 'l':
      pMapper.load('maps/map.json');
      break;
    case 's':
      pMapper.save('map.json');
      break;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// ---------- labels (like in 01) ----------
function drawLabels() {
  if (!myFont) return; // font hasn't finished loading yet

  push();
  // in WEBGL, 0, 0 is the CENTER. Move it to the top-left corner, like a 2D sketch.
  translate(-width / 2, -height / 2);

  label('3. mapped animation  one mini sketch per face', 0, 0);
  keyVariables([
    'deltaTime (p5 built-in) → ' + nf(deltaTime, 0, 1),
    'ballX += 150 * (deltaTime / 1000)  [left face] → ' + nf(ballX, 0, 1),
    'frameCount (p5 built-in) → ' + frameCount,
    'wave = sin(frameCount * 0.05 + i * 0.5)  [right face, first circle] → ' + nf(sin(frameCount * 0.05), 0, 2),
    'millis() (p5 built-in) → ' + nf(millis(), 0, 0),
    'angle = map(millis() % 4000, 0, 4000, 0, TWO_PI)  [top face] → ' + nf(angle, 0, 2),
    'calibrating (c key) → ' + calibrating,
  ], 0, 0);
  pop();
}

function label(txt, x, y) {
  noStroke();
  fill(200);
  textSize(13);
  textAlign(LEFT, TOP);
  text(txt, x + 10, y + 10);
}

// prints "Key variables:" and one line per variable, under the label.
// Each line reads "name = how it's calculated → current value".
// They're listed in order: each variable is calculated from the ones above it.
function keyVariables(lines, x, y) {
  noStroke();
  fill(150);
  textSize(12);
  textAlign(LEFT, TOP);
  text('Key variables (each one is calculated from the ones above it):', x + 10, y + 32);
  for (let i = 0; i < lines.length; i++) {
    text(lines[i], x + 20, y + 50 + i * 16);
  }
}

// to try:
// 1. press c, drag a corner of the top face far away, then press l to snap it back
// 2. swap which mini sketch goes on which face
// 3. write a 4th mini sketch with lerp() easing, and put it on a new surface
//    (hint: you'll need to press s to save a new map.json with 4 surfaces)
