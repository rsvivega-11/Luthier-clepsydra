const canvas = document.querySelector("#game-canvas");
const context = canvas.getContext("2d");
const foundDisplay = document.querySelector("#found");
const timeDisplay = document.querySelector("#time");
const overlay = document.querySelector("#game-overlay");
const overlayTitle = document.querySelector("#overlay-title");
const overlayMessage = document.querySelector("#overlay-message");
const startButton = document.querySelector("#start-button");

const width = 900;
const height = 560;
const duration = 45;
const tools = [
  { name: "Hammer", type: "hammer", x: 242, y: 430, angle: -0.3, found: false },
  { name: "Chisel", type: "chisel", x: 346, y: 497, angle: 0.3, found: false },
  { name: "Hand plane", type: "plane", x: 598, y: 489, angle: -0.12, found: false },
  { name: "Brush", type: "brush", x: 744, y: 455, angle: 0.38, found: false },
  { name: "Ruler", type: "ruler", x: 818, y: 510, angle: -0.12, found: false }
];

let running = false;
let timeLeft = duration;
let lastFrame = 0;
let animationFrame = 0;

function roundedRect(x, y, rectWidth, rectHeight, radius) {
  context.beginPath();
  context.roundRect(x, y, rectWidth, rectHeight, radius);
}

function resizeCanvas() {
  const scale = window.devicePixelRatio || 1;
  canvas.width = width * scale;
  canvas.height = height * scale;
  context.setTransform(scale, 0, 0, scale, 0, 0);
  drawWorkshop();
}

function drawWindow() {
  context.save();
  context.shadowColor = "rgba(74, 47, 28, 0.18)";
  context.shadowBlur = 16;
  context.shadowOffsetY = 7;
  roundedRect(48, 48, 230, 190, 10);
  context.fillStyle = "#705039";
  context.fill();
  context.restore();

  const sky = context.createLinearGradient(0, 58, 0, 230);
  sky.addColorStop(0, "#9ac6cb");
  sky.addColorStop(1, "#e5d7a8");
  roundedRect(60, 60, 206, 166, 4);
  context.fillStyle = sky;
  context.fill();

  context.fillStyle = "#6e9873";
  context.beginPath();
  context.moveTo(60, 182);
  context.quadraticCurveTo(100, 145, 137, 178);
  context.quadraticCurveTo(176, 138, 220, 178);
  context.lineTo(266, 192);
  context.lineTo(266, 226);
  context.lineTo(60, 226);
  context.fill();
  context.fillStyle = "#bdc5a2";
  context.fillRect(158, 60, 8, 166);
  context.fillRect(60, 139, 206, 8);
  context.fillStyle = "#ead8b9";
  context.fillRect(40, 232, 247, 12);
  context.fillStyle = "rgba(255, 244, 211, 0.55)";
  context.fillRect(67, 67, 82, 65);
}

function drawWall() {
  const wall = context.createLinearGradient(0, 0, width, height);
  wall.addColorStop(0, "#d5b98d");
  wall.addColorStop(1, "#b99065");
  context.fillStyle = wall;
  context.fillRect(0, 0, width, height);

  context.fillStyle = "rgba(112, 76, 46, 0.12)";
  for (let x = 0; x < width; x += 74) {
    context.fillRect(x, 0, 2, 330);
  }
  for (let y = 44; y < 320; y += 86) {
    context.fillRect(0, y, width, 1);
  }

  drawWindow();

  context.fillStyle = "#745238";
  roundedRect(566, 79, 282, 20, 5);
  context.fill();
  context.fillStyle = "#98704a";
  roundedRect(578, 57, 14, 29, 4);
  context.fill();
  roundedRect(822, 57, 14, 29, 4);
  context.fill();

  drawJar(628, 108, "#94a77b");
  drawJar(681, 108, "#d2a35f");
  drawJar(742, 108, "#82969a");

  context.strokeStyle = "#63452e";
  context.lineWidth = 9;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(598, 156);
  context.lineTo(598, 259);
  context.moveTo(647, 161);
  context.lineTo(647, 253);
  context.moveTo(696, 156);
  context.lineTo(696, 257);
  context.stroke();
  context.strokeStyle = "#d4bd95";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(585, 168);
  context.lineTo(710, 168);
  context.moveTo(585, 225);
  context.lineTo(710, 225);
  context.stroke();

  context.fillStyle = "#876143";
  roundedRect(747, 173, 130, 113, 6);
  context.fill();
  context.strokeStyle = "rgba(232, 202, 158, 0.4)";
  context.lineWidth = 2;
  for (let y = 187; y < 275; y += 14) {
    context.beginPath();
    context.moveTo(758, y);
    context.lineTo(865, y);
    context.stroke();
  }

  drawHangingTool(774, 183, "saw");
  drawHangingTool(812, 183, "file");
  drawHangingTool(850, 183, "clamp");
}

function drawJar(x, y, color) {
  context.fillStyle = "#5f482f";
  roundedRect(x, y, 34, 36, 6);
  context.fill();
  context.fillStyle = color;
  roundedRect(x + 2, y + 7, 30, 27, 5);
  context.fill();
  context.fillStyle = "#dbc5a0";
  context.fillRect(x + 4, y + 2, 26, 6);
  context.fillStyle = "rgba(255,255,255,0.28)";
  context.fillRect(x + 7, y + 11, 3, 16);
}

function drawHangingTool(x, y, type) {
  context.save();
  context.translate(x, y);
  context.strokeStyle = "#e2cfad";
  context.lineWidth = 4;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(0, 17);
  context.stroke();

  context.strokeStyle = type === "saw" ? "#bdc5bb" : "#6b422d";
  context.lineWidth = type === "saw" ? 6 : 8;
  context.beginPath();
  context.moveTo(0, 18);
  context.lineTo(type === "saw" ? -12 : 0, 65);
  context.stroke();
  if (type === "saw") {
    context.fillStyle = "#d5ddd1";
    context.beginPath();
    context.moveTo(-2, 22);
    context.lineTo(14, 30);
    context.lineTo(-8, 63);
    context.closePath();
    context.fill();
  }
  context.restore();
}

function drawBench() {
  const front = context.createLinearGradient(0, 340, 0, height);
  front.addColorStop(0, "#9a633d");
  front.addColorStop(1, "#70452f");
  context.fillStyle = front;
  context.fillRect(0, 351, width, height - 351);

  context.fillStyle = "#593b2a";
  context.fillRect(58, 386, 38, 174);
  context.fillRect(805, 386, 38, 174);
  context.fillStyle = "#b8794b";
  context.fillRect(0, 335, width, 32);
  context.fillStyle = "#d29a60";
  context.fillRect(0, 335, width, 8);
  context.fillStyle = "rgba(75, 43, 26, 0.28)";
  context.fillRect(0, 367, width, 9);

  context.strokeStyle = "rgba(61, 38, 24, 0.18)";
  context.lineWidth = 2;
  for (let y = 389; y < height; y += 34) {
    context.beginPath();
    context.moveTo(0, y);
    context.bezierCurveTo(220, y - 10, 570, y + 9, width, y - 3);
    context.stroke();
  }
  for (let x = 128; x < width; x += 204) {
    context.fillStyle = "rgba(61, 38, 24, 0.16)";
    context.beginPath();
    context.ellipse(x, 357, 4, 2, 0, 0, Math.PI * 2);
    context.fill();
  }

  drawWorkbenchVise();
  drawGuitar();
  drawShavings();
}

function drawWorkbenchVise() {
  context.fillStyle = "#64716a";
  roundedRect(94, 343, 64, 15, 4);
  context.fill();
  context.fillRect(115, 355, 10, 52);
  context.fillStyle = "#49564f";
  roundedRect(106, 401, 29, 9, 3);
  context.fill();
  context.strokeStyle = "#a9aa93";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(104, 416);
  context.lineTo(138, 416);
  context.moveTo(121, 409);
  context.lineTo(121, 424);
  context.stroke();
}

function drawGuitar() {
  context.save();
  context.shadowColor = "rgba(46, 28, 17, 0.28)";
  context.shadowBlur = 12;
  context.shadowOffsetY = 8;

  context.fillStyle = "#6e432d";
  context.beginPath();
  context.moveTo(493, 415);
  context.lineTo(712, 403);
  context.lineTo(722, 431);
  context.lineTo(500, 449);
  context.closePath();
  context.fill();

  context.fillStyle = "#bb8751";
  context.beginPath();
  context.moveTo(506, 418);
  context.lineTo(708, 407);
  context.lineTo(713, 428);
  context.lineTo(510, 443);
  context.closePath();
  context.fill();

  context.fillStyle = "#53392a";
  context.beginPath();
  context.ellipse(459, 438, 83, 61, -0.08, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#d3a469";
  context.beginPath();
  context.ellipse(458, 434, 75, 54, -0.08, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#e0b67c";
  context.beginPath();
  context.ellipse(450, 427, 54, 37, -0.08, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = "rgba(107, 66, 39, 0.48)";
  context.lineWidth = 2;
  context.beginPath();
  context.ellipse(458, 434, 67, 47, -0.08, 0, Math.PI * 2);
  context.stroke();

  context.restore();

  context.fillStyle = "#533728";
  context.beginPath();
  context.ellipse(461, 433, 15, 12, 0, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#f0d19a";
  context.lineWidth = 2;
  context.beginPath();
  context.ellipse(461, 433, 20, 16, 0, 0, Math.PI * 2);
  context.stroke();

  context.fillStyle = "#573729";
  roundedRect(535, 419, 29, 13, 4);
  context.fill();
  context.fillStyle = "#e8d2a6";
  for (let string = 0; string < 6; string += 1) {
    const offset = string * 2.4 - 6;
    context.strokeStyle = string < 3 ? "#e8d5ad" : "#9b8b72";
    context.lineWidth = string === 0 || string === 5 ? 1.4 : 0.8;
    context.beginPath();
    context.moveTo(461, 433 + offset);
    context.lineTo(710, 417 + offset * 0.45);
    context.stroke();
  }

  context.fillStyle = "#bd8d57";
  roundedRect(699, 402, 25, 30, 5);
  context.fill();
  context.fillStyle = "#e9c78f";
  for (let string = 0; string < 6; string += 1) {
    const offset = string * 4 + 3;
    context.beginPath();
    context.arc(704, 404 + offset, 2.2, 0, Math.PI * 2);
    context.fill();
  }
}

function drawShavings() {
  context.strokeStyle = "#e6bd7e";
  context.lineWidth = 3;
  for (const [x, y, rotation] of [[180, 475, -0.4], [780, 386, 0.2], [493, 520, -0.2]]) {
    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    context.beginPath();
    context.moveTo(-13, 0);
    context.quadraticCurveTo(-3, -12, 7, 0);
    context.quadraticCurveTo(1, 10, -13, 0);
    context.stroke();
    context.restore();
  }
}

function drawTool(tool, index) {
  if (tool.found) {
    context.fillStyle = "rgba(231, 244, 210, 0.9)";
    context.beginPath();
    context.arc(tool.x, tool.y, 22, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#66804f";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(tool.x - 8, tool.y);
    context.lineTo(tool.x - 2, tool.y + 6);
    context.lineTo(tool.x + 10, tool.y - 8);
    context.stroke();
    return;
  }

  context.save();
  context.translate(tool.x, tool.y);
  context.rotate(tool.angle);
  context.shadowColor = "rgba(39, 25, 16, 0.3)";
  context.shadowBlur = 6;
  context.shadowOffsetY = 4;
  context.lineCap = "round";
  context.lineJoin = "round";

  if (tool.type === "hammer") {
    context.strokeStyle = "#8b5734";
    context.lineWidth = 13;
    context.beginPath();
    context.moveTo(1, -22);
    context.lineTo(-2, 19);
    context.stroke();
    context.fillStyle = "#59645e";
    roundedRect(-21, -28, 42, 17, 5);
    context.fill();
    context.fillStyle = "#9ca79c";
    context.fillRect(-18, -25, 35, 4);
  } else if (tool.type === "chisel") {
    context.strokeStyle = "#8b5734";
    context.lineWidth = 14;
    context.beginPath();
    context.moveTo(0, -20);
    context.lineTo(0, 8);
    context.stroke();
    context.fillStyle = "#c5c9bb";
    context.beginPath();
    context.moveTo(-8, 6);
    context.lineTo(8, 6);
    context.lineTo(5, 28);
    context.lineTo(-5, 28);
    context.closePath();
    context.fill();
    context.strokeStyle = "#eef0df";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, 8);
    context.lineTo(0, 25);
    context.stroke();
  } else if (tool.type === "plane") {
    context.fillStyle = "#67736c";
    roundedRect(-33, -14, 66, 29, 7);
    context.fill();
    context.fillStyle = "#a1a99a";
    roundedRect(-23, -10, 46, 17, 4);
    context.fill();
    context.fillStyle = "#66482f";
    roundedRect(-12, -24, 26, 16, 6);
    context.fill();
    context.fillStyle = "#4c5c55";
    context.fillRect(-28, 13, 56, 4);
  } else if (tool.type === "brush") {
    context.strokeStyle = "#96613b";
    context.lineWidth = 14;
    context.beginPath();
    context.moveTo(0, 13);
    context.lineTo(0, -14);
    context.stroke();
    context.fillStyle = "#536057";
    roundedRect(-12, -25, 24, 16, 4);
    context.fill();
    context.fillStyle = "#d0b77e";
    context.fillRect(-10, -34, 20, 10);
    context.strokeStyle = "#f1dfb6";
    context.lineWidth = 1;
    for (let bristle = -7; bristle <= 7; bristle += 4) {
      context.beginPath();
      context.moveTo(bristle, -32);
      context.lineTo(bristle, -24);
      context.stroke();
    }
  } else if (tool.type === "ruler") {
    context.fillStyle = "#d8b576";
    roundedRect(-39, -11, 78, 22, 4);
    context.fill();
    context.strokeStyle = "#75533a";
    context.lineWidth = 1.5;
    for (let mark = -29; mark <= 30; mark += 10) {
      context.beginPath();
      context.moveTo(mark, -10);
      context.lineTo(mark, mark % 20 === 1 ? 1 : -3);
      context.stroke();
    }
    context.fillStyle = "#735239";
    context.font = "bold 9px system-ui, sans-serif";
    context.fillText("CM", -5, 8);
  }

  context.restore();

  context.fillStyle = "rgba(58, 39, 25, 0.78)";
  roundedRect(tool.x - 34, tool.y + 34, 68, 17, 7);
  context.fill();
  context.fillStyle = "#fff1d2";
  context.font = "700 9px system-ui, sans-serif";
  context.textAlign = "center";
  context.fillText(tool.name.toUpperCase(), tool.x, tool.y + 46);
  context.textAlign = "start";

  context.fillStyle = "#fff1d2";
  context.beginPath();
  context.arc(tool.x + 31, tool.y - 28, 9, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#805535";
  context.font = "bold 10px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(String(index + 1), tool.x + 31, tool.y - 28);
  context.textBaseline = "alphabetic";
  context.textAlign = "start";
}

function drawWorkshop() {
  drawWall();
  drawBench();
  tools.forEach(drawTool);

  context.fillStyle = "rgba(255, 243, 218, 0.83)";
  roundedRect(24, 292, 174, 27, 13);
  context.fill();
  context.fillStyle = "#745238";
  context.font = "700 12px system-ui, sans-serif";
  context.fillText("LUTHIER'S WORKSHOP", 39, 310);
}

function updateDisplays() {
  const foundCount = tools.filter((tool) => tool.found).length;
  foundDisplay.textContent = `${foundCount} / ${tools.length}`;
  timeDisplay.textContent = `${Math.ceil(timeLeft)}s`;
}

function finishGame(won) {
  running = false;
  overlayTitle.textContent = won ? "Beautiful work!" : "Time's up!";
  overlayMessage.textContent = won
    ? "You found every tool. The guitar is ready for its final setup."
    : "The workshop is still waiting. Give it another go and find all five tools.";
  startButton.textContent = "Play again";
  overlay.hidden = false;
}

function gameLoop(timestamp) {
  if (!running) return;
  const delta = Math.min((timestamp - lastFrame) / 1000, 0.05);
  lastFrame = timestamp;
  timeLeft = Math.max(0, timeLeft - delta);
  updateDisplays();

  if (timeLeft === 0) {
    finishGame(false);
  } else {
    animationFrame = window.requestAnimationFrame(gameLoop);
  }
}

function startGame() {
  window.cancelAnimationFrame(animationFrame);
  tools.forEach((tool) => {
    tool.found = false;
  });
  timeLeft = duration;
  updateDisplays();
  overlay.hidden = true;
  running = true;
  lastFrame = performance.now();
  animationFrame = window.requestAnimationFrame(gameLoop);
  drawWorkshop();
}

function handleCanvasClick(event) {
  if (!running) return;
  const bounds = canvas.getBoundingClientRect();
  const pointerX = ((event.clientX - bounds.left) / bounds.width) * width;
  const pointerY = ((event.clientY - bounds.top) / bounds.height) * height;

  const hitTool = tools.find((tool) => {
    const horizontalDistance = (pointerX - tool.x) / 47;
    const verticalDistance = (pointerY - tool.y) / 42;
    return !tool.found && horizontalDistance ** 2 + verticalDistance ** 2 <= 1;
  });

  if (hitTool) {
    hitTool.found = true;
    updateDisplays();
    drawWorkshop();
    if (tools.every((tool) => tool.found)) finishGame(true);
  }
}

startButton.addEventListener("click", startGame);
canvas.addEventListener("pointerdown", handleCanvasClick);
window.addEventListener("resize", resizeCanvas);

resizeCanvas();
updateDisplays();
