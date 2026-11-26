// change the quotes in this array. Be mindful of the quotation marks!
// this is the only part of the file you need to edit!
const quotes = [
  { text: "is to create something expressive instead of something functional ", source: "Wikipedia" },//https://en.wikipedia.org/wiki/Creative_coding
  { text: "is an act of curiosity", source: "Patrik" },//https://www.patrik-huebner.com/datadesigndictionary/creative-coding/
  { text: "a new interdisciplinary art form that bridges the gap between technologists and artists", source: "Gorilla Sun" }, //https://www.gorillasun.de/blog/creative-coding-the-new-era/
  { text: "writing a poem", source: "Hunter" },//https://guidebook.hdyar.com/creative-coding/creative-coding-fundamentals/what-is-creative-coding/#top
  { text: "digital clay", source: "John" },//https://dl.acm.org/doi/abs/10.5555/553360 & https://www.flong.com/archive/texts/essays/essay_creative_code/index.html
  //Maeda argues that treating a computer like a digital canvas or paintbrush is too limiting. Instead, code is an autonomous artistic environment.
  //Just as a sculptor must understand the properties of marble or clay, a digital artist must understand the nature of code, logic, data input, and processing constraints to truly create
  { text: "making art with code", source: "Art + Code" },//https://processing.github.io/art-plus-code/codeAsCreativeMedium-intro/
  { text: "a School of Thought“ ", source: "Tim" },//https://trcc.timrodenbroeker.de/what-is-creative-coding/
  { text: "a chance for code to be wrong", source: "Sara" } //I personally like this one and found it quite inspiring because it is a reminder that mistakes are part of the process. So I am keeping this one in the array.
];
// no need to edit anything below this line! 
// if you have made an error, you can check your history to see what might have gone wrong

// a variable tht holds the current quote
let quoteIndex = 0;
let current = quotes[0];
let lastSwap = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  frameRate(60);
  buildShell();
  lastSwap = millis();
  addQuoteBox(0);
  quoteIndex = 1;
}

function draw() {
  background(0, 128, 128);
  // each picked line comes out as its own message box
  if (quoteIndex < quotes.length && millis() - lastSwap > 240) {
    addQuoteBox(quoteIndex);
    quoteIndex += 1;
    lastSwap = millis();
  }
}

function buildShell() {
  // the window/taskbar look comes from ui/desktop.css and ui/desktop.js
  const style = document.createElement("style");
  style.textContent = `
    canvas { position: fixed; inset: 0; z-index: 0; }
    .desk {
      position: relative;
      z-index: 1;
      min-height: 100vh;
    }
    .msgbox {
      position: absolute;
      animation: comeOut 0.12s linear;
    }
    @keyframes comeOut {
      from { transform: translate(10px, 14px); }
      to { transform: none; }
    }
    .msgbox .sheet {
      display: flex;
      align-items: flex-start;
      gap: 14px;
      padding: 12px 10px 4px 8px;
    }
    .msgbox .mark { flex: none; width: 32px; height: 32px; }
    .msgbox .copy { flex: 1; min-width: 0; font-size: 12px; line-height: 1.4; }
    .msgbox p { margin: 0 0 6px; }
    .msgbox .who { text-align: right; margin-bottom: 0; }
    .msgbox .actions { text-align: center; padding: 6px 0 8px; }
    a.enter {
      position: fixed;
      z-index: 50;
      left: 50%;
      bottom: calc(var(--taskbar-h) + 16px);
      transform: translateX(-50%);
      min-width: 110px;
    }
  `;
  document.head.appendChild(style);

  const desk = document.createElement("div");
  desk.className = "desk";
  document.body.appendChild(desk);

  const inWeekFolder = location.pathname.indexOf("week2_due_sep17") !== -1;
  const enter = document.createElement("a");
  enter.className = "enter btn default";
  enter.href = inWeekFolder ? "../gallery.html" : "gallery.html";
  enter.textContent = "Enter";
  document.body.appendChild(enter);

  // go to the gallery on its own after 10 seconds (clicking Enter still skips the wait)
  let secondsLeft = 10;
  enter.textContent = "Enter (" + secondsLeft + ")";
  const countdown = setInterval(() => {
    secondsLeft -= 1;
    enter.textContent = "Enter (" + secondsLeft + ")";
    if (secondsLeft <= 0) {
      clearInterval(countdown);
      location.href = enter.href;
    }
  }, 1000);
}

// information icon drawn as a small SVG (blue speech bubble with an "i")
const infoIcon = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">' +
  '<path d="M16 2C8 2 2 7.5 2 14c0 4 2.3 7.5 6 9.7L6 30l7-5c1 .2 2 .3 3 .3 8 0 14-5.5 14-11.3S24 2 16 2z" fill="#fff" stroke="#000" stroke-width="1.2"/>' +
  '<circle cx="16" cy="14" r="9" fill="#1084d0"/><rect x="14.5" y="12" width="3" height="7.5" fill="#fff"/><rect x="14.5" y="7.5" width="3" height="3" fill="#fff"/></svg>'
);

function addQuoteBox(index) {
  const item = quotes[index];
  const box = document.createElement("section");
  box.className = "window msgbox";
  box.style.zIndex = String(2 + index);

  const words = item.text.trim().replace(/[\u201c\u201d"]/g, "");
  box.innerHTML = `
    <div class="title-bar">
      <div class="title-bar-text">Creative Coding</div>
      <div class="title-bar-controls"><button type="button" aria-label="Close"></button></div>
    </div>
    <div class="sheet">
      <img class="mark" alt="" src="${infoIcon}">
      <div class="copy">
        <p>Creative Coding is.....</p>
        <p class="line"></p>
        <p class="who"></p>
      </div>
    </div>
    <div class="actions"><button type="button" class="btn default">OK</button></div>`;
  box.querySelector(".line").textContent = "\u201c" + words + "\u201d";
  box.querySelector(".who").textContent = "-" + item.source;
  box.querySelector(".actions .btn").addEventListener("click", () => {
    box.hidden = true;
  });

  document.querySelector(".desk").appendChild(box);
  if (window.Desktop) {
    window.Desktop.setupWindows();
    window.Desktop.focus(box);
  }
  placeQuoteBoxes();
}

function placeQuoteBoxes() {
  const boxes = document.querySelectorAll(".msgbox");
  const margin = 12;
  const boxWidth = Math.min(380, windowWidth - margin * 2);

  boxes.forEach((box, i) => {
    box.style.width = boxWidth + "px";
    const w = box.offsetWidth;
    const h = box.offsetHeight;
    if (i === 0) {
      box.style.left = Math.max(margin, (windowWidth - w) / 2) + "px";
      box.style.top = Math.max(margin, (windowHeight - h) / 2 - 16) + "px";
      return;
    }
    if (box.dataset.placed === "1") return;
    const maxX = Math.max(margin, windowWidth - w - margin);
    const maxY = Math.max(margin, windowHeight - h - 96);
    box.style.left = (margin + Math.random() * (maxX - margin)) + "px";
    box.style.top = (margin + Math.random() * (maxY - margin)) + "px";
    box.dataset.placed = "1";
  });

  document.querySelector(".desk").style.height = windowHeight + "px";
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  placeQuoteBoxes();
}
