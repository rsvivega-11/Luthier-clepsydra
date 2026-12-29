(() => {
const mechanismOverlay = document.querySelector("#clepsydra-overlay");
const mechanismCanvas = document.querySelector("#clepsydra-canvas");
const mechanismContext = mechanismCanvas.getContext("2d");
const closeMechanismButton = document.querySelector("#clepsydra-close");
const meterSetting = document.querySelector("#meter-setting");
const tempoSetting = document.querySelector("#tempo-setting");
const dripSetting = document.querySelector("#drip-setting");
const supplyStartSetting = document.querySelector("#supply-start-setting");
const receiverStartSetting = document.querySelector("#receiver-start-setting");
const crestSetting = document.querySelector("#crest-setting");
const flowSetting = document.querySelector("#flow-setting");
const runMeterButton = document.querySelector("#meter-run");
const gateStrikeButton = document.querySelector("#gate-strike");
const resetVesselsButton = document.querySelector("#meter-reset");
const measureReadout = document.querySelector("#measure-readout");
const beatReadout = document.querySelector("#beat-readout");
const supplyReadout = document.querySelector("#supply-readout");
const receiverReadout = document.querySelector("#receiver-readout");
const statusMessage = document.querySelector("#clepsydra-status");

const mechanismWidth = 760;
const mechanismHeight = 340;
const beatCountPerMeasure = 4;
const receiverTarget = 80;
const sourceVessel = { x: 204, y: 210, width: 110, height: 112 };
const receiverVessel = { x: 516, y: 210, width: 110, height: 112 };

let sourceLevel = Number(supplyStartSetting.value);
let receiverLevel = Number(receiverStartSetting.value);
let beatsPlayed = 0;
let currentBeatIndex = -1;
let meterRunning = false;
let spilled = false;
let cycleFinished = false;
let gateOpen = false;
let gateFeedback = "";
let gateFeedbackLabel = "";
let beatAccumulator = 0;
let lastFrame = 0;
let lastBeatAt = 0;
let animationFrame = 0;
let gateFeedbackTimeout = 0;
let siphonTransfer = null;
const drips = [];

const settings = [
  meterSetting,
  tempoSetting,
  dripSetting,
  supplyStartSetting,
  receiverStartSetting,
  crestSetting,
  flowSetting
];

function roundedRect(x, y, width, height, radius) {
  mechanismContext.beginPath();
  mechanismContext.roundRect(x, y, width, height, radius);
}

function getMeter() {
  return Number(meterSetting.value);
}

function getTotalBeats() {
  return getMeter() * beatCountPerMeasure;
}

function resizeMechanismCanvas() {
  const scale = window.devicePixelRatio || 1;
  mechanismCanvas.width = mechanismWidth * scale;
  mechanismCanvas.height = mechanismHeight * scale;
  mechanismContext.setTransform(scale, 0, 0, scale, 0, 0);
  drawMechanism();
}

function updateSettingLabels() {
  document.querySelector("#tempo-value").textContent = `${tempoSetting.value} BPM`;
  document.querySelector("#drip-value").textContent = `${dripSetting.value} ml`;
  document.querySelector("#supply-start-value").textContent = `${supplyStartSetting.value}%`;
  document.querySelector("#receiver-start-value").textContent = `${receiverStartSetting.value}%`;
  document.querySelector("#crest-value").textContent = `${crestSetting.value}%`;
  document.querySelector("#flow-value").textContent = `${flowSetting.value} ml/beat`;
}

function updateReadouts() {
  const meter = getMeter();
  const measure = Math.min(Math.floor(beatsPlayed / meter) + 1, beatCountPerMeasure);
  measureReadout.textContent = `${measure} / ${beatCountPerMeasure}`;
  beatReadout.textContent = currentBeatIndex < 0
    ? "Ready"
    : `${currentBeatIndex + 1} / ${meter}`;
  supplyReadout.textContent = `${Math.round(sourceLevel)}%`;
  receiverReadout.textContent = `${Math.round(receiverLevel)}%`;
}

function drawVessel(vessel, level, label, markerLevel, markerLabel) {
  const context = mechanismContext;
  const waterHeight = vessel.height * level / 100;
  const waterTop = vessel.y + vessel.height - waterHeight;

  context.save();
  roundedRect(vessel.x, vessel.y, vessel.width, vessel.height, 12);
  context.clip();

  const glass = context.createLinearGradient(vessel.x, 0, vessel.x + vessel.width, 0);
  glass.addColorStop(0, "rgba(255,255,255,0.12)");
  glass.addColorStop(0.18, "rgba(255,255,255,0.42)");
  glass.addColorStop(0.75, "rgba(255,255,255,0.08)");
  glass.addColorStop(1, "rgba(255,255,255,0.36)");
  context.fillStyle = glass;
  context.fillRect(vessel.x, vessel.y, vessel.width, vessel.height);

  if (waterHeight > 0) {
    const water = context.createLinearGradient(0, waterTop, 0, vessel.y + vessel.height);
    water.addColorStop(0, "#75b5b1");
    water.addColorStop(1, "#478a8c");
    context.fillStyle = water;
    context.fillRect(vessel.x + 3, waterTop, vessel.width - 6, waterHeight);
    context.fillStyle = "rgba(230, 255, 242, 0.35)";
    context.fillRect(vessel.x + 8, waterTop + 3, vessel.width - 16, 2);
  }

  for (let mark = 20; mark <= 100; mark += 20) {
    const markY = vessel.y + vessel.height - vessel.height * mark / 100;
    context.fillStyle = "rgba(81, 76, 59, 0.65)";
    context.fillRect(vessel.x + vessel.width - 16, markY, 10, 1.5);
  }
  context.restore();

  context.lineWidth = 3;
  context.strokeStyle = "#71827a";
  roundedRect(vessel.x, vessel.y, vessel.width, vessel.height, 12);
  context.stroke();
  context.fillStyle = "#745238";
  context.font = "700 12px system-ui, sans-serif";
  context.textAlign = "center";
  context.fillText(label, vessel.x + vessel.width / 2, vessel.y + vessel.height + 18);

  if (markerLevel !== null) {
    const markerY = vessel.y + vessel.height - vessel.height * markerLevel / 100;
    context.setLineDash([5, 4]);
    context.strokeStyle = markerLevel === receiverTarget ? "#bd7b32" : "#547454";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(vessel.x + 5, markerY);
    context.lineTo(vessel.x + vessel.width - 5, markerY);
    context.stroke();
    context.setLineDash([]);
    context.fillStyle = "#65452f";
    context.font = "700 9px system-ui, sans-serif";
    context.textAlign = "left";
    context.fillText(markerLabel, vessel.x + vessel.width + 7, markerY + 3);
  }
}

function drawGate() {
  const context = mechanismContext;
  const gateLevelY = receiverVessel.y + receiverVessel.height * (1 - receiverTarget / 100);
  const gateColor = gateOpen
    ? "#547451"
    : gateFeedback === "incorrect"
      ? "#b34e3d"
      : "#745238";

  context.strokeStyle = gateOpen ? "#65a9a0" : "#7c897d";
  context.lineWidth = 8;
  context.beginPath();
  context.moveTo(receiverVessel.x + receiverVessel.width, gateLevelY);
  context.lineTo(710, gateLevelY);
  context.stroke();

  context.fillStyle = "#705039";
  context.fillRect(670, 210, 8, 92);
  context.fillRect(700, 210, 8, 92);
  context.save();
  context.translate(685, gateLevelY);
  context.rotate(gateOpen ? -Math.PI / 3 : 0);
  context.fillStyle = gateColor;
  roundedRect(-6, -34, 12, 68, 3);
  context.fill();
  context.restore();

  if (gateOpen) {
    context.strokeStyle = "#58aeb0";
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(710, gateLevelY);
    context.lineTo(747, gateLevelY);
    context.stroke();
  }

  const label = gateOpen
    ? "OPEN - ON BEAT"
    : gateFeedback === "incorrect"
      ? gateFeedbackLabel
      : "GATE CLOSED";
  context.fillStyle = gateOpen
    ? "#3f7043"
    : gateFeedback === "incorrect"
      ? "#a63f32"
      : "#765d45";
  roundedRect(642, 179, 105, 22, 8);
  context.fill();
  context.fillStyle = "#fff7e7";
  context.font = "700 9px system-ui, sans-serif";
  context.textAlign = "center";
  context.fillText(label, 694, 193);
  context.textAlign = "start";
}

function drawMechanism() {
  const context = mechanismContext;
  const meter = getMeter();
  const beatInMeasure = currentBeatIndex;

  const background = context.createLinearGradient(0, 0, mechanismWidth, mechanismHeight);
  background.addColorStop(0, "#eee0c4");
  background.addColorStop(1, "#d7bd93");
  context.fillStyle = background;
  context.fillRect(0, 0, mechanismWidth, mechanismHeight);

  context.fillStyle = "#694a31";
  context.font = "700 13px system-ui, sans-serif";
  context.fillText(`FRET METER  ${meter}/4   |   ${tempoSetting.value} BPM`, 22, 25);
  context.fillStyle = "#8b704f";
  context.font = "12px system-ui, sans-serif";
  context.fillText(`BEAT ${Math.min(beatsPlayed, getTotalBeats())} / ${getTotalBeats()}`, 622, 25);

  context.save();
  context.shadowColor = "rgba(75, 43, 26, 0.2)";
  context.shadowBlur = 12;
  context.fillStyle = "#b57f4b";
  context.beginPath();
  context.ellipse(431, 92, 178, 61, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.strokeStyle = "#775034";
  context.lineWidth = 2;
  context.beginPath();
  context.ellipse(431, 92, 165, 51, 0, 0, Math.PI * 2);
  context.stroke();

  context.fillStyle = "#765139";
  roundedRect(70, 69, 405, 39, 8);
  context.fill();
  context.fillStyle = "#b17c4d";
  roundedRect(78, 74, 390, 29, 5);
  context.fill();

  context.strokeStyle = "#f4e3bf";
  context.lineWidth = 1;
  for (let string = 0; string < 6; string += 1) {
    const stringY = 78 + string * 4.2;
    context.beginPath();
    context.moveTo(81, stringY);
    context.lineTo(464, stringY);
    context.stroke();
  }

  const fretStart = 128;
  const fretSpacing = 82;
  for (let beat = 0; beat < meter; beat += 1) {
    const fretX = fretStart + beat * fretSpacing;
    context.strokeStyle = beat === beatInMeasure ? "#fff3c8" : "#75553a";
    context.lineWidth = beat === beatInMeasure ? 4 : 2;
    context.beginPath();
    context.moveTo(fretX, 73);
    context.lineTo(fretX, 104);
    context.stroke();
    context.fillStyle = beat === beatInMeasure ? "#f8e394" : "#765139";
    context.beginPath();
    context.arc(fretX, 88, beat === beatInMeasure ? 8 : 4, 0, Math.PI * 2);
    context.fill();
  }

  context.fillStyle = "#573a2b";
  context.beginPath();
  context.ellipse(431, 92, 17, 13, 0, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#edcf9f";
  context.lineWidth = 2;
  context.beginPath();
  context.ellipse(431, 92, 23, 18, 0, 0, Math.PI * 2);
  context.stroke();

  context.strokeStyle = "#9c6c42";
  context.lineWidth = 7;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(238, 109);
  context.lineTo(238, 166);
  context.quadraticCurveTo(238, 181, 253, 181);
  context.lineTo(259, 181);
  context.lineTo(259, 208);
  context.stroke();

  context.strokeStyle = siphonTransfer ? "#65b9ae" : "#71827a";
  context.lineWidth = 9;
  context.beginPath();
  context.moveTo(260, 268);
  context.lineTo(260, 165);
  context.quadraticCurveTo(260, 151, 276, 151);
  context.lineTo(545, 151);
  context.quadraticCurveTo(570, 151, 570, 176);
  context.lineTo(570, 267);
  context.stroke();
  context.strokeStyle = siphonTransfer ? "#d9fff0" : "#dce8df";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(260, 268);
  context.lineTo(260, 165);
  context.quadraticCurveTo(260, 151, 276, 151);
  context.lineTo(545, 151);
  context.quadraticCurveTo(570, 151, 570, 176);
  context.lineTo(570, 267);
  context.stroke();
  context.lineCap = "butt";

  drawVessel(sourceVessel, sourceLevel, "SUPPLY", Number(crestSetting.value), `CREST ${crestSetting.value}%`);
  drawVessel(receiverVessel, receiverLevel, "RECEIVER", receiverTarget, "TARGET 80%");
  drawGate();

  for (const drip of drips) {
    const progress = Math.min(drip.elapsed / drip.duration, 1);
    const waterTop = sourceVessel.y + sourceVessel.height * (1 - sourceLevel / 100);
    const dropY = 190 + progress * Math.max(18, waterTop - 190);
    context.fillStyle = "#54a9aa";
    context.beginPath();
    context.ellipse(259, dropY, 4, 7, 0, 0, Math.PI * 2);
    context.fill();
  }

  if (siphonTransfer) {
    const routeProgress = siphonTransfer.elapsed / siphonTransfer.duration;
    const routeLength = 543;
    const routeDistance = routeProgress * routeLength;
    let siphonX = 260;
    let siphonY = 268;
    if (routeDistance <= 117) {
      siphonY -= routeDistance;
    } else if (routeDistance <= 427) {
      siphonX += routeDistance - 117;
      siphonY = 151;
    } else {
      siphonX = 570;
      siphonY = 151 + routeDistance - 427;
    }
    context.fillStyle = "#e7fff0";
    context.beginPath();
    context.arc(siphonX, siphonY, 4, 0, Math.PI * 2);
    context.fill();
  }

  context.fillStyle = "#805e3b";
  context.font = "11px system-ui, sans-serif";
  context.textAlign = "center";
  context.fillText("METER DRIP", 208, 201);
  context.fillText("AUTO SIPHON", 415, 139);
  context.textAlign = "start";

  updateReadouts();
}

function resetVessels() {
  meterRunning = false;
  window.cancelAnimationFrame(animationFrame);
  window.clearTimeout(gateFeedbackTimeout);
  beatsPlayed = 0;
  currentBeatIndex = -1;
  sourceLevel = Number(supplyStartSetting.value);
  receiverLevel = Number(receiverStartSetting.value);
  spilled = false;
  cycleFinished = false;
  gateOpen = false;
  gateFeedback = "";
  gateFeedbackLabel = "";
  beatAccumulator = 0;
  lastBeatAt = 0;
  siphonTransfer = null;
  drips.length = 0;
  runMeterButton.textContent = "Run meter";
  runMeterButton.disabled = false;
  gateStrikeButton.disabled = false;
  statusMessage.dataset.state = "";
  settings.forEach((setting) => {
    setting.disabled = false;
  });
  statusMessage.textContent = "Run four measures, match the receiver to 80%, then strike the gate on a beat.";
  updateSettingLabels();
  drawMechanism();
}

function completeCycle() {
  cycleFinished = true;
  gateFeedback = "";
  gateFeedbackLabel = "";
  window.clearTimeout(gateFeedbackTimeout);
  statusMessage.dataset.state = "";
  const isBalanced = Math.abs(receiverLevel - receiverTarget) <= 4 && !spilled;
  statusMessage.textContent = isBalanced
    ? `Target matched at ${Math.round(receiverLevel)}%. Strike the gate on a meter beat.`
    : `Cycle complete at ${Math.round(receiverLevel)}%. Adjust the settings and reset to reach 80%.`;
}

function advanceBeat(timestamp) {
  currentBeatIndex = (currentBeatIndex + 1) % getMeter();
  lastBeatAt = timestamp;
  if (beatsPlayed >= getTotalBeats()) {
    updateReadouts();
    return;
  }

  beatsPlayed += 1;
  const waterDepth = sourceVessel.height * (1 - sourceLevel / 100);
  const duration = Math.max(0.18, Math.min(0.5, 0.12 + waterDepth / 360));
  drips.push({
    amount: Number(dripSetting.value),
    elapsed: 0,
    duration
  });
  if (beatsPlayed >= getTotalBeats()) {
    statusMessage.textContent = "The final drip is falling. Waiting for the siphon to settle.";
  }
  updateReadouts();
  drawMechanism();
}

function showGateFeedback(type, label, message) {
  window.clearTimeout(gateFeedbackTimeout);
  gateFeedback = type;
  gateFeedbackLabel = label;
  statusMessage.dataset.state = type;
  statusMessage.textContent = message;
  drawMechanism();

  if (type === "incorrect") {
    gateFeedbackTimeout = window.setTimeout(() => {
      if (gateFeedback === "incorrect") {
        gateFeedback = "";
        gateFeedbackLabel = "";
        drawMechanism();
      }
    }, 900);
  }
}

function attemptGate() {
  if (gateOpen) {
    statusMessage.textContent = "The gate is already open. Reset the vessels to try again.";
    return;
  }
  if (!meterRunning || lastBeatAt === 0) {
    showGateFeedback("incorrect", "NO METER", "Start the meter before striking the gate.");
    return;
  }

  const levelDifference = receiverLevel - receiverTarget;
  if (Math.abs(levelDifference) > 4) {
    const label = levelDifference < 0 ? "TOO LOW" : "TOO HIGH";
    showGateFeedback("incorrect", label, `Incorrect level: receiver is ${Math.round(receiverLevel)}%; target is 80%.`);
    return;
  }

  const beatInterval = 60000 / Number(tempoSetting.value);
  const beatPhase = (performance.now() - lastBeatAt) % beatInterval;
  const timingError = Math.min(beatPhase, beatInterval - beatPhase);
  const timingWindow = Math.min(170, beatInterval * 0.23);
  if (timingError > timingWindow) {
    const timingLabel = beatPhase < beatInterval / 2 ? "LATE" : "EARLY";
    showGateFeedback("incorrect", timingLabel, `Incorrect timing: ${timingLabel.toLowerCase()} press. Strike on the glowing fret beat.`);
    return;
  }

  window.clearTimeout(gateFeedbackTimeout);
  gateOpen = true;
  gateFeedback = "correct";
  gateFeedbackLabel = "ON BEAT";
  statusMessage.dataset.state = "correct";
  statusMessage.textContent = `Correct timing! Gate open at ${Math.round(receiverLevel)}%.`;
  meterRunning = false;
  window.cancelAnimationFrame(animationFrame);
  runMeterButton.textContent = "Gate open";
  runMeterButton.disabled = true;
  gateStrikeButton.disabled = true;
  drawMechanism();
}

function startSiphonTransfer() {
  const flowAmount = Number(flowSetting.value);
  if (receiverLevel + flowAmount > 100) spilled = true;
  const amount = Math.min(flowAmount, sourceLevel, 100 - receiverLevel);
  if (amount <= 0) return;
  siphonTransfer = {
    amount,
    duration: 0.5,
    elapsed: 0,
    transferred: 0
  };
}

function applyDrip(amount) {
  if (sourceLevel + amount > 100) spilled = true;
  sourceLevel = Math.min(100, sourceLevel + amount);
  if (!siphonTransfer && sourceLevel >= Number(crestSetting.value)) {
    startSiphonTransfer();
  }
}

function updateWaterFlow(delta) {
  for (let index = drips.length - 1; index >= 0; index -= 1) {
    const drip = drips[index];
    drip.elapsed += delta;
    if (drip.elapsed >= drip.duration) {
      applyDrip(drip.amount);
      drips.splice(index, 1);
    }
  }

  if (siphonTransfer) {
    siphonTransfer.elapsed = Math.min(siphonTransfer.elapsed + delta, siphonTransfer.duration);
    const progress = siphonTransfer.elapsed / siphonTransfer.duration;
    const targetTransferred = siphonTransfer.amount * progress;
    const transferStep = targetTransferred - siphonTransfer.transferred;
    const amountMoved = Math.min(transferStep, sourceLevel, 100 - receiverLevel);
    sourceLevel -= amountMoved;
    receiverLevel += amountMoved;
    siphonTransfer.transferred += amountMoved;
    if (progress >= 1) siphonTransfer = null;
  }

  if (!siphonTransfer && sourceLevel >= Number(crestSetting.value)) {
    startSiphonTransfer();
  }
}

function meterLoop(timestamp) {
  if (!meterRunning) return;
  const delta = Math.min((timestamp - lastFrame) / 1000, 0.1);
  lastFrame = timestamp;
  beatAccumulator += delta;

  const beatInterval = 60 / Number(tempoSetting.value);
  while (beatAccumulator >= beatInterval && meterRunning) {
    beatAccumulator -= beatInterval;
    advanceBeat(timestamp - beatAccumulator * 1000);
  }

  updateWaterFlow(delta);
  if (beatsPlayed >= getTotalBeats() && drips.length === 0 && !siphonTransfer && !cycleFinished) {
    completeCycle();
  }

  drawMechanism();
  if (meterRunning) animationFrame = window.requestAnimationFrame(meterLoop);
}

function toggleMeter() {
  if (meterRunning) {
    meterRunning = false;
    window.cancelAnimationFrame(animationFrame);
    lastBeatAt = 0;
    runMeterButton.textContent = "Resume meter";
    statusMessage.textContent = "Meter paused. Resume or reset the vessels.";
    statusMessage.dataset.state = "";
    settings.forEach((setting) => {
      setting.disabled = false;
    });
    return;
  }

  if (gateOpen) return;
  meterRunning = true;
  lastFrame = performance.now();
  runMeterButton.textContent = "Pause meter";
  statusMessage.textContent = "The fret meter is driving the drip and siphon.";
  settings.forEach((setting) => {
    setting.disabled = true;
  });
  animationFrame = window.requestAnimationFrame(meterLoop);
}

function pauseMeter() {
  if (!meterRunning) return;
  meterRunning = false;
  window.cancelAnimationFrame(animationFrame);
  lastBeatAt = 0;
  runMeterButton.textContent = "Resume meter";
  statusMessage.textContent = "Meter paused while you return to the workshop.";
  statusMessage.dataset.state = "";
  settings.forEach((setting) => {
    setting.disabled = false;
  });
}

function updateSettings() {
  updateSettingLabels();
  if (!meterRunning) resetVessels();
}

for (const setting of settings) {
  setting.addEventListener("input", updateSettings);
  setting.addEventListener("change", updateSettings);
}

runMeterButton.addEventListener("click", toggleMeter);
gateStrikeButton.addEventListener("click", attemptGate);
resetVesselsButton.addEventListener("click", resetVessels);
closeMechanismButton.addEventListener("click", () => {
  window.dispatchEvent(new Event("clepsydra:close-request"));
});
window.addEventListener("clepsydra:opened", drawMechanism);
window.addEventListener("clepsydra:closed", pauseMeter);
window.addEventListener("clepsydra:reset", resetVessels);
window.addEventListener("keydown", (event) => {
  if (mechanismOverlay.hidden || event.key !== " ") return;
  const activeElement = event.target;
  if (activeElement instanceof HTMLElement && ["BUTTON", "INPUT", "SELECT"].includes(activeElement.tagName)) return;
  event.preventDefault();
  if (!event.repeat) attemptGate();
});
window.addEventListener("resize", resizeMechanismCanvas);

updateSettingLabels();
resetVessels();
resizeMechanismCanvas();
})();
