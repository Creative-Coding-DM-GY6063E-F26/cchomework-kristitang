function setup() {
  createCanvas(400, 400);
}

function draw() {
  background(220);
  fill('blue');
  stroke('red');

  //What makes a chair?
  //Seat
  quad(100, 200, 300, 200, 300, 250, 100, 250);
  
  //Legs
  quad(100, 250, 120, 250, 120, 350, 100, 350);
  quad(280, 250, 300, 250, 300, 350, 280, 350);
  //Back?
  quad(100, 200, 120, 200, 120, 100, 100, 100);



}

