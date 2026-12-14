//Animation examples
//Oscillating Time
let ballX = 0;
let ballY = 200;
let acceleration = 0.05;
let size;
function setup() {
  createCanvas(400, 400);
}

function draw() {
  background(220);
  acceleration += 0.001; // Gradually increase the oscillation speed
  ballX =sin(frameCount * (acceleration)) * width/2 + width / 2; // Oscillate horizontally
  size =abs(sin(frameCount * (acceleration))) * 50 + 10; // Oscillate size between 10 and 60
  circle(ballX, ballY, size);
}
