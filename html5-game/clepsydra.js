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
let meterRunning = false;
let spilled = false;
let beatAccumulator = 0;
let lastFrame = 0;
let dripFlash = 0;
let siphonFlash = 0;
let animationFrame = 0;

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
  beatReadout.textContent = beatsPlayed === 0
    ? "Ready"
    : `${((beatsPlayed - 1) % meter) + 1} / ${meter}`;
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

function drawMechanism() {
  const context = mechanismContext;
  const meter = getMeter();
  const beatInMeasure = beatsPlayed === 0 ? -1 : (beatsPlayed - 1) % meter;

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

  context.strokeStyle = siphonFlash > 0 ? "#65b9ae" : "#71827a";
  context.lineWidth = 9;
  context.beginPath();
  context.moveTo(260, 268);
  context.lineTo(260, 165);
  context.quadraticCurveTo(260, 151, 276, 151);
  context.lineTo(545, 151);
  context.quadraticCurveTo(570, 151, 570, 176);
  context.lineTo(570, 267);
  context.stroke();
  context.strokeStyle = siphonFlash > 0 ? "#d9fff0" : "#dce8df";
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

  if (dripFlash > 0) {
    const dropY = 188 + (1 - dripFlash) * 18;
    context.fillStyle = "#54a9aa";
    context.beginPath();
    context.ellipse(259, dropY, 4, 7, 0, 0, Math.PI * 2);
    context.fill();
  }

  if (siphonFlash > 0) {
    context.fillStyle = "#e7fff0";
    context.beginPath();
    context.arc(570, 197 + (1 - siphonFlash) * 22, 4, 0, Math.PI * 2);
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
  beatsPlayed = 0;
  sourceLevel = Number(supplyStartSetting.value);
  receiverLevel = Number(receiverStartSetting.value);
  spilled = false;
  beatAccumulator = 0;
  dripFlash = 0;
  siphonFlash = 0;
  runMeterButton.textContent = "Run meter";
  settings.forEach((setting) => {
    setting.disabled = false;
  });
  statusMessage.textContent = "Set the vessel starts and run four measures. Match the receiver to 80%.";
  updateSettingLabels();
  drawMechanism();
}

function completeCycle() {
  meterRunning = false;
  settings.forEach((setting) => {
    setting.disabled = false;
  });
  runMeterButton.textContent = "Run again";
  const isBalanced = Math.abs(receiverLevel - receiverTarget) <= 5 && !spilled;
  statusMessage.textContent = isBalanced
    ? `Balanced! The receiver finished at ${Math.round(receiverLevel)}%, right on the clepsydra mark.`
    : `The receiver finished at ${Math.round(receiverLevel)}%. Adjust the meter, drip, or vessel starts and try again.`;
}

function advanceBeat() {
  beatsPlayed += 1;
  dripFlash = 1;
  const dripAmount = Number(dripSetting.value);
  if (sourceLevel + dripAmount > 100) spilled = true;
  sourceLevel = Math.min(100, sourceLevel + dripAmount);

  if (sourceLevel >= Number(crestSetting.value)) {
    const flowAmount = Number(flowSetting.value);
    if (receiverLevel + flowAmount > 100) spilled = true;
    const transfer = Math.min(flowAmount, sourceLevel, 100 - receiverLevel);
    sourceLevel -= transfer;
    receiverLevel += transfer;
    siphonFlash = 1;
  }

  if (beatsPlayed >= getTotalBeats()) completeCycle();
  updateReadouts();
  drawMechanism();
}

function meterLoop(timestamp) {
  if (!meterRunning) return;
  const delta = Math.min((timestamp - lastFrame) / 1000, 0.1);
  lastFrame = timestamp;
  beatAccumulator += delta;
  dripFlash = Math.max(0, dripFlash - delta * 3);
  siphonFlash = Math.max(0, siphonFlash - delta * 2);

  const beatInterval = 60 / Number(tempoSetting.value);
  while (beatAccumulator >= beatInterval && meterRunning) {
    beatAccumulator -= beatInterval;
    advanceBeat();
  }

  drawMechanism();
  if (meterRunning) animationFrame = window.requestAnimationFrame(meterLoop);
}

function toggleMeter() {
  if (meterRunning) {
    meterRunning = false;
    window.cancelAnimationFrame(animationFrame);
    runMeterButton.textContent = "Resume meter";
    statusMessage.textContent = "Meter paused. Resume or reset the vessels.";
    settings.forEach((setting) => {
      setting.disabled = false;
    });
    return;
  }

  if (beatsPlayed >= getTotalBeats()) resetVessels();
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
  runMeterButton.textContent = "Resume meter";
  statusMessage.textContent = "Meter paused while you return to the workshop.";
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
resetVesselsButton.addEventListener("click", resetVessels);
closeMechanismButton.addEventListener("click", () => {
  window.dispatchEvent(new Event("clepsydra:close-request"));
});
window.addEventListener("clepsydra:opened", drawMechanism);
window.addEventListener("clepsydra:closed", pauseMeter);
window.addEventListener("resize", resizeMechanismCanvas);

updateSettingLabels();
resetVessels();
resizeMechanismCanvas();
})();
