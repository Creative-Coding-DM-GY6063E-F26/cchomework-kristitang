/*
 * Works out what the drawings need (where the chairs are on the floor, and
 * how long they have been together) and sends it to the projector window.
 */

const TOGETHER_SECONDS = 25;  // staying close this long = fully grown
const APART_SECONDS = 60;     // how long the trace takes to fade

const channel = new BroadcastChannel("common-ground"); // to the projector window

let together = 0;             // 0..1, builds up slowly while close
let spots = [null, null];     // last place of each chair on the floor, 0..1
let presence = [0, 0];        // fades a chair in and out

// chair position in the camera -> place on the floor, 0..1 each way
function floorSpot(c) {
  let p = toFloor(c.x, c.y);
  let { w, d } = floorSize();
  let u = p ? p.x / w : c.x / W; // without calibration: just the camera picture
  let v = p ? p.y / d : c.y / H;
  return { u: constrain(u, 0, 1), v: constrain(v, 0, 1) };
}

// runs every frame
function updateGrowth() {
  let dt = min(deltaTime / 1000, 0.1);

  if (closeness > 0.6) together = min(1, together + dt / TOGETHER_SECONDS);
  else together = max(0, together - dt / APART_SECONDS);

  chairs.forEach((c, i) => {
    let p = c ? floorSpot(c) : null;
    presence[i] = lerp(presence[i], p || (touching && spots[i]) ? 1 : 0, 1 - exp(-dt / 0.8));
    if (p) spots[i] = p;
  });

  channel.postMessage({ floor: floorSize(), spots, presence, together, near: closeness });
}
