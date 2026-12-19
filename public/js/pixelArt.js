/**
 * Пиксель-арт рендерер на Canvas, вдохновлённый референсами пользователя:
 * - Спрайты студентов 16x32 + опциональный красный плащ (Cloaks)
 * - Питомцы-спутники: Чёрный кот в цилиндре, Летучая мышь, Кобра, Дух памяти
 * - Уютная комната студента с учебником ОРГ, зельем и ноутбуком (Лобби)
 * - Поляна с небом, облаками, горами, многослойным деревом и кустами (Акт I–III)
 */

window.PixelArt = (function () {
  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawHeroSprite(ctx, x, y, scale, avatar, hasCloak) {
    const s = scale || 2;
    const hair = avatar ? avatar.hair : '#5a3825';
    const shirt = avatar ? avatar.shirt : '#3a6ea5';
    const accent = avatar ? avatar.accent : '#f4c542';
    const skin = '#f7d5b2';

    // Тень
    px(ctx, x + 2 * s, y + 15 * s, 8 * s, 2 * s, 'rgba(0,0,0,0.28)');

    // Красный плащ позади (по референсу Cloaks)
    if (hasCloak) {
      px(ctx, x + 1 * s, y + 7 * s, 10 * s, 7 * s, '#470d16');
      px(ctx, x + 1.5 * s, y + 7.5 * s, 9 * s, 6 * s, '#8c1d2b');
      px(ctx, x + 2.5 * s, y + 8 * s, 2 * s, 5 * s, '#b8293d');
    }

    // Обводка головы
    px(ctx, x + 2 * s, y, 8 * s, 7 * s, '#1f140e');
    px(ctx, x + 3 * s, y + 1 * s, 6 * s, 5 * s, skin);
    // Волосы
    px(ctx, x + 2 * s, y, 8 * s, 2 * s, hair);
    px(ctx, x + 2 * s, y + 2 * s, 1 * s, 2 * s, hair);
    px(ctx, x + 9 * s, y + 2 * s, 1 * s, 2 * s, hair);
    // Глаза
    px(ctx, x + 4 * s, y + 3 * s, 1 * s, 2 * s, '#1f140e');
    px(ctx, x + 7 * s, y + 3 * s, 1 * s, 2 * s, '#1f140e');
    // Тело
    px(ctx, x + 2 * s, y + 7 * s, 8 * s, 5 * s, '#1f140e');
    px(ctx, x + 3 * s, y + 7 * s, 6 * s, 4 * s, shirt);
    px(ctx, x + 5 * s, y + 8 * s, 2 * s, 2 * s, accent);
    // Застёжка плаща на плечах
    if (hasCloak) {
      px(ctx, x + 2 * s, y + 7 * s, 2 * s, 2 * s, '#8c1d2b');
      px(ctx, x + 8 * s, y + 7 * s, 2 * s, 2 * s, '#8c1d2b');
    }
    // Ноги
    px(ctx, x + 3 * s, y + 12 * s, 2 * s, 4 * s, '#2f3542');
    px(ctx, x + 7 * s, y + 12 * s, 2 * s, 4 * s, '#2f3542');
  }

  function drawPetSprite(ctx, x, y, scale, petId, tick) {
    const s = scale || 1.6;
    const t = tick || 0;
    const hover = Math.sin(t * 0.14) * 2;

    if (petId === 'bat') {
      const flap = Math.sin(t * 0.35) > 0 ? 0 : 1.5 * s;
      // Крылья летучей мыши
      px(ctx, x, y + 2 * s + flap, 3 * s, 4 * s, '#18181f');
      px(ctx, x + 9 * s, y + 2 * s + flap, 3 * s, 4 * s, '#18181f');
      px(ctx, x + 2 * s, y + 1 * s, 8 * s, 4 * s, '#22222c');
      // Тело и ушки
      px(ctx, x + 4 * s, y, 1.5 * s, 2 * s, '#111');
      px(ctx, x + 6.5 * s, y, 1.5 * s, 2 * s, '#111');
      px(ctx, x + 4 * s, y + 2 * s, 4 * s, 5 * s, '#14141a');
      // Красные глаза
      px(ctx, x + 4.5 * s, y + 3 * s, 1 * s, 1 * s, '#ff3b4e');
      px(ctx, x + 6.5 * s, y + 3 * s, 1 * s, 1 * s, '#ff3b4e');
      return;
    }

    if (petId === 'snake') {
      // Тень
      px(ctx, x + 1 * s, y + 9 * s, 9 * s, 1.5 * s, 'rgba(0,0,0,0.28)');
      // Туловище кобры
      px(ctx, x + 3 * s, y + 5 * s, 6 * s, 4 * s, '#2c2219');
      px(ctx, x + 4 * s, y + 6 * s, 4 * s, 3 * s, '#856b43');
      px(ctx, x + 4 * s, y + 6.5 * s, 2 * s, 2.5 * s, '#e8c458'); // жёлтое брюшко
      // Голова
      px(ctx, x + 2 * s, y + 2 * s, 5 * s, 4 * s, '#2c2219');
      px(ctx, x + 2.5 * s, y + 2.5 * s, 4 * s, 3 * s, '#967c52');
      px(ctx, x + 3 * s, y + 3.5 * s, 1 * s, 1 * s, '#ffd166');
      // Розовый язычок
      px(ctx, x + 0.5 * s, y + 4.5 * s, 2 * s, 1 * s, '#ff6b9d');
      // Хвостик
      px(ctx, x + 9 * s, y + 6.5 * s, 1.5 * s, 2 * s, '#5c492c');
      return;
    }

    if (petId === 'ghost') {
      const gy = y + hover;
      // Милый пиксельный призрак (по мотивам набора иконок)
      px(ctx, x + 2 * s, gy + 1 * s, 7 * s, 8 * s, '#3b2421');
      px(ctx, x + 3 * s, gy + 2 * s, 5 * s, 6 * s, '#fdf2e9');
      px(ctx, x + 2.5 * s, gy + 8 * s, 2 * s, 1.5 * s, '#fdf2e9');
      px(ctx, x + 6.5 * s, gy + 8 * s, 2 * s, 1.5 * s, '#fdf2e9');
      px(ctx, x + 4 * s, gy + 4 * s, 1 * s, 1.5 * s, '#3b2421');
      px(ctx, x + 6.5 * s, gy + 4 * s, 1 * s, 1.5 * s, '#3b2421');
      return;
    }

    // По умолчанию: Чёрный кот в цилиндре (@Zyuriri1)
    const cy = y + (Math.abs(Math.sin(t * 0.12)) < 0.2 ? -2 : 0);
    px(ctx, x + 2 * s, y + 10 * s, 7 * s, 1.5 * s, 'rgba(0,0,0,0.25)');
    // Цилиндр
    px(ctx, x + 4 * s, cy, 3 * s, 2.5 * s, '#262933');
    px(ctx, x + 3 * s, cy + 2 * s, 5 * s, 1 * s, '#454a5c');
    // Ушки и голова котика
    px(ctx, x + 2 * s, cy + 2.5 * s, 1.5 * s, 2 * s, '#181820');
    px(ctx, x + 7.5 * s, cy + 2.5 * s, 1.5 * s, 2 * s, '#181820');
    px(ctx, x + 2 * s, cy + 3.5 * s, 7 * s, 4 * s, '#181820');
    // Золотые глаза
    px(ctx, x + 3 * s, cy + 5 * s, 1.5 * s, 1.5 * s, '#ffb703');
    px(ctx, x + 6.5 * s, cy + 5 * s, 1.5 * s, 1.5 * s, '#ffb703');
    // Тело и хвост
    px(ctx, x + 3 * s, cy + 7.5 * s, 5 * s, 3 * s, '#181820');
    px(ctx, x + 8 * s, cy + 6.5 * s, 2 * s, 2 * s, '#181820');
  }

  function drawGoblinSprite(ctx, x, y, scale) {
    const s = scale || 2;
    px(ctx, x + 2 * s, y + 1 * s, 9 * s, 7 * s, '#132414');
    px(ctx, x + 3 * s, y + 2 * s, 7 * s, 5 * s, '#45a853');
    px(ctx, x + 4 * s, y + 2 * s, 4 * s, 2 * s, '#7ae667');
    px(ctx, x + 10 * s, y + 3 * s, 4 * s, 2 * s, '#368a42');
    px(ctx, x, y + 4 * s, 3 * s, 2 * s, '#5cd669');
    px(ctx, x + 4 * s, y + 4 * s, 1.5 * s, 1.5 * s, '#111');
    px(ctx, x + 4 * s, y + 8 * s, 6 * s, 5 * s, '#132414');
    px(ctx, x + 5 * s, y + 8 * s, 4 * s, 4 * s, '#388e44');
    px(ctx, x + 5 * s, y + 13 * s, 1.5 * s, 3 * s, '#1c4a22');
    px(ctx, x + 7.5 * s, y + 13 * s, 1.5 * s, 3 * s, '#1c4a22');
  }

  function drawDetailedTree(ctx, x, y) {
    // Ствол с корнями (как на референсе №8)
    px(ctx, x + 18, y + 58, 16, 26, '#5c3824');
    px(ctx, x + 14, y + 76, 24, 8, '#4a2b1a');
    px(ctx, x + 22, y + 60, 6, 22, '#8a583b');
    // Ярусы листвы
    px(ctx, x + 4, y + 28, 44, 34, '#214d2c');
    px(ctx, x + 8, y + 14, 36, 36, '#337a3f');
    px(ctx, x + 14, y + 4, 24, 26, '#57a84f');
    px(ctx, x + 16, y + 8, 16, 12, '#88cf6b');
  }

  function drawCozyRoomScene(ctx, w, h, players, avatars, tick) {
    px(ctx, 0, 0, w, 92, '#7d8a64');
    px(ctx, 0, 92, w, h - 92, '#c88b4b');
    for (let y = 104; y < h; y += 18) {
      px(ctx, 0, y, w, 2, '#9e6632');
    }
    px(ctx, w - 210, 92, 210, h - 92, '#d8c29d');
    for (let tx = w - 210; tx < w; tx += 24) {
      px(ctx, tx, 92, 2, h - 92, '#bfa57c');
    }
    px(ctx, 180, 18, 56, 74, '#6b4222');
    px(ctx, 186, 24, 44, 62, '#e8cb8b');
    px(ctx, 270, 22, 34, 34, '#243a5e');
    px(ctx, 282, 32, 8, 8, '#7ad7f0');

    // Книжная полка с учебником ОРГ и свитками
    px(ctx, 24, 36, 90, 90, '#4a2b14');
    px(ctx, 30, 44, 78, 18, '#6e4220');
    px(ctx, 30, 72, 78, 18, '#6e4220');
    px(ctx, 34, 46, 12, 16, '#b52b3b');
    px(ctx, 48, 48, 10, 14, '#2f65a8');
    px(ctx, 60, 46, 12, 16, '#e6a925');
    // Синяя баночка зелья внимания на полке (из референса №7)
    px(ctx, 84, 75, 10, 12, '#3fc1f0');
    px(ctx, 86, 72, 6, 4, '#c48f5a');

    // Стол с ноутбуком и книгой
    px(ctx, 420, 118, 120, 56, '#7a4b25');
    px(ctx, 426, 124, 108, 40, '#f3e5c0');
    px(ctx, 460, 128, 36, 22, '#222b3d');
    px(ctx, 463, 131, 30, 16, '#62c4ff');

    px(ctx, 34, 146, 120, 68, '#b54444');
    px(ctx, 42, 154, 104, 52, '#d97b66');

    const list = (players || []).slice(0, 10);
    list.forEach((p, idx) => {
      const av = avatars.find((a) => a.id === p.avatarId) || avatars[0];
      const baseX = 145 + (idx % 5) * 95;
      const baseY = idx < 5 ? 110 : 165;
      const bob = Math.sin(tick * 0.08 + idx) * 2;
      drawHeroSprite(ctx, baseX, baseY + bob, 2.2, av, p.hasCloak);
      if (p.petId) {
        drawPetSprite(ctx, baseX + 28, baseY + 14, 1.6, p.petId, tick + idx * 9);
      }
      ctx.fillStyle = '#22160c';
      ctx.fillRect(baseX - 8, baseY - 16, 62, 13);
      ctx.fillStyle = '#fdf0c9';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText(p.name.slice(0, 9), baseX - 5, baseY - 6);
    });
  }

  function drawOutdoorScene(ctx, w, h, mode, players, avatars, tick) {
    px(ctx, 0, 0, w, 70, '#3e77c9');
    px(ctx, 0, 70, w, 96, '#639ee6');

    const cloudOffset = (tick * 0.3) % (w + 120);
    [60, 290, 540].forEach((cx, i) => {
      const x = (cx + cloudOffset) % (w + 100) - 80;
      const y = 26 + i * 22;
      px(ctx, x, y, 76, 18, '#c7f9ff');
      px(ctx, x + 12, y - 6, 52, 8, '#e3fcff');
    });

    ctx.fillStyle = '#36588f';
    ctx.beginPath();
    ctx.moveTo(0, 166);
    ctx.lineTo(130, 96);
    ctx.lineTo(250, 166);
    ctx.lineTo(390, 86);
    ctx.lineTo(540, 166);
    ctx.lineTo(680, 102);
    ctx.lineTo(w, 166);
    ctx.closePath();
    ctx.fill();

    // Дерево слева (по референсу №8)
    drawDetailedTree(ctx, 18, 86);

    px(ctx, 0, 166, w, 14, '#79d94f');
    px(ctx, 0, 180, w, h - 180, '#6b4226');
    px(ctx, 0, 178, w, 4, '#419432');

    [90, 350, 620].forEach((bx) => {
      px(ctx, bx, 134, 46, 32, '#1f4f23');
      px(ctx, bx + 4, 130, 38, 28, '#398f3c');
      px(ctx, bx + 8, 132, 24, 14, '#74d94f');
    });

    const lead = (players && players[0]) || { avatarId: 'scholar', petId: 'cat', hasCloak: true };
    const leadAv = avatars.find((a) => a.id === lead.avatarId) || avatars[0];

    if (mode === 'act1') {
      drawHeroSprite(ctx, 180, 128, 2.5, leadAv, lead.hasCloak);
      drawPetSprite(ctx, 146, 142, 1.8, lead.petId || 'cat', tick);
      drawGoblinSprite(ctx, 520, 130, 2.5);
      px(ctx, 192, 98, 22, 22, '#fff');
      ctx.fillStyle = '#111';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('?', 199, 114);
    } else if (mode === 'act2') {
      const list = (players || []).slice(0, 8);
      list.forEach((p, idx) => {
        const av = avatars.find((a) => a.id === p.avatarId) || avatars[0];
        const x = 110 + idx * 66;
        const bob = Math.sin(tick * 0.1 + idx) * 2;
        drawHeroSprite(ctx, x, 132 + bob, 2, av, p.hasCloak);
        if (p.petId) {
          drawPetSprite(ctx, x + 22, 146, 1.4, p.petId, tick + idx * 7);
        }
      });
      drawGoblinSprite(ctx, w - 88, 130, 2.4);
    } else {
      drawHeroSprite(ctx, 150, 128, 2.6, leadAv, lead.hasCloak);
      drawPetSprite(ctx, 114, 142, 1.9, lead.petId || 'cat', tick);
      drawGoblinSprite(ctx, 540, 118, 3);
    }
  }

  function renderAvatarThumbnail(canvas, avatar, hasCloak) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawHeroSprite(ctx, 8, 4, 2, avatar, hasCloak);
  }

  function renderPetThumbnail(canvas, petId) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawPetSprite(ctx, 6, 8, 2.4, petId, 0);
  }

  function renderGoblinIcon(canvas) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGoblinSprite(ctx, 6, 6, 2.3);
  }

  return {
    drawCozyRoomScene,
    drawOutdoorScene,
    renderAvatarThumbnail,
    renderPetThumbnail,
    renderGoblinIcon
  };
})();
