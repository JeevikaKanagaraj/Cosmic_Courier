# Cosmic Courier

A 2D HTML5 Canvas space-delivery arcade game. Collect packages from orbital stations and deliver them safely to destination beacons while navigating cosmic hazards.

## How to Play
1. Open `index.html` in any modern web browser, or serve locally:
   ```bash
   npx serve .
   ```
   or with Python:
   ```bash
   python -m http.server 8000
   ```
2. **Controls**:
   - `WASD` or `Arrow Keys`: Thrust & steer spaceship
   - `Escape`: Pause / Resume
   - `R`: Restart current level
   - `F` or Fullscreen button: Toggle fullscreen
   - `Space` / `Enter`: Skip intro dialogue

## Features
- **Two Playable Sectors**: Sector 01 (First Delivery) & Sector 02 (Cosmic Traffic, unlocked upon completing Sector 01).
- **Persistent Progress**: Unlocks, best scores, best times, and audio/control settings saved in `localStorage`.
- **Procedural Web Audio**: Distinct ambient space music per sector and synthesized SFX.
- **Mission Rank System**: Earn S, A, B, or C ranks based on score and hull integrity.
