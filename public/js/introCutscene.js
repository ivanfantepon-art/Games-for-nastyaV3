/**
 * Анимированная полноэкранная пиксельная заставка (5 сцен, 1280x720, 16:9)
 * в 1-в-1 стиле игры «ОРГ: Тени Леса» (использует реальные спрайты и деревья игры,
 * белые светящиеся глаза у всех монстров, спокойный темп диалогов с печатной машинкой).
 */
window.IntroCutscene = (function () {
  const W = 1280;
  const H = 720;

  let activeRun = null;
  let darkBgCache = null;

  function px(ctx, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawMatrix(ctx, x, y, scale, rows, palette) {
    const bx = Math.round(x);
    const by = Math.round(y);
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      const y0 = by + Math.round(r * scale);
      const y1 = by + Math.round((r + 1) * scale);
      const ch = y1 - y0;
      if (ch <= 0) continue;
      for (let c = 0; c < row.length; c++) {
        const key = row[c];
        if (key !== '.' && palette[key]) {
          const x0 = bx + Math.round(c * scale);
          const x1 = bx + Math.round((c + 1) * scale);
          if (x1 > x0) {
            ctx.fillStyle = palette[key];
            ctx.fillRect(x0, y0, x1 - x0, ch);
          }
        }
      }
    }
  }

  // ===== ТЕНЕВОЙ ЧИБИ-СИЛУЭТ КИРИЛА ЮРЬЕВИЧА (точно в палитре главного героя) =====
  const TEACHER_SHADOW_PAL = {
    B: '#07090f',
    S: '#4e678f',
    s: '#233047',
    L: '#151d2e',
    W: '#ffffff',
    R: '#3b4f73'
  };

  const TEACHER_SHADOW_CHIBI = [
    '.......SSSSSSSSSS.......',
    '.....SSBBBBBBBBBBSS.....',
    '....SBBsBBBBBBBBsBBS....',
    '...SBBBBBBBBBBBBBBBBS...',
    '...SBsBBBBBBBBBBBBsBS...',
    '...SBBBBBBBBBBBBBBBBS...',
    '....SBBSSBBBBBBSSBBBS...',
    '....SBBWWWBssBWWWBBBS...',
    '....SBBBBBBBBBBBBBBBS...',
    '.....SBBBBBBBBBBBBBS....',
    '......SBBsBBBBsBBBS.....',
    '.......SSBBBBBBSS.......',
    '......SBBsBRRBsBBS......',
    '....SSBBBBLLLLBBBBS.....',
    '...SBBsBBSSSSSSBBsBBS...',
    '..SBBBBBBsBBBBsBBBBBBS..',
    '..SBBsBBBBBBBBBBBBsBBS..',
    '..SBBBBBBSSSSSSBBBBBBS..',
    '...SSSBBBBBBBBBBBBSSS...',
    '.....SBBBBBBBBBBBBBS....',
    '.....SBBBBsBBsBBBBBS....',
    '.....SBBBBBBBBBBBBBS....',
    '.....SBBBBs..sBBBBBS....',
    '.....SBBBB....BBBBS.....',
    '....SSBBB......BBBSS....',
    '....SSSSS......SSSSS....'
  ];

  function createAudioController(isSoundOn) {
    let actx = null;
    function getCtx() {
      if (!isSoundOn()) return null;
      if (!actx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) actx = new AC();
      }
      if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
      return actx;
    }

    function tone(freq, dur, type = 'triangle', vol = 0.06, endFreq = null) {
      const ctx = getCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    }

    function playBirdsAndCalm() {
      tone(523.25, 0.55, 'sine', 0.035);
      setTimeout(() => tone(659.25, 0.55, 'sine', 0.035), 400);
      setTimeout(() => tone(783.99, 0.6, 'sine', 0.03), 850);
      setTimeout(() => tone(1760, 0.07, 'sine', 0.025, 2200), 260);
      setTimeout(() => tone(2100, 0.08, 'sine', 0.022, 1650), 380);
      setTimeout(() => tone(1850, 0.09, 'sine', 0.022, 2400), 1400);
    }

    function playDing() {
      tone(880, 0.16, 'triangle', 0.07);
      setTimeout(() => tone(1318.5, 0.28, 'sine', 0.07), 70);
    }

    function playTrap() {
      tone(920, 0.07, 'square', 0.07);
      setTimeout(() => tone(1100, 0.35, 'sawtooth', 0.045, 220), 90);
      setTimeout(() => tone(130, 0.42, 'triangle', 0.11, 45), 420);
    }

    function playVillainTheme() {
      tone(110, 1.0, 'sawtooth', 0.042);
      tone(130.81, 1.0, 'triangle', 0.038);
      setTimeout(() => tone(103.83, 1.1, 'sawtooth', 0.042), 750);
    }

    function playSnapAndSleep() {
      tone(1800, 0.045, 'square', 0.09, 420);
      setTimeout(() => tone(240, 1.25, 'sine', 0.06, 55), 160);
    }

    function playAwakeSuspence() {
      tone(98, 1.5, 'triangle', 0.045);
      setTimeout(() => tone(146.83, 1.3, 'sine', 0.04), 550);
    }

    function playFinaleChord() {
      tone(220, 1.2, 'triangle', 0.065);
      tone(329.63, 1.2, 'triangle', 0.055);
      tone(440, 1.3, 'sine', 0.06);
    }

    function speak(text, role) {
      if (!isSoundOn()) return;
      try {
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text);
          u.lang = 'ru-RU';
          const voices = window.speechSynthesis.getVoices();
          const ru = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ru'));
          if (ru) u.voice = ru;
          u.pitch = role === 'villain' ? 0.78 : 1.2;
          u.rate = role === 'villain' ? 0.94 : 1.02;
          u.volume = 0.9;
          window.speechSynthesis.speak(u);
        }
      } catch { /* ignore */ }
    }

    function stopAll() {
      try {
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      } catch { /* ignore */ }
      if (actx) {
        actx.close().catch(() => {});
        actx = null;
      }
    }

    return { playBirdsAndCalm, playDing, playTrap, playVillainTheme, playSnapAndSleep, playAwakeSuspence, playFinaleChord, speak, stopAll };
  }

  // ===== ЕДИНЫЙ ИГРОВОЙ СТИЛЬ ЛЕСА (1-в-1 как в игре) =====
  function drawBrightGameForestBg(ctx, t, camOffsetX) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#f7eab2');
    grad.addColorStop(1, '#f2fff8');
    ctx.fillStyle = grad;
    ctx.fillRect(-120, -40, W + 240, H + 80);

    // Пиксельное утреннее солнце и мягкое свечение
    const sunGrad = ctx.createRadialGradient(930, 130, 24, 930, 130, 340);
    sunGrad.addColorStop(0, 'rgba(255, 250, 200, 0.85)');
    sunGrad.addColorStop(1, 'rgba(255, 250, 200, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(-120, -40, W + 240, H + 80);

    // Полосатые пиксельные облака как в игре
    for (let i = 0; i < 16; i++) {
      const sx = Math.round(((i * 155) - camOffsetX * 0.08 + t * 10 + W * 2) % (W + 140)) - 70;
      const sy = 34 + (i % 5) * 28;
      px(ctx, sx, sy, 68 + (i % 4) * 26, 7, 'rgba(255, 254, 246, 0.92)');
    }

    // Далёкие летящие птички (мелкие пиксельные галочки)
    for (let b = 0; b < 4; b++) {
      const bx = (260 + b * 170 + t * 38) % (W + 100) - 50;
      const by = 80 + b * 24 + Math.sin(t * 7 + b) * 4;
      const wing = Math.sin(t * 14 + b) > 0 ? -3 : 2;
      px(ctx, bx - 5, by + wing, 4, 2, '#5a6b5e');
      px(ctx, bx, by, 3, 2, '#435247');
      px(ctx, bx + 4, by + wing, 4, 2, '#5a6b5e');
    }

    // Дальние светло-зелёные ели (используется drawBrightPine из игры!)
    for (let i = -1; i < 16; i++) {
      const fx = Math.round(i * 110 - camOffsetX * 0.22);
      window.PixelArt.drawBrightPine(ctx, fx, 480, 74, 240 + (i % 4) * 34, '#c9e6cf', '#c9e6cf', '#e2f5e6');
    }

    // Средние яркие ели (как на последнем уровне игры)
    for (let i = -1; i < 12; i++) {
      const tx = Math.round(i * 145 - camOffsetX * 0.45);
      if (tx > 500 && tx < 800) continue;
      window.PixelArt.drawBrightPine(ctx, tx, 495, 92, 310 + (i % 3) * 48, '#2f6e48', '#428759', '#a9de7a');
    }

    // Тень под деревьями и насыщенная зелёная земля 3-й локации
    px(ctx, -120, 470, W + 240, H - 470 + 60, '#2c593e');
    px(ctx, -120, 466, W + 240, 14, '#c4eb88');
    for (let gx = -80; gx < W + 120; gx += 34) {
      px(ctx, gx, 459, 5, 7, '#e2f7ad');
      px(ctx, gx + 12, 462, 4, 4, '#c4eb88');
      if (gx % 102 === 0) {
        px(ctx, gx + 22, 458, 6, 5, '#ffd166');
      }
      if (gx % 136 === 0) {
        px(ctx, gx + 8, 530 + (gx % 90), 16, 4, '#204530');
      }
    }

    // Золотистые светлячки и падающие листики на солнце
    for (let f = 0; f < 16; f++) {
      const fx = Math.round(((f * 183 + t * 24) + W * 2) % W);
      const fy = Math.round(140 + ((f * 73) % 300) + Math.sin(t * 2.5 + f) * 12);
      px(ctx, fx, fy, 4, 4, 'rgba(255, 244, 150, 0.85)');
    }
  }

  function drawWarmHouse(ctx, x, y, t) {
    // Пиксельный тёплый ореол от окон и крыльца
    const glow = ctx.createRadialGradient(x, y - 35, 18, x, y - 35, 195);
    glow.addColorStop(0, 'rgba(255, 205, 105, 0.5)');
    glow.addColorStop(1, 'rgba(255, 205, 105, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 200, y - 220, 400, 280);

    px(ctx, x - 78, y - 6, 156, 12, '#3d4f43');
    px(ctx, x - 28, y + 2, 56, 10, '#8a5d3b');
    px(ctx, x - 72, y - 78, 144, 74, '#7d4c2d');
    px(ctx, x - 66, y - 72, 132, 64, '#a66d43');
    for (let r = 0; r < 5; r++) {
      px(ctx, x - 66, y - 70 + r * 13, 132, 2, '#8c5834');
    }
    px(ctx, x - 90, y - 100, 180, 26, '#59261f');
    px(ctx, x - 74, y - 122, 148, 24, '#75332a');
    px(ctx, x - 48, y - 140, 96, 20, '#8f4136');
    px(ctx, x - 22, y - 150, 44, 12, '#a34d40');
    px(ctx, x + 36, y - 156, 20, 34, '#544542');
    px(ctx, x + 33, y - 160, 26, 6, '#3d312f');
    for (let s = 0; s < 4; s++) {
      const sy = y - 172 - s * 20 - ((t * 24 + s * 10) % 24);
      const sx = x + 44 + Math.sin(t * 3 + s) * (6 + s * 3);
      const sz = 10 + s * 3;
      px(ctx, sx - sz / 2, sy, sz, sz, `rgba(255, 248, 232, ${(0.72 - s * 0.14).toFixed(2)})`);
    }
    px(ctx, x - 16, y - 48, 32, 46, '#4f2b17');
    px(ctx, x - 12, y - 44, 24, 42, '#693c21');
    px(ctx, x + 4, y - 24, 4, 4, '#ffd166');
    const flicker = 0.78 + Math.sin(t * 14) * 0.2;
    px(ctx, x + 20, y - 46, 8, 12, `rgba(255, 215, 105, ${flicker.toFixed(2)})`);
    [x - 52, x + 30].forEach((wx) => {
      px(ctx, wx - 2, y - 54, 26, 26, '#3d2212');
      px(ctx, wx, y - 52, 22, 22, '#ffcf5c');
      px(ctx, wx + 3, y - 49, 16, 16, '#fff2b8');
      px(ctx, wx + 10, y - 52, 2, 22, '#4f2b17');
      px(ctx, wx, y - 42, 22, 2, '#4f2b17');
    });
    px(ctx, x - 56, y - 6, 18, 6, '#36754e');
    px(ctx, x - 52, y - 10, 5, 4, '#ff7b6b');
    px(ctx, x + 38, y - 6, 18, 6, '#36754e');
    px(ctx, x + 44, y - 10, 5, 4, '#ffd166');
  }

  function drawHeroBack(ctx, cx, footY, scale, walkPhase) {
    const bob = Math.abs(Math.sin(walkPhase)) * 5;
    const stepL = Math.sin(walkPhase) > 0 ? 4 : 0;
    const stepR = Math.sin(walkPhase) < 0 ? 4 : 0;
    const y = footY - bob;
    const u = scale / 3;
    px(ctx, cx - 22, footY - 2, 44, 8, 'rgba(15, 35, 22, 0.35)');
    px(ctx, cx - 14 * u, y - 34 * u, 28 * u, 22 * u, '#0b0e16');
    px(ctx, cx - 16 * u, y - 32 * u, 4 * u, 18 * u, '#4e678f');
    px(ctx, cx + 12 * u, y - 32 * u, 4 * u, 18 * u, '#4e678f');
    px(ctx, cx - 12 * u, y - 50 * u, 24 * u, 18 * u, '#07090f');
    px(ctx, cx - 10 * u, y - 52 * u, 20 * u, 3 * u, '#4e678f');
    px(ctx, cx - 9 * u, y - 12 * u - stepL, 7 * u, 12 * u, '#07090f');
    px(ctx, cx + 2 * u, y - 12 * u - stepR, 7 * u, 12 * u, '#07090f');
  }

  function drawGameHero(ctx, cx, footY, scale, opts = {}) {
    const w = 14 * scale;
    const h = 13 * scale;
    const wiggle = opts.trapped ? Math.sin((opts.tick || 0) * 0.45) * 4 : 0;
    const x = Math.round(cx - w / 2 + wiggle);
    const y = Math.round(footY - h);

    if (opts.sleepy) {
      // Когда засыпает — рисуем прикрытые глаза
      px(ctx, x + 2 * scale, y + 6 * scale, 10 * scale, 6 * scale, '#07090f');
      px(ctx, x + 3 * scale, y + 1 * scale, 8 * scale, 6 * scale, '#07090f');
      px(ctx, x + 4 * scale, y, 6 * scale, scale, '#4e678f');
      px(ctx, x + 4 * scale, y + 3 * scale, 2 * scale, scale * 0.6, '#4e678f');
      px(ctx, x + 8 * scale, y + 3 * scale, 2 * scale, scale * 0.6, '#4e678f');
    } else {
      const fakePlayer = {
        mode: opts.mode || 'idle',
        facingLeft: Boolean(opts.facingLeft),
        vy: opts.vy || 0,
        landTimer: 0,
        animPhase: opts.animPhase || 0,
        onGround: true,
        dust: []
      };
      window.PixelArt.drawHero(ctx, x, y, scale, fakePlayer, opts.tick || 0);
    }

    if (opts.trapped) {
      ctx.strokeStyle = '#a87d4c';
      ctx.lineWidth = 3;
      const nx = x - 8;
      const ny = y - 6;
      const nw = w + 16;
      const nh = h + 10;
      for (let gx = 0; gx <= nw; gx += 14) {
        ctx.beginPath();
        ctx.moveTo(nx + gx, ny);
        ctx.lineTo(nx + gx - 6, ny + nh);
        ctx.stroke();
      }
      for (let gy = 0; gy <= nh; gy += 14) {
        ctx.beginPath();
        ctx.moveTo(nx, ny + gy);
        ctx.lineTo(nx + nw, ny + gy);
        ctx.stroke();
      }
    }
  }

  function drawDetailedBush(ctx, bx, by, shakeX, opened, glint) {
    const sx = bx + shakeX;
    px(ctx, sx - 76, by - 64, 152, 64, '#1b4a2e');
    px(ctx, sx - 62, by - 86, 124, 52, '#2d6e46');
    px(ctx, sx - 44, by - 100, 88, 34, '#428759');
    px(ctx, sx - 60, by - 58, 28, 10, '#86bf6b');
    px(ctx, sx + 22, by - 76, 30, 10, '#a9de7a');
    px(ctx, sx - 20, by - 92, 24, 8, '#a9de7a');
    px(ctx, sx - 46, by - 44, 6, 6, '#e05346');
    px(ctx, sx + 40, by - 50, 6, 6, '#e05346');
    px(ctx, sx + 60, by - 14, 10, 14, '#36271d');

    if (opened) {
      px(ctx, sx - 24, by - 54, 48, 42, '#09140e');
      if (glint > 0) {
        const gs = Math.round(8 + glint * 16);
        px(ctx, sx - gs / 2, by - 36 - 2, gs, 4, '#fff8bf');
        px(ctx, sx - 2, by - 36 - gs / 2, 4, gs, '#fff8bf');
        px(ctx, sx - 5, by - 41, 10, 10, '#ffd166');
      }
    }
  }

  function ensureDarkTreeCache() {
    if (darkBgCache) return darkBgCache;
    darkBgCache = [];
    for (let i = 0; i < 6; i++) {
      const c = document.createElement('canvas');
      c.width = 240;
      c.height = 660;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      window.PixelArt.drawBareTreeShape(g, 110, 650, 26 + (i % 2) * 8, '#1c78e0', i + 3, 4);
      window.PixelArt.drawBareTreeShape(g, 110, 650, 26 + (i % 2) * 8, '#030812', i + 3, 0);
      darkBgCache.push(c);
    }
    return darkBgCache;
  }

  function drawDarkParallaxForest(ctx, camShift, fogAlpha, blurPx, t) {
    ctx.save();
    if (blurPx > 0.2) {
      try { ctx.filter = `blur(${blurPx.toFixed(1)}px)`; } catch { /* ignore */ }
    }
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#020c24');
    g.addColorStop(1, '#093473');
    ctx.fillStyle = g;
    ctx.fillRect(-40, -40, W + 80, H + 80);

    for (let s = 0; s < 22; s++) {
      px(ctx, (s * 173 + 40) % W, 30 + (s * 59) % 180, 4, 4, 'rgba(210, 232, 255, 0.45)');
    }
    ctx.fillStyle = 'rgba(240, 248, 235, 0.85)';
    ctx.beginPath();
    ctx.arc(980, 140, 56, 0, Math.PI * 2);
    ctx.fill();

    // Дальние ветвистые силуэты (как в игре)
    const trees = ensureDarkTreeCache();
    ctx.globalAlpha = 0.35;
    for (let i = -1; i < 10; i++) {
      const tx = Math.round(i * 170 - (camShift * 0.35) % 170);
      ctx.drawImage(trees[(i + 6) % 6], tx - 110, 40, 220, 610);
    }
    ctx.globalAlpha = 1;

    // Ближние настоящие ветвистые деревья из игры с лунной синей кромкой
    for (let i = -1; i < 8; i++) {
      const tx = Math.round(i * 220 - (camShift * 0.65) % 220);
      ctx.drawImage(trees[(i + 9) % 6], tx - 120, 0);
    }

    // Светящиеся белые глаза вдалеке (как в игре)
    [180, 460, 820, 1080].forEach((ex, idx) => {
      if (Math.sin(t * 2.2 + idx * 1.9) > -0.7) {
        px(ctx, ex, 340 + (idx % 2) * 50, 4, 5, '#ffffff');
        px(ctx, ex + 10, 340 + (idx % 2) * 50, 4, 5, '#ffffff');
      }
    });

    // Свисающие гибкие лианы в стиле игры
    [220, 640, 1060].forEach((vx, idx) => {
      const sway = Math.sin(t * 2 + idx) * 14;
      for (let s = 0; s < 10; s++) {
        const u = s / 10;
        const pxX = vx + Math.sin(u * Math.PI) * sway * 0.5 + u * sway;
        const pxY = s * 24;
        px(ctx, pxX - 4, pxY, 8, 26, '#030812');
        px(ctx, pxX - 1, pxY, 3, 26, '#1c78e0');
        if (s % 3 === 2) px(ctx, pxX + 4, pxY + 6, 10, 5, '#3388eb');
      }
    });

    // Стелющийся туман
    const fg = ctx.createLinearGradient(0, H - 280, 0, H);
    fg.addColorStop(0, 'rgba(130, 175, 225, 0)');
    fg.addColorStop(1, `rgba(130, 175, 225, ${fogAlpha})`);
    ctx.fillStyle = fg;
    ctx.fillRect(0, H - 280, W, 280);

    // Земля и тёмные корни-шипы как на 1-м уровне игры
    px(ctx, -40, H - 80, W + 80, 80, '#07090e');
    px(ctx, -40, H - 84, W + 80, 10, '#3b73b8');
    [130, 410, 860, 1140].forEach((rx) => {
      px(ctx, rx, H - 100, 10, 18, '#030812');
      px(ctx, rx + 3, H - 106, 4, 8, '#1c78e0');
      px(ctx, rx + 14, H - 96, 9, 14, '#030812');
    });
    ctx.restore();
  }

  function drawVillainSilhouettesWhiteEyes(ctx, progress, tick) {
    // Настоящие 6 спрайтов злодеев из игры в теневой маскировке, ВСЕ глаза белые (#ffffff) как в игре!
    const roster = [
      { sprite: 'skeleton', x: 170, y: 550, scale: 4.4 },
      { sprite: 'reaper', x: 325, y: 520, scale: 4.4 },
      { sprite: 'merchant', x: 475, y: 505, scale: 4.2 },
      { sprite: 'worm', x: 750, y: 505, scale: 4.2 },
      { sprite: 'puffer', x: 895, y: 520, scale: 4.4 },
      { sprite: 'goblin', x: 1030, y: 530, scale: 4.4 }
    ];
    roster.forEach((m, idx) => {
      const alpha = Math.max(0, Math.min(1, progress * 1.4 - idx * 0.06));
      if (alpha <= 0.02) return;
      const moveIn = (1 - Math.min(1, progress)) * (m.x < W / 2 ? -95 : 95);
      const mx = Math.round(m.x + moveIn);
      const my = Math.round(m.y + Math.sin(tick * 0.08 + idx) * 4);
      ctx.save();
      ctx.globalAlpha = alpha * 0.96;
      // Вызываем drawVillain с revealed = false, затем перекрываем глаза строго чистым белым цветом #ffffff
      window.PixelArt.drawVillain(ctx, mx, my, m.scale, m.sprite, false, tick + idx * 5);
      if (Math.sin((tick + idx * 5) * 0.08) > -0.85) {
        px(ctx, mx + 5 * m.scale, my + 5 * m.scale, 2 * m.scale, 2 * m.scale, '#ffffff');
        px(ctx, mx + 9 * m.scale, my + 5 * m.scale, 2 * m.scale, 2 * m.scale, '#ffffff');
      }
      ctx.restore();
    });
  }

  function play({ onComplete, isSoundOn = () => true } = {}) {
    if (activeRun) activeRun.stop(false);

    const screenCutscene = document.getElementById('screenCutscene');
    const canvas = document.getElementById('cutsceneCanvas');
    const dlgBox = document.getElementById('cutsceneDialogue');
    const dlgSpeaker = document.getElementById('cutsceneSpeaker');
    const dlgText = document.getElementById('cutsceneText');
    const btnSkip = document.getElementById('btnSkipCutscene');

    document.querySelectorAll('.screen').forEach((s) => s.classList.add('hidden'));
    document.getElementById('topbar').classList.add('hidden');
    screenCutscene.classList.remove('hidden');

    const ctx = canvas.getContext('2d');
    const audio = createAudioController(isSoundOn);

    let rafId = null;
    let tick = 0;
    const startMs = performance.now();
    const triggered = new Set();

    let currentFullText = '';
    let lineStartMs = 0;

    function fireOnce(id, fn) {
      if (!triggered.has(id)) {
        triggered.add(id);
        fn();
      }
    }

    function setDialogue(speaker, text) {
      if (!text) {
        currentFullText = '';
        dlgBox.classList.add('hidden');
        return;
      }
      dlgSpeaker.textContent = speaker ? `* ${speaker}` : '';
      currentFullText = text;
      lineStartMs = performance.now();
      dlgText.textContent = '';
      dlgBox.classList.remove('hidden');
    }

    function updateDialogueTypewriter(now) {
      if (!currentFullText) return;
      // Спокойный темп печатной машинки (~28 символов/сек)
      const chars = Math.min(currentFullText.length, Math.floor(((now - lineStartMs) / 1000) * 28) + 2);
      dlgText.textContent = currentFullText.slice(0, chars);
    }

    function stop(triggerCallback = true) {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKey);
      btnSkip.removeEventListener('click', onSkip);
      audio.stopAll();
      setDialogue('', '');
      screenCutscene.classList.add('hidden');
      activeRun = null;
      if (triggerCallback && typeof onComplete === 'function') onComplete();
    }

    function onSkip() { stop(true); }
    function onKey(e) {
      if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        stop(true);
      }
    }

    btnSkip.addEventListener('click', onSkip);
    window.addEventListener('keydown', onKey);

    function frame(now) {
      tick += 1;
      const t = (now - startMs) / 1000;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);
      updateDialogueTypewriter(now);

      // ===== СЦЕНА 1: Лесная тропа. Яркий день и тёплый домик (0.0 - 2.8с) =====
      if (t < 2.8) {
        fireOnce('s1', () => {
          setDialogue('', '');
          audio.playBirdsAndCalm();
        });
        const p = t / 2.8;
        const swayY = Math.sin(t * 7.0) * 4;
        ctx.save();
        ctx.translate(0, swayY);

        drawBrightGameForestBg(ctx, t, t * 18);
        drawWarmHouse(ctx, 645, 466, t);

        ctx.fillStyle = '#a87d4c';
        ctx.beginPath();
        ctx.moveTo(475, H + 20);
        ctx.lineTo(805, H + 20);
        ctx.lineTo(682, 466);
        ctx.lineTo(608, 466);
        ctx.closePath();
        ctx.fill();
        px(ctx, 595, 580, 12, 6, '#7a5a38');
        px(ctx, 665, 625, 16, 7, '#7a5a38');
        px(ctx, 618, 520, 10, 5, '#8c6740');

        const heroY = 675 - p * 125;
        const heroScale = 4.3 - p * 1.1;
        drawHeroBack(ctx, 640 + Math.sin(t * 3) * 4, heroY, heroScale, t * 9);
        ctx.restore();
      }

      // ===== СЦЕНА 2: Появление знака «!?» и поворот к кусту (2.8 - 5.8с) =====
      else if (t < 5.8) {
        const lt = t - 2.8;
        fireOnce('s2', () => {
          audio.playDing();
          setDialogue('Тень', '«Что это?..»');
          audio.speak('Что это?', 'hero');
        });

        const zoom = lt < 1.2 ? 1 + (lt / 1.2) * 0.25 : 1.25;
        const panX = lt > 1.4 ? Math.min(1, (lt - 1.4) / 1.2) * 250 : 0;

        ctx.save();
        ctx.translate(W / 2 - panX, H / 2);
        ctx.scale(zoom, zoom);
        ctx.translate(-W / 2, -H / 2);

        drawBrightGameForestBg(ctx, t, 45);
        px(ctx, 500, 466, 260, 290, '#a87d4c');

        // Настоящий спрайт ГГ из игры
        drawGameHero(ctx, 580, 580, 5.2, { tick });

        if (lt < 2.1) {
          const signY = 445 + Math.sin(t * 12) * 7;
          ctx.fillStyle = 'rgba(255, 225, 95, 0.42)';
          ctx.beginPath();
          ctx.arc(580, signY, 36, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#07090f';
          ctx.font = 'bold 46px "Pixelify Sans", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('!?', 583, signY + 15);
          ctx.fillStyle = '#ffd166';
          ctx.fillText('!?', 580, signY + 12);
          ctx.textAlign = 'left';
        }

        const bushShake = lt > 1.4 ? Math.sin(t * 42) * 8 : Math.sin(t * 10) * 2;
        drawDetailedBush(ctx, 935, 585, bushShake, false, 0);
        ctx.restore();
      }

      // ===== СЦЕНА 3: Куст и ловушка (5.8 - 9.2с) =====
      else if (t < 9.2) {
        const lt = t - 5.8;
        fireOnce('s3a', () => {
          setDialogue('Тень', '«Так…»');
          audio.speak('Так...', 'hero');
        });
        if (lt >= 1.25) {
          fireOnce('s3b', () => {
            setDialogue('', '');
            audio.playTrap();
          });
        }

        let shakeX = 0;
        let shakeY = 0;
        if (lt >= 1.6 && lt < 2.25) {
          shakeX = (Math.random() - 0.5) * 24;
          shakeY = (Math.random() - 0.5) * 22;
        }

        ctx.save();
        ctx.translate(shakeX, shakeY);
        drawBrightGameForestBg(ctx, t, 85);

        const bushOpened = lt >= 0.7;
        const glint = bushOpened && lt < 1.6 ? Math.abs(Math.sin(t * 15)) : 0;
        drawDetailedBush(ctx, 800, 580, lt > 1.25 && lt < 1.7 ? Math.sin(t * 45) * 8 : 0, bushOpened, glint);

        const heroX = lt < 1.1 ? 430 + (lt / 1.1) * 225 : 655;
        const trapped = lt >= 1.5;
        drawGameHero(ctx, heroX, 585, 5.2, {
          mode: lt < 1.1 ? 'run' : 'idle',
          animPhase: t * 8,
          trapped,
          tick
        });

        if (lt >= 1.25 && lt < 1.5) {
          const dropY = -100 + ((lt - 1.25) / 0.25) * 535;
          ctx.strokeStyle = '#a87d4c';
          ctx.lineWidth = 4;
          ctx.strokeRect(600, dropY, 110, 100);
        }
        ctx.restore();

        if (lt > 2.4) {
          const fade = Math.min(1, (lt - 2.4) / 0.85);
          ctx.fillStyle = `rgba(0, 0, 0, ${fade.toFixed(2)})`;
          ctx.fillRect(0, 0, W, H);
        }
      }

      // ===== СЦЕНА 4: Появление Кирила Юрьевича (9.2 - 19.2с — медленные диалоги!) =====
      else if (t < 19.2) {
        const lt = t - 9.2;
        if (lt >= 0.7) {
          fireOnce('s4a', () => {
            audio.playVillainTheme();
            setDialogue('Кирил Юрьевич (Преподаватель по ОРГ)', '«Попался. Победи моих подопечных и найди выход — получишь автомат.»');
            audio.speak('Попался. Победи моих подопечных и найди выход — получишь автомат.', 'villain');
          });
        }
        if (lt >= 5.6) {
          fireOnce('s4b', () => {
            setDialogue('Тень (барахтаясь в сетке)', '«Какой автомат?!»');
            audio.speak('Какой автомат?!', 'hero');
          });
        }
        if (lt >= 7.7) {
          fireOnce('s4c', () => {
            setDialogue('Кирил Юрьевич', '«Начинаем.»');
            audio.speak('Начинаем.', 'villain');
            audio.playSnapAndSleep();
          });
        }

        const panUp = lt < 1.2 ? (1 - lt / 1.2) * 170 : 0;
        ctx.save();
        ctx.translate(0, panUp * 0.35);
        drawDarkParallaxForest(ctx, t * 22, 0.34, 0, t);

        const spotAlpha = Math.min(0.45, lt * 0.6);
        const beam = ctx.createRadialGradient(780, 290, 30, 780, 350, 270);
        beam.addColorStop(0, `rgba(180, 218, 255, ${spotAlpha.toFixed(2)})`);
        beam.addColorStop(1, 'rgba(180, 218, 255, 0)');
        ctx.fillStyle = beam;
        ctx.fillRect(0, -100, W, H + 150);

        const villainX = 656;
        const villainY = 195 + Math.round(panUp * 0.8) + Math.round(Math.sin(t * 2.5) * 4);
        drawMatrix(ctx, villainX, villainY, 10.5, TEACHER_SHADOW_CHIBI, TEACHER_SHADOW_PAL);

        if (lt >= 7.7) {
          const st = lt - 7.7;
          if (st < 0.4) {
            px(ctx, 738, villainY + 145, 22, 6, '#e2f1ff');
            px(ctx, 746, villainY + 137, 6, 22, '#e2f1ff');
          }
          for (let d = 0; d < 12; d++) {
            const dx = 740 - st * 170 + Math.sin(d * 2.1 + t * 4) * 55;
            const dy = villainY + 145 + d * 12 + Math.cos(d + t * 3) * 18;
            ctx.fillStyle = `rgba(120, 155, 220, ${Math.max(0, 0.55 - st * 0.22)})`;
            ctx.beginPath();
            ctx.arc(dx, dy, 16 + d * 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        drawGameHero(ctx, 300, 560, 5.0, {
          trapped: true,
          sleepy: lt >= 8.3,
          tick
        });
        ctx.restore();

        if (lt < 0.5) {
          ctx.fillStyle = `rgba(0, 0, 0, ${(1 - lt / 0.5).toFixed(2)})`;
          ctx.fillRect(0, 0, W, H);
        } else if (lt > 8.8) {
          const sleepFade = Math.min(1, (lt - 8.8) / 1.0);
          ctx.fillStyle = `rgba(0, 0, 0, ${sleepFade.toFixed(2)})`;
          ctx.fillRect(0, 0, W, H);
        }
      }

      // ===== СЦЕНА 5: Пробуждение в тёмном лесу (19.2 - 26.8с) =====
      else if (t < 26.8) {
        const lt = t - 19.2;
        fireOnce('s5a', () => {
          audio.playAwakeSuspence();
          setDialogue('Тень', '«Где я?..»');
          audio.speak('Где я?', 'hero');
        });
        if (lt >= 2.5) {
          fireOnce('s5b', () => {
            setDialogue('Кирил Юрьевич (за кадром)', '«Победи их — и найдёшь выход.»');
            audio.speak('Победи их — и найдёшь выход.', 'villain');
          });
        }
        if (lt >= 5.3) {
          fireOnce('s5c', () => {
            setDialogue('', '');
            audio.playFinaleChord();
          });
        }

        const blurPx = lt < 1.6 ? (1 - lt / 1.6) * 6 : 0;
        const zoomOut = lt > 3.6 && lt < 5.3 ? 1.15 - ((lt - 3.6) / 1.7) * 0.15 : (lt <= 3.6 ? 1.15 : 1.0);

        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.scale(zoomOut, zoomOut);
        ctx.translate(-W / 2, -H / 2);

        drawDarkParallaxForest(ctx, 400 + t * 18, 0.36, blurPx, t);

        if (lt > 1.4) {
          drawVillainSilhouettesWhiteEyes(ctx, Math.min(1, (lt - 1.4) / 2.2), tick);
        }

        const standProg = Math.min(1, lt / 1.0);
        drawGameHero(ctx, W / 2, 640 + (1 - standProg) * 18, 5.0, {
          facingLeft: Math.sin(t * 2.5) > 0,
          tick
        });
        ctx.restore();

        const vig = ctx.createRadialGradient(W / 2, H / 2, 180, W / 2, H / 2, 780);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(0,0,0,0.82)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);

        if (lt < 0.8) {
          ctx.fillStyle = `rgba(0, 0, 0, ${(1 - lt / 0.8).toFixed(2)})`;
          ctx.fillRect(0, 0, W, H);
        }

        if (lt >= 5.25) {
          const ft = lt - 5.25;
          if (ft < 0.45) {
            ctx.fillStyle = `rgba(255, 255, 255, ${(1 - ft / 0.45).toFixed(2)})`;
            ctx.fillRect(0, 0, W, H);
          }
          const titleAlpha = Math.min(1, ft / 0.4);
          ctx.save();
          ctx.globalAlpha = titleAlpha;
          ctx.fillStyle = 'rgba(4, 7, 14, 0.84)';
          ctx.fillRect(0, 210, W, 240);
          ctx.strokeStyle = '#73989e';
          ctx.lineWidth = 4;
          ctx.strokeRect(120, 214, W - 240, 232);

          ctx.textAlign = 'center';
          ctx.fillStyle = '#07090f';
          ctx.font = 'bold 74px "Pixelify Sans", monospace';
          ctx.fillText('ТЕНИ ЛЕСА', W / 2 + 5, 310);
          ctx.fillStyle = '#e8f5f7';
          ctx.fillText('ТЕНИ ЛЕСА', W / 2, 305);

          ctx.fillStyle = '#ffd166';
          ctx.font = 'bold 42px "Pixelify Sans", monospace';
          ctx.fillText('ЦЕННОСТНЫЕ ВЫЗОВЫ', W / 2, 368);

          ctx.fillStyle = '#9eb2c2';
          ctx.font = 'bold 22px "PT Sans", sans-serif';
          ctx.fillText('ОРГ • Семинар 6 • Испытание Кирила Юрьевича', W / 2, 418);
          ctx.textAlign = 'left';
          ctx.restore();
        }
      } else {
        stop(true);
        return;
      }

      rafId = requestAnimationFrame(frame);
    }

    activeRun = { stop };
    rafId = requestAnimationFrame(frame);
  }

  return { play };
})();
