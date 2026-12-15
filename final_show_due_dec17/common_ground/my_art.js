/*
 * MY DRAWINGS: the only file you need to edit.
 *
 * Every function gets:
 *   g     the surface to draw on. Put "g." in front of every drawing call.
 *   w, h  the size of the surface in cm. (0, 0) is its top-left corner.
 *   room  what the chairs are doing:
 *           room.chairs    list of chairs, each with x and y in cm ON THIS SURFACE
 *           room.near      0..1, how close the chairs are right now
 *           room.together  0..1, builds up while they stay close
 *
 * Sizes are in cm too: g.circle(5, 5, 2) is 2 cm wide,
 * g.strokeWeight(0.1) is a 1 mm line.
 */

function myFloor(g, w, h, room) {
  // starter: one line from chair to chair
  if (room.chairs.length < 2) return;
  let [a, b] = room.chairs;
  g.stroke(255, 185, 110);
  g.strokeWeight(0.1 + room.near * 0.4);
  g.line(a.x, a.y, b.x, b.y);
}

function myRug(g, w, h, room) {
  // starter: a ring in the middle that grows the longer they stay
  g.noFill();
  g.stroke(255, 120, 160);
  g.strokeWeight(0.15);
  g.ellipse(w / 2, h / 2, room.together * w, room.together * h);
}

function myBackWall(g, w, h, room) {
  // starter: a stem above each chair. h is the floor line, 0 is the top.
  g.stroke(80, 160, 255);
  g.strokeWeight(0.2);
  for (let chair of room.chairs) {
    g.line(chair.x, h, chair.x, h - room.together * h);
  }
}

function myLeftWall(g, w, h, room) {
  // starter: a dot that breathes above each chair
  g.noStroke();
  g.fill(60, 240, 170);
  let breath = 1 + sin(millis() / 600) * 0.3;
  for (let chair of room.chairs) {
    g.circle(chair.x, h / 2, breath);
  }
}
