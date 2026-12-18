//Animation examples
//Easing
let x = 0;
let y = 0;
let offset = 0;
let size = 50;
let targetX;
let targetY;
let followX = 0;
let followY = 0;
let easing = 0.05;
let colorIndex = 0; // Track color state outside draw()
let colors = ['red', 'green', 'blue', 'orange', 'purple', 'yellow'];

function setup() {
  createCanvas(400, 400);
  offset = width / 2;
}

function draw() {
  background(220);
  targetX = constrain(mouseX, x, width);
  targetY = constrain(mouseY, y, height);
  
  followX = lerp(followX, targetX, 0.1);
  followY = lerp(followY, targetY, 0.1);

  fill('blue');
  circle(targetX, targetY, size);

  let mappedX = map(followX, 0, width, 0, colors.length - 1);
  colorIndex = lerp(colorIndex, mappedX, easing);
  
  // Round to a whole number so colors[] returns a valid string
  fill(colors[round(colorIndex)]);
  circle(followX, followY, size / 2);
}