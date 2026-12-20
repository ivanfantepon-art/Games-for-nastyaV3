/**
 * Детализированный пиксельный рендерер для «ОРГ: Тени Леса»:
 * - Крупные детализированные модельки (scale = 3 на карте и в бою)
 * - Многослойный атмосферный лес с корой, корнями, мхом, травой, светлячками и туманом
 * - Пиксельный Свиток с красной лентой 1-в-1 по референсу (для HUD и боя)
 * - Уникальные Undertale-атаки для всех 6 злодеев
 */
window.PixelArt = (function () {
  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawMatrix(ctx, x, y, scale, rows, palette) {
    const baseX = Math.round(x);
    const baseY = Math.round(y);
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      const y0 = baseY + Math.round(r * scale);
      const y1 = baseY + Math.round((r + 1) * scale);
      const chH = y1 - y0;
      if (chH <= 0) continue;
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch !== '.' && palette[ch]) {
          const x0 = baseX + Math.round(c * scale);
          const x1 = baseX + Math.round((c + 1) * scale);
          const chW = x1 - x0;
          if (chW > 0) {
            ctx.fillStyle = palette[ch];
            ctx.fillRect(x0, y0, chW, chH);
          }
        }
      }
    }
  }

  // ===== ПИКСЕЛЬНЫЙ СВИТОК С КРАСНОЙ ЛЕНТОЙ (1-в-1 по приложенному скрину) =====
  const SCROLL_PALETTE = {
    K: '#4f2c12', // тёмно-коричневый контур
    Y: '#f2dc88', // светлый пергамент
    y: '#d6a656', // тень пергамента
    D: '#9c5a25', // скрученный край свитка
    d: '#6e3914', // глубина свитка
    R: '#c92a1d', // красная лента
    r: '#780e0a'  // тень красной ленты
  };

  const SCROLL_LOST_PALETTE = {
    K: '#292d36',
    Y: '#575f70',
    y: '#414857',
    D: '#303642',
    d: '#1e222b',
    R: '#4b3b42',
    r: '#2e2228'
  };

  const SCROLL_MATRIX = [
    '........KKKKKK..',
    '.......KYYYYYYK.',
    '......KYYYYYYYYK',
    '.....KYYYYYYYDyK',
    '....KRRRRYYYDDyK',
    '...KRRRRRRRYDyK.',
    '..KYYrrRRRRKKK..',
    '.KYYYYrRRRrRK...',
    'KDDDDYYyRRrRK...',
    'KDddDYYyKrrK....',
    'KDDDYYYYK.KK....',
    'KDdDYYYKK.......',
    'KDDyYYK.........',
    '.KKKKK..........'
  ];

  function drawScrollIcon(canvas, active) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawMatrix(ctx, 1, 1, 1.5, SCROLL_MATRIX, active ? SCROLL_PALETTE : SCROLL_LOST_PALETTE);
  }

  // ===== ГЛАВНЫЙ ГЕРОЙ: маленький тёмный силуэт со светящимися белыми глазами =====
  const HERO_PALETTE = {
    B: '#07090f',
    S: '#4e678f',
    s: '#233047',
    W: '#ffffff',
    E: '#cfe7ff'
  };

  const HERO_IDLE_A = [
    '....SSSSSS....',
    '...SBBBBBBBS..',
    '..SBsBBBBBsBS.',
    '..SBBWWBBWWBS.',
    '..SBBBBBBBBBS.',
    '...SBBBBBBBS..',
    '..SSBBBBBBBSS.',
    '.SBsBBBBBBBsBS',
    '.SB.SBBBBBS.BS',
    '....SBBBBBS...',
    '....SBBsBBS...',
    '....SB..BBS...',
    '....SS..SSS...'
  ];
  const HERO_IDLE_B = [
    '..............',
    '....SSSSSS....',
    '...SBBBBBBBS..',
    '..SBsBBBBBsBS.',
    '..SBBEEBBEEBS.',
    '..SBBBBBBBBBS.',
    '..SSBBBBBBBSS.',
    '.SBsBBBBBBBsBS',
    '.SB.SBBBBBS.BS',
    '....SBBBBBS...',
    '....SBBsBBS...',
    '....SB..BBS...',
    '....SS..SSS...'
  ];
  const HERO_IDLE_BLINK = [
    '..............',
    '....SSSSSS....',
    '...SBBBBBBBS..',
    '..SBsBBBBBsBS.',
    '..SBBBBBBBBBS.',
    '..SBBBBBBBBBS.',
    '..SSBBBBBBBSS.',
    '.SBsBBBBBBBsBS',
    '.SB.SBBBBBS.BS',
    '....SBBBBBS...',
    '....SBBsBBS...',
    '....SB..BBS...',
    '....SS..SSS...'
  ];
  const HERO_RUN_1 = [
    '....SSSSSS....',
    '...SBBBBBBBS..',
    '..SBsBBBBBsBS.',
    '..SBBWWBBWWBS.',
    '...SBBBBBBBBS.',
    '.SSSBBBBBBBS..',
    'SBsBBBBBBBBSS.',
    '.SS.SBBBBBS.BS',
    '....SBBBBBS...',
    '...SBBs.SBBS..',
    '..SSBB....BBS.',
    '..SSS.....SSS.',
    '..............'
  ];
  const HERO_RUN_2 = [
    '..............',
    '....SSSSSS....',
    '...SBBBBBBBS..',
    '..SBsBBBBBsBS.',
    '..SBBWWBBWWBS.',
    '...SBBBBBBBBS.',
    '..SSBBBBBBBSS.',
    '..SBsBBBBBsBS.',
    '....SBBBBBS...',
    '....SBBsBBS...',
    '....SBB.BBS...',
    '....SSS..SS...',
    '....SS........'
  ];
  const HERO_RUN_3 = [
    '....SSSSSS....',
    '...SBBBBBBBS..',
    '..SBsBBBBBsBS.',
    '..SBBWWBBWWBS.',
    '...SBBBBBBBBS.',
    '..SSBBBBBBBSS.',
    '.SB.SBBBBBsBS.',
    '....SBBBBBS.BS',
    '....SBBBBBS...',
    '...SBBS.SBBs..',
    '..SBBS...BBSS.',
    '..SSS.....SSS.',
    '..............'
  ];
  const HERO_RUN_4 = [
    '..............',
    '....SSSSSS....',
    '...SBBBBBBBS..',
    '..SBsBBBBBsBS.',
    '..SBBWWBBWWBS.',
    '...SBBBBBBBBS.',
    '..SSBBBBBBBSS.',
    '..SBsBBBBBsBS.',
    '....SBBBBBS...',
    '....SBBsBBS...',
    '....SB..BBS...',
    '....SS..SSS...',
    '........SS....'
  ];
  const HERO_JUMP_UP = [
    '....SSSSSS....',
    '...SBBBBBBBS..',
    '..SBBWWBBWWBS.',
    '..SBsBBBBBsBS.',
    '..SBBBBBBBBBS.',
    '...SBBBBBBBS..',
    '..SSBBBBBBBSS.',
    '.SB.SBBBBBS.BS',
    '.S..SBBBBBS..S',
    '....SBBsBBS...',
    '...SSBB.BBSS..',
    '...SSS...SSS..',
    '..............'
  ];
  const HERO_JUMP_APEX = [
    '....SSSSSS....',
    '...SBBBBBBBS..',
    '..SBsBBBBBsBS.',
    '..SBBWWBBWWBS.',
    '..SBBBBBBBBBS.',
    '.SSSBBBBBBBSSS',
    'SB..SBBBBBS..B',
    '....SBBBBBS...',
    '...SSBBsBBSS..',
    '...SS.....SS..',
    '..............',
    '..............',
    '..............'
  ];
  const HERO_FALL = [
    '.SS.SSSSSS.SS.',
    'SB.SBBBBBBBS.B',
    'S..SBsBBBBBsBS',
    '...SBBWWBBWWBS',
    '...SBBBBBBBBBS',
    '..SSBBBBBBBSS.',
    '..S.SBBBBBS.S.',
    '....SBBBBBS...',
    '....SBBsBBS...',
    '....SBB.BBS...',
    '....SB...BS...',
    '....SS...SS...',
    '..............'
  ];
  const HERO_LAND = [
    '..............',
    '..............',
    '....SSSSSS....',
    '...SBBBBBBBS..',
    '..SBsBBBBBsBS.',
    '..SBBWWBBWWBS.',
    '..SBBBBBBBBBS.',
    '.SSSBBBBBBBSSS',
    'SBsBBBBBBBBBsB',
    'SS..SBBsBBS..S',
    '...SSBB.BBSS..',
    '...SSS...SSS..',
    '...SS.....SS..'
  ];
  const HERO_VINE_A = [
    '...SS....SS...',
    '..SBSSSSSSBS..',
    '..SBBBBBBBBBS.',
    '..SBBWWBBWWBS.',
    '..SBBBBBBBBBS.',
    '...SBBBBBBBS..',
    '...SBBBBBBBS..',
    '...SBBBBBBBS..',
    '....SBBBBBS...',
    '....SB..BBS...',
    '....SS..SSS...',
    '..............',
    '..............'
  ];
  const HERO_VINE_B = [
    '....SS..SS....',
    '...SBS..SBS...',
    '..SBBBBBBBBBS.',
    '..SBBWWBBWWBS.',
    '..SBBBBBBBBBS.',
    '...SBBBBBBBS..',
    '..SSBBBBBBBSS.',
    '..S.SBBBBBS...',
    '....SBBBBBS...',
    '...SSB...BBS..',
    '...SS.....SS..',
    '..............',
    '..............'
  ];

  function buildHumanFrame(rowsTop, rowsLegs, bobDown) {
    if (bobDown) return ['................', ...rowsTop, ...rowsLegs.slice(1)];
    return [...rowsTop, ...rowsLegs];
  }

  const FANTASY_HEROES = {
    scholar: {
      palette: { K: '#1e1614', H: '#5a3825', h: '#7d5239', S: '#fae0c6', s: '#e2b996', R: '#ff8fa3', G: '#72efdd', C: '#2f65a8', Y: '#f4c542', P: '#262b38' },
      top: [
        '....KKKKKKKK....', '...KHHHHHHHHK...', '..KHHhHHHHhhHK..', '..KHHKKKKKKHHK..',
        '..KHKSsSSsSKHK..', '..KGGKSSSKGGKK..', '..KGGKSSSKGGSK..', '...KKRSSSSRKK...',
        '....KKKKKKKK....', '...KSKCCCCKSK...', '..KSSKCYCCKSSK..', '..KSSKCCCCKSSK..', '...KKKCCCCKKK...'
      ],
      legs: ['....KKPPPPKK....', '....KPPKKPPK....', '....KPP..PPK....', '....KKK..KKK....']
    },
    activist: {
      palette: { K: '#231612', H: '#7a4427', h: '#a3603a', E: '#ffadad', S: '#fae0c6', R: '#ff8fa3', C: '#d97757', c: '#f2b880', P: '#2f2933', W: '#ffffff' },
      top: [
        '..KKK......KKK..', '.KHHHK....KHHHK.', '.KHEHHKKKKHHEHK.', '..KHHhHHHHhHHK..',
        '..KHKKKKKKKKHK..', '..KHKSSSSSSKHK..', '..KSKWKSSKWKSK..', '...KSRSSSSRSK...',
        '....KKKKKKKK....', '...KSKccccKSK...', '..KSSKCCCCKSSKK.', '..KSSKCCCCKSSHhK', '...KKKCCCCKKKHK.'
      ],
      legs: ['....KKPPPPKK....', '....KPPKKPPK....', '....KPP..PPK....', '....KKK..KKK....']
    },
    analyst: {
      palette: { K: '#241a18', H: '#4a3022', h: '#6b4735', Y: '#ffd166', S: '#fae0c6', R: '#ff8fa3', W: '#ffffff', A: '#dfe7fd', C: '#f4f1de', c: '#e6be6c', P: '#3d3442' },
      top: [
        '....KKYYYYKK....', '...KHHHHHHHHK...', '..KHHhHHHHhHHK..', '..KHHKKKKKKHHK..',
        '.KWKSSWKSWKSSWK.', 'KAAKSSKSSKSSKAAK', 'KWWKSRSSSSRSKWWK', '.KK.KKKKKKKK.KK.',
        'KWWKCCCCCCCCKWWK', 'KAAKCCCccCCCKAAK', '.KKKCCCCCCCCKKK.', '...KCCCCCCCCK...', '....KKKKKKKK....'
      ],
      legs: ['....KKPPPPKK....', '....KPPKKPPK....', '....KPP..PPK....', '....KKK..KKK....']
    },
    blogger: {
      palette: { K: '#191421', D: '#2b2d42', H: '#1f2847', h: '#3a4a7a', S: '#e85d68', R: '#ff9ebb', Y: '#f2c14e', y: '#d49a2a', M: '#b5179e', P: '#1f1c29', W: '#ffffff' },
      top: [
        '..KKK......KKK..', '..KDDK....KDDK..', '...KDKHHHHKDK...', '..KHHHHHHHHHHK..',
        '..KHHhSSSShHHK..', '..KHSKWSSWKSKK..', '..KHSRSSSSRSKK..', '..KHHKKKKKKHHK..',
        '...KSSSSSSSSK...', '..KSKYYYYYYKSK..', '..KSKYyyyyYKSKK.', '...KKYYYYYYKKKMK', '....KKKKKKKK.KK.'
      ],
      legs: ['....KKPPPPKK....', '....KPPKKPPK....', '....KPP..PPK....', '....KKK..KKK....']
    },
    historian: {
      palette: { K: '#231610', H: '#8c2f39', h: '#b84a48', L: '#52b788', l: '#95d5b2', S: '#fae0c6', R: '#ff8fa3', W: '#ffffff', G: '#40916c', g: '#b7e4c7', P: '#2d3a30' },
      top: [
        '..KK........KK..', '..KLLKKKKKKLLK..', '...KlLLLLLLlK...', '..KHHHHHHHHHHK..',
        '..KHHhSSSShHHK..', '..KHSKWSSWKSKK..', '..KHSRSSSSRSKK..', '..KHHKKKKKKHHK..',
        '..KHHKGGGGKHHK..', '..KSKKGggGKKKS..', '..KSKKGGGGKKKS..', '...KKKGGGGKKK...', '....KKKKKKKK....'
      ],
      legs: ['....KKPPPPKK....', '....KPPKKPPK....', '....KPP..PPK....', '....KKK..KKK....']
    },
    coder: {
      palette: { K: '#141824', H: '#2b3040', h: '#4c566a', S: '#fae0c6', Y: '#ffd166', C: '#3a86ff', c: '#8ecae6', B: '#222633', R: '#ff8fa3', W: '#ffffff', P: '#1a1d29' },
      top: [
        '.....KK..KK.....', '...KKHHKKHHKK...', '..KHHHhhhhHHHK..', '..KHHKKKKKKHHK..',
        '.KSKHSSSSSSHKYY.', '.KKKHKWSSWKHKSS.', '...KSRSSSSRSKK..', '....KKKKKKKK....',
        '...KSKccccKSK...', '..KSSKBBBBKSSK..', '..KSSKBCBCKSSK..', '...KKKBBBBKKK...', '....KKKKKKKK....'
      ],
      legs: ['....KKPPPPKK....', '....KPPKKPPK....', '....KPP..PPK....', '....KKK..KKK....']
    }
  };

  const CLOAK_BEHIND = [
    '..KKKKKKKKKKKK..',
    '.KRRRRrrrrRRRRK.',
    '.KRRRrrrrrrRRRK.',
    '.KRRrrrrrrrrRRK.',
    '.KRRRRrrrrRRRRK.',
    '..KKKKKKKKKKKK..'
  ];
  const CLOAK_PALETTE = { K: '#3d0814', R: '#8c1d2b', r: '#c92a3e' };

  const PET_SPRITES = {
    cat: {
      palette: { K: '#15151d', H: '#2d3142', Y: '#ffb703', y: '#fb8500' },
      a: [
        '.....KKKK.......', '.....KHHK.......', '....KHHHHK......', '...KKKKKKKK.....',
        '...KK....KK.....', '..KHHKKKKHHK....', '..KKKKKKKKKK....', '..KYYKKKKYYK....',
        '..KyKKKKKKyK....', '...KKKKKKKK..KK.', '...KKKKKKKK.KHHK', '....KKKKKKK.KKK.',
        '....KK..KKK.....', '....KK...KK.....'
      ],
      b: [
        '................', '.....KKKK.......', '.....KHHK.......', '....KHHHHK......',
        '...KKKKKKKK.....', '..KHHKKKKHHK....', '..KKKKKKKKKK....', '..KYYKKKKYYK....',
        '..KyKKKKKKyK....', '...KKKKKKKK..KK.', '...KKKKKKKK.KHHK', '....KKKKKKK.KKK.',
        '....KK...KK.....', '....KK...KK.....'
      ]
    },
    bat: {
      palette: { K: '#0c0c12', D: '#22222e', G: '#3b3b4d', R: '#ff3b4e' },
      a: [
        '....KK....KK....', '..KKDK....KDKK..', '.KDDDK.KK.KDDDK.', 'KDDDDDKDDKDDDDDK',
        'KDGDDKDRRDKDDGDK', 'KDKDDKDDDDKDDKDK', 'KK.KKDDDDDDKK.KK', '....KKDDDDKK....',
        '.....KKDDKK.....', '......KKKK......'
      ],
      b: [
        '................', '....KK....KK....', '...KDK.KK.KDK...', '..KDDDKDDKDDDK..',
        '..KDDKDRRDKDDK..', '..KDDKDDDDKDDK..', '...KKDDDDDDKK...', '....KKDDDDKK....',
        '.....KKDDKK.....', '......KKKK......'
      ]
    },
    snake: {
      palette: { K: '#241a12', G: '#8c7246', g: '#ad905d', Y: '#ffd166', y: '#e0a93b', P: '#ff6b9d' },
      a: [
        '....KKKKKK.....', '...KggggggK....', '..KgYggggggK...', 'PPKGGGGGGGGK...',
        '..KKGGYYYYGK...', '....KGYyyYGK...', '...KGGYYYYGGK..', '...KGGGYYGGGGK.',
        '..KGGGGGGGGGGGK', '..KKKKKKKKKKKKK'
      ],
      b: [
        '...............', '....KKKKKK.....', '...KggggggK....', '..KgYggggggK...',
        '..KGGGGGGGGK...', '..KKGGYYYYGK...', '....KGYyyYGK...', '...KGGYYYYGGK..',
        '...KGGGYYGGGGK.', '..KKKKKKKKKKKKK'
      ]
    },
    ghost: {
      palette: { K: '#3b2421', W: '#fff8f0', C: '#ead7c5' },
      a: [
        '...KKKKKK...', '..KWWWWWWK..', '.KWWWWWWWWK.', '.KWWKWWKWWK.', '.KWWKWWKWWK.',
        '.KWWWWWWWWK.', '.KWWCCCCWWK.', '.KWCWWWWCWK.', '.KWWKWWKWWK.', '..KK.KK.KK..'
      ],
      b: [
        '............', '...KKKKKK...', '..KWWWWWWK..', '.KWWWWWWWWK.', '.KWWKWWKWWK.',
        '.KWWKWWKWWK.', '.KWWWWWWWWK.', '.KWWCCCCWWK.', '.KWCWWWWCWK.', '..KK.KK.KK..'
      ]
    }
  };

  // ===== 6 МОДЕЛЕК ЗЛОДЕЕВ 1-в-1 ПО СКРИНШОТАМ =====
  const VILLAIN_MODELS = {
    reaper: {
      palette: {
        K: '#0b0e14', C: '#414c6b', c: '#5c6b91', d: '#283047',
        W: '#f1f5f9', M: '#8c99a6', m: '#cbd5e1', R: '#9e2a3b', B: '#94d2e6'
      },
      a: [
        '...........KKK...',
        '....KKKK..KmmK...',
        '...KCCCCKKmMMMK..',
        '..KCCCCCCmMMMMMK.',
        '..KCCWWWKKcMMMMK.',
        '.KCCKWKWKCC.mMMK.',
        '.KCCWWWWKCC..BMK.',
        '..KKCCCCCKK..BMK.',
        '.KRRCCCCCCK...KK.',
        'KRRKCCCCCCCK.....',
        'KK.KCCdddCCK.....',
        '....KCCCCdK......',
        '.....KCCCdK......',
        '......KCCK.......',
        '.......KK........'
      ],
      b: [
        '.................',
        '...........KKK...',
        '....KKKK..KmmK...',
        '...KCCCCKKmMMMK..',
        '..KCCCCCCmMMMMMK.',
        '..KCCWWWKKcMMMMK.',
        '.KCCKWKWKCC.mMMK.',
        '.KCCWWWWKCC..BMK.',
        '..KKCCCCCKK..BMK.',
        '.KRRCCCCCCK...KK.',
        'KRRKCCCCCCCK.....',
        'KK.KCCdddCCK.....',
        '....KCCCCdK......',
        '.....KCCCK.......',
        '......KKK........'
      ]
    },
    skeleton: {
      palette: {
        K: '#1a2416', W: '#ebe4c8', w: '#c4ba97', M: '#9aa6b2', m: '#dde5ed', G: '#5c6873'
      },
      a: [
        '..KKKKKKKK......',
        '.KWWWWWWWWK.....',
        '.KWWKWWKWWK.....',
        '.KWWKWWKWWK..KK.',
        '.KWWWWWWWWK.KmMK',
        '..KWWKwKWK.KmMMK',
        '..KKKKKKKKKmMMK.',
        '....KWWWK.KGGK..',
        '..KKKWWWKGGK....',
        '.KWWKWWWKGGK....',
        '.KWK.KWWK.K.....',
        '.....KWWK.......',
        '....KWKKWK......',
        '...KWK..KWK.....',
        '...KKK..KKK.....'
      ],
      b: [
        '................',
        '..KKKKKKKK......',
        '.KWWWWWWWWK.....',
        '.KWWKWWKWWK.....',
        '.KWWKWWKWWK..KK.',
        '.KWWWWWWWWK.KmMK',
        '..KWWKwKWK.KmMMK',
        '..KKKKKKKKKmMMK.',
        '....KWWWK.KGGK..',
        '..KKKWWWKGGK....',
        '.KWWKWWWKGGK....',
        '....KWWWK.......',
        '....KWKKWK......',
        '...KWK..KWK.....',
        '...KKK..KKK.....'
      ]
    },
    merchant: {
      palette: {
        K: '#090b10', C: '#3f5161', c: '#5b7285', d: '#25323d',
        G: '#4cf05e', R: '#d93b26', r: '#ff6b4a', L: '#4fa83b',
        B: '#8c7258', b: '#5e4b38', W: '#e6dec8'
      },
      a: [
        '......KKKKKK.....',
        '....KKCCCCCCKK...',
        '...KCCCCCCCCCCK..',
        '..KCCCCCCCCCCCCK.',
        '..KCcCCKKKKKKCCK.',
        '.RLKCCKGGGGGGKCK.',
        'RRRKCKKKKKKKKCCK.',
        'BBBKCKKWWKKWWKCK.',
        'BbBKKCCddWWddCCK.',
        'BBBKCCCCCCCCCCCK.',
        '.KK.KCCCCCCCCCK..',
        '....KKKKKKKKKK...'
      ],
      b: [
        '.................',
        '......KKKKKK.....',
        '....KKCCCCCCKK...',
        '...KCCCCCCCCCCK..',
        '..KCCCCCCCCCCCCK.',
        '..KCcCCKKKKKKCCK.',
        '.RLKCCKGGGGGGKCK.',
        'RRRKCKKKKKKKKCCK.',
        'BBBKCKKWWKKWWKCK.',
        'BbBKKCCddWWddCCK.',
        'BBBKCCCCCCCCCCCK.',
        '....KKKKKKKKKK...'
      ]
    },
    worm: {
      palette: {
        K: '#0c0f0a', G: '#346927', g: '#508c3b', Y: '#f2b729', y: '#b8821d',
        R: '#7d1616', W: '#ffffff'
      },
      a: [
        '..KKKKK..........',
        '.KGGGGGK.........',
        'KGWWRWWGK......KK',
        'KGRRRRRGK.....KGK',
        'KGWWRWWGK.....KGK',
        '.KGGGGGK.....KGYK',
        '..KYYGK......KGgK',
        '..KyGGK.....KGYGK',
        '...KYYGK...KGYgK.',
        '...KGGGGKKKGYgK..',
        '....KYYGGGGYGK...',
        '.....KKKKKKKK....'
      ],
      b: [
        '.................',
        '..KKKKK..........',
        '.KGGGGGK.........',
        'KGWWRWWGK......KK',
        'KGRRRRRGK.....KGK',
        'KGWWRWWGK.....KGK',
        '.KGGGGGK.....KGYK',
        '..KYYGK......KGgK',
        '...KYYGK...KGYgK.',
        '...KGGGGKKKGYgK..',
        '....KYYGGGGYGK...',
        '.....KKKKKKKK....'
      ]
    },
    puffer: {
      palette: {
        K: '#381e18', O: '#f08b26', o: '#ffd166', W: '#e6edf5', w: '#ffffff', P: '#542a22'
      },
      a: [
        '....KK.....KK....',
        '....KKO...OKK....',
        '...KOOOKKKOOOK...',
        '..KOWWKOOOKWWOK..',
        '.KOOWPKOOOKPWOK..',
        'KKOOWWKoOoKWWOKK.',
        'KOOOoOKoKoKOoOOOK',
        'KOOOoWWKKKWWoOOOK',
        '.KKWWWWWWWWWWWKK.',
        '..KWWWWWWWWWWWK..',
        '...KKWWWWWWWKK...',
        '.....KKOOOKK.....',
        '......KKKKK......'
      ],
      b: [
        '.................',
        '....KK.....KK....',
        '...KOOOKKKOOOK...',
        '..KOWWKOOOKWWOK..',
        '.KOOWPKOOOKPWOK..',
        'KKOOWWKoOoKWWOKK.',
        'KOOOoOKoKoKOoOOOK',
        'KOOOoWWKKKWWoOOOK',
        '.KKWWWWWWWWWWWKK.',
        '..KWWWWWWWWWWWK..',
        '...KKWWWWWWWKK...',
        '.....KKOOOKK.....',
        '......KKKKK......'
      ]
    },
    goblin: {
      palette: {
        K: '#0b0e13', B: '#1554f0', L: '#88f255', G: '#3ca35a', D: '#246b4b', T: '#16423a'
      },
      a: [
        '......BBBBBB.......',
        '....BBGGGGGGKK.....',
        '...BGGLLLLGGGGK....',
        '..KGGLLLLLLGGGGKB..',
        '..KGGGGGGGGGGGGGGKB',
        '.BGGGLGGGGGKGGGGDDK',
        'BGGGLLGGGGGKGGDDDDK',
        'BGGGGGGGGGGGGKKKDDK',
        '.KKGGGGGDDGGK...KK.',
        '...KKKDDDDDDK......',
        '.....KGGGGGGK......',
        '....KGGLLGGGGK.....',
        '....KGGGLGGGGK.....',
        '....KGGDDDDDDK.....',
        '.....KTTTTTTK......',
        '.....KTTKKTTK......',
        '.....KKK..KTK......',
        '..........KKK......'
      ],
      b: [
        '...................',
        '......BBBBBB.......',
        '....BBGGGGGGKK.....',
        '...BGGLLLLGGGGK....',
        '..KGGLLLLLLGGGGKB..',
        '..KGGGGGGGGGGGGGGKB',
        '.BGGGLGGGGGKGGGGDDK',
        'BGGGLLGGGGGKGGDDDDK',
        'BGGGGGGGGGGGGKKKDDK',
        '.KKGGGGGDDGGK...KK.',
        '...KKKDDDDDDK......',
        '.....KGGGGGGK......',
        '....KGGLLGGGGK.....',
        '....KGGDDDDDDK.....',
        '.....KTTTTTTK......',
        '.....KTTKKTTK......',
        '.....KTK..KKK......',
        '.....KKK...........'
      ]
    }
  };

  function drawHero(ctx, x, y, scale, player, tick) {
    // Пыль от шагов, прыжка и приземления
    if (player.dust && player.dust.length) {
      player.dust.forEach((d) => {
        ctx.globalAlpha = Math.max(0, d.life / d.maxLife) * 0.7;
        px(ctx, d.x, d.y, d.size, d.size, d.color || '#9cb6d9');
      });
      ctx.globalAlpha = 1;
    }

    const mode = player.mode;
    const facingLeft = player.facingLeft;
    let rows = HERO_IDLE_A;
    let rotAngle = 0;

    if (mode === 'vine') {
      const climbPhase = Math.floor((player.vineStep || 0) * 2) % 2;
      rows = player.vineClimbing && climbPhase === 1 ? HERO_VINE_B : HERO_VINE_A;
      if (player.attachedVine) {
        rotAngle = -player.attachedVine.angle * 0.45;
      }
    } else if (mode === 'jump') {
      if (player.vy < -1.6) rows = HERO_JUMP_UP;
      else if (player.vy > 1.6) rows = HERO_FALL;
      else rows = HERO_JUMP_APEX;
    } else if (player.landTimer > 0) {
      rows = HERO_LAND;
    } else if (mode === 'run') {
      const runFrames = [HERO_RUN_1, HERO_RUN_2, HERO_RUN_3, HERO_RUN_4];
      const idx = Math.floor((player.animPhase || tick * 0.16)) % 4;
      rows = runFrames[idx];
    } else {
      const blinkCycle = tick % 190;
      if (blinkCycle > 183) rows = HERO_IDLE_BLINK;
      else rows = Math.floor(tick / 24) % 2 === 0 ? HERO_IDLE_A : HERO_IDLE_B;
    }

    // Небольшой наклон при беге и мягкая тень под ногами на земле
    if (player.onGround) {
      px(ctx, x + 10, y + 37, 22, 3, 'rgba(5, 8, 16, 0.45)');
    }
    if (mode === 'run') {
      rotAngle = (facingLeft ? -1 : 1) * 0.05;
    }

    ctx.save();
    const cx = Math.round(x + 7 * scale);
    const cy = Math.round(y + 6.5 * scale);
    ctx.translate(cx, cy);
    if (rotAngle !== 0) ctx.rotate(rotAngle);
    if (facingLeft) ctx.scale(-1, 1);
    drawMatrix(ctx, -7 * scale, -6.5 * scale, scale, rows, HERO_PALETTE);
    ctx.restore();
  }

  function drawVillain(ctx, x, y, scale, spriteName, revealed, tick) {
    const key = VILLAIN_MODELS[spriteName] ? spriteName : 'reaper';
    const def = VILLAIN_MODELS[key];
    const rows = Math.floor(tick / 15) % 2 === 0 ? def.a : def.b;

    if (!revealed) {
      const shadowPal = {};
      Object.keys(def.palette).forEach((k) => { shadowPal[k] = '#090c14'; });
      drawMatrix(ctx, x, y, scale, rows, shadowPal);
      if (Math.sin(tick * 0.08) > -0.85) {
        px(ctx, x + 5 * scale, y + 5 * scale, 2 * scale, 2 * scale, '#ffffff');
        px(ctx, x + 9 * scale, y + 5 * scale, 2 * scale, 2 * scale, '#ffffff');
      }
      return;
    }
    drawMatrix(ctx, x, y, scale, rows, def.palette);
  }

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

  function drawTeacherShadow(ctx, x, y, scale) {
    drawMatrix(ctx, x, y, scale, TEACHER_SHADOW_CHIBI, TEACHER_SHADOW_PAL);
  }

  function renderTeacherPortrait(canvas) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    px(ctx, 0, 0, canvas.width, canvas.height, '#161e2e');
    drawTeacherShadow(ctx, 10, 6, 2.7);
  }

  function renderVillainPortrait(canvas, spriteName) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    px(ctx, 0, 0, canvas.width, canvas.height, '#161e2e');
    drawVillain(ctx, 10, 10, 3, spriteName, true, 0);
  }

  function mixHex(c1, c2, t) {
    const a = parseInt(c1.slice(1), 16);
    const b = parseInt(c2.slice(1), 16);
    const r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
    const g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
    const bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
    return `rgb(${r},${g},${bl})`;
  }

  function drawPixelLimb(ctx, x0, y0, x1, y1, w0, w1, color) {
    const steps = Math.max(8, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = Math.round(x0 + (x1 - x0) * t);
      const cy = Math.round(y0 + (y1 - y0) * t);
      const w = Math.max(2, Math.round(w0 + (w1 - w0) * t));
      px(ctx, cx - Math.floor(w / 2), cy - Math.floor(w / 2), w, w, color);
    }
  }

  function drawBareTreeShape(ctx, x, h, trunkW, color, seed, offsetX) {
    const lean = ((seed % 3) - 1) * 14;
    const splitY = 175 + (seed % 4) * 26;
    const rootY = h;
    const baseCx = x + Math.round(trunkW / 2) + (offsetX || 0);

    drawPixelLimb(ctx, baseCx, rootY, baseCx + lean, splitY, trunkW + 10, Math.max(8, Math.round(trunkW * 0.62)), color);
    drawPixelLimb(ctx, baseCx - 2, rootY - 14, baseCx - trunkW * 0.9, rootY + 2, 10, 4, color);
    drawPixelLimb(ctx, baseCx + 2, rootY - 14, baseCx + trunkW * 0.9, rootY + 2, 10, 4, color);

    const topX = baseCx + lean;
    const leftTopX = topX - (38 + (seed % 3) * 18);
    const rightTopX = topX + (42 + ((seed + 1) % 3) * 16);
    drawPixelLimb(ctx, topX, splitY, leftTopX, 0, Math.max(6, Math.round(trunkW * 0.48)), 4, color);
    drawPixelLimb(ctx, topX, splitY, rightTopX, 0, Math.max(6, Math.round(trunkW * 0.48)), 4, color);

    const midLeftX = Math.round((topX + leftTopX) * 0.5);
    const midLeftY = Math.round(splitY * 0.52);
    drawPixelLimb(ctx, midLeftX, midLeftY, midLeftX - 42, midLeftY - 58, 5, 3, color);
    drawPixelLimb(ctx, midLeftX, midLeftY + 12, midLeftX + 26, midLeftY - 40, 4, 3, color);

    const midRightX = Math.round((topX + rightTopX) * 0.5);
    const midRightY = Math.round(splitY * 0.46);
    drawPixelLimb(ctx, midRightX, midRightY, midRightX + 46, midRightY - 54, 5, 3, color);
    drawPixelLimb(ctx, topX + Math.round(lean * 0.3), splitY + 34, topX - 44, splitY - 16, 5, 3, color);
  }

  const TREE_CACHE_W = 240;
  const TREE_CENTER_X = 120;
  const treeCache = {
    baseH: 0,
    bucket: -999,
    farMasks: [],
    midMasks: [],
    farColored: [],
    midColored: [],
    rimColored: []
  };

  function makeTreeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function tintTreeCanvas(target, mask, color) {
    const tctx = target.getContext('2d');
    tctx.imageSmoothingEnabled = false;
    tctx.globalCompositeOperation = 'source-over';
    tctx.clearRect(0, 0, target.width, target.height);
    tctx.drawImage(mask, 0, 0);
    tctx.globalCompositeOperation = 'source-in';
    tctx.fillStyle = color;
    tctx.fillRect(0, 0, target.width, target.height);
    tctx.globalCompositeOperation = 'source-over';
  }

  function ensureTreeCaches(baseH, lightLevel, farTreeCol, midTreeCol, midEdgeCol) {
    const ch = baseH + 8;
    if (treeCache.baseH !== baseH) {
      treeCache.baseH = baseH;
      treeCache.bucket = -999;
      treeCache.farMasks = [];
      treeCache.midMasks = [];
      treeCache.farColored = [];
      treeCache.midColored = [];
      treeCache.rimColored = [];

      for (let v = 0; v < 12; v++) {
        const farTW = 10 + (v % 2) * 4;
        const fm = makeTreeCanvas(TREE_CACHE_W, ch);
        const fctx = fm.getContext('2d');
        fctx.imageSmoothingEnabled = false;
        drawBareTreeShape(fctx, TREE_CENTER_X - Math.round(farTW / 2), baseH, farTW, '#ffffff', v, 0);
        treeCache.farMasks.push(fm);
        treeCache.farColored.push(makeTreeCanvas(TREE_CACHE_W, ch));

        const midTW = 18 + (v % 3) * 6;
        const mm = makeTreeCanvas(TREE_CACHE_W, ch);
        const mctx = mm.getContext('2d');
        mctx.imageSmoothingEnabled = false;
        drawBareTreeShape(mctx, TREE_CENTER_X - Math.round(midTW / 2), baseH, midTW, '#ffffff', v + 3, 0);
        treeCache.midMasks.push(mm);
        treeCache.midColored.push(makeTreeCanvas(TREE_CACHE_W, ch));
        treeCache.rimColored.push(makeTreeCanvas(TREE_CACHE_W, ch));
      }
    }

    const bucket = Math.round(lightLevel * 64);
    if (treeCache.bucket !== bucket) {
      treeCache.bucket = bucket;
      for (let v = 0; v < 12; v++) {
        tintTreeCanvas(treeCache.farColored[v], treeCache.farMasks[v], farTreeCol);
        tintTreeCanvas(treeCache.midColored[v], treeCache.midMasks[v], midTreeCol);
        tintTreeCanvas(treeCache.rimColored[v], treeCache.midMasks[v], midEdgeCol);
      }
    }
  }

  function drawBrightPine(ctx, x, baseH, width, height, darkCol, midCol, lightCol) {
    // Стройная пиксельная ель с рваной хвоей (1-в-1 как на Фото 3)
    const trunkW = Math.max(6, Math.round(width * 0.16));
    const cx = x + Math.round(width / 2);
    px(ctx, cx - Math.round(trunkW / 2), baseH - height, trunkW, height, '#13261d');
    const segments = 14;
    for (let s = 0; s < segments; s++) {
      const sy = baseH - height + s * Math.round((height - 26) / segments);
      const sw = Math.round(12 + (s / segments) * (width * 0.8) + ((s * 7) % 3) * 6);
      const sx = cx - Math.round(sw / 2) + ((s % 2 === 0 ? -1 : 1) * 3);
      const col = s % 3 === 0 ? lightCol : s % 2 === 0 ? midCol : darkCol;
      px(ctx, sx, sy, sw, Math.max(8, Math.round(height / segments) + 2), col);
    }
  }

  function drawLayeredForest(ctx, w, h, state) {
    ctx.imageSmoothingEnabled = false;
    const { camX, lightLevel, player, villains, revealedIds, neutralizedIds, platforms, rootSpikes, vines, hiddenHollows, gateUnlocked, exitUnlocked, remainingVillains, tick } = state;

    let skyTop, skyBot, farTreeCol, midTreeCol, midEdgeCol, fogCol;
    if (lightLevel < 0.5) {
      const k = lightLevel * 2;
      skyTop = mixHex('#3e444f', '#020c24', k);
      skyBot = mixHex('#676e7d', '#093473', k);
      farTreeCol = mixHex('#4c5261', '#041f4a', k);
      midTreeCol = mixHex('#232730', '#030812', k);
      midEdgeCol = mixHex('#3a404d', '#1c78e0', k);
      fogCol = 'rgba(175, 185, 200, 0.22)';
    } else {
      const k = Math.min(1, (lightLevel - 0.5) / 0.3);
      skyTop = mixHex('#020c24', '#f7eab2', k);
      skyBot = mixHex('#093473', '#f2fff8', k);
      farTreeCol = mixHex('#041f4a', '#c9e6cf', k);
      midTreeCol = mixHex('#030812', '#428759', k);
      midEdgeCol = mixHex('#1c78e0', '#a9de7a', k);
      fogCol = 'rgba(244, 255, 245, 0.34)';
    }

    // 1. Задний градиент неба
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, skyTop);
    grad.addColorStop(1, skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Полосатые белые облака в светлом лесу (Фото 3) / звёзды в темноте
    for (let i = 0; i < 18; i++) {
      const sx = Math.round(((i * 137) - camX * 0.08 + w * 2) % (w + 100)) - 50;
      const sy = 26 + (i % 6) * 20;
      if (lightLevel > 0.55) {
        px(ctx, sx, sy, 48 + (i % 4) * 22, 5, `rgba(255,254,246,${Math.min(0.92, (lightLevel - 0.55) * 2.4)})`);
      } else {
        px(ctx, sx, sy, 3, 3, 'rgba(210,230,255,0.4)');
      }
    }

    // Луна (на синей стадии Фото 2) / Тёплое утреннее солнце (Фото 3)
    const moonX = Math.round(740 - camX * 0.1);
    const moonY = 110;
    if (lightLevel >= 0.25 && lightLevel < 0.85) {
      const moonAlpha = lightLevel < 0.5 ? (lightLevel - 0.25) * 4 : Math.max(0, 1 - (lightLevel - 0.5) * 2.8);
      ctx.fillStyle = `rgba(245, 250, 235, ${moonAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 54, 0, Math.PI * 2);
      ctx.fill();
    }
    if (lightLevel > 0.62) {
      const sunAlpha = Math.min(0.55, (lightLevel - 0.62) * 2.2);
      const sunGrad = ctx.createRadialGradient(moonX, moonY - 10, 18, moonX, moonY - 10, 230);
      sunGrad.addColorStop(0, `rgba(255, 250, 210, ${(sunAlpha * 1.4).toFixed(2)})`);
      sunGrad.addColorStop(1, 'rgba(255, 250, 210, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // Плавный коэффициент перехода к зелёному лесу (0 -> 1 в диапазоне 0.50..0.80)
    const brightBlend = Math.max(0, Math.min(1, (lightLevel - 0.5) / 0.3));
    // Мёртвые деревья плавно пропадают (1 -> 0 в диапазоне 0.46..0.62), до появления зелёных елей
    const deadTreeAlpha = Math.max(0, Math.min(1, (0.62 - lightLevel) / 0.16));
    // Яркие зелёные ели плавно появляются (0 -> 1 в диапазоне 0.60..0.80) без наложения на мёртвые деревья
    const pineAlpha = Math.max(0, Math.min(1, (lightLevel - 0.6) / 0.2));
    // Плавное проявление лунной синей кромки (0 -> 1 в 0.12..0.45, затем затухание вместе с ночными деревьями)
    const blueRimAlpha = Math.max(0, Math.min(1, (lightLevel - 0.12) / 0.33)) * deadTreeAlpha;

    if (deadTreeAlpha > 0.01) {
      ensureTreeCaches(h - 20, lightLevel, farTreeCol, midTreeCol, midEdgeCol);
    }

    // Дальний слой силуэтов деревьев (parallax 0.22) с быстрым спрайт-кэшем (60 FPS везде)
    for (let i = 0; i < 24; i++) {
      const fx = Math.round(i * 115 - camX * 0.22);
      if (fx < -120 || fx > w + 120) continue;
      if (deadTreeAlpha > 0.01) {
        const v = i % 12;
        const farTW = 10 + (v % 2) * 4;
        const drawX = fx + Math.round(farTW / 2) - TREE_CENTER_X;
        ctx.globalAlpha = deadTreeAlpha;
        ctx.drawImage(treeCache.farColored[v], drawX, 0);
      }
      if (pineAlpha > 0.01) {
        ctx.globalAlpha = pineAlpha;
        drawBrightPine(ctx, fx, h - 30, 56, 220 + (i % 4) * 35, farTreeCol, farTreeCol, '#e2f5e6');
      }
      ctx.globalAlpha = 1;
    }

    // Светящиеся глаза в темноте (плавно гаснут вместе с ночным лесом)
    if (deadTreeAlpha > 0.01) {
      const eyeNodes = [120, 290, 470, 660, 880, 1080, 1340, 1590, 1810, 2060];
      ctx.globalAlpha = deadTreeAlpha;
      eyeNodes.forEach((ex, i) => {
        const sx = Math.round(ex - camX * 0.3);
        const sy = 250 + (i % 4) * 46;
        if (sx < -20 || sx > w + 20) return;
        if (Math.sin(tick * 0.05 + i * 2.1) > -0.75) {
          px(ctx, sx, sy, 3, 4, '#ffffff');
          px(ctx, sx + 7, sy, 3, 4, '#ffffff');
        }
      });
      ctx.globalAlpha = 1;
    }

    // 2. Средний слой деревьев (parallax 0.48) с быстрым спрайт-кэшем (60 FPS везде)
    for (let i = 0; i < 20; i++) {
      const tx = Math.round(i * 145 - camX * 0.48);
      if (tx < -140 || tx > w + 140) continue;
      if (deadTreeAlpha > 0.01) {
        const v = i % 12;
        const midTW = 18 + (v % 3) * 6;
        const drawX = tx + Math.round(midTW / 2) - TREE_CENTER_X;
        if (blueRimAlpha > 0.02) {
          ctx.globalAlpha = deadTreeAlpha * blueRimAlpha;
          ctx.drawImage(treeCache.rimColored[v], drawX + 3, 0);
        }
        ctx.globalAlpha = deadTreeAlpha;
        ctx.drawImage(treeCache.midColored[v], drawX, 0);
      }
      if (pineAlpha > 0.01) {
        ctx.globalAlpha = pineAlpha;
        drawBrightPine(ctx, tx, h - 20, 74, 290 + (i % 3) * 50, '#2f6e48', midTreeCol, midEdgeCol);
      }
      ctx.globalAlpha = 1;
    }

    // Слои плавного стелющегося тумана без резких границ
    const fogGrad = ctx.createLinearGradient(0, h - 210, 0, h);
    fogGrad.addColorStop(0, 'rgba(0,0,0,0)');
    fogGrad.addColorStop(0.55, fogCol);
    fogGrad.addColorStop(1, fogCol);
    ctx.fillStyle = fogGrad;
    ctx.fillRect(0, h - 210, w, 210);
    for (let f = 0; f < 14; f++) {
      const fx = Math.round(((f * 193 + tick * 0.35) - camX * 0.7 + w * 4) % w);
      const fy = Math.round(140 + ((f * 79) % 270) + Math.sin(tick * 0.05 + f) * 10);
      px(ctx, fx, fy, 3, 3, lightLevel > 0.6 ? 'rgba(255,246,170,0.7)' : 'rgba(155,220,255,0.6)');
    }

    // 3. Игровой план
    ctx.save();
    ctx.translate(-Math.round(camX), 0);

    // Дупла в массивных стволах (с фактурой коры и мхом)
    hiddenHollows.forEach((hl) => {
      px(ctx, hl.x, hl.y, hl.w, hl.h, '#07090e');
      px(ctx, hl.x + 6, hl.y, hl.w - 12, hl.h, '#131924');
      // Фактура коры и мох
      px(ctx, hl.x + 8, hl.y + 18, 8, 36, '#1f2a3b');
      px(ctx, hl.x + hl.w - 18, hl.y + 28, 8, 44, '#1f2a3b');
      px(ctx, hl.x + 10, hl.y + 6, 26, 6, '#335243');
      // Арка дупла
      px(ctx, hl.x + 14, hl.y + hl.h - 78, hl.w - 28, 78, '#04060a');
      ctx.strokeStyle = '#364863';
      ctx.lineWidth = 3;
      ctx.strokeRect(hl.x + 14, hl.y + hl.h - 78, hl.w - 28, 78);
    });

    // Земля и детализированные ветки-платформы (плавный переход цвета!)
    const gBody = mixHex('#07090e', '#2c593e', brightBlend);
    const gTop = mixHex('#405b7d', '#c4eb88', brightBlend);
    const gBlade = mixHex('#587ca6', '#e2f7ad', brightBlend);
    const bBody = mixHex('#0b0e16', '#316143', brightBlend);
    const bTop = lightLevel < 0.5 ? mixHex('#56759c', '#3b73b8', lightLevel * 2) : mixHex('#3b73b8', '#91cf74', brightBlend);
    const bMoss = mixHex('#4d7a6e', '#bce889', brightBlend);

    platforms.forEach((pl) => {
      if (pl.kind === 'ground') {
        px(ctx, pl.x, pl.y, pl.w, pl.h, gBody);
        px(ctx, pl.x, pl.y, pl.w, 9, gTop);
        for (let gx = pl.x + 12; gx < pl.x + pl.w - 16; gx += 34) {
          px(ctx, gx, pl.y - 4, 4, 4, gBlade);
          px(ctx, gx + 10, pl.y - 2, 3, 2, gTop);
          if (gx % 102 === 12) {
            px(ctx, gx + 20, pl.y - 5, 6, 5, '#73989e');
          }
        }
      } else if (pl.kind === 'branch') {
        px(ctx, pl.x, pl.y, pl.w, pl.h, bBody);
        px(ctx, pl.x, pl.y, pl.w, 5, bTop);
        for (let bx = pl.x + 12; bx < pl.x + pl.w - 20; bx += 28) {
          px(ctx, bx, pl.y - 3, 12, 3, bMoss);
          px(ctx, bx + 4, pl.y + pl.h, 6, 8, bBody);
        }
        px(ctx, pl.x + 10, pl.y + pl.h, 10, 14, bBody);
        px(ctx, pl.x + pl.w - 24, pl.y + pl.h, 10, 12, bBody);
      }
    });

    // Тёмные шипы-корни деревьев на 1-м уровне (под цвет стволов)
    if (rootSpikes && rootSpikes.length) {
      const rootBody = midTreeCol;
      const rootDark = mixHex('#0d1017', '#14261c', brightBlend);
      const rootTip = midEdgeCol;
      rootSpikes.forEach((sp) => {
        // Широкое корневое основание, уходящее в землю
        px(ctx, sp.x - 4, sp.y - 4, sp.w + 8, 7, rootDark);
        const spikesCount = Math.max(3, Math.floor(sp.w / 10));
        const step = sp.w / spikesCount;
        for (let k = 0; k < spikesCount; k++) {
          const sx = Math.round(sp.x + k * step);
          const sh = sp.h - (k % 2) * 3;
          // Скрученный корень-шип (сужается к острию)
          px(ctx, sx, sp.y - Math.round(sh * 0.45), 9, Math.round(sh * 0.45), rootDark);
          px(ctx, sx + 1, sp.y - Math.round(sh * 0.78), 6, Math.round(sh * 0.38), rootBody);
          px(ctx, sx + 3, sp.y - sh, 3, Math.round(sh * 0.3), rootBody);
          px(ctx, sx + 4, sp.y - sh, 2, 4, rootTip);
        }
      });
    }

    // Барьер между участками (плотный заслон из сплетённых ветвей и рунной печати)
    if (!gateUnlocked) {
      const gx = 1235;
      px(ctx, gx, 0, 24, h - 40, '#070a12');
      px(ctx, gx + 21, 0, 3, h - 40, '#1e5094');
      px(ctx, gx - 8, h - 54, 40, 14, '#070a12');
      // Колючие переплетённые ветви преграды
      [70, 130, 315, 385].forEach((by, idx) => {
        const dir = idx % 2 === 0 ? -1 : 1;
        px(ctx, gx + (dir < 0 ? -18 : 14), by, 26, 6, '#0b111e');
        px(ctx, gx + (dir < 0 ? -24 : 20), by - 5, 14, 5, '#193b6e');
      });
      // Рунная печать в центре ствола
      const pulse = Math.sin(tick * 0.08) > 0 ? '#78bdff' : '#4a8fe0';
      px(ctx, gx + 4, 224, 16, 46, '#142238');
      px(ctx, gx + 7, 230, 10, 34, '#234a7d');
      px(ctx, gx + 9, 238, 6, 18, pulse);
      // Чёткая табличка-подсказка без обрезаний
      px(ctx, gx - 46, 174, 116, 38, '#0c1220');
      ctx.strokeStyle = '#4e749c';
      ctx.lineWidth = 2;
      ctx.strokeRect(gx - 46, 174, 116, 38);
      ctx.fillStyle = '#ffe28a';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ЗАКРЫТО', gx + 12, 190);
      ctx.fillStyle = '#e2f1ff';
      ctx.fillText('Найди 3 злодеев', gx + 12, 205);
      ctx.textAlign = 'left';
    }

    // Лианы быстрее зеленеют (уже в середине 2-го участка при lightLevel 0.32..0.58)
    let vineOutline, vineCore, vineLeafDark, vineLeafLight;
    if (lightLevel < 0.32) {
      const k = lightLevel / 0.32;
      vineOutline = mixHex('#14171f', '#030812', k);
      vineCore = mixHex('#3f4654', '#1c78e0', k);
      vineLeafDark = mixHex('#232730', '#0a1f45', k);
      vineLeafLight = mixHex('#515a6b', '#3388eb', k);
    } else {
      const k = Math.min(1, (lightLevel - 0.32) / 0.26);
      vineOutline = mixHex('#030812', '#13261d', k);
      vineCore = mixHex('#1c78e0', '#86b868', k);
      vineLeafDark = mixHex('#0a1f45', '#2d5c40', k);
      vineLeafLight = mixHex('#3388eb', '#a5d477', k);
    }

    vines.forEach((v) => {
      const segs = 16;
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const baseX = v.anchorX + Math.sin(v.angle) * (v.len * t);
        const baseY = v.anchorY + Math.cos(v.angle) * (v.len * t);
        // Гибкий изгиб стебля: инерция при раскачке + живая волна от лесного ветра
        const whip = -(v.angVel || 0) * 340 * Math.sin(t * Math.PI);
        const breeze = Math.sin(tick * 0.065 + v.phase + t * 4.8) * (2.5 + t * 5.0);
        const curve = whip + breeze;
        pts.push({
          x: Math.round(baseX + curve * Math.cos(v.angle)),
          y: Math.round(baseY - curve * Math.sin(v.angle))
        });
      }

      // Узел крепления в кроне дерева
      px(ctx, v.anchorX - 7, 0, 14, 7, vineOutline);
      px(ctx, v.anchorX - 4, 2, 8, 4, vineLeafDark);

      // Пиксельный гибкий стебель: сначала тёмная обводка, затем внутренняя жилка
      for (let i = 0; i < segs; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const sub = 3;
        for (let s = 0; s <= sub; s++) {
          const u = s / sub;
          const sx = Math.round(p0.x + (p1.x - p0.x) * u);
          const sy = Math.round(p0.y + (p1.y - p0.y) * u);
          const thick = i > segs - 3 ? 6 : 8;
          px(ctx, sx - Math.floor(thick / 2), sy - 2, thick, 6, vineOutline);
        }
      }
      for (let i = 0; i < segs; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const sub = 3;
        for (let s = 0; s <= sub; s++) {
          const u = s / sub;
          const sx = Math.round(p0.x + (p1.x - p0.x) * u);
          const sy = Math.round(p0.y + (p1.y - p0.y) * u);
          px(ctx, sx - 1, sy - 1, 3, 4, vineCore);
        }
      }

      // Колышущиеся листья и усики вдоль лианы
      for (let i = 3; i < segs; i += 3) {
        const pt = pts[i];
        const side = i % 2 === 0 ? 1 : -1;
        const flutter = Math.round(Math.sin(tick * 0.09 + i * 1.4 + v.phase) * 2);
        const lx = pt.x + side * 4;
        const ly = pt.y + flutter;
        px(ctx, side > 0 ? lx - 2 : lx - 10, ly - 2, 12, 5, vineLeafDark);
        px(ctx, side > 0 ? lx : lx - 7, ly - 4, 7, 3, vineLeafLight);
      }

      // Завитой живой кончик лианы
      const tip = pts[segs];
      const tipSway = Math.round(Math.sin(tick * 0.09 + v.phase + 2) * 3);
      px(ctx, tip.x - 4 + tipSway, tip.y - 1, 8, 5, vineLeafDark);
      px(ctx, tip.x - 2 + tipSway, tip.y + 3, 5, 4, vineLeafLight);
    });

    // Спрятанные злодеи (КРУПНЫЙ МАСШТАБ scale = 3!)
    villains.forEach((item, idx) => {
      const { villain } = item;
      if (neutralizedIds.has(villain.id)) return;
      if (villain.zone === 2 && !gateUnlocked) return;

      const isRevealed = revealedIds.has(villain.id);
      drawVillain(ctx, villain.x, villain.y, 3, villain.sprite, isRevealed, tick + idx * 5);

      if (isRevealed) {
        ctx.fillStyle = 'rgba(12, 16, 28, 0.88)';
        ctx.fillRect(villain.x - 6, villain.y - 20, 74, 15);
        ctx.fillStyle = '#ffe28a';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(villain.name.split(' ')[0], villain.x - 2, villain.y - 9);
      }
    });

    // Главный герой (КРУПНЫЙ МАСШТАБ scale = 3!)
    drawHero(ctx, player.x, player.y, 3, player, tick);

    // Финальный тёплый домик и Кирил Юрьевич в конце 3-й локации (выход из леса!)
    const exitX = 2465;
    const groundY = 458;
    // Домик (светится теплом, когда все 6 злодеев побеждены)
    if (exitUnlocked) {
      const glow = ctx.createRadialGradient(exitX, groundY - 40, 14, exitX, groundY - 40, 115);
      glow.addColorStop(0, 'rgba(255, 215, 110, 0.45)');
      glow.addColorStop(1, 'rgba(255, 215, 110, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(exitX - 120, groundY - 160, 240, 180);
    }
    px(ctx, exitX - 48, groundY - 56, 96, 56, '#7d4c2d');
    px(ctx, exitX - 42, groundY - 50, 84, 50, '#a66d43');
    px(ctx, exitX - 60, groundY - 74, 120, 20, '#59261f');
    px(ctx, exitX - 44, groundY - 90, 88, 18, '#75332a');
    px(ctx, exitX - 24, groundY - 102, 48, 14, '#8f4136');
    px(ctx, exitX + 20, groundY - 106, 14, 22, '#544542');
    // Дверь и тёплые окна
    px(ctx, exitX - 10, groundY - 34, 20, 34, '#4f2b17');
    px(ctx, exitX - 34, groundY - 38, 16, 16, exitUnlocked ? '#fff2b8' : '#323e4f');
    px(ctx, exitX + 18, groundY - 38, 16, 16, exitUnlocked ? '#fff2b8' : '#323e4f');
    // Тень Кирила Юрьевича у крыльца
    drawTeacherShadow(ctx, exitX - 96, groundY - 65, 2.5);

    ctx.fillStyle = 'rgba(12, 16, 28, 0.9)';
    ctx.fillRect(exitX - 118, groundY - 128, 152, 22);
    ctx.strokeStyle = exitUnlocked ? '#ffd166' : '#4e749c';
    ctx.lineWidth = 2;
    ctx.strokeRect(exitX - 118, groundY - 128, 152, 22);
    ctx.fillStyle = exitUnlocked ? '#ffd166' : '#bdd6db';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(exitUnlocked ? 'ВЫХОД! Иди к нему →' : `Закрыто (ост. ${remainingVillains || 0})`, exitX - 42, groundY - 113);
    ctx.textAlign = 'left';

    ctx.restore();

    // 4. Передний план: силуэты мёртвых стволов (плавно исчезают при уходе из ночного леса)
    if (deadTreeAlpha > 0.01) {
      const fgPositions = [-35, 320, 710, 1075, 1440, 1810, 2200, 2570];
      const fgCol = mixHex('#05070b', '#1b3826', brightBlend);
      fgPositions.forEach((fx, i) => {
        const sx = Math.round(fx - camX * 1.25);
        if (sx < -140 || sx > w + 140) return;
        const fw = 32 + (i % 2) * 14;
        const nearPlayer = Math.abs(sx - (player.x - camX)) < 85;
        const baseAlpha = (nearPlayer ? 0.35 : 1) * deadTreeAlpha;
        ctx.fillStyle = fgCol;
        ctx.globalAlpha = baseAlpha;
        ctx.fillRect(sx, 0, fw, h);
        ctx.fillRect(sx - 14, h - 40, fw + 28, 40);
        ctx.fillRect(sx - 56, 0, fw + 112, 18 + (i % 3) * 8);
        ctx.fillRect(sx + fw - 8, 22, 68, 10);
        ctx.globalAlpha = 1;
        if (blueRimAlpha > 0.02) {
          ctx.globalAlpha = blueRimAlpha * baseAlpha;
          px(ctx, sx + fw - 3, 0, 3, h, '#196ad1');
          ctx.globalAlpha = 1;
        }
      });
    }
  }

  // ===== АРЕНА БОЯ В СТИЛЕ UNDERTALE (Разноцветные атаки и Гастер-бластеры!) =====
  function drawBattleProjectile(ctx, pr, tick) {
    const x = Math.round(pr.x);
    const y = Math.round(pr.y);

    if (pr.kind === 'bone') {
      // Кость Папируса/Санса (обычная белая, голубая — не двигайся, оранжевая — двигайся!)
      const mainCol = pr.colorKind === 'blue' ? '#36c9ff' : pr.colorKind === 'orange' ? '#ff8c24' : '#ebe4c8';
      const capCol = pr.colorKind === 'blue' ? '#d4f6ff' : pr.colorKind === 'orange' ? '#ffe8a8' : '#ffffff';
      px(ctx, pr.rx, pr.ry, pr.rw, pr.rh, mainCol);
      px(ctx, pr.rx - 2, pr.ry, pr.rw + 4, 5, capCol);
      px(ctx, pr.rx - 2, pr.ry + pr.rh - 5, pr.rw + 4, 5, capCol);
    } else if (pr.kind === 'scythe') {
      const bladeCol = pr.colorKind === 'orange' ? '#ff8c24' : pr.colorKind === 'blue' ? '#36c9ff' : '#dce4ed';
      const edgeCol = pr.colorKind === 'orange' ? '#ffe8a8' : pr.colorKind === 'blue' ? '#d4f6ff' : '#b52b3b';
      px(ctx, x - 7, y - 4, 13, 4, bladeCol);
      px(ctx, x + 2, y, 4, 8, '#8c99a6');
      px(ctx, x - 8, y - 2, 5, 3, edgeCol);
    } else if (pr.kind === 'apple') {
      px(ctx, x - 4, y - 4, 8, 8, '#d93b26');
      px(ctx, x - 2, y - 2, 3, 3, '#ff6b4a');
      px(ctx, x - 1, y - 6, 3, 2, '#4fa83b');
    } else if (pr.kind === 'coin') {
      const outer = pr.colorKind === 'orange' ? '#ff7b1c' : '#ffd166';
      const inner = pr.colorKind === 'orange' ? '#ffe099' : '#fff3b0';
      px(ctx, x - 4, y - 4, 8, 8, outer);
      px(ctx, x - 2, y - 2, 4, 4, inner);
    } else if (pr.kind === 'venom') {
      const outer = pr.colorKind === 'blue' ? '#2fb8ff' : '#346927';
      const inner = pr.colorKind === 'blue' ? '#d4f6ff' : '#f2b729';
      px(ctx, x - 5, y - 5, 10, 10, outer);
      px(ctx, x - 3, y - 3, 6, 6, inner);
    } else if (pr.kind === 'spike') {
      const outer = pr.colorKind === 'orange' ? '#ff771c' : '#f08b26';
      const inner = pr.colorKind === 'orange' ? '#ffe8a8' : '#ffd166';
      px(ctx, x - 4, y - 4, 8, 8, outer);
      px(ctx, x - 2, y - 2, 4, 4, inner);
    } else if (pr.kind === 'bubble') {
      px(ctx, x - 5, y - 5, 10, 10, '#47b8e0');
      px(ctx, x - 3, y - 3, 6, 6, '#9be8ff');
      px(ctx, x - 2, y - 2, 2, 2, '#ffffff');
    } else if (pr.kind === 'goblin') {
      drawMatrix(ctx, x - 7, y - 7, 0.75, VILLAIN_MODELS.goblin.a, VILLAIN_MODELS.goblin.palette);
    } else if (pr.kind === 'fly') {
      px(ctx, x - 3, y - 2, 6, 4, '#cbd5e1');
      px(ctx, x - 2, y - 1, 4, 3, '#1e2838');
    } else {
      px(ctx, x - 4, y - 4, 8, 8, '#72efdd');
    }
  }

  // Череп Гастер-бластера + луч для Скелета
  const BLASTER_SKULL = [
    '..KKKKKK..',
    '.KWWWWWWK.',
    'KWKKWWKKWK',
    'KWWBWWBWWK',
    'KWWWWWWWWK',
    '.KWKKKKWK.',
    '.KW....WK.',
    '..K....K..'
  ];
  const BLASTER_PAL = { K: '#151924', W: '#edf2f7', B: '#38c9ff' };

  function drawGasterBlaster(ctx, bl, box) {
    const firing = bl.age >= bl.warn;
    const bx = Math.round(bl.x);
    const by = Math.round(bl.y);

    if (!firing) {
      // Предупреждающий прицельный луч перед выстрелом
      const blink = Math.floor(bl.age / 4) % 2 === 0;
      ctx.fillStyle = blink ? 'rgba(110, 215, 255, 0.36)' : 'rgba(110, 215, 255, 0.16)';
      if (bl.dir === 'h') {
        ctx.fillRect(box.x + 2, by - 4, box.w - 4, 8);
      } else {
        ctx.fillRect(bx - 4, box.y + 2, 8, box.h - 4);
      }
    } else {
      // Полноценный энергетический луч Гастер-бластера
      const pulse = Math.max(0.55, 1 - (bl.age - bl.warn) / bl.fire);
      const half = Math.round((bl.beamW * pulse) / 2);
      ctx.fillStyle = '#4ad2ff';
      if (bl.dir === 'h') {
        ctx.fillRect(box.x + 2, by - half - 3, box.w - 4, half * 2 + 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(box.x + 2, by - half + 2, box.w - 4, Math.max(4, half * 2 - 4));
      } else {
        ctx.fillRect(bx - half - 3, box.y + 2, half * 2 + 6, box.h - 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx - half + 2, box.y + 2, Math.max(4, half * 2 - 4), box.h - 4);
      }
    }

    // Сам пиксельный череп бластера
    drawMatrix(ctx, bx - 12, by - 10, 2.4, BLASTER_SKULL, BLASTER_PAL);
  }

  // Тёмно-аметистовое сердце для битвы (приглушённый неяркий цвет, в HUD сверху остаются свитки)
  const HEART_PALETTE = {
    K: '#1a0c21', // тёмный контур
    D: '#3d1c47', // тень сердца
    M: '#5c2c6b', // основной глубокий сливово-фиолетовый цвет
    L: '#8a4c9c'  // мягкий приглушённый блик
  };

  const HEART_MATRIX = [
    '.KKK...KKK.',
    'KMLMK.KMMLK',
    'KLLMMKMMMMK',
    'KMMMMMMMMDK',
    '.KMMMMMMDK.',
    '..KMMMMDK..',
    '...KMMDK...',
    '....KDK....',
    '.....K.....'
  ];

  function drawBattleArena(ctx, w, h, battle) {
    ctx.imageSmoothingEnabled = false;
    px(ctx, 0, 0, w, h, '#000000');

    const box = battle.box;
    let ex = Math.round(w / 2 - 26);
    let ey = 18;

    // 1. Вход в битву: затемнение и плавный перенос врага снизу в центр экрана
    if (battle.phase === 'intro') {
      const k = Math.min(1, battle.introTick / 38);
      const ease = 1 - Math.pow(1 - k, 3);
      ey = Math.round((h - 40) * (1 - ease) + 18 * ease);
    } else if (battle.phase === 'dodge') {
      ex += Math.round(Math.sin(battle.tick * 0.08) * 18);
    } else if (battle.phase === 'slash') {
      ex += Math.round((battle.slashTick % 4 < 2 ? -4 : 4));
    }

    // Противник в центре верхней части арены
    drawVillain(ctx, ex, ey, 3, battle.villain.sprite, true, battle.tick);

    // Имя и полоска HP злодея сверху справа/над врагом (появляются после въезда)
    if (battle.phase !== 'intro' || battle.introTick > 22) {
      const hpBarW = 136;
      const hpBarX = Math.round(w / 2 - hpBarW / 2);
      const hpBarY = 76;
      const hpPct = Math.max(0, Math.min(1, (battle.enemyHp || 100) / 100));
      px(ctx, hpBarX - 2, hpBarY - 2, hpBarW + 4, 12, '#2a2233');
      px(ctx, hpBarX, hpBarY, hpBarW, 8, '#36131c');
      px(ctx, hpBarX, hpBarY, Math.round(hpBarW * hpPct), 8, '#5ca376');

      ctx.fillStyle = '#e2f1ff';
      ctx.font = 'bold 12px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(battle.villain.name + (battle.weakened ? ' [ОСЛАБЛЕН]' : ''), w / 2, 13);
      ctx.textAlign = 'left';
    }

    // Эффект разреза Undertale (фаза slash при нажатии FIGHT)
    if (battle.phase === 'slash') {
      const p = Math.min(1, battle.slashTick / 20);
      ctx.strokeStyle = '#ffdf73';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 36, 10);
      ctx.lineTo(w / 2 - 36 + 72 * p, 10 + 62 * p);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 34, 12);
      ctx.lineTo(w / 2 - 34 + 68 * p, 12 + 58 * p);
      ctx.stroke();
    }

    // Белая рамка боя внизу по центру
    const boxAlpha = battle.phase === 'intro' ? Math.min(1, battle.introTick / 26) : 1;
    ctx.save();
    ctx.globalAlpha = boxAlpha;
    px(ctx, box.x, box.y, box.w, box.h, '#05060a');
    ctx.strokeStyle = battle.hitFlash > 0 ? '#a83254' : '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(box.x, box.y, box.w, box.h);

    if (battle.phase === 'intro') {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 15px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`* ${battle.villain.name} преграждает путь!`, w / 2, box.y + box.h / 2 - 6);
      ctx.fillStyle = '#b4c6dc';
      ctx.font = 'bold 13px "Courier New", monospace';
      ctx.fillText('Готовься уклоняться сердцем...', w / 2, box.y + box.h / 2 + 18);
      ctx.textAlign = 'left';
    } else if (battle.phase === 'menu' || battle.phase === 'slash') {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px "Courier New", monospace';
      const lines = (battle.menuText || `* ${battle.villain.name} ждёт твоего хода!`).split('\n');
      lines.forEach((line, idx) => {
        ctx.fillText(line.slice(0, 44), box.x + 14, box.y + 30 + idx * 22);
      });
    } else {
      battle.projectiles.forEach((pr) => drawBattleProjectile(ctx, pr, battle.tick));
      if (battle.blasters && battle.blasters.length) {
        battle.blasters.forEach((bl) => drawGasterBlaster(ctx, bl, box));
      }
    }

    // Тёмно-аметистовое сердце игрока внутри рамки
    if (battle.phase !== 'intro' && battle.invulnFrames % 6 < 4) {
      drawMatrix(
        ctx,
        Math.round(battle.scrollPos.x - 10),
        Math.round(battle.scrollPos.y - 8),
        1.8,
        HEART_MATRIX,
        HEART_PALETTE
      );
    }
    ctx.restore();
  }

  return {
    drawScrollIcon,
    drawLayeredForest,
    drawBattleArena,
    renderVillainPortrait,
    renderTeacherPortrait,
    drawTeacherShadow,
    drawHero,
    drawVillain,
    drawBrightPine,
    drawBareTreeShape
  };
})();
