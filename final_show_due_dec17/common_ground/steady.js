/*
 * Steadies the chair positions: a chair only moves on screen after its red
 * shape has HELD STILL for a moment. So while your hand is in the way, the
 * dot and box stay where they were.
 */

// ---------- play with these ----------
const SETTLE = 0.4;    // seconds the shape must hold still before we believe it
const ODD_SETTLE = 1.2; // longer wait if it is suddenly much bigger or smaller (a hand?)
const STILL = 5;       // movement (camera pixels) that still counts as holding still
const GLIDE = 0.15;    // seconds to glide to the new spot
const HOLD = 3;        // seconds to remember a chair that disappears

let tracks = [null, null];

// takes this frame's chairs, gives back calm ones
function steadyChairs(seen) {
  let dt = min(deltaTime / 1000, 0.1);

  tracks = tracks.map((t, i) => {
    let now = seen[i];
    if (!t) {
      // a new chair shows up right away
      return now ? { ...now, goal: now, last: now, stillFor: 0, goneFor: 0 } : null;
    }
    if (!now) {
      t.goneFor += dt;
      t.stillFor = 0;
      return t.goneFor > HOLD ? null : t;
    }
    t.goneFor = 0;

    // is the shape the same as a moment ago?
    let same = dist(now.x, now.y, t.last.x, t.last.y) <= STILL && abs(now.area - t.last.area) <= 0.2 * t.last.area;
    if (same) t.stillFor += dt;
    else {
      t.last = now;
      t.stillFor = 0;
    }

    let odd = now.area < 0.65 * t.goal.area || now.area > 1.5 * t.goal.area;
    if (t.stillFor >= (odd ? ODD_SETTLE : SETTLE)) t.goal = now;

    let k = 1 - exp(-dt / GLIDE);
    t.x = lerp(t.x, t.goal.x, k);
    t.y = lerp(t.y, t.goal.y, k);
    t.box = t.goal.box;
    t.area = t.goal.area;
    return t;
  });

  // A and B are matched against the calm positions next frame
  tracks.forEach((t, i) => { if (t) lastSeen[i] = t; });
  return [...tracks];
}
