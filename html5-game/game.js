const canvas = document.querySelector("#game-canvas");
const context = canvas.getContext("2d");
const scoreDisplay = document.querySelector("#score");
const livesDisplay = document.querySelector("#lives");
const overlay = document.querySelector("#game-overlay");
const overlayTitle = document.querySelector("#overlay-title");
const overlayMessage = document.querySelector("#overlay-message");
const startButton = document.querySelector("#start-button");

const width = canvas.width;
const height = canvas.height;
const keys = new Set();
const stars = [];
const basket = { x: width / 2, y: height - 42, width: 92, height: 22, speed: 390 };

let score = 0;
let lives = 3;
let running = false;
let lastFrame = 0;
let spawnTimer = 0;
let animationFrame = 0;

function resizeCanvas() {
  const scale = window.devicePixelRatio || 1;
  canvas.width = width * scale;
  canvas.height = height * scale;
  context.setTransform(scale, 0, 0, scale, 0, 0);
  draw();
}

function drawBackground() {
  const gradient = context.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "#172341");
  gradient.addColorStop(1, "#10182d");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  context.fillStyle = "rgba(214, 225, 255, 0.6)";
  for (let index = 0; index < 48; index += 1) {
    const x = (index * 137 + 37) % width;
    const y = (index * 83 + 19) % (height - 60);
    context.globalAlpha = 0.25 + ((index * 17) % 60) / 100;
    context.beginPath();
    context.arc(x, y, index % 8 === 0 ? 2 : 1, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
}

function drawStar(star) {
  context.save();
  context.translate(star.x, star.y);
  context.rotate(star.rotation);
  context.fillStyle = "#ffd76a";
  context.shadowColor = "rgba(255, 215, 106, 0.65)";
  context.shadowBlur = 14;
  context.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const radius = point % 2 === 0 ? star.radius : star.radius * 0.46;
    const angle = (Math.PI / 5) * point - Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (point === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
  context.closePath();
  context.fill();
  context.restore();
}

function drawBasket() {
  const left = basket.x - basket.width / 2;
  const top = basket.y - basket.height / 2;
  context.fillStyle = "#9be36b";
  context.beginPath();
  context.roundRect(left, top, basket.width, basket.height, [4, 4, 12, 12]);
  context.fill();
  context.fillStyle = "#d0ffad";
  context.fillRect(left + 8, top + 3, basket.width - 16, 4);
}

function draw() {
  drawBackground();
  stars.forEach(drawStar);
  drawBasket();
}

function updateDisplays() {
  scoreDisplay.textContent = String(score);
  livesDisplay.textContent = String(lives);
}

function spawnStar() {
  const radius = 11 + Math.random() * 5;
  stars.push({
    x: radius + Math.random() * (width - radius * 2),
    y: -radius,
    radius,
    speed: 145 + Math.random() * 95 + score * 2,
    rotation: 0
  });
}

function finishGame() {
  running = false;
  overlayTitle.textContent = "Game over";
  overlayMessage.textContent = `You caught ${score} ${score === 1 ? "star" : "stars"}. Want another round?`;
  startButton.textContent = "Play again";
  overlay.hidden = false;
}

function update(delta) {
  if (keys.has("ArrowLeft") || keys.has("a")) {
    basket.x -= basket.speed * delta;
  }
  if (keys.has("ArrowRight") || keys.has("d")) {
    basket.x += basket.speed * delta;
  }
  basket.x = Math.max(basket.width / 2, Math.min(width - basket.width / 2, basket.x));

  spawnTimer += delta;
  if (spawnTimer >= 0.78) {
    spawnStar();
    spawnTimer = 0;
  }

  for (let index = stars.length - 1; index >= 0; index -= 1) {
    const star = stars[index];
    star.y += star.speed * delta;
    star.rotation += delta * 1.8;

    const caught = star.y + star.radius >= basket.y - basket.height / 2
      && star.y - star.radius <= basket.y + basket.height / 2
      && star.x >= basket.x - basket.width / 2
      && star.x <= basket.x + basket.width / 2;

    if (caught) {
      stars.splice(index, 1);
      score += 1;
      updateDisplays();
    } else if (star.y - star.radius > height) {
      stars.splice(index, 1);
      lives -= 1;
      updateDisplays();
      if (lives === 0) {
        finishGame();
        return;
      }
    }
  }
}

function gameLoop(timestamp) {
  if (!running) return;

  const delta = Math.min((timestamp - lastFrame) / 1000, 0.05);
  lastFrame = timestamp;
  update(delta);
  draw();

  if (running) animationFrame = window.requestAnimationFrame(gameLoop);
}

function startGame() {
  window.cancelAnimationFrame(animationFrame);
  score = 0;
  lives = 3;
  stars.length = 0;
  spawnTimer = 0;
  basket.x = width / 2;
  updateDisplays();
  overlay.hidden = true;
  running = true;
  lastFrame = performance.now();
  animationFrame = window.requestAnimationFrame(gameLoop);
}

function moveBasketFromPointer(event) {
  if (!running) return;
  const bounds = canvas.getBoundingClientRect();
  const canvasX = ((event.clientX - bounds.left) / bounds.width) * width;
  basket.x = Math.max(basket.width / 2, Math.min(width - basket.width / 2, canvasX));
  draw();
}

startButton.addEventListener("click", startGame);
canvas.addEventListener("pointerdown", (event) => {
  canvas.setPointerCapture(event.pointerId);
  moveBasketFromPointer(event);
});
canvas.addEventListener("pointermove", moveBasketFromPointer);

window.addEventListener("keydown", (event) => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (["ArrowLeft", "ArrowRight", "a", "d"].includes(key)) {
    event.preventDefault();
    keys.add(key);
  }
});
window.addEventListener("keyup", (event) => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  keys.delete(key);
});
window.addEventListener("blur", () => keys.clear());
window.addEventListener("resize", resizeCanvas);

resizeCanvas();
