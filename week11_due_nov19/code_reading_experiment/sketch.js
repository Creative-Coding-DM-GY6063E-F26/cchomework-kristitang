//@kristitang-dev
//Below are the dataset
const diary = {
  title: "One Week, Logged",
  collected: "Nov 10 - Nov 16",
  units: { //Key + Value pairs for the units of measurement for each metric(e.g., sleep, coffee, steps, screen are keys, and their corresponding units are the values)
    sleep: "hours of sleep",
    coffee: "cups of coffee",
    steps: "steps",
    screen: "hours of screen time"
  },
  goals: {
    sleep: 8,
    steps: 8000
  },
  moods: {
    tired: { hue: 220, note: 0 },
    anxious: { hue: 0, note: 1 },
    calm: { hue: 160, note: 2 },
    focused: { hue: 45, note: 4 },
    joyful: { hue: 300, note: 7 }
  },
  days: [
    { day: "Mon", sleep: 6.5, coffee: 3, steps: 7200, screen: 9.5, mood: "tired", tags: ["class", "studio"] },
    { day: "Tue", sleep: 7.8, coffee: 2, steps: 10450, screen: 6.0, mood: "focused", tags: ["plotter", "gym"] },
    { day: "Wed", sleep: 5.2, coffee: 4, steps: 4300, screen: 11.2, mood: "anxious", tags: ["deadline", "studio", "late night"] },
    { day: "Thu", sleep: 8.4, coffee: 1, steps: 12800, screen: 4.5, mood: "joyful", tags: ["park", "friends"] },
    { day: "Fri", sleep: 7.0, coffee: 2, steps: 8900, screen: 7.3, mood: "calm", tags: ["class", "cooking"] },
    { day: "Sat", sleep: 9.1, coffee: 0, steps: 15200, screen: 3.1, mood: "joyful", tags: ["museum", "walk"] },
    { day: "Sun", sleep: 6.9, coffee: 1, steps: 5600, screen: 8.8, mood: "calm", tags: ["laundry", "reading"] }
  ]
};

//Global variables for the visualization
const baseFreq = 220;
const scale = [1, 9 / 8, 5 / 4, 4 / 3, 3 / 2, 5 / 3, 15 / 8, 2];//Musical scale ratios?

let blooms = [];
let sparks = [];
let metric = "steps";
let sorted = false;
let spotlight = 0;
let osc;
let caption;
let metricMenu;//Create a dropdown menu for selecting the metric to visualize

function setup() {
  createCanvas(600, 600);
  colorMode(HSB, 360, 100, 100, 100);

  createElement("h2", `${diary.title} (${diary.collected})`);//Create titles

  let activeDays = diary.days.filter((d) => d.steps >= diary.goals.steps);
  createP(`${activeDays.length} of ${diary.days.length} days hit ${diary.goals.steps} steps`); //Show active/current day

  metricMenu = createSelect(); //Creates a dropdown menu <select> element. 
  //Also, create functions are dumb functions that create HTML elements and return a reference to the created element, allowing you to manipulate it further if needed.
  Object.keys(diary.units).forEach((key) => metricMenu.option(key));
  metricMenu.selected(metric);
  metricMenu.changed(() => {
    metric = metricMenu.value();
    buildBlooms();
  });

  caption = createP("");//initalize

  osc = new p5.Oscillator("triangle"); //Oscillator is a wave generator that produces sound waves. 
  //The "triangle" argument specifies the waveform type, which is a triangle wave in this case.
  osc.amp(0);

  buildBlooms();

  setInterval(() => {
    spotlight = (spotlight + 1) % blooms.length;
  }, 2500); //change spotlight every 2.5s
}

function draw() {
  background(230, 30, 12);

  drawHub();

  blooms.forEach((bloom, i) => {
    bloom.update();
    bloom.display(i === spotlight);
  });

  drawSparks();

  let shown = blooms[spotlight];
  let hovered = blooms.find((b) => b.contains(mouseX, mouseY));
  if (hovered) {
    shown = hovered;
  }
  caption.html(shown.entry.day + ": " + shown.entry[metric] + " " + diary.units[metric]);
}

function buildBlooms() {// Create DayBloom objects for each diary entry, using the current metric and sorting if necessary.
  //It's constructed by mapping each diary entry to a DayBloom object
  let range = metricRange(metric);
  let entries = diary.days;
  if (sorted) {
    let copy = [];
    entries.forEach((entry) => {
      copy.push(entry);
    });
    copy.sort((a, b) => b[metric] - a[metric]);//Sort the copy of the diary entries in descending order based on the current metric
    entries = copy;
  }
  //Map each diary entry to a DayBloom object, passing in the entry, its index, the total number of entries, and the range of the metric
  blooms = entries.map((entry, i) => new DayBloom(entry, i, entries.length, range));
}

function metricRange(key) {
  let values = diary.days.map((d) => d[key]);
  return { min: min(values), max: max(values) };
}

function average(key) {
  let total = diary.days.reduce((sum, d) => sum + d[key], 0);
  return total / diary.days.length;
}

function drawHub() {
  let avg = average(metric);
  let range = metricRange(metric);
  let hubSize = map(avg, range.min, range.max, 60, 160);

  push();
  translate(width / 2, height / 2);

  blooms.forEach((b) => {
    stroke(b.mood.hue, 40, 80, 40);
    strokeWeight(map(b.entry.sleep, 4, 10, 0.5, 6));
    line(0, 0, b.x - width / 2, b.y - height / 2);
  });

  noFill();
  stroke(0, 0, 100, 30);
  strokeWeight(1);
  circle(0, 0, hubSize);

  let sweep = map(millis() % 7000, 0, 7000, 0, TWO_PI) - HALF_PI; //Map to get Sweep angle for the rotating line
  rotate(sweep);
  stroke(0, 0, 100, 60);
  line(hubSize / 2, 0, 150, 0);
  pop();

  noStroke();
  fill(0, 0, 100);
  textAlign(CENTER, CENTER);
  text(`avg ${metric}\n${nf(avg, 1, 1)}`, width / 2, height / 2);
}

function drawSparks() {//Call each spark as 's' and update its position, velocity, and life. 
  //Draw the spark as a point with a color based on its hue and life. Remove sparks that have no life left.
  sparks.forEach((s) => {
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.05;
    s.life -= 2;
    stroke(s.hue, 50, 100, s.life);
    strokeWeight(3);
    point(s.x, s.y);
  });
  sparks = sparks.filter((s) => s.life > 0);//filter out sparks that have no life left. 
  //If the life of a spark is greater than 0, it will be kept in the sparks array; otherwise, it will be removed.
}

function burst(bloom) {
  let count = (bloom.entry.coffee + 1) * 8;
  for (let i = 0; i < count; i++) {
    sparks.push({
      x: bloom.x,
      y: bloom.y,
      vx: random(-3, 3),
      vy: random(-3, 3),
      life: 100,
      hue: bloom.mood.hue
    });
  }
}

function startSound() {
  userStartAudio();
  if (!osc.started) {
    osc.start();
  }
}

function playDay(bloom) {
  let octave = keyIsDown(SHIFT) ? 2 : 1;
  let freq = baseFreq * scale[bloom.mood.note] * octave;
  let duration = map(bloom.entry.sleep, 4, 10, 150, 600);
  osc.freq(freq);
  osc.amp(0.3, 0.02);
  setTimeout(() => osc.amp(0, 0.2), duration);
}

function playWeek() {
  blooms.forEach((bloom, i) => {//Play each bloom in sequence with a delay based on its index, calling playDay and burst for each bloom
    setTimeout(() => {
      spotlight = i;
      playDay(bloom);
      burst(bloom);
    }, i * 450);
  });
}

function mousePressed() {
  let clicked = blooms.filter((b) => b.contains(mouseX, mouseY));//contains() checks if the mouse is within the bounds of the bloom
  //and filter() returns an array of blooms that contain the mouse position
  //if it returns false, it will be filtered out and not included in the clicked array
  if (clicked.length > 0) {//Calling functions of sound and burst when clicking specific flower
    startSound();
    playDay(clicked[0]);
    burst(clicked[0]);
  }
}

function keyPressed() {
  if (key === "s") {//Sort the blooms by the selected metric when pressing's' and buildBlooms to update the visualization
    sorted = !sorted; //sort from biggest to smallest when pressing 's'
    buildBlooms();//Toggle sorting of blooms when pressing 's'
  } else if (key === "p") {
    startSound();
    playWeek();//Play the week when pressing 'p'
  } else if (key >= "1" && key <= "4") {
    metric = Object.keys(diary.units)[int(key) - 1];//Change the metric when pressing keys 1-4
    metricMenu.selected(metric);//metricMenu is a dropdown menu that allows the user to select a metric to visualize
    buildBlooms();
  }
}

class DayBloom {
  constructor(entry, index, total, range) {
    this.entry = entry;
    this.mood = diary.moods[entry.mood];
    this.angle = map(index, 0, total, 0, TWO_PI) - HALF_PI;
    this.x = width / 2 + cos(this.angle) * 200;//Position the bloom in a circular layout around the center of the canvas
    this.y = height / 2 + sin(this.angle) * 200;//Position the bloom in a circular layout around the center of the canvas
    this.size = map(entry[metric], range.min, range.max, 35, 95);
    this.petals = entry.coffee + 3;
    this.seed = random(1000);
    this.grow = 0;
  }

  update() {//Update the growth of the bloom using linear interpolation to create a smooth transition effect
    this.grow = lerp(this.grow, 1, 0.08);
  }

  display(isSpotlit) {
    let lit = isSpotlit || this.contains(mouseX, mouseY);

    push();
    translate(this.x, this.y);
    rotate(frameCount * 0.002 * this.petals);

    fill(this.mood.hue, 60, lit ? 100 : 65, 85);
    stroke(this.mood.hue, 80, 40);
    strokeWeight(1);
    beginShape();
    for (let a = 0; a < TWO_PI; a += 0.05) {
      let wobble = noise(this.seed + cos(a), this.seed + sin(a), frameCount * 0.01);
      let petal = abs(sin(a * this.petals / 2));
      let r = this.size * this.grow * (0.5 + petal * 0.5) * (0.8 + wobble * 0.4);
      vertex(cos(a) * r, sin(a) * r);//Draw the petals of the flower using polar coordinates and noise for the effect of wobble
    }
    endShape(CLOSE);

    if (this.entry.sleep >= diary.goals.sleep) { //If the sleep goal is met, draw a circlearound the flower
      noFill();
      stroke(0, 0, 100, 60);
      circle(0, 0, this.size * 1.3 * this.grow);
    }
    pop();

    noStroke();
    fill(0, 0, lit ? 0 : 100);
    textAlign(CENTER, CENTER);
    text(this.entry.day, this.x, this.y);
  }

  contains(mx, my) {
    return dist(mx, my, this.x, this.y) < this.size * 0.6;
  }
}
