/*
 * Projector window: left wall, back wall and floor.
 * p5.mapper https://github.com/jdeboi/p5.mapper
 *
 * Open it from the camera page ("open projector window"), drag it to the
 * projector, press f. Both windows must stay visible.
 *
 * SCENES   0  follow the chairs (the normal mode)
 *          1 2 3 4 5  pick a scene by hand (3 again = wave, flower, fireworks)
 *          a  play all the scenes by itself
 *
 * SETUP    c  calibration on/off (drag the corners)
 *          t  test pattern on/off
 *          s  save map (downloads map.json -> move it into maps/)
 *          l  load maps/map.json again
 *          f  fullscreen
 */

// ---------- measure your model (cm) ----------
const WALL_H = 15;                  // wall height
const PX = 20;                      // drawing resolution, pixels per cm

let pMapper;
let back, left, floorQuad;
let showTest = false;
let state = { floor: { w: 30, d: 20 }, spots: [null, null], presence: [0, 0], together: 0, near: 0 };
let lastHeard = -10000;
// keeps the scene keys in sync with the camera page
const sceneKeys = new BroadcastChannel("common-ground-keys");
sceneKeys.onmessage = (e) => sceneKey(e.data);

function sceneKey(k) {
  Story.key(k);
}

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
  Story.init();
  let thick = Number(localStorage.getItem("thickness")) || 3.5; // line thickness
  Story.setThickness(thick);

  loadMap();

  new BroadcastChannel("common-ground").onmessage = (e) => {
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

async function loadMap() {
  let found = await fetch("maps/map.json", { cache: "no-store" });
  if (found.ok) pMapper.load("maps/map.json");
}

function draw() {
  background(0);
  Story.update(state);
  // g is one canvas shared by all surfaces, as big as the window:
  // each surface only shows its own width x height of it
  back.displaySketch((g) => surface(g, "back wall", back, () => paintWall(g, "back", back)));
  left.displaySketch((g) => surface(g, "left wall", left, () => paintWall(g, "left", left)));
  floorQuad.displaySketch((g) => surface(g, "floor", floorQuad, () => paintFloor(g, floorQuad.width / state.floor.w, floorQuad.height / state.floor.d)));
}

function surface(g, name, s, paint) {
  g.clear();
  g.push();
  g.background(0);
  if (showTest || pMapper.calibrate) {
    g.stroke(255);
    g.strokeWeight(4);
    g.fill(30, 60, 110);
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
    paint();
  }
  g.pop();
}

// the floor is white, and turns dark when the lights go down in scene 5
function paintFloor(g, pxPerCm, pyPerCm) {
  g.noStroke();
  g.fill(lerp(255, 14, Story.dark()));
  g.rect(0, 0, state.floor.w * pxPerCm, state.floor.d * pyPerCm);
}

// a wall shows one of the pictures from story.js, as big as fits without stretching
function paintWall(g, which, wall) {
  if (which === "left") { // nothing is projected on the left wall
    g.noStroke();
    g.fill(0);
    g.rect(0, 0, wall.width, wall.height);
    return;
  }
  let img = Story.back();
  let edge = lerp(255, 14, Story.dark()); // the same paper / night as the drawing
  g.noStroke();
  g.fill(edge);
  g.rect(0, 0, wall.width, wall.height);
  let k = min(wall.width / img.width, wall.height / img.height);
  g.image(img, (wall.width - img.width * k) / 2, wall.height - img.height * k, img.width * k, img.height * k);
}

function keyPressed() {
  sceneKey(key);
  if ("012345a".includes(key)) sceneKeys.postMessage(key);
  if (key === "c") pMapper.toggleCalibration();
  if (key === "t") showTest = !showTest;
  if (key === "s") pMapper.save("map.json");
  if (key === "l") loadMap();
  if (key === "f") fullscreen(!fullscreen());
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
