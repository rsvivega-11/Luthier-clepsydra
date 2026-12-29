// Level definitions for Soundboard-Fret Clepsydra (1280x720 logical space)
window.GAME_LEVELS = [
  {
    id: 1,
    name: "Level 1: The Apprentice's Bench",
    subtitle: "Learn water-meter timing, friction switching, and gate resonance.",
    initialFriction: "high", // "high" | "zero"
    spawn: { x: 80, y: 580 },
    exit: { x: 1170, y: 170, w: 48, h: 68 },
    instructions: [
      { x: 160, y: 515, text: "A/D or Arrows to Move • Space to Jump" },
      { x: 430, y: 430, text: "Press E (or Click) on Valve to drip water into Vessel A" },
      { x: 760, y: 310, text: "Match Vessel A to 45–65% to open the Brass Gate" },
      { x: 960, y: 210, text: "Switch Friction (E) to slide across the Oiled Soundboard!" }
    ],
    platforms: [
      // Main floor & outer walls
      { x: 0, y: 660, w: 1280, h: 60, type: "bench" },
      { x: 0, y: 0, w: 24, h: 720, type: "wall" },
      { x: 1256, y: 0, w: 24, h: 720, type: "wall" },
      // Stepping benches
      { x: 240, y: 575, w: 170, h: 24, type: "wood" },
      { x: 430, y: 495, w: 220, h: 24, type: "wood" },
      { x: 690, y: 410, w: 200, h: 24, type: "wood" },
      // Upper soundboard bridge (oiled / friction-sensitive)
      { x: 850, y: 240, w: 390, h: 26, type: "soundboard" },
      { x: 670, y: 320, w: 150, h: 24, type: "wood" }
    ],
    vessels: [
      {
        id: "A",
        label: "Vessel A",
        x: 590,
        y: 385,
        w: 44,
        h: 110,
        level: 10,
        targetMin: 45,
        targetMax: 65,
        dripRate: 14, // % per second when valve open
        dripping: false
      }
    ],
    valves: [
      {
        id: "V1",
        vesselId: "A",
        x: 475,
        y: 455,
        w: 32,
        h: 40,
        mode: "toggle" // toggles dripping on/off
      },
      {
        id: "V1_drain",
        vesselId: "A",
        x: 525,
        y: 455,
        w: 28,
        h: 40,
        mode: "drain" // drains 15% per interact
      }
    ],
    gates: [
      {
        id: "G1",
        x: 860,
        y: 130,
        w: 26,
        h: 110,
        vesselIds: ["A"],
        open: false
      }
    ],
    frictionSwitches: [
      {
        id: "FS1",
        x: 740,
        y: 280,
        w: 32,
        h: 40
      }
    ],
    checkpoints: [
      { id: "CP1", x: 720, y: 366, w: 28, h: 44, reached: false }
    ],
    strings: [
      // Static dissonant string in lower right pit as a clear hazard intro
      {
        id: "S1",
        x1: 930,
        y1: 658,
        x2: 1160,
        y2: 658,
        mode: "static", // always active
        active: true,
        cycleTime: 0,
        activeDuration: 0
      }
    ]
  },

  {
    id: 2,
    name: "Level 2: The Master's Resonant Chamber",
    subtitle: "Multi-node clepsydra, cycling dissonant strings, and rapid friction shifts.",
    initialFriction: "high",
    spawn: { x: 65, y: 585 },
    exit: { x: 1175, y: 115, w: 48, h: 68 },
    instructions: [
      { x: 140, y: 520, text: "Time your jumps past cycling Dissonant Strings!" },
      { x: 520, y: 360, text: "Gate 2 requires BOTH Vessel B & Vessel C matched" }
    ],
    platforms: [
      { x: 0, y: 660, w: 1280, h: 60, type: "bench" },
      { x: 0, y: 0, w: 24, h: 720, type: "wall" },
      { x: 1256, y: 0, w: 24, h: 720, type: "wall" },

      // Left ascent
      { x: 190, y: 575, w: 150, h: 22, type: "wood" },
      { x: 370, y: 495, w: 180, h: 22, type: "wood" },
      { x: 170, y: 410, w: 170, h: 22, type: "soundboard" },

      // Center multi-node hub
      { x: 420, y: 330, w: 300, h: 24, type: "wood" },
      { x: 770, y: 410, w: 180, h: 22, type: "soundboard" },
      { x: 990, y: 325, w: 220, h: 22, type: "wood" },

      // Upper finale bridge
      { x: 760, y: 185, w: 480, h: 24, type: "soundboard" },
      { x: 590, y: 245, w: 140, h: 22, type: "wood" }
    ],
    vessels: [
      {
        id: "A",
        label: "Vessel A",
        x: 495,
        y: 385,
        w: 40,
        h: 110,
        level: 0,
        targetMin: 40,
        targetMax: 60,
        dripRate: 18,
        dripping: false
      },
      {
        id: "B",
        label: "Vessel B",
        x: 650,
        y: 220,
        w: 40,
        h: 110,
        level: 20,
        targetMin: 55,
        targetMax: 75,
        dripRate: 16,
        dripping: false
      },
      {
        id: "C",
        label: "Vessel C",
        x: 1140,
        y: 215,
        w: 40,
        h: 110,
        level: 85,
        targetMin: 35,
        targetMax: 55,
        dripRate: 12,
        dripping: false
      }
    ],
    valves: [
      { id: "V_A", vesselId: "A", x: 390, y: 455, w: 30, h: 40, mode: "toggle" },
      { id: "V_A_d", vesselId: "A", x: 435, y: 455, w: 26, h: 40, mode: "drain" },

      { id: "V_B", vesselId: "B", x: 450, y: 290, w: 30, h: 40, mode: "toggle" },
      { id: "V_B_d", vesselId: "B", x: 495, y: 290, w: 26, h: 40, mode: "drain" },

      { id: "V_C", vesselId: "C", x: 1020, y: 285, w: 30, h: 40, mode: "toggle" },
      { id: "V_C_d", vesselId: "C", x: 1065, y: 285, w: 26, h: 40, mode: "drain" }
    ],
    gates: [
      {
        id: "G1",
        x: 690,
        y: 220,
        w: 24,
        h: 110,
        vesselIds: ["A"],
        open: false
      },
      {
        id: "G2",
        x: 960,
        y: 75,
        w: 26,
        h: 110,
        vesselIds: ["B", "C"],
        open: false
      }
    ],
    frictionSwitches: [
      { id: "FS_L1", x: 240, y: 370, w: 30, h: 40 },
      { id: "FS_R1", x: 840, y: 370, w: 30, h: 40 }
    ],
    checkpoints: [
      { id: "CP1", x: 540, y: 286, w: 28, h: 44, reached: false },
      { id: "CP2", x: 800, y: 141, w: 28, h: 44, reached: false }
    ],
    strings: [
      // Cycling dissonant string on lower floor
      {
        id: "S_L2_1",
        x1: 350,
        y1: 658,
        x2: 650,
        y2: 658,
        mode: "cycle",
        cycleTime: 3.6,
        activeDuration: 1.8,
        timer: 0,
        active: false
      },
      // Cycling dissonant string across upper finale bridge
      {
        id: "S_L2_2",
        x1: 820,
        y1: 183,
        x2: 940,
        y2: 183,
        mode: "cycle",
        cycleTime: 3.0,
        activeDuration: 1.4,
        timer: 1.2,
        active: false
      }
    ]
  }
];
