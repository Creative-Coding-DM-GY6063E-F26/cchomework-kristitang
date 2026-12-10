/**
Recap 02: Oscillators you can see AND hear (p5.js 2.x + p5.sound 0.4.x)

An oscillator is anything that goes back and forth over and over.
  - sin(frameCount * 0.05) wiggles a circle about once a second (you can SEE it)
  - new p5.Oscillator(262) wiggles a speaker 262 times a second (you can HEAR it)

This sketch uses a slow visual sin() wave (an "LFO", low frequency oscillator)
to wobble a circle AND the pitch of the sound at the same time (vibrato).

  A S D F G H J K - play notes of a C major scale (hold to keep playing)
  1 2 3 4         - wave type: sine, triangle, sawtooth, square
  mouseX          - LFO speed (left = slow, right = fast)
  mouseY          - LFO depth (top = a lot of wobble, bottom = none)
**/

let osc, reverb, fft;

// C major scale, same ratios as week10 simple_melody
let baseFreq = 262; // middle C
let ratios = [1, 9 / 8, 5 / 4, 4 / 3, 3 / 2, 5 / 3, 15 / 8, 2];
let noteKeys = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k'];
let waveTypes = ['sine', 'triangle', 'sawtooth', 'square'];

let currentNote = 0;   // which note in the scale (0 to 7)
let isPlaying = false;
let waveType = 'sine';

function setup() {
  createCanvas(600, 500);

  osc = new p5.Oscillator(baseFreq, waveType);
  osc.amp(0); // start silent

  // send the oscillator through a reverb (same routing as week10 sound_osc_reverb)
  reverb = new p5.Reverb(2);
  reverb.wet(0.3);
  osc.disconnect();
  osc.connect(reverb);

  // FFT lets us look at the sound: here we only use its waveform
  fft = new p5.FFT(1024);
  fft.setInput(reverb);

  colorMode(HSB);
  textAlign(LEFT, TOP);
}

function draw() {
  background(0, 0, 12);

  // ---------- THE LFO ----------
  let lfoSpeed = map(mouseX, 0, width, 0.02, 0.5, true);
  let lfoDepth = map(mouseY, height, 0, 0, 0.05, true); // up to +/- 5% pitch
  let lfo = sin(frameCount * lfoSpeed); // -1 to 1, like every sin()

  // 1) use it on the SOUND: nudge the pitch up and down
  let noteFreq = baseFreq * ratios[currentNote];
  osc.freq(noteFreq * (1 + lfo * lfoDepth), 0.02);

  // 2) use it on the PICTURE: nudge the circle left and right
  let wobble = lfo * lfoDepth * 2000; // scale it up so we can see it
  let hue = map(currentNote, 0, ratios.length, 0, 360); // each note gets a color
  noStroke();
  fill(hue, 70, isPlaying ? 95 : 35);
  circle(width / 2 + wobble, 150, 120);

  // ---------- THE WAVEFORM ----------
  // this is the actual shape of the speaker's movement, right now
  let waveform = fft.waveform();
  noFill();
  stroke(hue, 50, 100);
  strokeWeight(2);
  beginShape();
  for (let i = 0; i < waveform.length; i++) {
    let x = map(i, 0, waveform.length, 0, width);
    let y = map(waveform[i], -1, 1, 450, 270);
    vertex(x, y);
  }
  endShape();

  // ---------- labels ----------
  noStroke();
  fill(0, 0, 85);
  textSize(14);
  text('keys A–K: play   1–4: wave type   mouse: LFO speed / depth', 10, 10);
  text('wave: ' + waveType + '   note: ' + nf(noteFreq, 0, 1) + ' Hz', 10, 30);
  text('LFO speed: ' + nf(lfoSpeed, 0, 2) + '   depth: ' + nf(lfoDepth * 100, 0, 1) + '%', 10, 50);
}

function keyPressed() {
  // Browsers block audio until the user interacts with the page.
  userStartAudio();

  // wave type
  let typeIndex = int(key) - 1;
  if (typeIndex >= 0 && typeIndex < waveTypes.length) {
    waveType = waveTypes[typeIndex];
    osc.setType(waveType);
    return;
  }

  // notes
  let noteIndex = noteKeys.indexOf(key.toLowerCase());
  if (noteIndex !== -1) {
    currentNote = noteIndex;
    if (!osc.started) {
      osc.start();
    }
    osc.amp(0.4, 0.02); // quick fade in, so there's no click
    isPlaying = true;
  }
}

function keyReleased() {
  // only go quiet when NO note key is still being held
  let anyHeld = noteKeys.some((k) => keyIsDown(k));
  if (!anyHeld) {
    osc.amp(0, 0.2); // slower fade out
    isPlaying = false;
  }
}

// to try:
// 1. set lfoDepth to 0. Does the circle still move? Does the sound still wobble?
// 2. use the lfo to change osc.amp() instead of freq() (that's called tremolo)
// 3. use lfo to change the circle's SIZE as well as its position
// 4. switch between wave types and watch the waveform. Which one looks like its name?
