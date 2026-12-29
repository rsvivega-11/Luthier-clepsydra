(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const LOGICAL_W = 1280;
  const LOGICAL_H = 720;

  // Overlay elements
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlaySubtitle = document.getElementById("overlay-subtitle");
  const overlayStats = document.getElementById("overlay-stats");
  const overlayPrimaryBtn = document.getElementById("overlay-primary-btn");
  const overlaySecondaryBtn = document.getElementById("overlay-secondary-btn");
  const muteBtn = document.getElementById("mute-btn");

  // Input state
  const keys = {};
  let jumpPressed = false;
  let interactPressed = false;

  // Game state
  let currentLevelIndex = 0;
  let level = null;
  let gameState = "start"; // "start" | "playing" | "level_win" | "game_win" | "lose"
  let frictionMode = "high"; // "high" | "zero"
  let elapsedTime = 0;
  let dripSoundCooldown = 0;
  let particles = [];
  let statusBanner = { text: "", timer: 0, color: "#f2cb6b" };

  // Player state
  const player = {
    x: 80,
    y: 580,
    w: 28,
    h: 42,
    vx: 0,
    vy: 0,
    onGround: false,
    coyoteTimer: 0,
    jumpBuffer: 0,
    facing: 1,
    spawnX: 80,
    spawnY: 580
  };

  function cloneLevel(idx) {
    const src = window.GAME_LEVELS[idx];
    return JSON.parse(JSON.stringify(src));
  }

  function showBanner(text, color = "#f2cb6b", duration = 2.2) {
    statusBanner = { text, color, timer: duration };
  }

  function loadLevel(idx) {
    currentLevelIndex = idx;
    level = cloneLevel(idx);
    frictionMode = level.initialFriction || "high";
    player.x = level.spawn.x;
    player.y = level.spawn.y;
    player.spawnX = level.spawn.x;
    player.spawnY = level.spawn.y;
    player.vx = 0;
    player.vy = 0;
    player.onGround = false;
    player.coyoteTimer = 0;
    player.jumpBuffer = 0;
    particles = [];
    elapsedTime = 0;
    evaluateGates(false);
    showBanner(level.name, "#f2cb6b", 2.5);
  }

  function showOverlay(title, subtitle, statsHtml, primaryText, primaryAction, secondaryText = null, secondaryAction = null) {
    overlayTitle.textContent = title;
    overlaySubtitle.textContent = subtitle;
    overlayStats.innerHTML = statsHtml;
    overlayPrimaryBtn.textContent = primaryText;
    overlayPrimaryBtn.onclick = primaryAction;

    if (secondaryText && secondaryAction) {
      overlaySecondaryBtn.textContent = secondaryText;
      overlaySecondaryBtn.onclick = secondaryAction;
      overlaySecondaryBtn.classList.remove("hidden");
    } else {
      overlaySecondaryBtn.classList.add("hidden");
    }
    overlay.classList.remove("hidden");
  }

  function hideOverlay() {
    overlay.classList.add("hidden");
  }

  function startGame() {
    window.soundEngine.ensureContext();
    loadLevel(0);
    gameState = "playing";
    hideOverlay();
  }

  function restartLevel() {
    window.soundEngine.ensureContext();
    loadLevel(currentLevelIndex);
    gameState = "playing";
    hideOverlay();
  }

  function triggerLose(reason) {
    if (gameState !== "playing") return;
    gameState = "lose";
    window.soundEngine.playStringHazard();
    showOverlay(
      "Dissonant Snap!",
      reason || "You touched an active dissonant string.",
      `Level: <b>${level.name}</b><br/>Time: <b>${elapsedTime.toFixed(1)}s</b>`,
      "Restart Level (R)",
      restartLevel
    );
  }

  function triggerWin() {
    if (gameState !== "playing") return;
    window.soundEngine.playWin();
    const isLast = currentLevelIndex >= window.GAME_LEVELS.length - 1;
    if (isLast) {
      gameState = "game_win";
      showOverlay(
        "Master Luthier's Resonance!",
        "You harmonized both acoustic chambers and mastered the Clepsydra!",
        `Final Level: <b>${level.name}</b><br/>Completion Time: <b>${elapsedTime.toFixed(1)}s</b>`,
        "Play Again",
        startGame,
        "Replay Level 2",
        restartLevel
      );
    } else {
      gameState = "level_win";
      showOverlay(
        "Bench Harmonized!",
        `You completed ${level.name}. Ready for the Master's Resonant Chamber?`,
        `Time: <b>${elapsedTime.toFixed(1)}s</b><br/>Checkpoints: <b>${level.checkpoints.filter(c => c.reached).length}/${level.checkpoints.length}</b>`,
        "Next Level →",
        () => {
          loadLevel(currentLevelIndex + 1);
          gameState = "playing";
          hideOverlay();
        },
        "Replay Level 1",
        restartLevel
      );
    }
  }

  function isVesselMatched(v) {
    return v.level >= v.targetMin && v.level <= v.targetMax;
  }

  function evaluateGates(playSound = true) {
    for (const g of level.gates) {
      const wasOpen = g.open;
      const allMatched = g.vesselIds.every((vid) => {
        const v = level.vessels.find((item) => item.id === vid);
        return v && isVesselMatched(v);
      });
      g.open = allMatched;
      if (playSound && g.open !== wasOpen) {
        if (g.open) {
          window.soundEngine.playGateOpen();
          showBanner(`Gate ${g.id} Opened!`, "#58d68d", 1.8);
        } else {
          window.soundEngine.playGateClose();
          showBanner(`Gate ${g.id} Locked`, "#e84855", 1.5);
        }
      }
    }
  }

  function toggleFriction() {
    frictionMode = frictionMode === "high" ? "zero" : "high";
    window.soundEngine.playFrictionSwitch(frictionMode === "zero");
    showBanner(
      frictionMode === "zero" ? "Room State: ZERO FRICTION (Oiled)" : "Room State: HIGH FRICTION (Rosin)",
      frictionMode === "zero" ? "#48c9e8" : "#f2cb6b",
      1.8
    );
  }

  function interactAt(targetX, targetY, radius = 64) {
    // Check valves
    for (const valve of level.valves) {
      const cx = valve.x + valve.w / 2;
      const cy = valve.y + valve.h / 2;
      if (Math.hypot(cx - targetX, cy - targetY) <= radius) {
        const vessel = level.vessels.find((v) => v.id === valve.vesselId);
        if (!vessel) continue;
        if (valve.mode === "toggle") {
          vessel.dripping = !vessel.dripping;
          window.soundEngine.playInteract();
          showBanner(`${vessel.label} Siphon: ${vessel.dripping ? "DRIPPING" : "STOPPED"}`, "#48c9e8", 1.4);
        } else if (valve.mode === "drain") {
          vessel.level = Math.max(0, vessel.level - 15);
          window.soundEngine.playInteract();
          evaluateGates(true);
        }
        return true;
      }
    }

    // Check friction switches
    for (const fs of level.frictionSwitches) {
      const cx = fs.x + fs.w / 2;
      const cy = fs.y + fs.h / 2;
      if (Math.hypot(cx - targetX, cy - targetY) <= radius) {
        toggleFriction();
        return true;
      }
    }
    return false;
  }

  // Keyboard listeners
  window.addEventListener("keydown", (e) => {
    const code = e.code;
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
      e.preventDefault();
    }
    if (!keys[code]) {
      if (code === "Space" || code === "KeyW" || code === "ArrowUp") {
        jumpPressed = true;
      }
      if (code === "KeyE") {
        interactPressed = true;
      }
      if (code === "KeyR") {
        if (gameState !== "start") {
          restartLevel();
        }
      }
    }
    keys[code] = true;
  });

  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
  });

  // Mouse click interaction on canvas
  canvas.addEventListener("mousedown", (e) => {
    if (gameState !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = LOGICAL_W / rect.width;
    const scaleY = LOGICAL_H / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;
    interactAt(mx, my, 52);
  });

  muteBtn.addEventListener("click", () => {
    const muted = window.soundEngine.toggleMute();
    muteBtn.textContent = muted ? "🔇 Muted" : "🔊 Sound On";
  });

  // AABB collision helper
  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function getSolidObstacles() {
    const solids = [...level.platforms];
    for (const g of level.gates) {
      if (!g.open) solids.push(g);
    }
    for (const v of level.vessels) {
      solids.push(v);
    }
    return solids;
  }

  function update(dt) {
    if (gameState !== "playing") return;

    elapsedTime += dt;
    if (statusBanner.timer > 0) statusBanner.timer = Math.max(0, statusBanner.timer - dt);
    if (dripSoundCooldown > 0) dripSoundCooldown -= dt;

    // 1. Update Clepsydra vessels
    let anyDripping = false;
    for (const v of level.vessels) {
      if (v.dripping) {
        anyDripping = true;
        v.level = Math.min(100, v.level + v.dripRate * dt);
        if (Math.random() < dt * 7) {
          particles.push({
            x: v.x + v.w / 2 + (Math.random() - 0.5) * 6,
            y: v.y - 14,
            vy: 90 + Math.random() * 40,
            life: 0.45,
            color: "#48c9e8"
          });
        }
      }
    }
    if (anyDripping && dripSoundCooldown <= 0) {
      window.soundEngine.playDrip();
      dripSoundCooldown = 0.42;
    }
    evaluateGates(true);

    // 2. Update Dissonant Strings
    for (const s of level.strings) {
      if (s.mode === "cycle") {
        s.timer = (s.timer + dt) % s.cycleTime;
        s.active = s.timer < s.activeDuration;
      }
    }

    // 3. Player Interaction (E key)
    if (interactPressed) {
      interactPressed = false;
      const px = player.x + player.w / 2;
      const py = player.y + player.h / 2;
      interactAt(px, py, 72);
    }

    // 4. Player Movement & Friction
    const moveLeft = keys["KeyA"] || keys["ArrowLeft"];
    const moveRight = keys["KeyD"] || keys["ArrowRight"];
    const dir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

    const isZero = frictionMode === "zero";
    const maxSpeed = isZero ? 360 : 235;
    const accel = isZero ? 950 : 1900;
    const decel = isZero ? 45 : 2200;

    if (dir !== 0) {
      player.facing = dir;
      player.vx += dir * accel * dt;
      if (Math.abs(player.vx) > maxSpeed) {
        player.vx = dir * maxSpeed;
      }
    } else {
      if (Math.abs(player.vx) <= decel * dt) {
        player.vx = 0;
      } else {
        player.vx -= Math.sign(player.vx) * decel * dt;
      }
    }

    // Jump & Coyote Time
    if (player.onGround) {
      player.coyoteTimer = 0.1;
    } else {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    if (jumpPressed) {
      player.jumpBuffer = 0.1;
      jumpPressed = false;
    } else {
      player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);
    }

    if (player.jumpBuffer > 0 && player.coyoteTimer > 0) {
      player.vy = -565;
      player.onGround = false;
      player.coyoteTimer = 0;
      player.jumpBuffer = 0;
      window.soundEngine.playJump();
    }

    // Gravity
    player.vy = Math.min(900, player.vy + 1350 * dt);

    const solids = getSolidObstacles();

    // Horizontal move & collision
    player.x += player.vx * dt;
    for (const s of solids) {
      if (rectsOverlap(player, s)) {
        if (player.vx > 0) {
          player.x = s.x - player.w;
        } else if (player.vx < 0) {
          player.x = s.x + s.w;
        }
        player.vx = 0;
      }
    }

    // Vertical move & collision
    player.y += player.vy * dt;
    player.onGround = false;
    for (const s of solids) {
      if (rectsOverlap(player, s)) {
        if (player.vy > 0) {
          player.y = s.y - player.h;
          player.vy = 0;
          player.onGround = true;
        } else if (player.vy < 0) {
          player.y = s.y + s.h;
          player.vy = 0;
        }
      }
    }

    // Fall out of bounds
    if (player.y > LOGICAL_H + 60) {
      triggerLose("You fell off the acoustic workbench.");
      return;
    }

    // 5. Checkpoints
    for (const cp of level.checkpoints) {
      if (!cp.reached && rectsOverlap(player, cp)) {
        cp.reached = true;
        player.spawnX = cp.x;
        player.spawnY = cp.y - player.h + cp.h;
        window.soundEngine.playCheckpoint();
        showBanner("Checkpoint Reached!", "#58d68d", 1.5);
      }
    }

    // 6. Dissonant String Hazards
    for (const s of level.strings) {
      if (!s.active) continue;
      const sx = Math.min(s.x1, s.x2);
      const sw = Math.abs(s.x2 - s.x1);
      const sy = s.y1 - 8;
      const sh = 16;
      if (rectsOverlap(player, { x: sx, y: sy, w: sw, h: sh })) {
        triggerLose("You touched an active Dissonant String!");
        return;
      }
    }

    // 7. Exit Portal
    if (rectsOverlap(player, level.exit)) {
      triggerWin();
      return;
    }

    // 8. Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function drawBackground() {
    // Warm workshop gradient
    const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
    grad.addColorStop(0, "#24160e");
    grad.addColorStop(1, "#140c07");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Subtle acoustic soundboard rosette & fret lines in background
    ctx.save();
    ctx.strokeStyle = "rgba(212, 164, 74, 0.08)";
    ctx.lineWidth = 2;
    for (let x = 120; x < LOGICAL_W; x += 140) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_H);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(640, 360, 170, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(640, 360, 145, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawPlatforms() {
    for (const p of level.platforms) {
      if (p.type === "soundboard") {
        ctx.fillStyle = frictionMode === "zero" ? "#2d5c6e" : "#7c4d2b";
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeStyle = frictionMode === "zero" ? "#48c9e8" : "#d4a44a";
        ctx.lineWidth = 2;
        ctx.strokeRect(p.x, p.y, p.w, p.h);
      } else if (p.type === "wall") {
        ctx.fillStyle = "#1b1009";
        ctx.fillRect(p.x, p.y, p.w, p.h);
      } else {
        ctx.fillStyle = "#4a2e1b";
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = "#694228";
        ctx.fillRect(p.x, p.y, p.w, 5);
        ctx.strokeStyle = "#2b190e";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x, p.y, p.w, p.h);
      }
    }
  }

  function drawVesselsAndValves() {
    for (const v of level.vessels) {
      const matched = isVesselMatched(v);

      // Glass tube
      ctx.fillStyle = "rgba(20, 30, 38, 0.85)";
      ctx.fillRect(v.x, v.y, v.w, v.h);

      // Target zone band
      const minY = v.y + v.h * (1 - v.targetMax / 100);
      const maxY = v.y + v.h * (1 - v.targetMin / 100);
      ctx.fillStyle = matched ? "rgba(88, 214, 141, 0.28)" : "rgba(242, 203, 107, 0.22)";
      ctx.fillRect(v.x, minY, v.w, maxY - minY);

      // Water fill
      const fillH = v.h * (v.level / 100);
      ctx.fillStyle = matched ? "#58d68d" : "#48c9e8";
      ctx.fillRect(v.x + 3, v.y + v.h - fillH, v.w - 6, fillH);

      // Brass frame
      ctx.strokeStyle = matched ? "#58d68d" : "#d4a44a";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(v.x, v.y, v.w, v.h);

      // Label & percentage
      ctx.fillStyle = "#f5ead8";
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${v.id}: ${Math.round(v.level)}%`, v.x + v.w / 2, v.y - 8);
      ctx.fillStyle = "#b8a389";
      ctx.font = "11px Segoe UI, sans-serif";
      ctx.fillText(`[${v.targetMin}-${v.targetMax}%]`, v.x + v.w / 2, v.y + v.h + 14);
    }

    // Valves
    for (const valve of level.valves) {
      const vessel = level.vessels.find((v) => v.id === valve.vesselId);
      const isDripping = vessel && vessel.dripping;
      ctx.fillStyle = valve.mode === "drain" ? "#8c3b3b" : isDripping ? "#2c7a8c" : "#704d26";
      ctx.fillRect(valve.x, valve.y, valve.w, valve.h);
      ctx.strokeStyle = "#f2cb6b";
      ctx.lineWidth = 2;
      ctx.strokeRect(valve.x, valve.y, valve.w, valve.h);

      ctx.fillStyle = "#fff";
      ctx.font = "bold 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(valve.mode === "drain" ? "-15%" : isDripping ? "ON" : "DRIP", valve.x + valve.w / 2, valve.y + 24);
    }
  }

  function drawGates() {
    for (const g of level.gates) {
      if (g.open) {
        ctx.strokeStyle = "rgba(88, 214, 141, 0.55)";
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(g.x, g.y, g.w, g.h);
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = "#5c3322";
        ctx.fillRect(g.x, g.y, g.w, g.h);
        ctx.strokeStyle = "#e84855";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(g.x, g.y, g.w, g.h);

        ctx.fillStyle = "#f2cb6b";
        ctx.font = "bold 11px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(g.vesselIds.join("+"), g.x + g.w / 2, g.y + g.h / 2 + 4);
      }
    }
  }

  function drawFrictionSwitches() {
    for (const fs of level.frictionSwitches) {
      ctx.fillStyle = frictionMode === "zero" ? "#2c7a8c" : "#6b4724";
      ctx.fillRect(fs.x, fs.y, fs.w, fs.h);
      ctx.strokeStyle = frictionMode === "zero" ? "#48c9e8" : "#f2cb6b";
      ctx.lineWidth = 2;
      ctx.strokeRect(fs.x, fs.y, fs.w, fs.h);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("FRIC", fs.x + fs.w / 2, fs.y + 24);
    }
  }

  function drawCheckpointsAndExit() {
    for (const cp of level.checkpoints) {
      ctx.fillStyle = cp.reached ? "#58d68d" : "#8c7355";
      ctx.fillRect(cp.x + 10, cp.y, 6, cp.h);
      ctx.beginPath();
      ctx.moveTo(cp.x + 16, cp.y + 4);
      ctx.lineTo(cp.x + 32, cp.y + 12);
      ctx.lineTo(cp.x + 16, cp.y + 20);
      ctx.closePath();
      ctx.fill();
    }

    const ex = level.exit;
    ctx.fillStyle = "rgba(242, 203, 107, 0.22)";
    ctx.fillRect(ex.x, ex.y, ex.w, ex.h);
    ctx.strokeStyle = "#f2cb6b";
    ctx.lineWidth = 3;
    ctx.strokeRect(ex.x, ex.y, ex.w, ex.h);
    ctx.fillStyle = "#f2cb6b";
    ctx.font = "bold 12px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("EXIT", ex.x + ex.w / 2, ex.y - 8);
  }

  function drawStrings() {
    const now = performance.now() / 1000;
    for (const s of level.strings) {
      ctx.save();
      if (s.active) {
        ctx.strokeStyle = "#e84855";
        ctx.lineWidth = 4;
        const vib = Math.sin(now * 55) * 3;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.quadraticCurveTo((s.x1 + s.x2) / 2, s.y1 + vib, s.x2, s.y2);
        ctx.stroke();
      } else {
        ctx.strokeStyle = "rgba(232, 72, 85, 0.35)";
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawPlayer() {
    ctx.save();
    ctx.fillStyle = "#f2cb6b";
    ctx.fillRect(player.x, player.y, player.w, player.h);
    ctx.strokeStyle = "#2b190e";
    ctx.lineWidth = 2;
    ctx.strokeRect(player.x, player.y, player.w, player.h);

    // Eye / facing indicator
    ctx.fillStyle = "#1c1008";
    const eyeX = player.facing > 0 ? player.x + player.w - 9 : player.x + 4;
    ctx.fillRect(eyeX, player.y + 10, 5, 6);
    ctx.restore();
  }

  function drawInstructions() {
    if (!level.instructions) return;
    ctx.save();
    ctx.font = "13px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    for (const ins of level.instructions) {
      ctx.fillStyle = "rgba(245, 234, 216, 0.78)";
      ctx.fillText(ins.text, ins.x, ins.y);
    }
    ctx.restore();
  }

  function drawHUD() {
    ctx.save();
    ctx.fillStyle = "rgba(20, 12, 7, 0.84)";
    ctx.fillRect(24, 12, LOGICAL_W - 48, 44);
    ctx.strokeStyle = "#593b25";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(24, 12, LOGICAL_W - 48, 44);

    ctx.font = "bold 14px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#f2cb6b";
    ctx.fillText(level.name, 40, 39);

    // Friction badge
    ctx.fillStyle = frictionMode === "zero" ? "#48c9e8" : "#d4a44a";
    ctx.fillText(
      frictionMode === "zero" ? "Friction: ZERO (Oiled)" : "Friction: HIGH (Rosin)",
      380,
      39
    );

    // Gates status
    const openCount = level.gates.filter((g) => g.open).length;
    ctx.fillStyle = openCount === level.gates.length ? "#58d68d" : "#e84855";
    ctx.fillText(`Gates: ${openCount}/${level.gates.length} Open`, 640, 39);

    // Checkpoints
    const cpCount = level.checkpoints.filter((c) => c.reached).length;
    ctx.fillStyle = "#f5ead8";
    ctx.fillText(`Checkpoints: ${cpCount}/${level.checkpoints.length}`, 830, 39);

    // Timer
    ctx.textAlign = "right";
    ctx.fillStyle = "#b8a389";
    ctx.fillText(`Time: ${elapsedTime.toFixed(1)}s`, LOGICAL_W - 40, 39);

    // Status banner
    if (statusBanner.timer > 0) {
      ctx.textAlign = "center";
      ctx.font = "bold 18px Segoe UI, sans-serif";
      ctx.fillStyle = statusBanner.color;
      ctx.fillText(statusBanner.text, LOGICAL_W / 2, 84);
    }
    ctx.restore();
  }

  function render() {
    drawBackground();
    if (!level) return;

    drawPlatforms();
    drawCheckpointsAndExit();
    drawVesselsAndValves();
    drawGates();
    drawFrictionSwitches();
    drawStrings();
    drawInstructions();

    // Particles
    for (const p of particles) {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }

    drawPlayer();
    drawHUD();
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Initialize
  loadLevel(0);
  showOverlay(
    "Soundboard-Fret Clepsydra",
    "A meter-driven acoustic workshop platformer. Drip water into clepsydra vessels to match target levels, open brass gates, switch room friction, and avoid dissonant strings.",
    "Controls: <b>A/D</b> or <b>Arrows</b> to Move • <b>Space</b> to Jump • <b>E</b> or <b>Click</b> to Interact • <b>R</b> to Instant Restart",
    "Start Level 1",
    startGame
  );
  requestAnimationFrame(loop);
})();
