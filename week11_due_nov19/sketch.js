//Vending machine settings
const machines = [
  { name: "COFFEE",   body: "#71594e", drink: "#71594e", buttons: ["Starbucks", "Can", "Pourover"], sfx: "CoffeeGrind.mp3" },
  { name: "TEA",      body: "#6ddc85", drink: "#6ddc85", buttons: ["Matcha", "Milk Tea"],sfx: "TeaStir.mp3" },
  { name: "BEER",     body: "#F2BE1A", drink: "#F2C014", buttons: ["IPA"],sfx: "BeerOpening.mp3" },
  { name: "FOUNTAIN", body: "#E4DFD4", drink: "#D7F0FA", buttons: ["Lemonade", "Soda", "Water", "Juice"],sfx: "VendingFountain.mp3" }
];
//For bottom timeline
const days = ["Nov 13", "Nov 14", "Nov 15", "Nov 16", "Nov 17", "Nov 18", "Nov 19"];

//Data from Mr.Data Converter, and I also added the machine and type fields
const drinks = [
  { date: "Nov 13", time: "11:50", name: "Blank St. Iced Salted Fig Matcha", ml: 473, machine: "TEA", type: "Matcha" },
  { date: "Nov 13", time: "17:05", name: "Mixue Lemonade", ml: 330, machine: "FOUNTAIN", type: "Lemonade" },
  { date: "Nov 13", time: "19:34", name: "Casasui.nyc Match with Oat milk", ml: 355, machine: "TEA", type: "Matcha" },
  { date: "Nov 14", time: "11:04", name: "La Colombe Vanilla Latte", ml: 325, machine: "COFFEE", type: "Can" },
  { date: "Nov 14", time: "13:30", name: "Maison Perrier Lime", ml: 330, machine: "FOUNTAIN", type: "Lemonade" },
  { date: "Nov 14", time: "16:33", name: "Starbucks Hot White Mocha", ml: 473, machine: "COFFEE", type: "Starbucks" },
  { date: "Nov 14", time: "20:25", name: "Diet Coke", ml: 335, machine: "FOUNTAIN", type: "Soda" },
  { date: "Nov 15", time: "11:57", name: "Pourover", ml: 225, machine: "COFFEE", type: "Pourover" },
  { date: "Nov 15", time: "18:30", name: "Brooklyn Brewery East IPA", ml: 355, machine: "BEER", type: "IPA" },
  { date: "Nov 16", time: "08:05", name: "Starbucks Iced Shaken Espresso", ml: 473, machine: "COFFEE", type: "Starbucks" },
  { date: "Nov 16", time: "19:30", name: "Brooklyn Brewery East IPA", ml: 355, machine: "BEER", type: "IPA" },
  { date: "Nov 16", time: "23:16", name: "Water", ml: 200, machine: "FOUNTAIN", type: "Water" },
  { date: "Nov 17", time: "10:34", name: "Water", ml: 100, machine: "FOUNTAIN", type: "Water" },
  { date: "Nov 17", time: "14:42", name: "Milk Tea", ml: 350, machine: "TEA", type: "Milk Tea" },
  { date: "Nov 17", time: "20:02", name: "Apple Cider", ml: 200, machine: "FOUNTAIN", type: "Juice" },
  { date: "Nov 18", time: "11:30", name: "Pourover", ml: 225, machine: "COFFEE", type: "Pourover" },
  { date: "Nov 18", time: "13:50", name: "Blank St. Iced Matcha Latte", ml: 473, machine: "TEA", type: "Matcha" },
  { date: "Nov 18", time: "21:30", name: "Brooklyn Brewery East IPA", ml: 355, machine: "BEER", type: "IPA" },
  { date: "Nov 19", time: "11:57", name: "Starbucks Tiramisu Cold Brew", ml: 473, machine: "COFFEE", type: "Can" }
];

const msPerDay = 2400; //how long the playhead takes to cross one day
const dayStart = 0;
const dayEnd = 24 * 60;

let levels = [];//Current fill level of each machine, from 0 to 1. Updated in draw() based on the current drink.
let hits = [];//Array of objects representing the clickable areas for each drink bar.
let current = 0;
let paused = false;//Autoplay at the beginning, but clicking a bar pauses the sweep and plays only that drink's sfx.
let sweep = 0; // playhead position, measured in days (0 = left edge of Nov 13, 7 = right edge of Nov 19)
let L;//Responsive designLayout object, which is updated in updateLayout() and used to position and size the elements on the canvas.
let soundOn = false;  // browsers only allow sound after the first click

// Background music, plus the sound effect file listed in each machine
let bgm;
const sfxLength = 5; //Calculated by average. Seconds of each sound effect to play, so they don't pile up

function preload() {
  bgm = loadSound("BGM.mp3");
  for (let machine of machines) {
    machine.sound = loadSound(machine.sfx);
    // "restart" = if the sound is already playing, start it over instead of stacking
    machine.sound.playMode("restart");
  }
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont("Helvetica");
  levels = machines.map(() => 0);
}

// Play the sound effect of the drink's machine
function playSound(index) {
  if (!soundOn) return;
  let drink = drinks[index];
  machineOf(drink).sound.play(0, 1, 0.5, 0, sfxLength);  // play(startTime, speed, volume, cueStart, duration)
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function draw() {
  hits = [];
  updateLayout();

  if (!paused) moveSweep();

  let active = drinks[current];
  machines.forEach((machine, i) => {
    let target = machine.name === active.machine ? active.ml / 500 : 0.05;//500 ml is the max, so 500 ml is 1.0. But it will always be at 5% full if the machine is not active.
    levels[i] = lerp(levels[i], target, 0.08);//Smoothly transition the fill level of each machine to the target level
  });

  background(255);
  drawWeek(active);
  drawDisplay(active);
  drawMachines(active);
  drawHint();
}

// Move the line forward, and play any bar it just reached.
function moveSweep() {
  let before = sweep;//Tracking the previous position of the sweep to determine which drinks have been passed since the last frame.
  sweep += deltaTime / msPerDay;//Move the sweep forward based on the time elapsed since the last frame

  //Loop back to the beginning when the sweep reaches the end of the week
  if (sweep >= days.length) {
    sweep = 0;
    before = -1;//Restart, and make sure the first drink is played again
  }

  drinks.forEach((drink, i) => {
    let at = barStart(drink);//Calculate the position of the drink's bar in days (0 = left edge of Nov 13, 7 = right edge of Nov 19)
    if (at > before && at <= sweep && passesFilter(drink)) {
      current = i;
      playSound(i);
    }
  });
}

// Where a bar starts, counted in days (Nov 13 = 0).
function barStart(drink) {
  return dayIndex(drink.date) + 0.5 - barWidth(drink) / L.colW / 2;
}

function barWidth(drink) {
  return map(drink.ml, 0, 500, 12, L.colW * 0.68);//Map the drink's volume to a width between 12 pixels and 68% of the column width
}

function mousePressed() {
  if (!soundOn) {
    userStartAudio();
    soundOn = true;
    bgm.setVolume(0.3); // quiet, so the drinks can be heard on top
    bgm.loop();
  }

  // click a bar: stop and play only that drink
  for (let h of hits) {
    if (mouseX > h.x && mouseX < h.x + h.w && mouseY > h.y && mouseY < h.y + h.h) {
      paused = true;
      current = h.index;
      sweep = barStart(drinks[h.index]);
      playSound(h.index);
      return;
    }
  }
  // click anywhere else: keep playing
  paused = false;
}

// Filter: 1 = coffee only, 2 = tea only, 3 = beer only, 4 = fountain only, space = all
let filter = null; // null means no filter, every drink plays

function keyPressed() {
  // keys 1-4 pick machines[0] to machines[3]
  if (key >= "1" && key <= "4") filter = machines[int(key) - 1].name;
  if (key === " ") {
    filter = null;
    return false; // stops the page from scrolling
  }
}

function passesFilter(drink) {
  return filter === null || drink.machine === filter;
}

function minutesFrom(time) {
  let parts = time.split(":");
  return int(parts[0]) * 60 + int(parts[1]);
}

function dayIndex(date) {
  return days.indexOf(date);
}

function machineOf(drink) {
  return machines.find((machine) => machine.name === drink.machine);
}

function updateLayout() {
  let marginTop = 16;
  let marginX = 16;
  let gap = 12;
  let displayH = 54;
  let labelH = 22;

  // Top portion is the machines. Bottom portion is the week.
  let bottomH = height * 0.36;
  let machineH = height - marginTop - bottomH;
  let machineW = (width - marginX * 2 - gap * 3) / 4;
  let machineBottom = marginTop + machineH;
  let chartH = bottomH - displayH - labelH - 20;

//Below is the layout object, which contains all the measurements for the different parts of the visualization. It is used to position and size the elements on the canvas.
  L = {
    marginTop,
    marginX,
    gap,
    displayH,
    labelH,
    chartH,
    machineH,
    machineW,
    machineY: marginTop,
    displayY: machineBottom + 8,
    labelY: machineBottom + 8 + displayH + 4,
    chartTop: machineBottom + 8 + displayH + 4 + labelH,
    chartBottom: machineBottom + 8 + displayH + 4 + labelH + chartH,
    chartX: marginX + 46,
    chartW: width - marginX * 2 - 46
  };
  L.colW = L.chartW / days.length;
}
//Display detail
function drawDisplay(active) {
  let nameSize = 16;
  textStyle(BOLD);
  textSize(nameSize);
  let maxW = width - L.marginX * 2 - 48;
  while (textWidth(active.name) > maxW && nameSize > 12) {
    nameSize -= 1;
    textSize(nameSize);
  }
  let sub = active.date + "      " + active.time + "      " + active.ml + " ml";
  let y = L.displayY;
  noStroke();
  fill("#000000");
  textAlign(CENTER, CENTER);
  text(active.name, width / 2, y + 18);
  textStyle(NORMAL);
  textSize(13);
  text(sub, width / 2, y + 40);
}

function drawWeek(active) {
  days.forEach((day, i) => {
    let colX = L.chartX + i * L.colW;
    textSize(12);
    textStyle(BOLD);
    if (day === active.date) {
      noStroke();
      fill("#E8E4DE");
      rect(colX + L.colW / 2 - 32, L.labelY - 2, 64, 18, 3);
      fill("#F3F1EE");
      rect(colX + 4, L.chartTop, L.colW - 8, L.chartH, 6);
    }
    fill("#3B2A22");
    textAlign(CENTER, TOP);
    text(day, colX + L.colW / 2, L.labelY);
  });

  textStyle(NORMAL);
  textSize(10);
  // 24-hour times, same format as the drinks data
  ["0:00", "6:00", "12:00", "18:00", "23:59"].forEach((label) => {
    let y = map(minutesFrom(label), dayStart, dayEnd, L.chartTop + 14, L.chartBottom - 12);
    stroke("#E4E0DA");
    strokeWeight(1);
    line(L.chartX, y, L.chartX + L.chartW, y);
    noStroke();
    fill("#5C4034");
    textAlign(RIGHT, CENTER);
    text(label, L.chartX - 6, y);
  });

  drinks.forEach((drink, i) => drawBar(drink, i, i === current));
  drawPlayhead();
}

// Playhead-The line that moves across the week
function drawPlayhead() {
  let x = L.chartX + sweep * L.colW;
  stroke("#1A120C");
  strokeWeight(1);
  line(x, L.chartTop, x, L.chartBottom);
}

function drawHint() {
  let msg = "click to turn on sound";
  if (soundOn) msg = "click a bar to hear it  ·  1 coffee  2 tea  3 beer  4 fountain  ·  space = all";
  if (soundOn && filter) msg = filter + " only  ·  space = all";
  noStroke();
  fill("#9A8F86");
  textStyle(NORMAL);
  textSize(11);
  textAlign(RIGHT, BOTTOM);
  text(msg, width - L.marginX, height - 2);
}

function drawBar(drink, index, isActive) {
  let col = dayIndex(drink.date);
  let xCenter = L.chartX + col * L.colW + L.colW / 2;
  let y = map(minutesFrom(drink.time), dayStart, dayEnd, L.chartTop + 14, L.chartBottom - 12);
  let w = barWidth(drink);
  let h = isActive ? 10 : 7;

  strokeWeight(1);
  // bars hidden by the filter turn light gray
  if (passesFilter(drink)) {
    stroke("#3A2A22");
    fill(machineOf(drink).drink);
  } else {
    stroke("#DDDDDD");
    fill("#F2F2F2");
  }
  rect(xCenter - w / 2, y - h / 2, w, h, 2);
  noStroke();

  if (isActive) {
    noFill();
    stroke("#1A120C");
    strokeWeight(2);
    rect(xCenter - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4, 3);
    noStroke();
  }

  hits.push({
    index: index,
    x: xCenter - L.colW / 2,
    y: y - 11,
    w: L.colW,
    h: 22
  });
}


function drawMachines(active) {
  machines.forEach((machine, i) => drawMachine(machine, i, active));
}

function drawMachine(machine, i, active) {
  let x = L.marginX + i * (L.machineW + L.gap);
  let selected = machine.name === active.machine;

  push();
  translate(x, L.machineY);//Move the origin to the top left corner of the machine

  stroke(selected ? "#1A120C" : 255);
  strokeWeight(selected ? 3 : 1);
  fill(machine.body);
  rect(0, 0, L.machineW, L.machineH, 6);

  noStroke();
  fill(255);
  rect(14, 14, L.machineW - 28, 40, 3);
  fill(0);
  textStyle(BOLD);
  textAlign(CENTER, CENTER);
  textSize(18);
  text(machine.name, L.machineW / 2, 34);

  //Write the buttons and the glass window
  let buttonY = 66; //Starting y position for the buttons
  let buttonH = 22;//Height of each button
  machine.buttons.forEach((button, n) => {
    let by = buttonY + n * (buttonH + 6);//The y position of the button is calculated based on its index and the height
    let on = selected && active.type === button;//If the machine is selected and the active drink type matches the button, it will be highlighted.
    stroke(0);//Black stroke for the button border
    strokeWeight(on ? 3 : 1);//If the button is selected, it will have a thicker stroke.
    fill(255);//white fill
    rect(18, by, L.machineW - 36, buttonH, 3);//L.machineW - 36 is the width of the button. Leave 36 pixels for padding on both sides.
    noStroke();
    fill("#1A120C");
    textSize(11);
    text(button.toUpperCase(), L.machineW / 2, by + buttonH / 2);
  });
  let winY = buttonY + 4 * (buttonH + 6) + 10;
  let winH = L.machineH - winY - 16;
  rect(24, winY, L.machineW - 48, winH, 4);
  let glassW = 54;
  let glassH = min(140, winH - 20);
  let glassX = L.machineW / 2 - glassW / 2;
  let glassY = winY + (winH - glassH) / 2;
  let liquidH = glassH * levels[i];
  //fill with selected drink's color if selected or white if not selected or current
  fill(selected ? machine.drink : "#ffffff");
  rect(glassX + 2, glassY + glassH - liquidH, glassW - 4, liquidH);
  noFill();
  stroke(255);
  strokeWeight(2);
  rect(glassX, glassY, glassW, glassH);

  pop();
}
