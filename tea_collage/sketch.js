// Fancy Tea Collage (p5.js 2 + ml5.js 1)
// 1. Click a sticker at the bottom to put it on the canvas
// 2. Drag stickers around; click one to select it, then make it
//    bigger/smaller, rotate it or delete it
// 3. Click "Classify" when you're done, and the Teachable Machine model
//    guesses which tea it is: is it a fancy tea?
// 4. Click "Clear" to start over

// Teachable Machine model (Image Project -> Export -> Upload -> copy the link)
let imageModelURL = 'https://teachablemachine.withgoogle.com/models/6ZjR39AGr/';
let classifier;

let stickerFiles = [
  'sticker21.png', 'sticker22.png', 'sticker23.png', 'sticker24.png',
  'sticker25.png', 'sticker26.png', 'sticker27.png', 'sticker28.png',
  'sticker29.png', 'sticker30.png', 'sticker31.png', 'sticker32.png',
  'sticker33.png',
];

// every sticker on the canvas is { img, x, y, size, angle }
// the last one in the list is drawn on top
let placed = [];
let selected = null; 
let dragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

let canvas;
let collage;    // a second, hidden canvas with only the stickers on it
let resultText; // a <p> under the canvas where we show messages and results

// In p5 2, `async setup()` + `await` replaces preload().
// draw() won't start until setup() has finished, so the model is ready by then.
async function setup() {
  canvas = createCanvas(480, 480);
  collage = createGraphics(width, height);

  classifier = await ml5.imageClassifier(imageModelURL + 'model.json');

  // buttons: nothing is classified until you click "Classify"
  let classifyButton = createButton('Classify');
  classifyButton.mousePressed(classifyCollage);
  let biggerButton = createButton('Bigger');
  biggerButton.mousePressed(makeBigger);
  let smallerButton = createButton('Smaller');
  smallerButton.mousePressed(makeSmaller);
  let rotateButton = createButton('Rotate');
  rotateButton.mousePressed(rotateSticker);
  let frontButton = createButton('Bring to front');
  frontButton.mousePressed(bringToFront);
  let deleteButton = createButton('Delete');
  deleteButton.mousePressed(deleteSticker);
  let clearButton = createButton('Clear');
  clearButton.mousePressed(clearCollage);

  // We show results in HTML instead of drawing text on the canvas,
  // because the model looks at the canvas and would "see" the text too.
  resultText = createP('Make your tea, then click Classify');

  // the stickers at the bottom: click one to add it to the canvas
  let tray = createDiv();
  tray.id('tray');
  for (let file of stickerFiles) {
    let img = await loadImage('stickers/' + file);
    let thumb = createImg('stickers/' + file, 'tea sticker');
    thumb.parent(tray);
    thumb.mousePressed(function () {
      addSticker(img);
    });
  }
}

function draw() {
  // draw only the stickers on the hidden collage canvas (no outline, no text)
  // this is the picture the model looks at
  collage.background(255);
  collage.imageMode(CENTER);
  for (let s of placed) {
    collage.push();
    collage.translate(s.x, s.y);
    collage.rotate(s.angle);
    collage.image(s.img, 0, 0, stickerWidth(s), stickerHeight(s));
    collage.pop();
  }

  // show the collage, then draw the dashed outline on top of it
  image(collage, 0, 0);
  if (selected) {
    push();
    translate(selected.x, selected.y);
    rotate(selected.angle);
    noFill();
    stroke('red');
    strokeWeight(2);
    rectMode(CENTER);
    rect(0, 0, stickerWidth(selected), stickerHeight(selected));
    pop();
  }
}

// a sticker's size is its longest side; these give its width and height
function stickerWidth(s) {
  return s.img.width * s.size / max(s.img.width, s.img.height);
}

function stickerHeight(s) {
  return s.img.height * s.size / max(s.img.width, s.img.height);
}

// ---------- adding and editing stickers ----------

function addSticker(img) {
  let s = {
    img: img,
    x: width / 2 + random(-60, 60),
    y: height / 2 + random(-60, 60),
    size: 180,
    angle: random(-0.3, 0.3),
  };
  placed.push(s);
  selected = s;
}

function makeBigger() {
  if (selected) {
    selected.size = min(selected.size * 1.15, 900);
  }
}

function makeSmaller() {
  if (selected) {
    selected.size = max(selected.size / 1.15, 40);
  }
}

function rotateSticker() {
  if (selected) {
    selected.angle += PI / 12;
  }
}

function bringToFront() {
  if (selected) {
    placed.splice(placed.indexOf(selected), 1);
    placed.push(selected);
  }
}

function deleteSticker() {
  if (selected) {
    placed.splice(placed.indexOf(selected), 1);
    selected = null;
  }
}

function clearCollage() {
  placed = [];
  selected = null;
  resultText.html('Make your tea, then click Classify');
}

// ---------- dragging with the mouse ----------

function mousePressed() {
  // ignore clicks outside the canvas (like on the buttons)
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) {
    return;
  }

  // check from the top sticker down, so we grab the one we can see
  selected = null;
  for (let i = placed.length - 1; i >= 0; i--) {
    if (isOver(placed[i], mouseX, mouseY)) {
      selected = placed[i];
      dragging = true;
      dragOffsetX = selected.x - mouseX;
      dragOffsetY = selected.y - mouseY;
      break;
    }
  }
}

function mouseDragged() {
  if (dragging && selected) {
    selected.x = mouseX + dragOffsetX;
    selected.y = mouseY + dragOffsetY;
  }
}

function mouseReleased() {
  dragging = false;
}

// is the point (px, py) inside sticker s? (works for rotated stickers too)
function isOver(s, px, py) {
  let dx = px - s.x;
  let dy = py - s.y;
  // turn the point backwards by the sticker's angle
  let localX = dx * cos(-s.angle) - dy * sin(-s.angle);
  let localY = dx * sin(-s.angle) + dy * cos(-s.angle);
  return abs(localX) < stickerWidth(s) / 2 && abs(localY) < stickerHeight(s) / 2;
}

// ---------- classification ----------

function classifyCollage() {
  if (placed.length === 0) {
    resultText.html('Add some stickers first!');
    return;
  }
  resultText.html('Thinking...');
  // collage.elt is the plain HTML <canvas> behind our hidden collage canvas
  classifier.classify(collage.elt, gotResult);
}

// In ml5 1.x the callback gets (results, error) -- results come first
function gotResult(results, error) {
  if (error) {
    console.error(error);
    resultText.html('Error, see console');
    return;
  }
  // results is an array of { label, confidence }, highest confidence first
  let output = '<b>' + results[0].label + '</b>';
  // a message for each kind of tea
  if (results[0].label === 'buddha') {
    output += "<br>That's a zen!";
  } else if (results[0].label === 'yogi') {
    output += '<br>Fancy enough';
  } else if (results[0].label === 'samahan') {
    output += "<br>Not fancy at all, it's a cold remedy";
  }
  for (let r of results) {
    output += '<br>' + r.label + ': ' + nf(r.confidence * 100, 0, 1) + '%';
  }
  resultText.html(output);
}
