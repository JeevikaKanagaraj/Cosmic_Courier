// Core Game Loop, Physics, State Machine, and UI Controller for Cosmic Courier

(() => {
  const INTRO_TEXT =
    "Hello, Space Courier! Welcome aboard. The galaxy is waiting for its deliveries. Collect packages, navigate orbital stations, avoid dangerous obstacles and prove yourself as the galaxy's most reliable courier. Your training begins now. Ready? Let's start!";

  const canvas = document.getElementById('gameCanvas');
  const renderer = new Renderer(canvas);

  let saveData = Storage.load();
  AudioEngine.applySettings(saveData.settings);

  // Screens
  const screens = {
    intro: document.getElementById('introScreen'),
    menu: document.getElementById('menuScreen'),
    levelSelect: document.getElementById('levelSelectScreen'),
    settings: document.getElementById('settingsScreen'),
    instructions: document.getElementById('instructionsScreen'),
    pause: document.getElementById('pauseScreen'),
    result: document.getElementById('resultScreen')
  };
  const hud = document.getElementById('hud');

  let appState = 'intro'; // intro | menu | levelSelect | settings | instructions | playing | paused | result
  let returnToState = 'menu';
  let keys = {};
  let lastTime = performance.now();
  let menuTime = 0;

  // Active level state
  let gameState = null;

  // Intro typewriter
  let introIndex = 0;
  let introTimer = null;
  const introDialogueEl = document.getElementById('introDialogue');
  const btnStartFromIntro = document.getElementById('btnStartFromIntro');

  function startIntro() {
    introIndex = 0;
    introDialogueEl.textContent = '';
    btnStartFromIntro.classList.add('hidden');
    if (introTimer) clearInterval(introTimer);
    introTimer = setInterval(() => {
      if (introIndex < INTRO_TEXT.length) {
        introDialogueEl.textContent += INTRO_TEXT[introIndex];
        introIndex++;
      } else {
        clearInterval(introTimer);
        introTimer = null;
        btnStartFromIntro.classList.remove('hidden');
      }
    }, 26);
  }

  function showScreen(name) {
    Object.values(screens).forEach((el) => el.classList.remove('active'));
    if (name && screens[name]) {
      screens[name].classList.add('active');
    }
    hud.classList.toggle('hidden', name !== null);
    appState = name || 'playing';

    if (name === 'menu' || name === 'levelSelect') {
      AudioEngine.startMusic('menu');
    }
    if (name === 'levelSelect') {
      refreshLevelSelectUI();
    }
    if (name === 'settings') {
      refreshSettingsUI();
    }
  }

  function refreshLevelSelectUI() {
    const l2Unlocked = saveData.unlockedLevel >= 2;
    const card2 = document.getElementById('cardLevel2');
    const status2 = document.getElementById('statusLevel2');
    const btn2 = document.getElementById('btnStartLevel2');

    card2.classList.toggle('locked', !l2Unlocked);
    status2.textContent = l2Unlocked ? 'UNLOCKED' : 'LOCKED';
    status2.className = `level-status ${l2Unlocked ? 'unlocked' : 'locked'}`;
    btn2.disabled = !l2Unlocked;
    btn2.textContent = l2Unlocked ? 'Launch Sector 02' : 'Locked';

    const formatTime = (t) => {
      if (!t || t <= 0) return '—';
      const secs = Math.floor(t);
      return `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
    };

    document.getElementById('metaLevel1').textContent =
      saveData.bestScores[1] > 0
        ? `Best: ${saveData.bestScores[1]} pts (${formatTime(saveData.bestTimes?.[1])})`
        : 'Best Score: —';
    document.getElementById('metaLevel2').textContent =
      saveData.bestScores[2] > 0
        ? `Best: ${saveData.bestScores[2]} pts (${formatTime(saveData.bestTimes?.[2])})`
        : 'Best Score: —';
  }

  function refreshSettingsUI() {
    const s = saveData.settings;
    document.getElementById('sliderMusic').value = Math.round(s.musicVolume * 100);
    document.getElementById('valMusic').textContent = `${Math.round(s.musicVolume * 100)}%`;
    document.getElementById('sliderSfx').value = Math.round(s.sfxVolume * 100);
    document.getElementById('valSfx').textContent = `${Math.round(s.sfxVolume * 100)}%`;
    document.getElementById('chkMute').checked = s.muted;
    document.getElementById('selectControls').value = s.controlScheme;
  }

  function startLevel(levelId) {
    const level = LEVELS[levelId];
    if (!level) return;

    renderer.particles = [];
    renderer.popups = [];
    gameState = {
      levelId,
      level,
      elapsed: 0,
      timeLeft: level.timeLimit,
      score: 0,
      hull: 3,
      ship: {
        x: level.spawn.x,
        y: level.spawn.y,
        vx: 0,
        vy: 0,
        angle: level.spawn.angle,
        radius: 15,
        carrying: 0,
        invulnTime: 0
      },
      packages: level.packages.map((p) => ({ ...p, collected: false })),
      movingBlockers: level.movingBlockers.map((b) => ({ ...b, x: b.baseX, y: b.baseY })),
      collectedCount: 0,
      allCollected: false
    };

    AudioEngine.init();
    AudioEngine.startMusic(level.musicTrack);
    updateHUD();
    showScreen(null);
  }

  function updateHUD() {
    if (!gameState) return;
    document.getElementById('hudLevel').textContent = gameState.level.name;
    document.getElementById('hudScore').textContent = gameState.score;

    if (gameState.level.timeLimit > 0) {
      const secs = Math.max(0, Math.ceil(gameState.timeLeft));
      const m = String(Math.floor(secs / 60)).padStart(2, '0');
      const s = String(secs % 60).padStart(2, '0');
      document.getElementById('hudTimer').textContent = `${m}:${s}`;
    } else {
      document.getElementById('hudTimer').textContent = '∞';
    }

    const total = gameState.packages.length;
    document.getElementById('hudCargo').textContent = `${gameState.collectedCount} / ${total}`;
    const hullEl = document.getElementById('hudHull');
    hullEl.textContent = '♥'.repeat(Math.max(0, gameState.hull)) || '—';
    hullEl.classList.toggle('hull-critical', gameState.hull === 1);

    const objEl = document.getElementById('hudObjective');
    if (!gameState.allCollected) {
      objEl.textContent = `Objective: Collect Cargo Pods (${gameState.collectedCount}/${total})`;
    } else {
      objEl.textContent = `Objective: Deliver Cargo to ${gameState.level.deliveryZone.label}`;
    }
  }

  function endLevel(won, reason) {
    appState = 'result';
    if (won) {
      AudioEngine.playWin();
      const timeBonus = gameState.level.timeLimit > 0 ? Math.round(gameState.timeLeft * 15) : 200;
      const hullBonus = gameState.hull * 150;
      gameState.score += timeBonus + hullBonus;

      if (gameState.score > (saveData.bestScores[gameState.levelId] || 0)) {
        saveData.bestScores[gameState.levelId] = gameState.score;
      }
      if (!saveData.bestTimes) saveData.bestTimes = { 1: 0, 2: 0 };
      const prevTime = saveData.bestTimes[gameState.levelId] || 0;
      if (prevTime === 0 || gameState.elapsed < prevTime) {
        saveData.bestTimes[gameState.levelId] = gameState.elapsed;
      }
      if (gameState.levelId === 1 && saveData.unlockedLevel < 2) {
        saveData.unlockedLevel = 2;
      }
      Storage.save(saveData);
    } else {
      AudioEngine.playLose();
    }

    document.getElementById('resultBadge').textContent = won ? 'MISSION COMPLETE' : 'MISSION FAILED';
    document.getElementById('resultTitle').textContent = won ? 'Delivery Successful!' : 'Ship Lost';
    document.getElementById('resultMessage').textContent = reason;

    const rankEl = document.getElementById('resultRank');
    if (won) {
      const rank = gameState.hull === 3 && gameState.score >= 1000 ? 'S'
        : gameState.hull >= 2 && gameState.score >= 750 ? 'A'
        : gameState.score >= 500 ? 'B' : 'C';
      rankEl.textContent = `RANK: ${rank}`;
      rankEl.classList.remove('hidden');
    } else {
      rankEl.classList.add('hidden');
    }

    document.getElementById('resScore').textContent = gameState.score;

    const secs = Math.floor(gameState.elapsed);
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    document.getElementById('resTime').textContent = `${m}:${s}`;
    document.getElementById('resCargo').textContent = `${gameState.collectedCount} / ${gameState.packages.length}`;

    const btnNext = document.getElementById('btnNextLevel');
    btnNext.classList.toggle('hidden', !(won && gameState.levelId === 1));

    showScreen('result');
  }

  function isKeyActive(action) {
    const scheme = saveData.settings.controlScheme;
    const useWasd = scheme === 'both' || scheme === 'wasd';
    const useArrows = scheme === 'both' || scheme === 'arrows';

    if (action === 'up') return (useWasd && keys['KeyW']) || (useArrows && keys['ArrowUp']);
    if (action === 'down') return (useWasd && keys['KeyS']) || (useArrows && keys['ArrowDown']);
    if (action === 'left') return (useWasd && keys['KeyA']) || (useArrows && keys['ArrowLeft']);
    if (action === 'right') return (useWasd && keys['KeyD']) || (useArrows && keys['ArrowRight']);
    return false;
  }

  function handleCollision() {
    if (gameState.ship.invulnTime > 0) return;
    gameState.hull -= 1;
    gameState.ship.invulnTime = 1.25;
    gameState.ship.vx *= -0.45;
    gameState.ship.vy *= -0.45;
    AudioEngine.playCollision();
    renderer.triggerShake(10, 0.28);
    renderer.spawnParticles(gameState.ship.x, gameState.ship.y, '#ff4757', 22, 190);
    updateHUD();

    if (gameState.hull === 1) {
      setTimeout(() => AudioEngine.playWarning(), 220);
    }
    if (gameState.hull <= 0) {
      endLevel(false, 'Hull integrity reached zero.');
    }
  }

  function updateGame(dt) {
    if (!gameState) return;
    gameState.elapsed += dt;

    if (gameState.level.timeLimit > 0) {
      gameState.timeLeft -= dt;
      if (gameState.timeLeft <= 0) {
        gameState.timeLeft = 0;
        updateHUD();
        endLevel(false, 'Delivery window expired.');
        return;
      }
    }

    const ship = gameState.ship;
    if (ship.invulnTime > 0) ship.invulnTime = Math.max(0, ship.invulnTime - dt);

    // Rotation & Thrust
    const rotSpeed = 3.4;
    if (isKeyActive('left')) ship.angle -= rotSpeed * dt;
    if (isKeyActive('right')) ship.angle += rotSpeed * dt;

    const thrust = 340;
    if (isKeyActive('up')) {
      ship.vx += Math.cos(ship.angle) * thrust * dt;
      ship.vy += Math.sin(ship.angle) * thrust * dt;
      renderer.spawnThrust(ship.x, ship.y, ship.angle);
    }
    if (isKeyActive('down')) {
      ship.vx -= Math.cos(ship.angle) * (thrust * 0.6) * dt;
      ship.vy -= Math.sin(ship.angle) * (thrust * 0.6) * dt;
    }

    // Space drag & speed cap
    ship.vx *= Math.pow(0.985, dt * 60);
    ship.vy *= Math.pow(0.985, dt * 60);
    const maxSpeed = 320;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > maxSpeed) {
      ship.vx = (ship.vx / speed) * maxSpeed;
      ship.vy = (ship.vy / speed) * maxSpeed;
    }

    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;

    // Arena bounds
    const pad = ship.radius + 4;
    if (ship.x < pad) { ship.x = pad; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > 1280 - pad) { ship.x = 1280 - pad; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < pad) { ship.y = pad; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > 720 - pad) { ship.y = 720 - pad; ship.vy = -Math.abs(ship.vy) * 0.5; }

    // Update moving blockers
    for (const b of gameState.movingBlockers) {
      const offset = Math.sin(gameState.elapsed * b.speed + b.phase) * b.range;
      b.x = b.axis === 'x' ? b.baseX + offset : b.baseX;
      b.y = b.axis === 'y' ? b.baseY + offset : b.baseY;

      // Circle-Rect collision
      const closestX = Math.max(b.x - b.w / 2, Math.min(ship.x, b.x + b.w / 2));
      const closestY = Math.max(b.y - b.h / 2, Math.min(ship.y, b.y + b.h / 2));
      if (Math.hypot(ship.x - closestX, ship.y - closestY) < ship.radius) {
        handleCollision();
      }
    }

    // Static obstacles
    for (const obs of gameState.level.obstacles) {
      if (Math.hypot(ship.x - obs.x, ship.y - obs.y) < ship.radius + obs.radius - 3) {
        handleCollision();
      }
    }

    // Package collection
    for (const pkg of gameState.packages) {
      if (!pkg.collected && Math.hypot(ship.x - pkg.x, ship.y - pkg.y) < ship.radius + pkg.radius + 4) {
        pkg.collected = true;
        gameState.collectedCount += 1;
        ship.carrying = gameState.collectedCount;
        gameState.score += 250;
        AudioEngine.playPickup();
        renderer.spawnParticles(pkg.x, pkg.y, '#ffb020', 20, 140);
        renderer.spawnPopup(pkg.x, pkg.y - 16, '+250', '#ffb020');
        if (gameState.collectedCount === gameState.packages.length) {
          gameState.allCollected = true;
        }
        updateHUD();
      }
    }

    // Delivery check
    if (gameState.allCollected) {
      const dz = gameState.level.deliveryZone;
      if (Math.hypot(ship.x - dz.x, ship.y - dz.y) < dz.radius) {
        AudioEngine.playDelivery();
        renderer.spawnParticles(dz.x, dz.y, '#2ed573', 32, 200);
        renderer.spawnPopup(dz.x, dz.y - 24, 'DELIVERED!', '#2ed573');
        endLevel(true, 'All orbital cargo delivered safely!');
        return;
      }
    }

    updateHUD();
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    renderer.updateParticles(dt);

    if (appState === 'playing') {
      updateGame(dt);
      renderer.renderGame(gameState);
    } else if (appState === 'paused' || appState === 'result') {
      if (gameState) renderer.renderGame(gameState);
    } else {
      menuTime += dt;
      renderer.renderMenuScene(menuTime);
    }

    requestAnimationFrame(loop);
  }

  function toggleFullscreen() {
    const container = document.getElementById('gameContainer');
    if (!document.fullscreenElement) {
      container.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  // Keyboard listeners
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Escape') {
      if (appState === 'playing') {
        AudioEngine.playUI();
        showScreen('pause');
      } else if (appState === 'paused') {
        AudioEngine.playUI();
        showScreen(null);
      }
    }
    if (e.code === 'KeyR' && (appState === 'playing' || appState === 'paused' || appState === 'result')) {
      AudioEngine.playUI();
      startLevel(gameState.levelId);
    }
    if (e.code === 'KeyF') {
      toggleFullscreen();
    }
    if ((e.code === 'Space' || e.code === 'Enter') && appState === 'intro') {
      AudioEngine.playUI();
      if (introTimer) clearInterval(introTimer);
      showScreen('menu');
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  window.addEventListener('blur', () => {
    keys = {};
    if (appState === 'playing') {
      showScreen('pause');
    }
  });

  // Button bindings
  document.getElementById('btnSkipIntro').addEventListener('click', () => {
    AudioEngine.playUI();
    if (introTimer) clearInterval(introTimer);
    showScreen('menu');
  });

  document.getElementById('btnStartFromIntro').addEventListener('click', () => {
    AudioEngine.playUI();
    showScreen('menu');
  });

  document.getElementById('btnPlay').addEventListener('click', () => {
    AudioEngine.playUI();
    startLevel(1);
  });

  document.getElementById('btnLevelSelect').addEventListener('click', () => {
    AudioEngine.playUI();
    showScreen('levelSelect');
  });

  document.getElementById('btnSettings').addEventListener('click', () => {
    AudioEngine.playUI();
    returnToState = 'menu';
    showScreen('settings');
  });

  document.getElementById('btnInstructions').addEventListener('click', () => {
    AudioEngine.playUI();
    showScreen('instructions');
  });

  document.getElementById('btnBackFromLevels').addEventListener('click', () => {
    AudioEngine.playUI();
    showScreen('menu');
  });

  document.querySelectorAll('.btn-level-start').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lvl = Number(btn.dataset.level);
      if (lvl === 2 && saveData.unlockedLevel < 2) return;
      AudioEngine.playUI();
      startLevel(lvl);
    });
  });

  document.getElementById('btnBackFromSettings').addEventListener('click', () => {
    AudioEngine.playUI();
    Storage.save(saveData);
    showScreen(returnToState);
  });

  document.getElementById('btnBackFromInstructions').addEventListener('click', () => {
    AudioEngine.playUI();
    showScreen('menu');
  });

  document.getElementById('btnHudPause').addEventListener('click', () => {
    if (appState === 'playing') {
      AudioEngine.playUI();
      showScreen('pause');
    }
  });

  document.getElementById('btnHudFullscreen').addEventListener('click', toggleFullscreen);
  document.getElementById('btnToggleFullscreenSettings').addEventListener('click', toggleFullscreen);

  document.getElementById('btnResume').addEventListener('click', () => {
    AudioEngine.playUI();
    showScreen(null);
  });

  document.getElementById('btnPauseRestart').addEventListener('click', () => {
    AudioEngine.playUI();
    startLevel(gameState.levelId);
  });

  document.getElementById('btnPauseSettings').addEventListener('click', () => {
    AudioEngine.playUI();
    returnToState = 'pause';
    showScreen('settings');
  });

  document.getElementById('btnPauseMenu').addEventListener('click', () => {
    AudioEngine.playUI();
    showScreen('menu');
  });

  document.getElementById('btnNextLevel').addEventListener('click', () => {
    AudioEngine.playUI();
    startLevel(2);
  });

  document.getElementById('btnRetryLevel').addEventListener('click', () => {
    AudioEngine.playUI();
    startLevel(gameState.levelId);
  });

  document.getElementById('btnResultMenu').addEventListener('click', () => {
    AudioEngine.playUI();
    showScreen('menu');
  });

  // Settings inputs
  document.getElementById('sliderMusic').addEventListener('input', (e) => {
    saveData.settings.musicVolume = Number(e.target.value) / 100;
    document.getElementById('valMusic').textContent = `${e.target.value}%`;
    AudioEngine.applySettings(saveData.settings);
    Storage.save(saveData);
  });

  document.getElementById('sliderSfx').addEventListener('input', (e) => {
    saveData.settings.sfxVolume = Number(e.target.value) / 100;
    document.getElementById('valSfx').textContent = `${e.target.value}%`;
    AudioEngine.applySettings(saveData.settings);
    Storage.save(saveData);
  });

  document.getElementById('chkMute').addEventListener('change', (e) => {
    saveData.settings.muted = e.target.checked;
    AudioEngine.applySettings(saveData.settings);
    Storage.save(saveData);
  });

  document.getElementById('selectControls').addEventListener('change', (e) => {
    saveData.settings.controlScheme = e.target.value;
    Storage.save(saveData);
  });

  document.getElementById('btnResetProgress').addEventListener('click', () => {
    AudioEngine.playUI();
    saveData = Storage.reset();
    AudioEngine.applySettings(saveData.settings);
    refreshSettingsUI();
  });

  // Initialize
  startIntro();
  requestAnimationFrame(loop);
})();
