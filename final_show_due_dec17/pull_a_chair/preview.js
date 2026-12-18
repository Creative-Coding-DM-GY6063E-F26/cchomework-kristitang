/*
 * ROOM VIEW: the animation on a 3D model of the room, next to the camera.
 * No projector needed.
 *
 *   0  follow the chairs      1 2 3 4 5  pick a scene      a  play all scenes
 *   d  mouse demo (no chairs needed): move the mouse to move chair B
 *   b  in the demo: bring chair B in, or take it away
 */

const ROOM_PX = 20;     // drawing resolution, pixels per cm
const ROOM_WALL_H = 15; // wall height in cm

let room;               // the 3D picture
let screenView;         // shows the 3D picture on the page
let walls;              // one picture per surface
let roomLabel;
let mouseDemo = false;
let demoB = false;

// keeps the scene keys in sync with the projector window, if it's open
const sceneKeys = new BroadcastChannel("common-ground-keys");
sceneKeys.onmessage = (e) => Story.key(e.data);

function setupRoom() {
  room = createGraphics(520, 360, WEBGL);
  screenView = createGraphics(520, 360);
  screenView.elt.style.display = "block";
  roomLabel = document.createElement("p");
  document.getElementById("room").append(screenView.elt, roomLabel);
  Story.init();
  Story.setThickness(Number(localStorage.getItem("thickness")) || 3.5);

  let { w, d } = floorSize();
  walls = {
    floor: createGraphics(w * ROOM_PX, d * ROOM_PX),
    back: createGraphics(w * ROOM_PX, ROOM_WALL_H * ROOM_PX),
    left: createGraphics(d * ROOM_PX, ROOM_WALL_H * ROOM_PX),
  };
  Object.values(walls).forEach((g) => g.pixelDensity(1));
}

// what the chairs are doing: from the camera, or from the mouse in the demo
function roomState() {
  if (!mouseDemo) return { presence, near: closeness };
  let near = constrain(map(mouseX, 0, width, 0, 1), 0, 1);
  return { presence: [1, demoB ? 1 : 0], near: demoB ? near : 0 };
}

// a flat panel with a picture on it: corners go top-left, top-right, bottom-right, bottom-left
function panel(img, corners) {
  room.texture(img);
  room.beginShape();
  [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, v], i) => room.vertex(...corners[i], u, v));
  room.endShape(CLOSE);
}

function drawRoom() {
  if (!room) setupRoom();
  Story.update(roomState());

  let edge = lerp(255, 14, Story.dark()); // white, or dark when the lights go down
  walls.floor.background(edge);
  walls.left.background(0);
  let b = walls.back;
  b.background(edge);
  let img = Story.back();
  let k = min(b.width / img.width, b.height / img.height);
  b.image(img, (b.width - img.width * k) / 2, b.height - img.height * k, img.width * k, img.height * k);

  let W = walls.floor.width, D = walls.floor.height, H = walls.back.height;
  // look into the corner from the front right, a bit above
  room.background(0);
  room.push();
  room.scale(min(room.width / (W * 1.35), room.height / (H + D * 0.75)));
  room.rotateX(-0.45);
  room.rotateY(-0.4);
  room.translate(-W / 2, H / 2, -D / 2);
  room.noStroke();
  room.textureMode(NORMAL);
  panel(walls.floor, [[0, 0, 0], [W, 0, 0], [W, 0, D], [0, 0, D]]);
  panel(walls.back, [[0, -H, 0], [W, -H, 0], [W, 0, 0], [0, 0, 0]]);
  panel(walls.left, [[0, -H, D], [0, -H, 0], [0, 0, 0], [0, 0, D]]);

  room.pop();
  screenView.image(room, 0, 0, 520, 360);
  roomLabel.innerHTML = (Story.label() + (mouseDemo ? "  [mouse demo]" : "") + "<br>1-5: scenes &nbsp; a: auto play &nbsp; 0: follow chairs &nbsp; d: mouse demo &nbsp; b: chair B");
}

function keyPressed() {
  if (document.activeElement && ["INPUT", "SELECT"].includes(document.activeElement.tagName)) return; // typing
  Story.key(key);
  if ("012345a".includes(key)) sceneKeys.postMessage(key);
  if (key === "0") mouseDemo = false;
  if (key === "d") {
    mouseDemo = !mouseDemo;
    Story.key("0");
  }
  if (key === "b") demoB = !demoB;
}
