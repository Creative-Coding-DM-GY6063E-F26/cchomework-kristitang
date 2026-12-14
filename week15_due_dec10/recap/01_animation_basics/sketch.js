/**
Recap 01: Four ways to move something (p5.js 2.x)

Consider that an animation is just a number that changes over time,
and a shape that uses that number.

  Panel 1 (top left)     - LINEAR: add a little every frame (uses deltaTime)
  Panel 2 (top right)    - OSCILLATION: sin() goes back and forth forever
  Panel 3 (bottom left)  - EASING: lerp() moves part of the way to a target
  Panel 4 (bottom right) - CLOCK TIME: angles from second() and the real clock's milliseconds
**/

// panel 1: a position and a speed
let ballX = 0;
let speed = 120; // pixels per SECOND (not per frame!)

// panel 3: where the follower is now
let followX = 0;
let followY = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  textAlign(LEFT, TOP);
}

function draw() {
  background(20);

  let w = width / 2;
  let h = height / 2;

  drawLinear(0, 0, w, h);
  drawOscillation(w, 0, w, h);
  drawEasing(0, h, w, h);
  drawClock(w, h, w, h);

  // grid lines between the panels
  stroke(80);
  line(w, 0, w, height);
  line(0, h, width, h);
}

// ---------- Panel 1: linear motion ----------
function drawLinear(x, y, w, h) {
  // deltaTime, a built-in p5 variable representing milliseconds since the last frame.
  // Multiplying by it keeps the speed the same on a fast or slow computer.
  ballX += speed * (deltaTime / 1000);

  // wrap around: when it leaves the right side, start again on the left
  if (ballX > w) {
    ballX = 0;
  }

  noStroke();
  fill(255,10,10);
  circle(x + ballX, y + h / 2, 40);
  label('1. linear  x += speed * dt', x, y);
  keyVariables([
    'deltaTime (p5 built-in) → ' + nf(deltaTime, 0, 1),
    'speed (never changes) → ' + speed,
    'ballX += speed * (deltaTime / 1000) → ' + nf(ballX, 0, 1),
  ], x, y);
}

// ---------- Panel 2: oscillation ----------
function drawOscillation(x, y, w, h) {
  // sin() always returns a number between -1 and 1.
  // frameCount keeps growing, so the input keeps moving and the output wiggles.
  let wave = sin(frameCount * 0.05);

  // map that -1..1 range onto something we can see
  let offset = map(wave, -1, 1, -w / 3, w / 3);
  let size = map(wave, -1, 1, 20, 70);

  noStroke();
  fill(255, 215, 0);
  circle(x + w / 2 + offset, y + h / 2, size);
  label('2. oscillation  sin(frameCount * 0.05)', x, y);
  keyVariables([
    'frameCount (p5 built-in) → ' + frameCount,
    'wave = sin(frameCount * 0.05) → ' + nf(wave, 0, 2),
    'offset = map(wave, -1, 1, -w / 3, w / 3) → ' + nf(offset, 0, 1),
    'size = map(wave, -1, 1, 20, 70) → ' + nf(size, 0, 1),
  ], x, y);
}

// ---------- Panel 3: easing ----------
function drawEasing(x, y, w, h) {
  // keep the target inside this panel
  let targetX = constrain(mouseX, x, x + w);
  let targetY = constrain(mouseY, y, y + h);
  // lerpAmt is a fraction from 0 to 1: how much of the remaining distance to move each frame.
  // (p5's docs call this third argument of lerp() "amt".)
  const lerpAmt = 0.1;
  // lerp(a, b, 0.1) = "go 10% of the way from a to b" -- a straight-line (linear) step.
  // But we feed the result back in every frame, so each step is 10% of what's LEFT.
  // Far away = big steps, close = tiny steps. A linear tool, repeated, makes a smooth ease-out.
  followX = lerp(followX, targetX, lerpAmt);
  followY = lerp(followY, targetY, lerpAmt);

  noFill();
  stroke(120);
  circle(targetX, targetY, 20);

  noStroke();
  fill(60, 179, 113);
  circle(followX, followY, 40);
  label('3. easing  lerp(now, target, lerpAmt)', x, y);
  keyVariables([
    'mouseX, mouseY (p5 built-in) → ' + mouseX + ', ' + mouseY,
    'lerpAmt (const never changes) → ' + lerpAmt,
    'targetX = constrain(mouseX, x, x + w) → ' + nf(targetX, 0, 1),
    'targetY = constrain(mouseY, y, y + h) → ' + nf(targetY, 0, 1),
    'followX = lerp(followX, targetX, lerpAmt) → ' + nf(followX, 0, 1),
    'followY = lerp(followY, targetY, lerpAmt) → ' + nf(followY, 0, 1),
  ], x, y);
}

// ---------- Panel 4: clock time ----------
function drawClock(x, y, w, h) {
  push();
  translate(x + w / 2, y + h / 2);

  // the week 6 clock idea: time -> angle
  // second() jumps once per second (a ticking hand)
  // We subtract HALF_PI so that 0 seconds is at the top of the circle, not the right.
  let tickAngle = map(second(), 0, 60, 0, TWO_PI) - HALF_PI;
  // a smooth sweeping hand: seconds plus the fraction of the current second.
  // Note: millis() counts from when the SKETCH started, not from the real clock,
  // so using it here would leave this hand out of sync with second().
  // JavaScript's Date gives us the real clock's milliseconds instead.
  // More info on the js Date object at: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date
  let now = new Date();
  // smoothSeconds is the current second plus the fraction of the current second
  let smoothSeconds = now.getSeconds() + now.getMilliseconds() / 1000;
  // same as before, we subtract HALF_PI so that 0 seconds is at the top of the circle, not the right.
  let smoothAngle = map(smoothSeconds, 0, 60, 0, TWO_PI) - HALF_PI;

  noFill();
  stroke(80);
  circle(0, 0, 200);

  strokeWeight(6);
  stroke(70, 130, 180);
  line(0, 0, cos(tickAngle) * 90, sin(tickAngle) * 90);

  strokeWeight(2);
  stroke(218, 112, 214);
  line(0, 0, cos(smoothAngle) * 80, sin(smoothAngle) * 80);
  pop();

  label('4. clock  ticking vs smooth', x, y);
  keyVariables([
    'second() (p5 built-in) → ' + second(),
    'now = new Date() (JavaScript built-in)',
    'smoothSeconds = now.getSeconds() + now.getMilliseconds() / 1000 → ' + nf(smoothSeconds, 0, 2),
    'tickAngle = map(second(), 0, 60, 0, TWO_PI) - HALF_PI → ' + nf(tickAngle, 0, 2),
    'smoothAngle = map(smoothSeconds, 0, 60, 0, TWO_PI) - HALF_PI → ' + nf(smoothAngle, 0, 2),
  ], x, y);
}

function label(txt, x, y) {
  noStroke();
  fill(200);
  textSize(13);
  text(txt, x + 10, y + 10);
}

// prints "Key variables:" and one line per variable, under the panel's label.
// Each line reads "name = how it's calculated → current value".
// They're listed in order: each variable is calculated from the ones above it.
function keyVariables(lines, x, y) {
  noStroke();
  fill(150);
  textSize(12);
  text('Key variables (each one is calculated from the ones above it):', x + 10, y + 32);
  for (let i = 0; i < lines.length; i++) {
    text(lines[i], x + 20, y + 50 + i * 16);
  }
}

function windowResized(event){
  resizeCanvas(windowWidth, windowHeight);
}

// to try:
// 1. add frameRate(15) in setup(). Which panels slow down, and which don't? Why?
// 2. change 0.05 in panel 2 to 0.2, then to 0.01. What does that number control?
// 3. change lerpAmt in panel 3 from 0.1 to 0.02 and 0.5. What does that number control?
// 4. use sin() on a color instead of a position
