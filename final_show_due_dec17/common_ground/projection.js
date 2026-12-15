/*
 * Projector window: left wall, back wall, floor and rug.
 * p5.mapper https://github.com/jdeboi/p5.mapper
 *
 * Open it from the camera page ("open projector window"), drag it to the
 * projector, press f. Both windows must stay visible.
 *
 *   c   calibration on/off (drag the corners; on the rug, the outline points)
 *   t   test pattern on/off
 *   s   save map (downloads map.json -> move it into maps/)
 *   l   load maps/map.json again
 *   f   fullscreen
 *   r   3D room preview (see preview.js)
 */

// ---------- measure your model (cm) ----------
const WALL_H = 15;                  // wall height
const RUG = { w: 19, d: 10, u: 0.5, v: 0.5 }; // size, and centre on the floor (0..1)
const PX = 20;                      // drawing resolution, pixels per cm

let pMapper;
let back, left, floorQuad, rug;
let showTest = false;
let state = { floor: { w: 30, d: 20 }, spots: [null, null], presence: [0, 0], together: 0, near: 0 };
let lastHeard = -10000;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  pMapper = createProjectionMapper(this);

  // use the floor size typed on the camera page
  let w = Number(localStorage.getItem("floor_w")) || 30;
  let d = Number(localStorage.getItem("floor_d")) || 20;
  state.floor = { w, d };

  // start as an unfolded room, filling the window
  let k = min((width * 0.9) / (WALL_H + w), (height * 0.9) / (WALL_H + d)); // screen px per cm
  let x0 = (-(WALL_H + w) * k) / 2 + WALL_H * k; // floor's back-left corner
  let y0 = (-(WALL_H + d) * k) / 2 + WALL_H * k;

  back = makeQuad(w, WALL_H, x0, y0 - WALL_H * k, w * k, WALL_H * k);
  left = makeQuad(d, WALL_H, x0 - WALL_H * k, y0, WALL_H * k, d * k, true);
  floorQuad = makeQuad(w, d, x0, y0, w * k, d * k);
  rug = pMapper.createBezierMap(4); // made last, so it sits on top of the floor
  setEllipse(rug, x0 + RUG.u * w * k, y0 + RUG.v * d * k, (RUG.w * k) / 2, (RUG.d * k) / 2);

  loadMap();

  new BroadcastChannel("common-ground").onmessage = (e) => {
    if (mouseDemo) return; // the demo is in charge
    state = e.data;
    lastHeard = millis();
  };
}

// a surface wCm x hCm, placed at (x, y) on screen with size sw x sh.
// turned = the left wall, whose bottom edge meets the floor on its right side
function makeQuad(wCm, hCm, x, y, sw, sh, turned = false) {
  let res = 10; // mesh points each way
  let quad = pMapper.createQuadMap(round(wCm * PX), round(hCm * PX), res, res);
  // the 4 corners: mesh point number i, and which corner of the picture (u, v)
  let points = [[0, 0, 0], [res - 1, 1, 0], [res * (res - 1), 0, 1], [res * res - 1, 1, 1]].map(([i, u, v]) => ({
    i,
    u,
    v,
    x: x + (turned ? 1 - v : u) * sw,
    y: y + (turned ? u : v) * sh,
  }));
  quad.load({ x: 0, y: 0, points });
  return quad;
}

// four bezier points that make an ellipse
function setEllipse(bez, cx, cy, rx, ry) {
  let c = 0.5523;
  let json = { x: 0, y: 0, closed: true };
  // anchor, its control, next anchor's control ... going round from the top
  json.points = [
    [0, -ry], [rx * c, -ry], [rx, -ry * c],
    [rx, 0], [rx, ry * c], [rx * c, ry],
    [0, ry], [-rx * c, ry], [-rx, ry * c],
    [-rx, 0], [-rx, -ry * c], [-rx * c, -ry],
  ].map(([x, y]) => ({ x: cx + x, y: cy + y }));
  bez.load(json);
}

async function loadMap() {
  let found = await fetch("maps/map.json", { cache: "no-store" });
  if (found.ok) pMapper.load("maps/map.json");
}

function draw() {
  background(0);
  if (mouseDemo) runDemo();
  if (roomView) {
    drawRoom();
    return;
  }
  // g is one canvas shared by all surfaces, as big as the window:
  // each surface only shows its own width x height of it
  back.displaySketch((g) => surface(g, "back wall", back, () => paintWall(g, "back", back)));
  left.displaySketch((g) => surface(g, "left wall", left, () => paintWall(g, "left", left)));
  floorQuad.displaySketch((g) => surface(g, "floor", floorQuad, () => paintFloor(g, floorQuad.width / state.floor.w, floorQuad.height / state.floor.d)));
  rug.displaySketch((g) => surface(g, "rug", rug, () => paintRug(g)));
}

function surface(g, name, s, paint) {
  g.clear();
  g.push();
  g.background(0);
  if (showTest || pMapper.calibrate) {
    g.stroke(255);
    g.strokeWeight(4);
    g.fill(name === "rug" ? color(120, 60, 160) : color(30, 60, 110));
    let { width: w, height: h } = s;
    g.rect(0, 0, w, h);
    g.line(0, 0, w, h);
    g.line(w, 0, 0, h);
    g.noStroke();
    g.fill(255);
    g.textSize(28);
    g.textAlign(CENTER, CENTER);
    g.text(name, w / 2, h * 0.2);
  } else {
    g.blendMode(ADD);
    paint();
  }
  g.pop();
}

// the floor, drawn so that (0, 0) is its back-left corner
function paintFloor(g, pxPerCm, pyPerCm) {
  let { floor: size, spots, presence } = state;
  runMine(g, myFloor, size.w, size.d, pxPerCm, pyPerCm, (p) => ({ x: p.u * size.w, y: p.v * size.d }));

  // white spotlights keep the chairs red for the camera
  g.blendMode(BLEND);
  g.noStroke();
  spots.forEach((p, i) => {
    if (!p) return;
    g.fill(255, 230 * presence[i]);
    g.ellipse(p.u * size.w * pxPerCm, p.v * size.d * pyPerCm, 4.5 * pxPerCm, 3.5 * pyPerCm);
  });
}

// call one of the functions in my_art.js, drawing in cm
function runMine(g, draw, w, h, pxPerCm, pyPerCm, place) {
  let chairsHere = state.spots.filter((p, i) => p && state.presence[i] > 0.5).map(place);
  g.push();
  g.scale(pxPerCm, pyPerCm);
  draw(g, w, h, { chairs: chairsHere, near: state.near, together: state.together });
  g.pop();
}

// my rug drawing, with (0, 0) at the top-left of the rug. pxW, pxH = its size in pixels
function paintMyRug(g, pxW, pxH) {
  let { w, d } = state.floor;
  let place = (p) => ({ x: p.u * w - (RUG.u * w - RUG.w / 2), y: p.v * d - (RUG.v * d - RUG.d / 2) });
  runMine(g, myRug, RUG.w, RUG.d, pxW / RUG.w, pxH / RUG.d, place);
  // spotlights go on top here too
  g.blendMode(BLEND);
  g.noStroke();
  state.spots.forEach((p, i) => {
    if (!p) return;
    let at = place(p);
    g.fill(255, 230 * state.presence[i]);
    g.ellipse((at.x * pxW) / RUG.w, (at.y * pxH) / RUG.d, (4.5 * pxW) / RUG.w, (3.5 * pxH) / RUG.d);
  });
}

// the rug draws on its own surface, on top of the floor
function paintRug(g) {
  let box = rug.getBounds();
  g.translate(rug.bufferSpace, rug.bufferSpace);
  paintMyRug(g, box.w, box.h);
}

// each wall: x runs along the wall, y = WALL_H is where it meets the floor
function paintWall(g, which, wall) {
  let { w, d } = state.floor;
  // back wall: left to right = floor left to right.
  // left wall: left to right = front of the room to the back corner.
  let length = which === "back" ? w : d;
  let place = (p) => ({ x: (which === "back" ? p.u : 1 - p.v) * length, y: WALL_H });
  let draw = which === "back" ? myBackWall : myLeftWall;
  runMine(g, draw, length, WALL_H, wall.width / length, wall.height / WALL_H, place);
}

function keyPressed() {
  if (key === "r") roomView = !roomView;
  if (key === "d") mouseDemo = !mouseDemo;
  if (key === "c") pMapper.toggleCalibration();
  if (key === "t") showTest = !showTest;
  if (key === "s") pMapper.save("map.json");
  if (key === "l") loadMap();
  if (key === "f") fullscreen(!fullscreen());
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
