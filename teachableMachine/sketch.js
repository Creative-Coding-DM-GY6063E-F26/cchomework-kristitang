let model;
let mCamera;
let mResults = [];

let modelUrl = "https://teachablemachine.withgoogle.com/models/hrStMX1V2";

function preload() {
  model = ml5.imageClassifier(modelUrl + "/model.json");
  mCamera = createCapture(VIDEO, { flipped: true });
  mCamera.hide();
}

function doneDetecting(results) {
  mResults = results;
  model.classify(mCamera, doneDetecting);
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  model.classify(mCamera, doneDetecting);
  textSize(24);
}

function draw() {
  background(220);
  image(mCamera, 0, 0);

  labels = "";
  for (let oidx = 0; oidx < mResults.length; oidx++) {
    labels += mResults[oidx].label + " ";
  }
  text(labels, 0, height-8);
}
