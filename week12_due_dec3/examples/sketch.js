// Food Doodle Classifier (p5.js 2 + ml5.js 1)
// 1. Draw a picture of food with the mouse on the white canvas
//    (or drag & drop an image file onto it)
// 2. Click "Classify" when you're done, and the Teachable Machine model
//    guesses: is it "Apple Pie" or "Ravioli"?
// 3. Click "Clear" to start over

// Teachable Machine model (Image Project -> Export -> Upload -> copy the link)
let imageModelURL = 'https://teachablemachine.withgoogle.com/models/UcIOxdaWG/';
let classifier;

let canvas;
let resultText; // a <p> under the canvas where we show messages and results
let brushSize = 12;




// In p5 2, `async setup()` + `await` replaces preload().
// draw() won't start until setup() has finished, so the model is ready by then.
async function setup() {
  canvas = createCanvas(400, 400);
  background(255);

  classifier = await ml5.imageClassifier(imageModelURL + 'model.json');


  // buttons: nothing is classified until you click "Classify"
  let classifyButton = createButton('Classify');
  classifyButton.mousePressed(classifyDrawing);
  let clearButton = createButton('Clear');
  clearButton.mousePressed(clearDrawing);

  // We show results in HTML instead of drawing text on the canvas,
  // because the model looks at the whole canvas and would "see" the text too.
  resultText = createP('Draw some food (or drop an image), then click Classify');

  // drag & drop (same pattern as week10 drag_and_drop)
  canvas.drop(gotFile);
}

function draw() {
  // we never call background() here, so every line stays on the canvas
  if (mouseIsPressed) {
    stroke(0);
    strokeWeight(brushSize);
    line(pmouseX, pmouseY, mouseX, mouseY);
  }
}

function clearDrawing() {
  background(255);
  resultText.html('Draw some food (or drop an image), then click Classify');
}

// ---------- drag & drop ----------

async function gotFile(file) {
  if (file.type !== 'image') {
    resultText.html('That is not an image file');
    return;
  }
  let img = await loadImage(URL.createObjectURL(file.file));

  // fit the image inside the canvas (keeping its shape) on white
  let s = min(width / img.width, height / img.height);
  let w = img.width * s;
  let h = img.height * s;
  background(255);
  image(img, (width - w) / 2, (height - h) / 2, w, h);

  resultText.html('Image loaded, click Classify (or draw on it first)');
}

// ---------- classification ----------

function classifyDrawing() {
  resultText.html('Thinking...');
  // canvas.elt is the plain HTML <canvas> element behind our p5 canvas
  classifier.classify(canvas.elt, gotResult);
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
  for (let r of results) {
    output += '<br>' + r.label + ': ' + nf(r.confidence * 100, 0, 1) + '%';
  }
  resultText.html(output);
}