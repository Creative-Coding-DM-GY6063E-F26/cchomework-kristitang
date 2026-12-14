//Animation examples
//Linear Time
let speed = 100;
let ballX = 0;
let ballY = 100;
let acceleration = 100; 

function setup() {
  createCanvas(400, 400);
}

function draw() {
  background(220);
  // Update ball position based on speed and deltaTime
  speed += acceleration * deltaTime / 1000; // Increase speed over time
  ballX += speed * deltaTime / 1000;
  //Modulo is a reminder operator that returns the remainder of a division operation.
  //ballX%=width;// Wrap around when it goes off the canvas
  if (ballX > width) {
    ballX=width; // Reverse acceleration when hitting the right edge
    speed=0; // Reset speed to 0 to prevent it from going too fast
    acceleration=-acceleration;
    ballY=ballY+1; // Move the ball down by 1 pixel each time it hits the right edge
  }else if (ballX < 0) {
    ballX=0;
    speed=0; // Reset speed to 0 to prevent it from going too fast
    acceleration=-acceleration;
    ballY=ballY+1; // Move the ball down by 1 pixel each time it hits the left edge
  }

  circle(ballX, ballY, 50);

}
