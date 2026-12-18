// Level definitions for Cosmic Courier (1280x720 virtual arena)

const LEVELS = {
  1: {
    id: 1,
    name: '01 — First Delivery',
    title: 'First Delivery',
    timeLimit: 0, // No time pressure
    musicTrack: 'level1',
    spawn: { x: 140, y: 360, angle: 0 },
    deliveryZone: { x: 1100, y: 360, radius: 52, label: 'ORBITAL HUB ALPHA', ringColor: '#00f0ff' },
    planets: [
      { x: 240, y: 150, radius: 58, color1: '#2d7bff', color2: '#102454', ring: true },
      { x: 980, y: 580, radius: 74, color1: '#7b3fe4', color2: '#1d1038', ring: false }
    ],
    packages: [
      { id: 'p1', x: 420, y: 200, radius: 18 },
      { id: 'p2', x: 640, y: 530, radius: 18 }
    ],
    obstacles: [
      { x: 520, y: 350, radius: 34 },
      { x: 820, y: 220, radius: 30 },
      { x: 840, y: 490, radius: 32 }
    ],
    movingBlockers: []
  },

  2: {
    id: 2,
    name: '02 — Cosmic Traffic',
    title: 'Cosmic Traffic',
    timeLimit: 75,
    musicTrack: 'level2',
    spawn: { x: 110, y: 600, angle: -0.4 },
    deliveryZone: { x: 1130, y: 150, radius: 46, label: 'NEXUS STATION', ringColor: '#2d7bff' },
    planets: [
      { x: 180, y: 160, radius: 64, color1: '#ffb020', color2: '#4d2208', ring: false },
      { x: 1050, y: 570, radius: 82, color1: '#00f0ff', color2: '#092c42', ring: true }
    ],
    packages: [
      { id: 'p1', x: 340, y: 170, radius: 17 },
      { id: 'p2', x: 640, y: 360, radius: 17 },
      { id: 'p3', x: 940, y: 560, radius: 17 }
    ],
    obstacles: [
      { x: 290, y: 430, radius: 30 },
      { x: 490, y: 220, radius: 28 },
      { x: 760, y: 490, radius: 32 },
      { x: 920, y: 260, radius: 28 }
    ],
    movingBlockers: [
      { baseX: 430, baseY: 460, w: 26, h: 96, axis: 'y', range: 140, speed: 2.1, phase: 0 },
      { baseX: 640, baseY: 190, w: 100, h: 24, axis: 'x', range: 150, speed: 2.4, phase: 1.2 },
      { baseX: 840, baseY: 360, w: 26, h: 110, axis: 'y', range: 160, speed: 2.6, phase: 2.5 },
      { baseX: 1020, baseY: 340, w: 96, h: 24, axis: 'x', range: 110, speed: 2.9, phase: 0.7 }
    ]
  }
};
