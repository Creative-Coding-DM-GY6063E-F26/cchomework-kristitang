/**
Recap 04: Mapping a curved object with bezier maps (p5.js 2.x + p5.mapper)

In 03 every face of the cube was FLAT, so quads were enough.
Most real things are round: a can, a column, a lampshade, a bucket.
A bezier map is a surface with CURVED edges (you met it in week 7),
so we can trace the outline of a round object.

The gray 3D cylinder is our "real object": a can (or a column).
It takes TWO bezier maps to cover what we can see of it:
  lid  - an ellipse on top (4 anchor points)
  side - straight on the left and right, curved along the bottom
         and where it meets the lid (4 anchor points)
Both show ONE animation (see sharedSketch()), so it flows across the join.

GOOD TO KNOW: a bezier map CUTS the picture to a curved outline.
It does not BEND the picture around the object: the stripes stay straight,
like a flat sticker on the can. (In p5.mapper only quad and triangle maps
warp the picture, and only with straight edges.)

maps/map.json already traces the can, so it's mapped when you open it.
With a real can and a projector: press c, drag the points onto the can, press s.

ANCHORS AND CONTROL POINTS (press c to see them)
  anchor        - the big dot. The outline always passes THROUGH it.
  control point - the small dots on the lines sticking out of each anchor
                  (also called handles). They PULL the curve toward them.
  Every anchor comes with its own 2 control points, so:
    adding an anchor    = adding 1 anchor + its 2 control points
    removing an anchor  = removing 1 anchor + its 2 control points
  A control point can't be removed on its own. For a sharp corner instead
  of a curve, drag its control points right on top of the anchor.

  c   - calibration mode on/off
  drag - (in calibration) move an anchor or a control point
  a   - (in calibration) ADD an anchor at the mouse.
        Point at the outline where you want it. It joins the nearest bezier.
  d   - (in calibration) DELETE the anchor with the yellow ring
        (the anchor nearest the mouse)
  s   - save (downloads map.json, move it into maps/)
  l   - load maps/map.json
  p   - show the WHOLE picture faintly, to see what each bezier cuts out of it
  f   - fullscreen
**/

let pMapper;
let lid, side;
let calibrating = false; // is calibration mode on? (c key)
const reach = 40; // how close (in pixels) the mouse must be for d to delete an anchor

let scrollX = 0; // linear (01, panel 1): slides the stripes around the can
let showPicture = false; // p key: show the whole picture faintly?
let pictureG; // the whole picture, for the faint preview

let myFont;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  // ortho(): a "flat" camera with no perspective, so the 3D can is the same
  // size on screen in any window, and lines up with maps/map.json
  ortho();

  // p5.js 2.0 removed preload(), so the font is loaded here with a callback
  loadFont('assets/Roboto.ttf', (font) => {
    myFont = font;
    textFont(myFont);
  });

  pMapper = createProjectionMapper(this);

  // make every surface BEFORE loading, in the same order as in map.json
  lid = pMapper.createBezierMap(4);
  side = pMapper.createBezierMap(4);

  pMapper.load('maps/map.json');

  pictureG = createGraphics(width, height);
}

function draw() {
  background(0);

  drawCan(); // the "real object", underneath everything

  // the WHOLE picture, faint: everything the projector shows, before the
  // beziers cut it to shape. (in WEBGL, the top-left corner is -width/2, -height/2)
  if (showPicture) {
    drawAnimation(pictureG);
    tint(255, 50);
    image(pictureG, -width / 2, -height / 2);
    noTint();
  }

  // update the animation ONCE per frame (not once per bezier!)
  scrollX = (scrollX + 80 * (deltaTime / 1000)) % 60;

  // the same animation on both: each one shows the part inside its outline
  side.displaySketch((pg) => sharedSketch(pg, side));
  lid.displaySketch((pg) => sharedSketch(pg, lid));

  if (calibrating) {
    showAnchorToDelete();
  }

  drawLabels();
}

// ---------- the "real object" ----------
// A gray wireframe cylinder. In real life this would be a can in the room,
// and the projector would light it up. It's NOT a surface, so it never moves.
function drawCan() {
  push();
  // push it back, behind the projection, so its lines don't poke through.
  // (with ortho() it doesn't get smaller when it moves back)
  translate(0, 0, -200);
  rotateX(radians(-17)); // tip the top toward us, so we can see the lid
  noFill();
  stroke(90);
  strokeWeight(1);
  cylinder(120, 300, 24, 1); // radius, height, 24 sides, 1 ring
  pop();
}

// ---------- what we project ----------
// ONE animation, spread across BOTH beziers.
// Think of the projector showing one big picture over the whole window.
// Each bezier is a window cut into a sheet of black paper: it only lets
// through the part of the picture that's inside its outline.

// draw the whole picture, in normal screen coordinates (0, 0 = top-left)
function drawAnimation(g) {
  g.background(70, 130, 180);
  g.noStroke();

  // linear (01, panel 1): stripes slide sideways, so the can looks like it's turning
  g.fill(255, 255, 255, 60);
  for (let x = -60; x < width; x += 60) {
    g.rect(x + scrollX, 0, 30, height);
  }

  // oscillation (01, panel 2): a ring that grows from the middle of the can.
  // Watch it cross from the side onto the lid without a break.
  let r = map(sin(frameCount * 0.03), -1, 1, 20, 500);
  g.noFill();
  g.stroke(255, 215, 0);
  g.strokeWeight(16);
  g.circle(width / 2, height / 2, r);
}

// pg is a bezier's canvas, but its 0, 0 is NOT the top-left of the screen:
// it's the top-left of the box around that bezier's outline.
// So we slide pg back by that much first. Then every bezier draws the
// picture in the SAME place, and the pieces line up across the join.
function sharedSketch(pg, bez) {
  let box = bez.getBounds(); // the box around the outline (x, y, w, h)
  let boxLeft = width / 2 + bez.x + box.x - bez.bufferSpace; // in screen coordinates
  let boxTop = height / 2 + bez.y + box.y - bez.bufferSpace; // (bufferSpace = a little padding)

  pg.push();
  pg.clear();
  pg.translate(-boxLeft, -boxTop);
  drawAnimation(pg);
  pg.pop();
}

// ---------- adding + removing anchors ----------
// The mouse only DRAGS points. Adding and removing uses one key each,
// so a click never does two things at once.

// Find the anchor nearest the mouse, on either bezier.
// A bezier's points are stored in order: anchor, control, control, anchor, ...
// so every 3rd point (0, 3, 6, ...) is an anchor.
function nearestAnchor() {
  let mx = mouseX - width / 2; // in WEBGL, 0, 0 is the center
  let my = mouseY - height / 2;
  let nearest = null;
  for (let bez of [lid, side]) {
    for (let i = 0; i < bez.points.length; i += 3) {
      let x = bez.points[i].pos.x + bez.x;
      let y = bez.points[i].pos.y + bez.y;
      let d = dist(mx, my, x, y);
      if (nearest === null || d < nearest.d) {
        nearest = { bez: bez, i: i, x: x, y: y, d: d };
      }
    }
  }
  return nearest;
}

// ADD: the opposite of deleteAnchor(). Take the bezier's points, put in 3 new
// ones (control point, anchor, control point) at the mouse, and load them back in.
// (p5.mapper has addSegment() for this, but it doesn't work in a global-mode
// sketch like ours, so we do it ourselves.)
function addAnchor() {
  let mx = mouseX - width / 2; // in WEBGL, 0, 0 is the center
  let my = mouseY - height / 2;

  // find the part of the outline the mouse is nearest to:
  // the pair of neighboring anchors with the smallest total distance to the mouse
  let best = null;
  for (let bez of [lid, side]) {
    let pts = bez.points;
    for (let i = 0; i < pts.length; i += 3) {
      let a = pts[i].pos; // this anchor
      let b = pts[(i + 3) % pts.length].pos; // the next anchor (wraps around to the first)
      let d = dist(mx, my, a.x + bez.x, a.y + bez.y) + dist(mx, my, b.x + bez.x, b.y + bez.y);
      if (best === null || d < best.d) {
        best = { bez: bez, i: i, a: a, b: b, d: d };
      }
    }
  }

  let bez = best.bez;
  let x = mx - bez.x; // the mouse, in the bezier's own coordinates
  let y = my - bez.y;
  // the 2 new control points sit on either side of the new anchor,
  // pointing toward its neighbors, so the curve stays smooth
  let dx = (best.b.x - best.a.x) * 0.15;
  let dy = (best.b.y - best.a.y) * 0.15;

  let json = bez.getJson(); // the same data that gets saved in map.json
  // points go: anchor, control, control, anchor... so the new 3 go in
  // 2 places after the anchor (after its own control point)
  json.points.splice(best.i + 2, 0,
    { x: x - dx, y: y - dy }, // control point
    { x: x, y: y }, // the new anchor
    { x: x + dx, y: y + dy }); // control point
  bez.load(json);
}

// DELETE: take the bezier's points, cut out the anchor and the 2 control
// points after it, and load the points back in.
function deleteAnchor() {
  let n = nearestAnchor();
  if (n.d > reach) return; // the mouse isn't near enough to any anchor
  if (n.bez.numSegments() <= 2) return; // a closed shape needs at least 2 anchors
  let json = n.bez.getJson(); // the same data that gets saved in map.json
  json.points.splice(n.i, 3); // remove 3 points: the anchor + 2 control points
  n.bez.load(json);
}

// a yellow ring around the anchor that d would delete
function showAnchorToDelete() {
  let n = nearestAnchor();
  if (n.d > reach) return;
  push();
  noFill();
  stroke(255, 215, 0);
  strokeWeight(3);
  circle(n.x, n.y, 30);
  pop();
}

// ---------- keys ----------

function keyPressed() {
  switch (key) {
    case 'c':
      pMapper.toggleCalibration();
      calibrating = !calibrating;
      break;
    case 'a':
      if (calibrating) addAnchor();
      break;
    case 'd':
      if (calibrating) deleteAnchor();
      break;
    case 'p':
      showPicture = !showPicture;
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
  ortho(); // resizing resets the camera, so set it again
  pictureG.resizeCanvas(width, height);
}

// ---------- labels (like in 01) ----------
function drawLabels() {
  if (!myFont) return; // font hasn't finished loading yet

  push();
  // in WEBGL, 0, 0 is the CENTER. Move it to the top-left corner, like a 2D sketch.
  translate(-width / 2, -height / 2);
  noStroke();
  textAlign(LEFT, TOP);

  fill(200);
  textSize(13);
  text('4. bezier maps on a curved object (press c)', 10, 10);

  fill(150);
  textSize(12);
  text('Key variables (each one is calculated from the ones above it):', 10, 32);
  let lines = [
    'calibrating (c key) → ' + calibrating,
    'showPicture (p key) → ' + showPicture,
    'nearestAnchor() → ' + nearestLabel(),
    'lid anchors (a / d keys) → ' + lid.numSegments() + '   lid.points.length → ' + lid.points.length,
    'side anchors (a / d keys) → ' + side.numSegments() + '   side.points.length → ' + side.points.length,
    'scrollX = (scrollX + 80 * (deltaTime / 1000)) % 60 → ' + nf(scrollX, 0, 1),
  ];
  for (let i = 0; i < lines.length; i++) {
    text(lines[i], 20, 50 + i * 16);
  }
  pop();
}

// e.g. "side, anchor 2, 14px away"
function nearestLabel() {
  let n = nearestAnchor();
  let name = n.bez === lid ? 'lid' : 'side';
  return name + ', anchor ' + n.i / 3 + ', ' + nf(n.d, 0, 0) + 'px away';
}


