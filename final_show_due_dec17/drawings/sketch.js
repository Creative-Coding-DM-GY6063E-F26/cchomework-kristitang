// ==========================================
// 版本 3：B 的圆滑曲线版（琥珀黄 · 柔和与流动）
// 按 [R] 重新画一条圆滑曲线，[C] 清空重来
// ==========================================

let memoryLayer;
let startX = 880; // 从右侧出发，与左侧的 A 形成相向或靠近的视觉关系
let endX = 80;
let curX = 880;
let prevX = 880;
let prevY;
let baseY;
let flowPhase = 0;

function setup() {
  createCanvas(960, 420);
  pixelDensity(1);

  baseY = height * 0.5;
  prevY = baseY;

  memoryLayer = createGraphics(width, height);
  memoryLayer.background(14, 17, 23);
}

function draw() {
  flowPhase += 0.04;

  if (curX >= endX) {
    let nextX = max(curX - 1.0, endX);

    // 叠加两个低频正弦波，得到圆滑、不尖锐的连续起伏曲线
    let smoothWave =
      sin(flowPhase) * 24 +
      sin(flowPhase * 0.45 + 1.2) * 14;

    let nextY = baseY + smoothWave;

    // 线条粗细随曲线波峰/波谷圆润变化
    let weight = map(cos(flowPhase), -1, 1, 1.3, 2.8);
    let alpha = map(sin(flowPhase * 0.5), -1, 1, 130, 225);

    memoryLayer.stroke(245, 196, 48, alpha);
    memoryLayer.strokeWeight(weight);
    memoryLayer.noFill();

    // 用中点平滑连线，让折角更加圆润
    let midX = (prevX + curX) * 0.5;
    let midY = (prevY + (baseY + sin(flowPhase - 0.04) * 24 + sin((flowPhase - 0.04) * 0.45 + 1.2) * 14)) * 0.5;
    let nextMidX = (curX + nextX) * 0.5;
    let nextMidY = (curX === startX ? nextY : (baseY + smoothWave + prevY) * 0.5);

    memoryLayer.line(midX, midY, nextMidX, nextMidY);

    prevX = curX;
    prevY = baseY + sin(flowPhase - 0.04) * 24 + sin((flowPhase - 0.04) * 0.45 + 1.2) * 14;
    curX = nextX;
  }

  image(memoryLayer, 0, 0);

  // 线头柔和光点
  if (curX >= endX) {
    let headY = baseY + sin(flowPhase) * 24 + sin(flowPhase * 0.45 + 1.2) * 14;
    noStroke();
    fill(245, 196, 48, 45);
    circle(curX, headY, 18);
    fill(255, 225, 110, 225);
    circle(curX, headY, 4.5);
  }
}

function keyPressed() {
  if (key === 'r' || key === 'R') {
    curX = startX;
    prevX = startX;
    flowPhase = 0;
    prevY = baseY;
  } else if (key === 'c' || key === 'C') {
    memoryLayer.background(14, 17, 23);
    curX = startX;
    prevX = startX;
    flowPhase = 0;
    prevY = baseY;
  }
}