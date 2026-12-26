// Top Heroes-inspired 2D cartoon battle, portrait, enemy, and explosive VFX renderer for SPidler.
const SpTopHeroes = (() => {
  const INK = '#16181f';
  const bgCache = new Map();

  // Distinct cartoon palettes, unique weapons & unique animations for all 12 playable heroes!
  const HERO_STYLES = {
    Kael:    { hair:'#f08535', outfit:'#a66838', cape:'#de4f3f', trim:'#ffd15c', iris:'#3c7896', weapon:'sword',     anim:'slash',     band:'#e64a3e' },
    Lyra:    { hair:'#f26847', outfit:'#cf4638', cape:'#ff983b', trim:'#ffe27a', iris:'#c95e2f', weapon:'fireStaff', anim:'pillar',    hat:'mage', orb:'#ff9a36' },
    Elynn:   { hair:'#f2d45a', outfit:'#4c8f43', cape:'#387336', trim:'#ffd96e', iris:'#3d9652', weapon:'bow',       anim:'bowdraw',   elf:true },
    Neris:   { hair:'#dcf2ff', outfit:'#3982d9', cape:'#2a5fa8', trim:'#9cebff', iris:'#2c87db', weapon:'iceWand',   anim:'frostspin', hat:'mage', beard:true, orb:'#6eeaff' },
    Vor:     { hair:'#4a3b52', outfit:'#9c3c36', cape:'#692329', trim:'#f2b355', iris:'#c94747', weapon:'axe',       anim:'whirl',     wild:true },
    Iris:    { hair:'#b17cf7', outfit:'#6e49c4', cape:'#4d3194', trim:'#ffe869', iris:'#7642d6', weapon:'stormOrb',  anim:'levitate',  hat:'mage', orb:'#ffed59' },
    Sera:    { hair:'#f5e29e', outfit:'#62ad49', cape:'#3f8539', trim:'#b8ff85', iris:'#4f9c42', weapon:'longbow',   anim:'leapbow',   elf:true, leaf:true },
    Doran:   { hair:'#e6c16c', outfit:'#3b69b8', cape:'#e0aa36', trim:'#ffe985', iris:'#4fa3ff', weapon:'hammer',    anim:'smash',     band:'#ffd54f' },
    Vex:     { hair:'#32384a', outfit:'#3c4a66', cape:'#23293a', trim:'#70d6ff', iris:'#6ee8ff', weapon:'crossbow',  anim:'snipe',     band:'#52c8ff' },
    Malakor: { hair:'#d8e2f0', outfit:'#3b2859', cape:'#6a2c8a', trim:'#d88cff', iris:'#e27aff', weapon:'scythe',    anim:'reap',      hat:'mage', orb:'#d86bff' },
    Astrid:  { hair:'#ffe278', outfit:'#c45535', cape:'#f2c14e', trim:'#fff2a6', iris:'#ff9a42', weapon:'spear',     anim:'thrust',    band:'#ffe066' },
    Nyx:     { hair:'#2a2238', outfit:'#472438', cape:'#8f2342', trim:'#ff7092', iris:'#ff4d73', weapon:'daggers',   anim:'flurry',    wild:true }
  };

  function getHeroStyle(h) {
    if (!h) return HERO_STYLES.Kael;
    if (HERO_STYLES[h.name]) return HERO_STYLES[h.name];
    const w = h.weapon || (h.type === 'fire' ? 'fireStaff' : h.type === 'ice' ? 'iceWand' : h.type === 'storm' || h.type === 'buffer' ? 'stormOrb' : h.type === 'summoner' ? 'scythe' : h.type === 'ranged' ? 'bow' : 'sword');
    const a = h.anim || (w === 'bow' ? 'bowdraw' : w === 'longbow' ? 'leapbow' : w === 'crossbow' ? 'snipe' : w === 'axe' ? 'whirl' : w === 'hammer' ? 'smash' : w === 'spear' ? 'thrust' : w === 'daggers' ? 'flurry' : w === 'scythe' ? 'reap' : w === 'fireStaff' ? 'pillar' : w === 'iceWand' ? 'frostspin' : w === 'stormOrb' ? 'levitate' : 'slash');
    return {
      hair: h.hair || '#8a684a',
      outfit: h.color || '#5e7da6',
      cape: h.band || h.color || '#3d5278',
      trim: '#ffe27a',
      iris: h.eye || '#5aa3d6',
      weapon: w,
      anim: a,
      hat: h.hat,
      elf: h.elf,
      wild: h.wild,
      beard: h.beard,
      leaf: h.leaf,
      band: h.band,
      orb: h.color || '#ffe27a'
    };
  }

  function loadImg(cache, key, src) {
    if (!src || typeof Image === 'undefined') return null;
    let img = cache.get(key);
    if (!img) {
      img = new Image();
      cache.set(key, img);
      img.src = src;
    }
    return img.complete && img.naturalWidth ? img : null;
  }

  function getBg(theme) {
    if (typeof SpTopHeroesAssets === 'undefined') return null;
    return loadImg(bgCache, theme, SpTopHeroesAssets.bg[theme] || SpTopHeroesAssets.bg.ash);
  }

  // 20 distinct regional background palettes & landmark prop types (every region + sub-stage has its own look!).
  const REGION_BG = [
    { tint: 'rgba(120, 210, 90, 0.10)',  sky: 'rgba(255, 240, 175, 0.14)', prop: 'windmill',  ground: '#5ca83d', accent: '#e85d48' }, // 0 Równina Popiołów
    { tint: 'rgba(195, 178, 125, 0.18)', sky: 'rgba(235, 220, 180, 0.18)', prop: 'arch',      ground: '#7e8f56', accent: '#d6ccb4' }, // 1 Ruiny Asterionu
    { tint: 'rgba(110, 200, 255, 0.22)', sky: 'rgba(220, 244, 255, 0.26)', prop: 'ice',       ground: '#b8ddf2', accent: '#75e8ff' }, // 2 Lodowa Otchłań
    { tint: 'rgba(92, 62, 138, 0.24)',   sky: 'rgba(148, 108, 210, 0.20)', prop: 'obelisk',   ground: '#423959', accent: '#c978ff' }, // 3 Nekropolia
    { tint: 'rgba(225, 92, 36, 0.22)',   sky: 'rgba(255, 148, 62, 0.24)',  prop: 'volcano',   ground: '#78402e', accent: '#ff702b' }, // 4 Płonąca Cytadela
    { tint: 'rgba(118, 36, 58, 0.26)',   sky: 'rgba(255, 92, 92, 0.22)',   prop: 'eclipse',   ground: '#47303d', accent: '#ff4f64' }, // 5 Brama Zaćmienia
    { tint: 'rgba(64, 122, 62, 0.24)',   sky: 'rgba(148, 198, 118, 0.18)', prop: 'swamp',     ground: '#456b3d', accent: '#7dff6b' }, // 6 Szkarłatne Mokradła
    { tint: 'rgba(228, 190, 102, 0.24)', sky: 'rgba(255, 232, 160, 0.24)', prop: 'desert',    ground: '#c9a65d', accent: '#ffe17a' }, // 7 Kryształowe Archiwa
    { tint: 'rgba(135, 122, 96, 0.22)',  sky: 'rgba(205, 190, 165, 0.20)', prop: 'tower',     ground: '#6d6856', accent: '#e0d3b6' }, // 8 Twierdza Echa
    { tint: 'rgba(54, 112, 108, 0.26)',  sky: 'rgba(115, 224, 198, 0.18)', prop: 'crystal',   ground: '#2f665f', accent: '#6effd6' }, // 9 Las Umarłych Gwiazd
    { tint: 'rgba(235, 118, 42, 0.24)',  sky: 'rgba(255, 180, 82, 0.24)',  prop: 'volcano',   ground: '#82462b', accent: '#ffaa3b' }, // 10 Kaldera Feniksa
    { tint: 'rgba(160, 214, 240, 0.26)', sky: 'rgba(240, 250, 255, 0.28)', prop: 'ice',       ground: '#c9e0ed', accent: '#a8f0ff' }, // 11 Srebrne Pustkowia
    { tint: 'rgba(66, 52, 98, 0.28)',    sky: 'rgba(118, 92, 168, 0.22)',  prop: 'obelisk',   ground: '#39324d', accent: '#a682ff' }, // 12 Krypta Królów
    { tint: 'rgba(148, 120, 88, 0.24)',  sky: 'rgba(220, 188, 140, 0.22)', prop: 'arch',      ground: '#705e4c', accent: '#d9c5a7' }, // 13 Złamany Bastion
    { tint: 'rgba(240, 80, 32, 0.26)',   sky: 'rgba(255, 130, 50, 0.26)',  prop: 'volcano',   ground: '#6e2e20', accent: '#ff5c26' }, // 14 Morze Żaru
    { tint: 'rgba(128, 168, 152, 0.24)', sky: 'rgba(210, 232, 224, 0.26)', prop: 'swamp',     ground: '#527064', accent: '#a3e8d0' }, // 15 Wybrzeże Mgły
    { tint: 'rgba(120, 185, 245, 0.28)', sky: 'rgba(230, 245, 255, 0.30)', prop: 'ice',       ground: '#a6d0f0', accent: '#80d8ff' }, // 16 Pałac Zimy
    { tint: 'rgba(56, 38, 92, 0.30)',    sky: 'rgba(130, 86, 188, 0.24)',  prop: 'obelisk',   ground: '#2d2342', accent: '#df85ff' }, // 17 Ołtarz Nocy
    { tint: 'rgba(245, 96, 28, 0.28)',   sky: 'rgba(255, 168, 56, 0.28)',  prop: 'volcano',   ground: '#702a1a', accent: '#ffda4f' }, // 18 Tron Płomieni
    { tint: 'rgba(140, 30, 56, 0.30)',   sky: 'rgba(255, 76, 108, 0.26)',  prop: 'eclipse',   ground: '#3d1f2e', accent: '#ff6685' }, // 19 Korona Zaćmienia
  ];
  const SUB_LIGHT = [
    'rgba(255, 248, 210, 0.06)', // morning
    'rgba(255, 255, 255, 0.00)', // clear noon
    'rgba(255, 190, 95, 0.11)',  // golden hour
    'rgba(105, 85, 165, 0.13)',  // dusk
    'rgba(190, 225, 240, 0.11)', // misty
  ];

  function drawBackground(c, theme, offset, viewHeight, stage = 0) {
    const img = getBg(theme);
    const region = Math.floor((stage || 0) / 20);
    const sub = (stage || 0) % 20;
    const rb = REGION_BG[region % REGION_BG.length] || REGION_BG[0];
    const aspect = img ? img.width / img.height : 16 / 9;
    // Always fill full viewport height seamlessly (no flat bottom strip!), preserving 16:9 proportions.
    const drawH = Math.ceil(viewHeight) + 2;
    const tileW = Math.max(1000, Math.round(drawH * aspect));
    const first = Math.floor(offset / tileW);
    for (let tile = first; tile <= first + 1; tile++) {
      const x = Math.round(tile * tileW - offset);
      if (img) {
        if (tile % 2 === 0) c.drawImage(img, x, -1, tileW + 1, drawH);
        else {
          c.save();
          c.translate(x + tileW + 1, -1);
          c.scale(-1, 1);
          c.drawImage(img, 0, 0, tileW + 1, drawH);
          c.restore();
        }
      } else {
        const g = c.createLinearGradient(0, 0, 0, viewHeight);
        if (theme === 'ice') { g.addColorStop(0, '#9bd0f2'); g.addColorStop(0.32, '#d8efff'); g.addColorStop(1, rb.ground); }
        else if (theme === 'fire') { g.addColorStop(0, '#d99e63'); g.addColorStop(0.35, '#e8c477'); g.addColorStop(1, rb.ground); }
        else if (theme === 'void') { g.addColorStop(0, '#3a6668'); g.addColorStop(0.35, '#3b9b7d'); g.addColorStop(1, rb.ground); }
        else { g.addColorStop(0, '#4f9c46'); g.addColorStop(0.3, '#6cc44a'); g.addColorStop(1, rb.ground); }
        c.fillStyle = g;
        c.fillRect(x, 0, tileW + 1, viewHeight);
      }
    }

    // Per-region atmospheric sky/ground tint + per-sub-stage lighting shift
    c.save();
    const atm = c.createLinearGradient(0, 0, 0, viewHeight);
    atm.addColorStop(0, rb.sky);
    atm.addColorStop(0.42, rb.tint);
    atm.addColorStop(1, rb.tint);
    c.fillStyle = atm;
    c.fillRect(0, 0, 1000, viewHeight);
    const subTint = SUB_LIGHT[sub % SUB_LIGHT.length];
    if (subTint) {
      c.fillStyle = subTint;
      c.fillRect(0, 0, 1000, viewHeight);
    }
    c.restore();

    // Subtle radial edge vignette for cohesive per-location depth (no mismatched sliding props!)
    c.save();
    const vig = c.createRadialGradient(500, viewHeight * 0.52, Math.min(1000, viewHeight) * 0.35, 500, viewHeight * 0.5, 680);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(18, 16, 24, 0.28)');
    c.fillStyle = vig;
    c.fillRect(0, 0, 1000, viewHeight);
    c.restore();
  }

  function shadow(c, x, y, rx, ry, theme) {
    c.save();
    c.fillStyle = theme === 'ice' ? 'rgba(65, 108, 150, 0.28)' :
                  theme === 'fire' ? 'rgba(92, 62, 22, 0.28)' :
                  'rgba(22, 48, 22, 0.30)';
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  function pill(c, fill, x, y, w, h, r, stroke = INK, lw = 2.2) {
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
    c.fillStyle = fill;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = lw;
      c.stroke();
    }
  }

  function outlinePath(c, fill, lw = 3.1) {
    c.fillStyle = fill;
    c.fill();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.strokeStyle = INK;
    c.lineWidth = lw;
    c.stroke();
  }

  function drawTeamRing(c, heroes, t) {
    if (!heroes.length) return;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of heroes) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2 - 4;
    const pulse = 1 + Math.sin(t * 3.2) * 0.025;
    const rx = Math.max(92, (maxX - minX) * 0.56 + 70) * pulse;
    const ry = Math.max(42, (maxY - minY) * 0.62 + 36) * pulse;

    c.save();
    const grad = c.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.25, cx, cy, rx);
    grad.addColorStop(0, 'rgba(92, 255, 110, 0.04)');
    grad.addColorStop(0.68, 'rgba(104, 255, 112, 0.16)');
    grad.addColorStop(0.95, 'rgba(148, 255, 130, 0.56)');
    grad.addColorStop(1, 'rgba(120, 255, 110, 0)');
    c.fillStyle = grad;
    c.beginPath(); c.ellipse(cx, cy, rx * 1.06, ry * 1.08, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(205, 255, 155, 0.88)';
    c.lineWidth = 3.2;
    c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(72, 210, 84, 0.45)';
    c.lineWidth = 6;
    c.beginPath(); c.ellipse(cx, cy, rx + 3, ry + 1.5, 0, 0, Math.PI * 2); c.stroke();
    c.restore();
  }

  function drawBossRing(c, x, y, t, windup) {
    const pulse = 1 + Math.sin(t * 5) * 0.05;
    const rx = (windup > 0 ? 78 + (1.15 - windup) * 115 : 74) * pulse;
    const ry = (windup > 0 ? 24 + (1.15 - windup) * 20 : 22) * pulse;
    c.save();
    const grad = c.createRadialGradient(x, y, rx * 0.2, x, y, rx);
    grad.addColorStop(0, 'rgba(255, 65, 65, 0.05)');
    grad.addColorStop(0.8, 'rgba(255, 58, 52, 0.32)');
    grad.addColorStop(1, 'rgba(255, 45, 45, 0)');
    c.fillStyle = grad;
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = windup > 0 ? '#ffe066' : '#ff4d57';
    c.lineWidth = windup > 0 ? 4.5 : 3.2;
    c.beginPath(); c.ellipse(x, y, rx * 0.94, ry * 0.94, 0, 0, Math.PI * 2); c.stroke();
    c.restore();
  }

  // Shared cute-expressive chibi face & hair builder for BOTH heroes and portraits.
  function drawHeroHead(c, h, st, hurt) {
    // Elf ears
    if (st.elf) {
      c.beginPath();
      c.moveTo(-16, 1); c.lineTo(-29, -6); c.lineTo(-14, 9);
      c.closePath();
      outlinePath(c, '#ffd6b0', 2.8);
    }

    // Back hair volume
    c.beginPath();
    c.ellipse(-2, -5, st.wild ? 24 : 22, 19.5, -0.05, 0, Math.PI * 2);
    outlinePath(c, st.hair, 3.2);

    // Side long locks for mages/Sera
    if (st.leaf || h.name === 'Lyra' || h.name === 'Iris') {
      c.beginPath();
      c.moveTo(-21, -2); c.quadraticCurveTo(-26, 12, -17, 22); c.quadraticCurveTo(-11, 14, -13, 0);
      c.closePath();
      outlinePath(c, st.hair, 2.8);
    }

    // Soft rounded chibi face
    c.beginPath();
    c.ellipse(2, 2, 17.5, 15.5, 0, 0, Math.PI * 2);
    outlinePath(c, '#ffe3c8', 3);

    // Warm cheek blush
    c.fillStyle = 'rgba(255, 128, 122, 0.45)';
    c.beginPath(); c.ellipse(-5.5, 7.6, 3.8, 2.1, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(14, 7.6, 3, 1.8, 0, 0, Math.PI * 2); c.fill();

    // Expressive anime/comic eyes (no glasses look!)
    for (const [ex, ew] of [[0, 4.5], [11.5, 4.0]]) {
      c.fillStyle = '#ffffff';
      c.beginPath(); c.ellipse(ex, 2.2, ew, 4.9, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = st.iris;
      c.beginPath(); c.ellipse(ex + 0.8, 2.4, ew * 0.72, 4.2, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = INK;
      c.beginPath(); c.ellipse(ex + 1.0, 2.6, ew * 0.42, 2.7, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(ex - 0.4, 0.5, 1.55, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(ex + 1.9, 4.2, 0.75, 0, Math.PI * 2); c.fill();
      c.strokeStyle = INK; c.lineWidth = 2.8;
      c.beginPath(); c.arc(ex, 3.0, ew + 0.6, Math.PI * 1.12, Math.PI * 1.92); c.stroke();
    }

    // Determined eyebrows
    c.strokeStyle = '#3b241c'; c.lineWidth = 2.3;
    const fierce = ['sword','axe','hammer','spear','daggers','scythe'].includes(st.weapon);
    c.beginPath(); c.moveTo(-4, fierce ? -6.2 : -5.5); c.lineTo(4, fierce ? -4.2 : -4.8); c.stroke();
    c.beginPath(); c.moveTo(8, fierce ? -4.2 : -4.8); c.lineTo(15.5, fierce ? -6.2 : -5.5); c.stroke();

    // Small smile
    c.strokeStyle = '#8d534a'; c.lineWidth = 1.9;
    c.beginPath();
    if (hurt) { c.moveTo(4, 11.6); c.lineTo(6.5, 9.6); c.lineTo(9, 11.6); }
    else { c.moveTo(4.2, 10.2); c.quadraticCurveTo(7.2, 12.7, 10.2, 10.2); }
    c.stroke();

    // Fluffy beard for Neris
    if (st.beard) {
      c.beginPath();
      c.moveTo(-7, 9); c.quadraticCurveTo(-2, 23, 6.5, 27);
      c.quadraticCurveTo(15, 23, 16, 9); c.quadraticCurveTo(4, 13, -7, 9);
      c.closePath();
      outlinePath(c, '#f4f9ff', 2.8);
    }

    // Sculpted layered cartoon hair bangs
    c.beginPath();
    c.moveTo(-21, 5);
    c.lineTo(-27, -2);
    c.lineTo(-21, -8);
    c.lineTo(st.wild ? -28 : -24, st.wild ? -18 : -16);
    c.lineTo(-12, -17);
    c.lineTo(-5, st.wild ? -30 : -26);
    c.lineTo(4, -19);
    c.lineTo(13, -24);
    c.lineTo(16, -15);
    c.lineTo(24, -12);
    c.lineTo(19, -5);
    c.quadraticCurveTo(14, -1, 10, -8);
    c.quadraticCurveTo(5, 0, 1, -8);
    c.quadraticCurveTo(-5, 1, -9, -7);
    c.lineTo(-16, 6);
    c.closePath();
    outlinePath(c, st.hair, 3);
    c.fillStyle = 'rgba(255, 255, 235, 0.36)';
    c.beginPath(); c.ellipse(0, -14, 10, 3.2, -0.1, 0, Math.PI * 2); c.fill();

    // Accessories
    if (st.hat === 'mage') {
      c.save();
      c.translate(-1, -17);
      c.rotate(-0.08);
      c.beginPath(); c.ellipse(0, 2, 26, 8.5, 0, 0, Math.PI * 2); outlinePath(c, st.outfit, 3.2);
      c.beginPath();
      c.moveTo(-16, 2); c.quadraticCurveTo(-4, -30, 8, -32); c.quadraticCurveTo(2, -16, 16, 2);
      c.closePath();
      outlinePath(c, st.outfit, 3.2);
      c.strokeStyle = st.trim; c.lineWidth = 4;
      c.beginPath(); c.moveTo(-14, -2); c.quadraticCurveTo(0, -6, 14, -2); c.stroke();
      c.restore();
    } else if (st.band) {
      c.strokeStyle = st.band; c.lineWidth = 4.6;
      c.beginPath(); c.moveTo(-16, -9); c.quadraticCurveTo(2, -13, 18, -8); c.stroke();
    } else if (st.leaf) {
      c.save();
      c.translate(-12, -15);
      c.rotate(-0.5);
      c.beginPath(); c.ellipse(0, 0, 8, 4.2, 0, 0, Math.PI * 2); outlinePath(c, '#7cff70', 2.2);
      c.restore();
    }
  }

  // Progressively distinct rarity auras: Common = none, Rare = floor ring, Epic = rune ring + sparks,
  // Legendary = spotlight + counter-runes + 4 crystals, Unique = blazing rays + 6 crystals, Boss = exclusive seal + sunburst + lightning!
  const AURA_TIERS = [
    null, // 0 Common — completely plain!
    { col: '#2494ff', mid: '#78ccff', hi: '#e6f7ff', alpha: 0.72, rad: 33, nodes: 0, crystals: 0, motes: 0,  ah: 0,   rot: 0 },    // 1 Rare
    { col: '#9e47ff', mid: '#d094ff', hi: '#f7ebff', alpha: 0.84, rad: 40, nodes: 4, crystals: 0, motes: 6,  ah: 66,  rot: 1.35 }, // 2 Epic
    { col: '#f5a623', mid: '#ffe052', hi: '#fffbe0', alpha: 0.92, rad: 47, nodes: 6, crystals: 4, motes: 8,  ah: 92,  rot: 1.85 }, // 3 Legendary
    { col: '#ff5c1a', mid: '#ffaa3b', hi: '#fff4c4', alpha: 0.98, rad: 54, nodes: 8, crystals: 6, motes: 12, ah: 112, rot: 2.35 }, // 4 Unique
    { col: '#d91636', mid: '#ff4252', hi: '#ffe059', alpha: 1.00, rad: 66, nodes: 8, crystals: 6, motes: 14, ah: 124, rot: 2.60 }  // 5 Boss Exclusive
  ];

  function drawRarityAura(c, x, y, rarity, t, scale = 1, isBoss = false) {
    const tier = isBoss ? 5 : Math.max(0, Math.min(4, rarity || 0));
    if (tier === 0) return; // Common units have NO aura at all!
    const cfg = AURA_TIERS[tier];
    const pulse = 1 + Math.sin(t * (tier >= 3 ? 4.8 : 3.2)) * (0.035 + tier * 0.01);
    const rx = cfg.rad * scale * pulse;
    const lwBase = Math.max(0.75, scale);

    c.save();
    c.translate(x, y + 1);

    // 1. Ground Magic Circle (progressive detail per tier!)
    c.save();
    c.scale(1, 0.36);

    const rg = c.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx * 1.25);
    rg.addColorStop(0, cfg.mid);
    rg.addColorStop(0.55, cfg.col);
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    c.globalAlpha = cfg.alpha * (0.30 + tier * 0.04);
    c.fillStyle = rg;
    c.beginPath();
    c.arc(0, 0, rx * 1.25, 0, Math.PI * 2);
    c.fill();

    // Dark contrast ring beneath main ring so bright hues pop on grass
    c.globalAlpha = 0.38;
    c.strokeStyle = INK;
    c.lineWidth = (4.6 + tier * 0.7) * lwBase;
    c.beginPath();
    c.arc(0, 0, rx, 0, Math.PI * 2);
    c.stroke();

    // Primary crisp pulsing floor ring (Rare+)
    c.globalAlpha = Math.min(1, cfg.alpha + 0.10);
    c.strokeStyle = cfg.hi;
    c.lineWidth = (2.6 + tier * 0.5) * lwBase;
    c.beginPath();
    c.arc(0, 0, rx, 0, Math.PI * 2);
    c.stroke();

    // Inner colored ring + rotating dashed rune ring + perimeter diamond nodes (Epic+)
    if (tier >= 2) {
      c.globalAlpha = cfg.alpha * 0.85;
      c.strokeStyle = cfg.col;
      c.lineWidth = (2.2 + tier * 0.32) * lwBase;
      c.beginPath();
      c.arc(0, 0, rx * 0.78, 0, Math.PI * 2);
      c.stroke();

      c.save();
      c.rotate(t * cfg.rot);
      c.globalAlpha = Math.min(1, cfg.alpha + 0.08);
      c.strokeStyle = tier === 5 ? '#ffe059' : cfg.mid;
      c.lineWidth = (3.0 + tier * 0.35) * lwBase;
      c.setLineDash(tier >= 5 ? [14, 9] : [12, 10]);
      c.beginPath();
      c.arc(0, 0, rx * 1.14, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);

      const nr = (4.0 + tier * 0.6) * lwBase;
      for (let i = 0; i < cfg.nodes; i++) {
        const ang = (i / cfg.nodes) * Math.PI * 2;
        const nx = Math.cos(ang) * rx, ny = Math.sin(ang) * rx;
        c.fillStyle = tier === 5 ? '#ffe059' : cfg.hi;
        c.strokeStyle = INK;
        c.lineWidth = 1.6 * lwBase;
        c.beginPath();
        c.moveTo(nx, ny - nr); c.lineTo(nx + nr, ny); c.lineTo(nx, ny + nr); c.lineTo(nx - nr, ny);
        c.closePath();
        c.fill(); c.stroke();
      }
      c.restore();
    }

    // Counter-rotating inner rune ring with geometric rune ticks (Legendary+)
    if (tier >= 3) {
      c.save();
      c.rotate(-t * cfg.rot * 1.65);
      c.globalAlpha = Math.min(1, cfg.alpha * 0.94);
      c.strokeStyle = cfg.hi;
      c.lineWidth = 2.4 * lwBase;
      c.setLineDash([8, 9]);
      c.beginPath();
      c.arc(0, 0, rx * 0.62, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
      const ticks = tier === 5 ? 16 : tier === 4 ? 12 : 8;
      c.lineWidth = 2.2 * lwBase;
      c.strokeStyle = tier === 5 ? '#ffe059' : cfg.mid;
      for (let i = 0; i < ticks; i++) {
        const ang = (i / ticks) * Math.PI * 2;
        c.beginPath();
        c.moveTo(Math.cos(ang) * rx * 0.66, Math.sin(ang) * rx * 0.66);
        c.lineTo(Math.cos(ang) * rx * 0.80, Math.sin(ang) * rx * 0.80);
        c.stroke();
      }
      c.restore();
    }

    // Exclusive Boss rotating 8-point crimson-and-gold sovereign star seal on the ground!
    if (tier === 5) {
      c.save();
      c.rotate(-t * 1.3);
      c.globalAlpha = 0.95;
      c.strokeStyle = '#ff2442';
      c.lineWidth = 4.4 * lwBase;
      c.beginPath();
      const spikes = 8;
      for (let i = 0; i < spikes * 2; i++) {
        const ang = (i / (spikes * 2)) * Math.PI * 2;
        const rr = i % 2 === 0 ? rx * 1.36 : rx * 0.92;
        const px = Math.cos(ang) * rr, py = Math.sin(ang) * rr;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath();
      c.stroke();
      c.strokeStyle = '#ffe059';
      c.lineWidth = 1.9 * lwBase;
      c.stroke();
      c.restore();
    }

    c.restore(); // end flat ground circle transform

    // Tier 1 (Rare) stops here — just the clean glowing sky-blue floor ring!
    if (tier === 1) {
      c.restore();
      return;
    }

    const ah = cfg.ah * scale;

    // 2. Soft Vertical Light Spotlight Beam (Legendary+)
    if (tier >= 3) {
      const lg = c.createLinearGradient(0, 2, 0, -ah);
      lg.addColorStop(0, cfg.col);
      lg.addColorStop(0.5, cfg.mid);
      lg.addColorStop(1, 'rgba(255,255,255,0)');
      c.globalAlpha = 0.22 + (tier - 3) * 0.08;
      c.fillStyle = lg;
      c.beginPath();
      c.moveTo(-rx * 0.72, 2);
      c.lineTo(-rx * 0.48, -ah);
      c.lineTo(rx * 0.48, -ah);
      c.lineTo(rx * 0.72, 2);
      c.closePath();
      c.fill();
    }

    // 3. Blazing vertical golden-white speed-line rays around the beam (Unique+)
    if (tier >= 4) {
      c.lineCap = 'round';
      const rays = tier === 5 ? 8 : 6;
      for (let i = 0; i < rays; i++) {
        const p = (t * 1.15 + i / rays) % 1;
        const u = ((i * 37) % 100) / 50 - 1;
        const sx = u * rx * 0.80;
        const sy = -p * ah * 0.96;
        const len = (18 + tier * 3) * scale;
        c.globalAlpha = (1 - p) * 0.85;
        c.strokeStyle = i % 2 === 0 ? cfg.hi : cfg.mid;
        c.lineWidth = (2.0 + (tier === 5 ? 0.6 : 0)) * lwBase;
        c.beginPath();
        c.moveTo(sx, sy);
        c.lineTo(sx, sy - len);
        c.stroke();
      }
    }

    // 4. Exclusive Boss Rotating Sunburst Halo + crackling lightning wisps!
    if (tier === 5) {
      c.save();
      c.translate(0, -48 * scale);
      c.rotate(t * 0.7);
      const rays = 10;
      const rayLen = 70 * scale;
      for (let i = 0; i < rays; i++) {
        c.save();
        c.rotate((i / rays) * Math.PI * 2);
        c.globalAlpha = 0.48;
        c.fillStyle = i % 2 === 0 ? '#ff2442' : '#ffe059';
        c.beginPath();
        c.moveTo(-5 * scale, 0);
        c.lineTo(0, -rayLen);
        c.lineTo(5 * scale, 0);
        c.closePath();
        c.fill();
        c.restore();
      }
      c.restore();

      c.lineJoin = 'round'; c.lineCap = 'round';
      for (let b = 0; b < 3; b++) {
        const side = b === 0 ? -1 : b === 1 ? 1 : (Math.sin(t * 8) >= 0 ? -1 : 1);
        if (Math.sin(t * 24 + b * 4.1) < -0.3) continue;
        const startX = side * rx * (0.68 + b * 0.12);
        const topY = -ah * (0.66 + (b % 2) * 0.22);
        c.beginPath();
        c.moveTo(startX, -2);
        for (let k = 1; k <= 4; k++) {
          const p = k / 4;
          const jitter = Math.sin(t * 32 + b * 7 + k * 5.3) * 9 * scale;
          c.lineTo(startX * (1 - p * 0.25) + jitter, topY * p);
        }
        c.globalAlpha = 0.88;
        c.strokeStyle = b === 2 ? '#ffe059' : '#ff4252';
        c.lineWidth = (b === 2 ? 2.2 : 3.2) * lwBase;
        c.stroke();
        c.globalAlpha = 0.96;
        c.strokeStyle = '#fff9d6';
        c.lineWidth = 1.2 * lwBase;
        c.stroke();
      }
    }

    // 5. 3D-Orbiting Comic-Outlined Energy Crystal Shards (Legendary+)
    if (cfg.crystals > 0) {
      const sw = (3.4 + tier * 0.45) * scale;
      const sh = (6.8 + tier * 0.9) * scale;
      for (let i = 0; i < cfg.crystals; i++) {
        const ang = t * (1.5 + tier * 0.18) + (i / cfg.crystals) * Math.PI * 2;
        const sx = Math.cos(ang) * rx * 0.92;
        const sy = -26 * scale + Math.sin(ang) * 10 * scale + Math.sin(t * 4 + i) * 3 * scale;
        const depth = Math.sin(ang);
        const sc = 0.85 + depth * 0.18;
        c.save();
        c.translate(sx, sy);
        c.scale(sc, sc);
        c.globalAlpha = 0.94;
        c.fillStyle = tier === 5 && i % 2 === 0 ? '#ffe059' : cfg.col;
        c.strokeStyle = INK;
        c.lineWidth = 1.8 * lwBase;
        c.beginPath();
        c.moveTo(0, -sh);
        c.lineTo(sw, 0);
        c.lineTo(0, sh);
        c.lineTo(-sw, 0);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = cfg.hi;
        c.beginPath();
        c.moveTo(0, -sh * 0.72);
        c.lineTo(sw * 0.42, 0);
        c.lineTo(0, -sh * 0.1);
        c.closePath();
        c.fill();
        c.restore();
      }
    }

    // 6. Rising Light Embers / Dust Motes (Epic+)
    for (let i = 0; i < cfg.motes; i++) {
      const p = (t * (0.58 + tier * 0.08) + i / cfg.motes) % 1;
      const u = ((i * 53) % 100) / 50 - 1;
      const mx = u * rx * 0.68 + Math.sin(t * 3.5 + i * 2.1) * 4 * scale;
      const my = -p * ah * 0.96 - 4 * scale;
      const mr = (1.9 + tier * 0.28) * scale * (1 - p * 0.45);
      c.globalAlpha = Math.max(0, Math.sin(p * Math.PI) * Math.min(1, cfg.alpha));
      c.fillStyle = i % 2 === 0 ? cfg.hi : cfg.mid;
      c.beginPath();
      c.arc(mx, my, mr, 0, Math.PI * 2);
      c.fill();
    }

    c.restore();
  }

  // Unified crisp Top Heroes chibi hero facing RIGHT! (Zoomed-out 60-enemy army scale + unique casting anims!)
  function drawHero(c, x, y, h, t, theme, scale, pose, walk, hurt, pickup, casting = false, castFx = '', rarity = 0) {
    const s = scale * 0.72;
    const st = getHeroStyle(h);
    const castPhase = casting ? Math.max(0, 1 - pose / 0.42) : 0; // 1 -> 0 during windup
    drawRarityAura(c, x, y, rarity, t, scale, false);
    c.save();
    c.translate(x, y);
    if (theme) shadow(c, 0, 2, 26 * s, 8 * s, theme);

    // Heroic glowing magic circle under feet during cast windup!
    if (casting && pose < 0.45) {
      const auraCol = h.type === 'fire' ? '#ff8b33' : h.type === 'ice' ? '#6be8ff' : h.type === 'storm' ? '#ffe84d' : h.type === 'ranged' ? '#7cff70' : '#ffd24d';
      c.save();
      c.globalAlpha = Math.min(0.85, (1 - pose / 0.45) * 1.15);
      c.strokeStyle = auraCol;
      c.lineWidth = 3.2;
      c.beginPath(); c.ellipse(0, 0, 26 + Math.sin(t * 20) * 4, 9 + Math.sin(t * 20) * 1.5, 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = auraCol + '33';
      c.beginPath(); c.ellipse(0, 0, 24, 8, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }

    if (pickup > 0) {
      const bend = Math.sin(pickup * Math.PI);
      c.translate(0, 5 * bend); c.rotate(0.45 * bend); c.scale(1, 1 - 0.22 * bend);
    }
    if (hurt) c.rotate(-0.18);
    if (casting && pose < 0.42) {
      // Unique dramatic cast body animation per hero!
      const cp = Math.sin(castPhase * Math.PI);
      if (st.anim === 'smash') { c.translate(8, -cp * 19); c.rotate(0.14 * cp); }
      else if (st.anim === 'levitate') { c.translate(-3, -cp * 16 - 4); c.rotate(-0.08); }
      else if (st.anim === 'leapbow') { c.translate(-5, -cp * 18); c.rotate(-0.12 * cp); }
      else if (st.anim === 'snipe') { c.translate(-3, cp * 5); c.rotate(0.05); }
      else if (st.anim === 'flurry') { c.translate(11 * cp, cp * 3); c.rotate(0.22 * cp); }
      else if (st.anim === 'thrust') { c.translate(14 * cp, -cp * 6); c.rotate(0.15 * cp); }
      else if (st.anim === 'whirl') { c.translate(6, -cp * 10); c.rotate(Math.sin(t * 28) * 0.25); }
      else if (st.anim === 'reap') { c.translate(4, -cp * 8); c.rotate(-0.15 * cp); }
      else if (st.anim === 'frostspin') { c.translate(-2, -cp * 11); c.rotate(Math.sin(t * 16) * 0.14); }
      else { c.translate(h.role === 'Mag' ? -4 : 6, -cp * 10); c.rotate(h.role === 'Mag' ? -0.10 : 0.08); }
    } else if (pose > 0) {
      const pp = Math.sin(pose * Math.PI);
      if (st.anim === 'smash') { c.translate(pp * 14, -pp * 16); c.rotate(pp * 0.12); }
      else if (st.anim === 'thrust') { c.translate(pp * 20, -pp * 3); c.rotate(pp * 0.12); }
      else if (st.anim === 'flurry') { c.translate(pp * 16, pp * 3); c.rotate(pp * 0.18); }
      else if (st.anim === 'leapbow') { c.translate(-pp * 4, -pp * 11); }
      else if (st.anim === 'snipe') { c.translate(-pp * 4, 2); }
      else if (st.anim === 'levitate') { c.translate(-pp * 2, -pp * 9 - 2); }
      else if (st.anim === 'reap') { c.translate(pp * 12, -pp * 6); c.rotate(pp * 0.10); }
      else { c.translate(pp * 12, -pp * 5); }
    }
    c.scale(s, s);
    c.lineJoin = 'round'; c.lineCap = 'round';

    const bob = Math.sin(t * 5) * 1.8 + Math.abs(Math.sin(t * 11)) * 4 * walk;
    const step = Math.sin(t * 12) * 5 * walk;

    // Flowing cape
    c.save();
    c.translate(0, -bob);
    c.beginPath();
    c.moveTo(-8, -42);
    c.quadraticCurveTo(-28 - walk * 5, -24, -24 - Math.sin(t * 7) * 3, -8);
    c.lineTo(-4, -12);
    c.closePath();
    outlinePath(c, st.cape, 3);
    c.restore();

    // Boots / Legs
    for (const [lx, ph] of [[-7, step], [7, -step]]) {
      c.save();
      c.translate(lx, -13 - bob * 0.4);
      c.rotate(ph * 0.06);
      c.beginPath();
      if (c.roundRect) c.roundRect(-5.5, -2, 11, 14, 4); else c.rect(-5.5, -2, 11, 14);
      outlinePath(c, '#593b2e', 3);
      c.restore();
    }

    c.translate(0, -bob);

    // Chibi torso / tunic / robe
    if (h.role === 'Mag') {
      c.beginPath();
      c.moveTo(-14, -40); c.lineTo(14, -40); c.lineTo(18, -10);
      c.quadraticCurveTo(0, -6, -18, -10);
      c.closePath();
      outlinePath(c, st.outfit, 3.2);
      c.fillStyle = '#5a3a28'; c.fillRect(-15, -24, 30, 5);
      c.fillStyle = st.trim; c.fillRect(-4, -25, 8, 7);
    } else {
      c.beginPath();
      if (c.roundRect) c.roundRect(-15, -42, 30, 29, 8); else c.rect(-15, -42, 30, 29);
      outlinePath(c, st.outfit, 3.2);
      c.strokeStyle = st.trim; c.lineWidth = 3.2;
      c.beginPath(); c.moveTo(-11, -39); c.lineTo(11, -17); c.stroke();
      c.fillStyle = '#4e3326'; c.fillRect(-14, -21, 28, 5);
    }

    // Back arm (for ranged bow/crossbow users it draws the string; for Nyx it holds an off-hand dagger!)
    const isBowType = st.weapon === 'bow' || st.weapon === 'longbow' || st.weapon === 'crossbow';
    if (!isBowType) {
      c.beginPath(); c.arc(-15, -31, 6, 0, Math.PI * 2); outlinePath(c, '#ffd6b0', 2.8);
      if (st.weapon === 'daggers') {
        c.save(); c.translate(-16, -29); c.rotate(-0.9 - (pose > 0 ? Math.sin(pose * Math.PI) * 1.4 : 0));
        c.beginPath(); c.moveTo(-3, -4); c.lineTo(0, -24); c.lineTo(4, -4); c.closePath();
        outlinePath(c, '#ff7a96', 2.4);
        c.restore();
      }
    }

    // Head
    c.save();
    c.translate(2, -55);
    drawHeroHead(c, h, st, hurt);
    c.restore();

    // Front hand + 12 unique cel-shaded hero weapons with distinct attack/cast animations!
    c.save();
    c.translate(15, -28);
    if (isBowType) {
      c.rotate(pose >= 0.52 ? -0.14 * Math.sin(((pose - 0.52) / 0.48) * Math.PI) : 0.0);
    } else if (casting && pose < 0.42) {
      if (st.anim === 'whirl') c.rotate(t * 20);
      else if (st.anim === 'frostspin') c.rotate(Math.sin(t * 18) * 1.1 - 0.5);
      else if (st.anim === 'thrust') c.rotate(1.42);
      else if (st.anim === 'flurry') c.rotate(Math.sin(t * 32) * 1.2 + 0.4);
      else c.rotate(h.role === 'Mag' ? -0.95 : -1.05);
    } else {
      if (st.anim === 'thrust') c.rotate(pose > 0 ? 1.38 : 0.65);
      else if (st.anim === 'smash') c.rotate(pose > 0 ? Math.sin(pose * Math.PI) * 1.85 - 0.55 : -0.15);
      else if (st.anim === 'flurry') c.rotate(pose > 0 ? Math.sin(pose * Math.PI * 3) * 1.1 + 0.4 : 0.25);
      else if (st.anim === 'reap') c.rotate(pose > 0 ? Math.sin(pose * Math.PI) * 1.45 - 0.4 : -0.05);
      else c.rotate(pose > 0 ? Math.sin(pose * Math.PI) * 1.15 - 0.25 : 0.12);
    }
    if (st.weapon === 'axe') {
      c.fillStyle = '#734a31'; c.strokeStyle = INK; c.lineWidth = 2.6;
      c.fillRect(-2, -37, 5, 45); c.strokeRect(-2, -37, 5, 45);
      c.beginPath();
      c.moveTo(2, -36); c.quadraticCurveTo(23, -33, 19, -13); c.lineTo(2, -16);
      c.closePath();
      outlinePath(c, '#d7e2ec', 3);
    } else if (st.weapon === 'sword') {
      c.beginPath();
      c.moveTo(-4, -6); c.lineTo(-5, -39); c.lineTo(1, -49); c.lineTo(7, -39); c.lineTo(6, -6);
      c.closePath();
      outlinePath(c, '#e8f1fa', 3);
      c.fillStyle = '#b4c5d8'; c.fillRect(1, -40, 3.5, 32);
      c.beginPath();
      if (c.roundRect) c.roundRect(-10, -8, 22, 6.5, 3); else c.rect(-10, -8, 22, 6.5);
      outlinePath(c, '#f5ba4c', 2.6);
    } else if (st.weapon === 'hammer') {
      c.fillStyle = '#7a4d2b'; c.strokeStyle = INK; c.lineWidth = 2.6;
      c.fillRect(-2.5, -38, 5, 48); c.strokeRect(-2.5, -38, 5, 48);
      c.beginPath();
      if (c.roundRect) c.roundRect(-14, -48, 28, 17, 4); else c.rect(-14, -48, 28, 17);
      outlinePath(c, '#ffd859', 3);
      c.fillStyle = '#fff5b8'; c.fillRect(-10, -45, 20, 4);
    } else if (st.weapon === 'spear') {
      c.fillStyle = '#8c5a32'; c.strokeStyle = INK; c.lineWidth = 2.4;
      c.fillRect(-2, -48, 4.5, 62); c.strokeRect(-2, -48, 4.5, 62);
      c.beginPath(); c.moveTo(-6, -42); c.lineTo(0.2, -62); c.lineTo(6.5, -42); c.closePath();
      outlinePath(c, '#ffe066', 2.6);
      c.fillStyle = '#e04f3e'; c.fillRect(-5, -42, 10, 4);
    } else if (st.weapon === 'daggers') {
      c.beginPath(); c.moveTo(-3.5, -4); c.lineTo(0.5, -30); c.lineTo(5, -4); c.closePath();
      outlinePath(c, '#ff7a96', 2.6);
      c.fillStyle = '#33283c'; c.fillRect(-7, -6, 15, 5);
    } else if (st.weapon === 'crossbow') {
      const kick = pose >= 0.52 ? -Math.sin(((pose - 0.52) / 0.48) * Math.PI) * 5 : 0;
      c.translate(kick, 0);
      c.fillStyle = '#6e4526'; c.strokeStyle = INK; c.lineWidth = 2.4;
      c.fillRect(-10, -4, 30, 7); c.strokeRect(-10, -4, 30, 7);
      c.strokeStyle = '#70d6ff'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(14, -18); c.quadraticCurveTo(22, -0.5, 14, 17); c.stroke();
      c.strokeStyle = '#e8f4ff'; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(14, -17); c.lineTo(0, -0.5); c.lineTo(14, 16); c.stroke();
      if (pose < 0.52) {
        c.strokeStyle = '#70f0ff'; c.lineWidth = 2.6;
        c.beginPath(); c.moveTo(0, -0.5); c.lineTo(29, -0.5); c.stroke();
      }
      // Second hand steadying crossbow stock
      c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-24, -4); c.lineTo(-4, 2); c.stroke();
      c.strokeStyle = st.outfit; c.lineWidth = 3.8;
      c.beginPath(); c.moveTo(-24, -4); c.lineTo(-4, 2); c.stroke();
      c.beginPath(); c.arc(-4, 2, 4.8, 0, Math.PI * 2); outlinePath(c, '#ffd6b0', 2.2);
    } else if (st.weapon === 'bow' || st.weapon === 'longbow') {
      const drawing = pose > 0 && pose < 0.52;
      const released = pose >= 0.52;
      const pull = drawing ? Math.min(1, pose / 0.45) * 14 : released ? Math.max(0, Math.sin(((pose - 0.52) / 0.48) * Math.PI * 2) * 3) : 2;
      const bend = drawing ? (pull / 14) * 5 : 0;
      const hSpan = st.weapon === 'longbow' ? 35 : 29;
      c.beginPath(); c.moveTo(-1 - bend, -hSpan); c.quadraticCurveTo(22, -2, -1 - bend, hSpan - 4);
      c.strokeStyle = INK; c.lineWidth = 8.5; c.stroke();
      c.strokeStyle = st.weapon === 'longbow' ? '#58ad45' : '#c47b3d'; c.lineWidth = 4.2; c.stroke();
      if (st.weapon === 'longbow') {
        c.fillStyle = '#a8ff85'; c.strokeStyle = INK; c.lineWidth = 1.4;
        c.beginPath(); c.ellipse(3, -hSpan + 2, 5.5, 3, -0.5, 0, Math.PI * 2); c.fill(); c.stroke();
        c.beginPath(); c.ellipse(3, hSpan - 6, 5.5, 3, 0.5, 0, Math.PI * 2); c.fill(); c.stroke();
      }
      const nockX = -4 - pull;
      c.strokeStyle = '#fff5d6'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-1 - bend, -hSpan + 2); c.lineTo(nockX, -2); c.lineTo(-1 - bend, hSpan - 6); c.stroke();
      if (!released) {
        const tipX = 24 - pull * 0.7;
        c.strokeStyle = INK; c.lineWidth = 4;
        c.beginPath(); c.moveTo(nockX, -2); c.lineTo(tipX, -2); c.stroke();
        c.strokeStyle = pull > 6 ? '#fff485' : '#ffd85e'; c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(nockX, -2); c.lineTo(tipX, -2); c.stroke();
        c.fillStyle = pull > 6 ? '#ffffff' : '#e6eef7';
        c.strokeStyle = INK; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(tipX + 6, -2); c.lineTo(tipX - 1, -5.5); c.lineTo(tipX - 1, 1.5); c.closePath(); c.fill(); c.stroke();
      }
      const handX = released ? -18 : nockX;
      const handY = released ? -6 : -2;
      c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-26, -6); c.lineTo(handX, handY); c.stroke();
      c.strokeStyle = st.outfit; c.lineWidth = 4.2;
      c.beginPath(); c.moveTo(-26, -6); c.lineTo(handX, handY); c.stroke();
      c.beginPath(); c.arc(handX, handY, 5.2, 0, Math.PI * 2); outlinePath(c, '#ffd6b0', 2.4);
    } else if (st.weapon === 'scythe') {
      c.strokeStyle = INK; c.lineWidth = 7;
      c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -38); c.stroke();
      c.strokeStyle = '#57366e'; c.lineWidth = 3.5;
      c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -38); c.stroke();
      c.beginPath(); c.moveTo(0, -38); c.quadraticCurveTo(28, -48, 30, -18); c.quadraticCurveTo(18, -32, 0, -28); c.closePath();
      outlinePath(c, '#d88cff', 2.6);
    } else if (st.weapon === 'iceWand') {
      c.strokeStyle = INK; c.lineWidth = 6.5;
      c.beginPath(); c.moveTo(0, 12); c.lineTo(0, -28); c.stroke();
      c.strokeStyle = '#6bb8f0'; c.lineWidth = 3.2;
      c.beginPath(); c.moveTo(0, 12); c.lineTo(0, -28); c.stroke();
      c.beginPath(); c.moveTo(0, -48); c.lineTo(10, -34); c.lineTo(0, -24); c.lineTo(-10, -34); c.closePath();
      outlinePath(c, '#8af0ff', 2.6);
    } else if (st.weapon === 'stormOrb') {
      const floatY = -42 + Math.sin(t * 7) * 3.5;
      c.strokeStyle = INK; c.lineWidth = 6.5;
      c.beginPath(); c.moveTo(0, 12); c.lineTo(0, -24); c.stroke();
      c.strokeStyle = '#ffd55e'; c.lineWidth = 3.2;
      c.beginPath(); c.moveTo(0, 12); c.lineTo(0, -24); c.stroke();
      c.beginPath(); c.arc(0, floatY, 9.5, 0, Math.PI * 2); outlinePath(c, '#ffe85c', 2.8);
      c.strokeStyle = '#c97dff'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(0, floatY, 15, 5, t * 4, 0, Math.PI * 2); c.stroke();
    } else {
      // fireStaff & default staff
      c.strokeStyle = INK; c.lineWidth = 7.5;
      c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -32); c.stroke();
      c.strokeStyle = '#9c6334'; c.lineWidth = 3.6;
      c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -32); c.stroke();
      if (st.weapon === 'fireStaff') {
        const fl = Math.sin(t * 14) * 2.5;
        c.beginPath(); c.moveTo(-9, -32); c.quadraticCurveTo(-8, -50, 0, -54 - fl); c.quadraticCurveTo(9, -48, 9, -32); c.closePath();
        outlinePath(c, '#ff7828', 2.4);
        c.beginPath(); c.arc(0, -38, 6.2, 0, Math.PI * 2); outlinePath(c, '#ffe566', 2);
      } else {
        c.beginPath(); c.arc(0, -38, 8.8, 0, Math.PI * 2); outlinePath(c, st.orb || '#ffe663', 2.8);
        c.beginPath(); c.arc(-2.5, -40.5, 3, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill();
      }
      if (casting && pose < 0.42) {
        const charge = 10 + (1 - castPhase) * 14;
        const glowCol = h.type === 'fire' ? '#ff7d2e' : h.type === 'ice' ? '#6be8ff' : '#ffe84d';
        c.save();
        c.globalAlpha = 0.85;
        c.beginPath(); c.arc(0, -38, charge + 6, 0, Math.PI * 2); c.fillStyle = glowCol + '55'; c.fill();
        c.beginPath(); c.arc(0, -38, charge * 0.72, 0, Math.PI * 2); outlinePath(c, glowCol, 2.5);
        c.beginPath(); c.arc(-2, -40, charge * 0.34, 0, Math.PI * 2); c.fillStyle = '#fffef0'; c.fill();
        c.restore();
      }
    }
    c.beginPath(); c.arc(0, 0, 5.5, 0, Math.PI * 2); outlinePath(c, '#ffd6b0', 2.6);
    c.restore();

    if (hurt) {
      c.save(); c.globalAlpha = 0.35; c.fillStyle = '#ff6b6b';
      c.beginPath(); c.ellipse(0, -36, 22, 34, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    c.restore();
  }

  // Crisp Top Heroes cartoon portrait matching the EXACT in-game hero!
  function drawPortrait(canvas, h) {
    if (!canvas || !h) return;
    canvas.width = 128; canvas.height = 128;
    const c = canvas.getContext('2d');
    const st = getHeroStyle(h);
    // Bright cheerful cel-shaded radial card backdrop
    const bg = c.createRadialGradient(64, 52, 8, 64, 64, 92);
    bg.addColorStop(0, '#fff2c9');
    bg.addColorStop(0.55, st.outfit);
    bg.addColorStop(1, '#262030');
    c.fillStyle = bg;
    c.fillRect(0, 0, 128, 128);

    // Subtle sunlit comic rays
    c.save();
    c.translate(64, 68);
    c.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(-10, -90); c.lineTo(10, -90); c.closePath(); c.fill();
    }
    c.restore();

    // Draw zoomed chibi bust + face
    c.save();
    c.translate(62, 166);
    c.scale(1.92, 1.92);
    c.lineJoin = 'round'; c.lineCap = 'round';
    // Shoulders & cape
    c.beginPath(); c.moveTo(-22, -40); c.lineTo(22, -40); c.lineTo(28, -10); c.lineTo(-28, -10); c.closePath();
    outlinePath(c, st.cape, 3);
    c.beginPath();
    if (c.roundRect) c.roundRect(-16, -42, 32, 30, 8); else c.rect(-16, -42, 32, 30);
    outlinePath(c, st.outfit, 3);
    c.strokeStyle = st.trim; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-11, -39); c.lineTo(11, -18); c.stroke();
    c.translate(0, -54);
    drawHeroHead(c, h, st, false);
    c.restore();

    // Crisp comic border frame
    c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(3, 3, 122, 122);
    c.strokeStyle = st.trim; c.lineWidth = 2; c.strokeRect(6, 6, 116, 116);
  }

  // Dark cartoon humanoid enemy styles (clearly distinguishable from player heroes, ZERO animals!).
  const ENEMY_STYLES = {
    beast:    { armor:'#4a3f54', cape:'#7a2430', skin:'#9489a3', hair:'#282230', eye:'#ff8a36', weapon:'axe',    horns:true,  trim:'#e85a4a' },
    skeleton: { armor:'#3b3f4f', cape:'#8c1f2e', skin:'#d6cfd9', hair:'#23242e', eye:'#ff4747', weapon:'sword',  helm:'knight', trim:'#ff6b5c' },
    wraith:   { armor:'#3a2d4f', cape:'#251936', skin:'#b8a9cc', hair:'#1f162b', eye:'#f556ff', weapon:'dagger', hood:true,   trim:'#c95eff' },
    gargoyle: { armor:'#424752', cape:'#5e2d2d', skin:'#8c93a3', hair:'#262830', eye:'#ffae36', weapon:'hammer', horns:true,  trim:'#f58b40' },
    spider:   { armor:'#33303d', cape:'#692136', skin:'#a397ad', hair:'#1e1b26', eye:'#ff4d7a', weapon:'blade',  mask:true,   trim:'#ff5280' },
    archer:       { armor:'#3d3847', cape:'#5e1f2f', skin:'#a898a3', hair:'#241f29', eye:'#ff5964', weapon:'bow',    hood:true,   trim:'#ff6e7a' },
    peasant:      { armor:'#7a5a3c', cape:'#59412b', skin:'#e8c19e', hair:'#593b24', eye:'#3b2820', weapon:'pitchfork', strawHat:true, trim:'#b58d58' },
    mongolArcher: { armor:'#8c2d2d', cape:'#541d22', skin:'#e0b08a', hair:'#241d1c', eye:'#2e1f1c', weapon:'recurveBow', mongolHat:true, trim:'#e8be5a' },
    mageEnemy:    { armor:'#4d2e80', cape:'#2c1a4d', skin:'#c4b4d9', hair:'#211636', eye:'#ff66f5', weapon:'staff', wizardHat:true, trim:'#f5cf5e', orb:'#ff66f5' },
    acolyte:      { armor:'#39284a', cape:'#5c1e3a', skin:'#bfb3cc', hair:'#24192e', eye:'#5eff99', weapon:'staff',  hood:true,   trim:'#64f28f', orb:'#5ef289' },
    boss:     { armor:'#2f2233', cape:'#8f1428', skin:'#7d6f8a', hair:'#1c1421', eye:'#ffcb38', weapon:'greatsword', boss:true, trim:'#ff4d4d' }
  };

  // 10 distinct regional enemy palettes so every location fields its own native-looking army!
  const REGION_ENEMY_PALETTES = [
    { armor:'#7a5a3c', cape:'#5e2d24', trim:'#e09a4a', skin:'#e8c19e', eye:'#ff8a36', orb:'#ffaa45', plume:'#ff5c4d' }, // 0 Ash Plains
    { armor:'#6d7063', cape:'#4c5442', trim:'#d9c88c', skin:'#cfc4b0', eye:'#ffe059', orb:'#ffe066', plume:'#d9b252' }, // 1 Ruins
    { armor:'#42688a', cape:'#294a6e', trim:'#9ce8ff', skin:'#d6ebf7', eye:'#75f5ff', orb:'#70eeff', plume:'#aef6ff' }, // 2 Ice
    { armor:'#3d2d59', cape:'#251936', trim:'#c96eff', skin:'#bfb0d4', eye:'#f56bff', orb:'#d66eff', plume:'#bd75ff' }, // 3 Necropolis
    { armor:'#6e2a20', cape:'#421610', trim:'#ff9638', skin:'#c49a8a', eye:'#ffe047', orb:'#ff6b2b', plume:'#ffaa33' }, // 4 Fire Citadel
    { armor:'#472133', cape:'#290f1d', trim:'#ff526b', skin:'#b89eab', eye:'#ff4757', orb:'#ff526b', plume:'#ff758a' }, // 5 Eclipse Gate
    { armor:'#3f5e36', cape:'#273d20', trim:'#9be864', skin:'#b6cc9e', eye:'#d4ff59', orb:'#7dff6b', plume:'#b5ff6b' }, // 6 Swamp
    { armor:'#8f6c38', cape:'#634320', trim:'#ffe27a', skin:'#e0bd92', eye:'#ff6b42', orb:'#ffd959', plume:'#ff7542' }, // 7 Desert
    { armor:'#54524a', cape:'#383430', trim:'#d4b87c', skin:'#c9bfb0', eye:'#ffae42', orb:'#ffca59', plume:'#e8c97a' }, // 8 Echo Fortress
    { armor:'#2f665f', cape:'#1e423d', trim:'#70ffdb', skin:'#a8d4cb', eye:'#70ffe0', orb:'#6effd6', plume:'#94ffe8' }, // 9 Crystal Forest
  ];
  const PLUME_ALTS = ['#ff5c4d', '#ffd84d', '#58c7ff', '#7dff8a', '#d97aff'];

  // Dark cartoon chibi enemy facing LEFT! (Region-themed + individual faces/accessories + rarity auras!)
  function drawEnemy(c, x, y, boss, t, theme, scale, form, walk, kind, flinch, atkPose = 0, stage = 0, unitIdx = 0, rarity = 0) {
    const key = boss ? 'boss' : (ENEMY_STYLES[form] ? form : 'beast');
    const baseSt = ENEMY_STYLES[key];
    const effRarity = boss ? 5 : Math.max(0, Math.min(3, rarity || 0));
    const eliteScale = boss ? 1 : (effRarity === 3 ? 1.14 : effRarity === 2 ? 1.07 : 1);
    const region = Math.floor((stage || 0) / 20);
    const rpal = REGION_ENEMY_PALETTES[region % REGION_ENEMY_PALETTES.length];
    const seed = (((stage || 0) + 1) * 73 + (unitIdx + 1) * 31) >>> 0;
    const expr = seed % 5;          // 5 distinct facial expressions
    const faceDec = (seed >> 3) % 4;// 4 distinct facial details (none, mustache, goatee, warpaint)
    const acc = (seed >> 5) % 5;    // 5 distinct accessories (plume, headband, bandolier, amulet, alt accent)
    const sizeVar = boss ? 1 : (0.94 + (seed % 7) * 0.02);
    const altTint = acc === 4;
    let weaponChoice = baseSt.weapon;
    if (!boss) {
      if (baseSt.weapon === 'bow' || baseSt.weapon === 'recurveBow') {
        weaponChoice = ['recurveBow', 'crossbow', 'longbow', 'bow'][(seed >> 7) % 4];
      } else if (baseSt.weapon === 'staff') {
        weaponChoice = ['staff', 'wand', 'tome', 'scytheStaff'][(seed >> 7) % 4];
      } else {
        weaponChoice = ['spear', 'halberd', 'axe', 'mace', 'sword', 'pitchfork', 'club'][(seed >> 7) % 7];
      }
    }
    const st = boss ? {
      ...baseSt,
      trim: rpal.trim,
      eye: rpal.eye,
      cape: rpal.cape,
    } : {
      ...baseSt,
      armor: altTint ? rpal.cape : rpal.armor,
      cape: altTint ? rpal.armor : rpal.cape,
      trim: rpal.trim,
      skin: key === 'peasant' || key === 'mongolArcher' ? baseSt.skin : rpal.skin,
      eye: key === 'peasant' || key === 'mongolArcher' ? baseSt.eye : rpal.eye,
      orb: baseSt.orb ? rpal.orb : baseSt.orb,
      weapon: weaponChoice,
    };
    const plumeCol = PLUME_ALTS[(seed >> 8) % PLUME_ALTS.length];
    const s = scale * (boss ? 0.96 : 0.68) * sizeVar * eliteScale;
    const isBow = ['bow', 'recurveBow', 'crossbow', 'longbow'].includes(st.weapon);
    const isStaff = ['staff', 'wand', 'tome', 'scytheStaff'].includes(st.weapon);
    const lunge = atkPose > 0 && !isBow && !isStaff ? (atkPose < 0.4 ? -atkPose * 14 : Math.sin(((atkPose - 0.4) / 0.6) * Math.PI) * 14) : 0;
    const castHop = atkPose > 0 && isStaff ? Math.sin(atkPose * Math.PI) * 6 : 0;
    drawRarityAura(c, x + lunge, y - castHop, effRarity, t, s * 1.15, boss);
    c.save();
    c.translate(x + lunge, y - castHop);
    shadow(c, -lunge, castHop + 2, (boss ? 40 : 25) * s, (boss ? 11 : 7.5) * s, theme);
    if (flinch > 0) {
      c.translate(flinch * 22, -flinch * 6);
      c.rotate(flinch * 0.42);
    }
    const breathe = 1 + Math.sin(t * 4.5) * 0.03;
    c.scale(s / breathe, s * breathe);
    c.lineJoin = 'round'; c.lineCap = 'round';

    const bob = Math.sin(t * 5) * 1.6 + Math.abs(Math.sin(t * 11)) * 4 * walk;
    const step = Math.sin(t * 12) * 5 * walk;

    // Mirror X cleanly so all enemies face LEFT toward the heroes!
    c.save();
    c.scale(-1, 1);

    // Tattered dark cape
    c.save();
    c.translate(0, -bob);
    c.beginPath();
    c.moveTo(-8, -42);
    c.quadraticCurveTo(-30 - walk * 5, -24, -27 - Math.sin(t * 7) * 3, -6);
    c.lineTo(-14, -13);
    c.lineTo(-10, -5);
    c.lineTo(-3, -12);
    c.closePath();
    outlinePath(c, st.cape, 3);
    c.restore();

    // Boots
    for (const [lx, ph] of [[-7, step], [7, -step]]) {
      c.save();
      c.translate(lx, -13 - bob * 0.4);
      c.rotate(ph * 0.06);
      c.beginPath();
      if (c.roundRect) c.roundRect(-5.5, -2, 11, 14, 3.5); else c.rect(-5.5, -2, 11, 14);
      outlinePath(c, '#292230', 3);
      c.restore();
    }

    c.translate(0, -bob);

    // Dark spiked armor / cultist robe
    if (key === 'acolyte') {
      c.beginPath();
      c.moveTo(-14, -40); c.lineTo(14, -40); c.lineTo(18, -9);
      c.quadraticCurveTo(0, -5, -18, -9);
      c.closePath();
      outlinePath(c, st.armor, 3.2);
      c.fillStyle = st.trim; c.fillRect(-4, -36, 8, 25);
    } else {
      c.beginPath();
      if (c.roundRect) c.roundRect(-16, -42, 32, 30, 7); else c.rect(-16, -42, 32, 30);
      outlinePath(c, st.armor, 3.2);
      // Spiked crimson pauldron emblem
      c.strokeStyle = st.trim; c.lineWidth = 3;
      c.beginPath(); c.moveTo(-11, -35); c.lineTo(0, -25); c.lineTo(11, -35); c.stroke();
      c.fillStyle = '#241b29'; c.fillRect(-15, -21, 30, 5);
      // Spiked shoulder pad
      c.beginPath();
      c.moveTo(-19, -40); c.lineTo(-22, -49); c.lineTo(-10, -42);
      c.closePath();
      outlinePath(c, st.trim, 2.5);
      // Individual chest accessory: diagonal bandolier strap or glowing amulet gem
      if (acc === 2) {
        c.strokeStyle = '#3b2416'; c.lineWidth = 4.2;
        c.beginPath(); c.moveTo(-14, -40); c.lineTo(14, -15); c.stroke();
        c.fillStyle = st.trim; c.fillRect(-3, -30, 6, 5);
      } else if (acc === 3) {
        c.beginPath(); c.arc(0, -30, 4.6, 0, Math.PI * 2); outlinePath(c, rpal.orb || '#ffe066', 2);
      }
    }

    // Back arm
    c.beginPath(); c.arc(-15, -31, 6, 0, Math.PI * 2); outlinePath(c, st.skin, 2.8);

    // Chibi Villain Head!
    c.save();
    c.translate(2, -55);

    if (st.hood || st.boss) {
      // Pointed dark hood / billowing dark mane behind head
      c.beginPath();
      c.ellipse(-2, -4, 23, 20, -0.05, 0, Math.PI * 2);
      outlinePath(c, st.armor, 3.2);
    } else {
      c.beginPath();
      c.ellipse(-2, -5, 22, 19, -0.05, 0, Math.PI * 2);
      outlinePath(c, st.hair, 3.2);
    }

    // Face
    c.beginPath();
    c.ellipse(2, 2, 17, 15, 0, 0, Math.PI * 2);
    outlinePath(c, st.hood ? '#2c1f36' : st.skin, 3);

    // Dark lower ninja mask for assassin
    if (st.mask) {
      c.beginPath();
      c.moveTo(-14, 3); c.quadraticCurveTo(2, -1, 18, 3);
      c.quadraticCurveTo(15, 16, 2, 17); c.quadraticCurveTo(-11, 16, -14, 3);
      c.closePath();
      outlinePath(c, st.trim, 2.4);
    }

    // Glowing menacing villain eyes with individual expression (including eyepatch & squinting!)
    for (let ei = 0; ei < 2; ei++) {
      const [ex, ew] = ei === 0 ? [0, 4.4] : [11, 3.9];
      if (!boss && !st.hood && !st.mask && expr === 4 && ei === 0) {
        // Pirate-style dark eyepatch over one eye
        c.strokeStyle = INK; c.lineWidth = 2;
        c.beginPath(); c.moveTo(-14, -5); c.lineTo(14, 3); c.stroke();
        c.fillStyle = '#1f1c24';
        c.beginPath(); c.ellipse(ex, 2, 5.2, 4.4, -0.1, 0, Math.PI * 2); c.fill();
        continue;
      }
      c.fillStyle = st.eye;
      if (!boss && expr === 3) {
        c.fillRect(ex - ew, 1.2, ew * 2, 2.6);
      } else {
        c.beginPath();
        c.moveTo(ex - ew, -0.5);
        c.lineTo(ex + ew, 2.2);
        c.lineTo(ex + ew * 0.6, 5.2);
        c.lineTo(ex - ew * 0.8, 4.2);
        c.closePath();
        c.fill();
      }
      c.strokeStyle = INK; c.lineWidth = 2.6;
      const browTilt = expr === 2 ? (ei === 0 ? -2.2 : 0.4) : 0;
      c.beginPath(); c.moveTo(ex - ew - 1, -3 + browTilt); c.lineTo(ex + ew + 1, 1.5 - browTilt * 0.4); c.stroke();
    }

    // Individual facial expression & facial details (mustache, goatee, warpaint, scar)
    if (!st.hood && !st.mask) {
      if (expr === 1) {
        // Fierce open battle shout with teeth
        c.fillStyle = '#3b151e';
        c.beginPath(); c.ellipse(6, 11, 5.5, 4, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff'; c.fillRect(3, 8.2, 6, 2.2);
      } else if (expr === 2) {
        // Crooked smirk + diagonal cheek scar
        c.strokeStyle = '#361c24'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(2, 11); c.quadraticCurveTo(7, 12.5, 11, 8.5); c.stroke();
        c.strokeStyle = '#b05a5a'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(-6, 5); c.lineTo(-2, 12); c.stroke();
      } else if (expr === 3) {
        // Clenched grit teeth
        c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 1.5;
        c.fillRect(1, 9, 10, 4.2); c.strokeRect(1, 9, 10, 4.2);
      } else {
        // Classic grumpy sneer + fang
        c.strokeStyle = '#361c24'; c.lineWidth = 2.1;
        c.beginPath(); c.moveTo(3, 10.5); c.lineTo(10.5, 9); c.stroke();
        c.fillStyle = '#ffffff';
        c.beginPath(); c.moveTo(4.5, 10.2); c.lineTo(6, 13.5); c.lineTo(7.5, 10); c.closePath(); c.fill();
      }
      if (!boss && faceDec === 1) {
        // Bandit mustache
        c.strokeStyle = st.hair; c.lineWidth = 2.6;
        c.beginPath(); c.moveTo(6, 8); c.quadraticCurveTo(1, 9, -2, 11.5); c.moveTo(6, 8); c.quadraticCurveTo(11, 9, 13.5, 11); c.stroke();
      } else if (!boss && faceDec === 2) {
        // Short goatee beard
        c.fillStyle = st.hair;
        c.beginPath(); c.moveTo(2, 13); c.lineTo(6, 19); c.lineTo(10, 13); c.closePath(); c.fill();
      } else if (!boss && faceDec === 3) {
        // War-paint stripes on cheeks
        c.strokeStyle = rpal.trim; c.lineWidth = 2;
        c.beginPath(); c.moveTo(-7, 6); c.lineTo(-3, 9); c.moveTo(-8, 9); c.lineTo(-4, 12); c.stroke();
      }
    }

    // Individual head accessory: feather plume or fluttering bandana tails
    if (!boss && acc === 0) {
      c.beginPath();
      c.moveTo(-6, -21); c.quadraticCurveTo(-18, -36, -4, -39); c.quadraticCurveTo(-2, -29, 0, -21);
      c.closePath();
      outlinePath(c, plumeCol, 2.2);
    } else if (!boss && acc === 1) {
      const tw = Math.sin(t * 7 + unitIdx) * 3;
      c.fillStyle = plumeCol; c.strokeStyle = INK; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(-16, -6); c.lineTo(-31, -2 + tw); c.lineTo(-27, 4 + tw); c.lineTo(-15, 0); c.closePath(); c.fill(); c.stroke();
    }

    // Helm / Hood / Straw Hat / Mongol Hat / Horns / Boss Crown!
    if (st.strawHat) {
      // Classic cartoon peasant straw hat!
      c.beginPath(); c.ellipse(2, -13, 27, 8, -0.05, 0, Math.PI * 2); outlinePath(c, '#e6c56c', 2.8);
      c.beginPath(); c.moveTo(-14, -13); c.quadraticCurveTo(2, -33, 18, -13); c.closePath(); outlinePath(c, '#d9b252', 2.8);
      c.strokeStyle = '#9c4338'; c.lineWidth = 3.5;
      c.beginPath(); c.moveTo(-12, -15); c.quadraticCurveTo(2, -12, 16, -15); c.stroke();
    } else if (st.mongolHat) {
      // Fur-trimmed Mongol steppe archer pointed hat (malakhai) + braided trim!
      c.beginPath(); c.moveTo(-16, -11); c.quadraticCurveTo(2, -37, 20, -11); c.closePath(); outlinePath(c, '#992c2c', 2.8);
      c.beginPath(); c.ellipse(2, -12, 21, 7.5, 0, 0, Math.PI * 2); outlinePath(c, '#f0e2c8', 2.8);
      c.beginPath(); c.moveTo(-18, -10); c.lineTo(-22, 6); c.lineTo(-13, 5); c.lineTo(-12, -10); c.closePath(); outlinePath(c, '#634332', 2.2);
      c.beginPath(); c.arc(2, -26, 3.6, 0, Math.PI * 2); outlinePath(c, '#ffd152', 2);
    } else if (st.wizardHat) {
      // Dark enemy wizard pointed hat with gold band!
      c.save();
      c.translate(1, -15);
      c.rotate(-0.08);
      c.beginPath(); c.ellipse(0, 2, 25, 8, 0, 0, Math.PI * 2); outlinePath(c, st.armor, 2.8);
      c.beginPath(); c.moveTo(-15, 2); c.quadraticCurveTo(-4, -30, 8, -32); c.quadraticCurveTo(2, -16, 15, 2); c.closePath(); outlinePath(c, st.armor, 2.8);
      c.strokeStyle = st.trim; c.lineWidth = 3.8;
      c.beginPath(); c.moveTo(-13, -2); c.quadraticCurveTo(0, -6, 13, -2); c.stroke();
      c.restore();
    } else if (st.helm === 'knight') {
      c.beginPath();
      c.moveTo(-19, 2); c.quadraticCurveTo(-16, -24, 2, -23);
      c.quadraticCurveTo(21, -22, 20, -2);
      c.lineTo(12, -8); c.lineTo(-4, -9); c.lineTo(-14, -4);
      c.closePath();
      outlinePath(c, st.armor, 3);
      // Crimson plume crest
      c.beginPath();
      c.moveTo(-6, -22); c.quadraticCurveTo(-12, -37, 8, -32); c.quadraticCurveTo(2, -24, 4, -22);
      c.closePath();
      outlinePath(c, st.trim, 2.6);
    } else if (st.hood) {
      c.beginPath();
      c.moveTo(-21, 7);
      c.quadraticCurveTo(-24, -23, 0, -25);
      c.quadraticCurveTo(20, -24, 21, -4);
      c.quadraticCurveTo(8, -12, -4, -9);
      c.lineTo(-16, 8);
      c.closePath();
      outlinePath(c, st.armor, 3);
      c.strokeStyle = st.trim; c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(-16, -4); c.quadraticCurveTo(2, -13, 18, -5); c.stroke();
    } else {
      // Spiky dark hair
      c.beginPath();
      c.moveTo(-21, 4); c.lineTo(-27, -5); c.lineTo(-19, -12); c.lineTo(-22, -20);
      c.lineTo(-8, -18); c.lineTo(-2, -28); c.lineTo(7, -18); c.lineTo(17, -22);
      c.lineTo(22, -10); c.lineTo(17, -4); c.quadraticCurveTo(6, -11, -2, -5);
      c.lineTo(-15, 5);
      c.closePath();
      outlinePath(c, st.hair, 3);
    }

    if (st.horns || st.boss) {
      const hcol = st.boss ? '#ffd052' : '#ded4c8';
      for (const [hx, dir] of [[-12, -1], [14, 1]]) {
        c.beginPath();
        c.moveTo(hx - 4, -13);
        c.quadraticCurveTo(hx + dir * (st.boss ? 18 : 11), st.boss ? -32 : -27, hx + dir * (st.boss ? 12 : 8), st.boss ? -39 : -30);
        c.quadraticCurveTo(hx + dir * 2, -24, hx + 5, -13);
        c.closePath();
        outlinePath(c, hcol, 2.6);
      }
    }
    if (st.boss) {
      c.beginPath();
      c.moveTo(-12, -19); c.lineTo(-14, -33); c.lineTo(-5, -25); c.lineTo(0, -37);
      c.lineTo(6, -25); c.lineTo(15, -33); c.lineTo(12, -19);
      c.closePath();
      outlinePath(c, '#ffd140', 2.8);
      c.beginPath(); c.arc(0, -25, 3, 0, Math.PI * 2); outlinePath(c, '#ff3d4d', 1.5);
    }
    c.restore();

    // Front hand + dark villain weapon with full melee swing, bow-draw & mage-cast animations!
    c.save();
    c.translate(15, -28);
    const wRot = atkPose > 0
      ? (isBow ? -0.05 : isStaff ? (atkPose < 0.5 ? -0.85 * (atkPose / 0.5) : -0.85 + ((atkPose - 0.5) / 0.5) * 1.15) :
        (atkPose < 0.42 ? -0.95 * (atkPose / 0.42) : -0.95 + ((atkPose - 0.42) / 0.58) * 1.95))
      : (0.18 + Math.sin(t * 5) * 0.06);
    c.rotate(wRot);
    if (st.weapon === 'pitchfork') {
      // Angry peasant wooden pitchfork!
      c.fillStyle = '#7d502e'; c.strokeStyle = INK; c.lineWidth = 2.4;
      c.fillRect(-1, -44, 4.5, 56); c.strokeRect(-1, -44, 4.5, 56);
      c.strokeStyle = INK; c.lineWidth = 5;
      c.beginPath(); c.moveTo(-9, -40); c.lineTo(11, -40); c.moveTo(-9, -40); c.lineTo(-9, -54); c.moveTo(1, -40); c.lineTo(1, -56); c.moveTo(11, -40); c.lineTo(11, -54); c.stroke();
      c.strokeStyle = '#c9d1db'; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(-9, -40); c.lineTo(11, -40); c.moveTo(-9, -40); c.lineTo(-9, -54); c.moveTo(1, -40); c.lineTo(1, -56); c.moveTo(11, -40); c.lineTo(11, -54); c.stroke();
    } else if (st.weapon === 'recurveBow') {
      const drawing = atkPose > 0 && atkPose < 0.54;
      const released = atkPose >= 0.54;
      const pull = drawing ? Math.min(1, atkPose / 0.46) * 14 : released ? Math.max(0, Math.sin(((atkPose - 0.54) / 0.46) * Math.PI * 2) * 3) : 2;
      const bend = drawing ? (pull / 14) * 5 : 0;
      const nockX = -6 - pull;
      // Curved golden-horn Mongol composite recurve bow flexes while drawing!
      c.beginPath(); c.moveTo(-2 - bend, -32); c.quadraticCurveTo(15, -22, 18, -2); c.quadraticCurveTo(15, 18, -2 - bend, 28);
      c.strokeStyle = INK; c.lineWidth = 8.4; c.stroke();
      c.strokeStyle = '#e0a943'; c.lineWidth = 4.2; c.stroke();
      c.strokeStyle = '#fff6dc'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-2 - bend, -30); c.lineTo(nockX, -2); c.lineTo(-2 - bend, 26); c.stroke();
      if (!released) {
        const tipX = 24 - pull * 0.7;
        c.strokeStyle = INK; c.lineWidth = 4;
        c.beginPath(); c.moveTo(nockX, -2); c.lineTo(tipX, -2); c.stroke();
        c.strokeStyle = pull > 6 ? '#fff485' : '#ffdf70'; c.lineWidth = 2.6;
        c.beginPath(); c.moveTo(nockX, -2); c.lineTo(tipX, -2); c.stroke();
        c.fillStyle = '#fff9d6'; c.strokeStyle = INK; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(tipX + 6, -2); c.lineTo(tipX - 1, -5.5); c.lineTo(tipX - 1, 1.5); c.closePath(); c.fill(); c.stroke();
      }
      // Second hand visibly gripping & pulling the bowstring!
      const handX = released ? -18 : nockX;
      const handY = released ? -6 : -2;
      c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-26, -6); c.lineTo(handX, handY); c.stroke();
      c.strokeStyle = st.armor; c.lineWidth = 4.2;
      c.beginPath(); c.moveTo(-26, -6); c.lineTo(handX, handY); c.stroke();
      c.beginPath(); c.arc(handX, handY, 5.2, 0, Math.PI * 2); outlinePath(c, st.skin, 2.4);
    } else if (st.weapon === 'greatsword' || st.weapon === 'sword') {
      const bh = st.boss ? 62 : 46;
      const bw = st.boss ? 9 : 6.5;
      c.beginPath();
      c.moveTo(-bw, -6); c.lineTo(-bw - 1, -bh + 9); c.lineTo(0, -bh); c.lineTo(bw + 1, -bh + 9); c.lineTo(bw, -6);
      c.closePath();
      outlinePath(c, st.boss ? '#ff6242' : '#585c6b', 3);
      c.fillStyle = st.trim; c.fillRect(-1.5, -bh + 12, 3, bh - 20);
      c.beginPath();
      if (c.roundRect) c.roundRect(-12, -8, 24, 6.5, 3); else c.rect(-12, -8, 24, 6.5);
      outlinePath(c, '#2d2433', 2.6);
    } else if (st.weapon === 'axe' || st.weapon === 'hammer') {
      c.fillStyle = '#3b2c38'; c.strokeStyle = INK; c.lineWidth = 2.6;
      c.fillRect(-2, -39, 5, 48); c.strokeRect(-2, -39, 5, 48);
      if (st.weapon === 'axe') {
        c.beginPath(); c.moveTo(2, -38); c.quadraticCurveTo(23, -34, 18, -13); c.lineTo(2, -16); c.closePath();
        outlinePath(c, '#6a6f82', 3);
      } else {
        c.beginPath(); if (c.roundRect) c.roundRect(-8, -42, 22, 16, 4); else c.rect(-8, -42, 22, 16);
        outlinePath(c, '#62697a', 3);
      }
    } else if (st.weapon === 'dagger' || st.weapon === 'blade') {
      c.beginPath(); c.moveTo(-3, -4); c.quadraticCurveTo(18, -14, 19, -34); c.lineTo(3, -12); c.closePath();
      outlinePath(c, '#8d879e', 2.6);
    } else if (st.weapon === 'bow') {
      const drawing = atkPose > 0 && atkPose < 0.54;
      const released = atkPose >= 0.54;
      const pull = drawing ? Math.min(1, atkPose / 0.46) * 14 : released ? Math.max(0, Math.sin(((atkPose - 0.54) / 0.46) * Math.PI * 2) * 3) : 2;
      const bend = drawing ? (pull / 14) * 5 : 0;
      const nockX = -4 - pull;
      c.beginPath(); c.moveTo(-1 - bend, -29); c.quadraticCurveTo(21, -2, -1 - bend, 25);
      c.strokeStyle = INK; c.lineWidth = 8.2; c.stroke();
      c.strokeStyle = '#633442'; c.lineWidth = 4; c.stroke();
      c.strokeStyle = '#ff6e85'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-1 - bend, -27); c.lineTo(nockX, -2); c.lineTo(-1 - bend, 23); c.stroke();
      if (!released) {
        const tipX = 22 - pull * 0.7;
        c.strokeStyle = INK; c.lineWidth = 4;
        c.beginPath(); c.moveTo(nockX, -2); c.lineTo(tipX, -2); c.stroke();
        c.strokeStyle = pull > 6 ? '#fff485' : '#ff5775'; c.lineWidth = 2.5;
        c.beginPath(); c.moveTo(nockX, -2); c.lineTo(tipX, -2); c.stroke();
      }
      const handX = released ? -18 : nockX;
      const handY = released ? -6 : -2;
      c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-26, -6); c.lineTo(handX, handY); c.stroke();
      c.strokeStyle = st.armor; c.lineWidth = 4.2;
      c.beginPath(); c.moveTo(-26, -6); c.lineTo(handX, handY); c.stroke();
      c.beginPath(); c.arc(handX, handY, 5.2, 0, Math.PI * 2); outlinePath(c, st.skin, 2.4);
    } else if (st.weapon === 'spear') {
      // Long steel spear with fluttering pennant tassel
      c.fillStyle = '#754b2c'; c.strokeStyle = INK; c.lineWidth = 2.4;
      c.fillRect(-1.5, -52, 4.5, 68); c.strokeRect(-1.5, -52, 4.5, 68);
      c.beginPath(); c.moveTo(0.8, -68); c.lineTo(8, -48); c.lineTo(0.8, -42); c.lineTo(-6.5, -48); c.closePath();
      outlinePath(c, '#c4cdd9', 2.4);
      c.fillStyle = st.trim;
      c.beginPath(); c.moveTo(2, -44); c.lineTo(13, -38); c.lineTo(9, -31); c.lineTo(1, -39); c.closePath(); c.fill(); c.stroke();
    } else if (st.weapon === 'halberd') {
      // Polearm halberd: tall shaft + crescent axe blade + back hook + spear spike
      c.fillStyle = '#634028'; c.strokeStyle = INK; c.lineWidth = 2.4;
      c.fillRect(-2, -52, 5, 68); c.strokeRect(-2, -52, 5, 68);
      c.beginPath(); c.moveTo(0.5, -67); c.lineTo(6.5, -50); c.lineTo(-5.5, -50); c.closePath();
      outlinePath(c, '#b9c4d1', 2.2);
      c.beginPath(); c.moveTo(2.5, -50); c.quadraticCurveTo(22, -44, 17, -26); c.lineTo(2.5, -31); c.closePath();
      outlinePath(c, '#9aa5b5', 2.4);
      c.beginPath(); c.moveTo(-2, -42); c.lineTo(-12, -39); c.lineTo(-2, -34); c.closePath();
      outlinePath(c, '#8d96a6', 2);
    } else if (st.weapon === 'mace') {
      // Spiked iron morningstar mace
      c.fillStyle = '#4f3a36'; c.strokeStyle = INK; c.lineWidth = 2.4;
      c.fillRect(-2, -38, 4.5, 48); c.strokeRect(-2, -38, 4.5, 48);
      c.beginPath(); c.arc(0.5, -42, 9.5, 0, Math.PI * 2); outlinePath(c, '#6a7282', 2.6);
      c.fillStyle = '#d4dbe6';
      for (const [sx, sy] of [[-11, -42], [12, -42], [0.5, -53], [-7, -49], [8, -49]]) {
        c.beginPath(); c.arc(sx, sy, 2.8, 0, Math.PI * 2); c.fill(); c.stroke();
      }
    } else if (st.weapon === 'club') {
      // Chunky iron-banded wooden war club
      c.beginPath(); c.moveTo(-3, 6); c.lineTo(-8, -32); c.quadraticCurveTo(0, -44, 10, -32); c.lineTo(4, 6); c.closePath();
      outlinePath(c, '#7a5230', 2.6);
      c.strokeStyle = '#3d424d'; c.lineWidth = 3.5;
      c.beginPath(); c.moveTo(-6, -24); c.lineTo(8, -24); c.moveTo(-5, -14); c.lineTo(6, -14); c.stroke();
    } else if (st.weapon === 'crossbow') {
      // Wooden crossbow with curved steel prod, taut string & disappearing bolt on release!
      const drawing = atkPose > 0 && atkPose < 0.54;
      const released = atkPose >= 0.54;
      const pull = drawing ? Math.min(1, atkPose / 0.46) * 5 : released ? 0 : 3;
      // Horizontal stock
      c.beginPath();
      if (c.roundRect) c.roundRect(-14, -6, 36, 7, 3); else c.rect(-14, -6, 36, 7);
      outlinePath(c, '#7a4f2e', 2.4);
      // Steel prod mounted vertically at front
      c.strokeStyle = INK; c.lineWidth = 6.5;
      c.beginPath(); c.moveTo(18, -19); c.quadraticCurveTo(25, -2.5, 18, 14); c.stroke();
      c.strokeStyle = '#aeb9c7'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(18, -19); c.quadraticCurveTo(25, -2.5, 18, 14); c.stroke();
      // Taut string
      c.strokeStyle = '#fff5dc'; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(18, -18); c.lineTo(released ? 16 : (4 - pull), -2.5); c.lineTo(18, 13); c.stroke();
      // Loaded bolt
      if (!released) {
        c.strokeStyle = INK; c.lineWidth = 3.4;
        c.beginPath(); c.moveTo(4 - pull, -2.5); c.lineTo(29 - pull * 0.4, -2.5); c.stroke();
        c.strokeStyle = '#ffe56b'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(4 - pull, -2.5); c.lineTo(29 - pull * 0.4, -2.5); c.stroke();
      }
      // Second hand steadying the stock
      c.strokeStyle = INK; c.lineWidth = 7.2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-24, -4); c.lineTo(-4, 0); c.stroke();
      c.strokeStyle = st.armor; c.lineWidth = 3.8;
      c.beginPath(); c.moveTo(-24, -4); c.lineTo(-4, 0); c.stroke();
      c.beginPath(); c.arc(-4, 0, 4.8, 0, Math.PI * 2); outlinePath(c, st.skin, 2.2);
    } else if (st.weapon === 'longbow') {
      // Tall curved dark-wood English longbow with flexing draw & arrow release!
      const drawing = atkPose > 0 && atkPose < 0.54;
      const released = atkPose >= 0.54;
      const pull = drawing ? Math.min(1, atkPose / 0.46) * 15 : released ? Math.max(0, Math.sin(((atkPose - 0.54) / 0.46) * Math.PI * 2) * 3) : 2;
      const bend = drawing ? (pull / 15) * 6 : 0;
      const nockX = -5 - pull;
      c.beginPath(); c.moveTo(-2 - bend, -35); c.quadraticCurveTo(22, -2, -2 - bend, 31);
      c.strokeStyle = INK; c.lineWidth = 8.4; c.stroke();
      c.strokeStyle = '#6e4526'; c.lineWidth = 4.2; c.stroke();
      c.strokeStyle = '#f5ecd2'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-2 - bend, -33); c.lineTo(nockX, -2); c.lineTo(-2 - bend, 29); c.stroke();
      if (!released) {
        const tipX = 24 - pull * 0.7;
        c.strokeStyle = INK; c.lineWidth = 4;
        c.beginPath(); c.moveTo(nockX, -2); c.lineTo(tipX, -2); c.stroke();
        c.strokeStyle = '#ffe975'; c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(nockX, -2); c.lineTo(tipX, -2); c.stroke();
      }
      const handX = released ? -18 : nockX;
      const handY = released ? -6 : -2;
      c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-26, -6); c.lineTo(handX, handY); c.stroke();
      c.strokeStyle = st.armor; c.lineWidth = 4.2;
      c.beginPath(); c.moveTo(-26, -6); c.lineTo(handX, handY); c.stroke();
      c.beginPath(); c.arc(handX, handY, 5.2, 0, Math.PI * 2); outlinePath(c, st.skin, 2.4);
    } else if (st.weapon === 'wand') {
      // Short ornate wand with glowing star/crystal tip
      c.strokeStyle = INK; c.lineWidth = 6.2;
      c.beginPath(); c.moveTo(0, 6); c.lineTo(4, -22); c.stroke();
      c.strokeStyle = '#6b422e'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(0, 6); c.lineTo(4, -22); c.stroke();
      c.beginPath(); c.moveTo(4, -33); c.lineTo(10, -24); c.lineTo(4, -17); c.lineTo(-2, -24); c.closePath();
      outlinePath(c, st.orb || '#70e8ff', 2.2);
      if (atkPose > 0 && atkPose < 0.65) {
        c.beginPath(); c.arc(4, -25, 9 + Math.sin(atkPose * Math.PI) * 6, 0, Math.PI * 2);
        c.fillStyle = (st.orb || '#70e8ff') + '66'; c.fill();
      }
    } else if (st.weapon === 'tome') {
      // Open floating dark spellbook with glowing rune pages!
      const bob = Math.sin(t * 6) * 2;
      c.save(); c.translate(4, -18 + bob); c.rotate(-0.18);
      c.beginPath(); c.moveTo(0, -10); c.lineTo(-14, -14); c.lineTo(-14, 6); c.lineTo(0, 10); c.closePath();
      outlinePath(c, '#f2e8cf', 2.2);
      c.beginPath(); c.moveTo(0, -10); c.lineTo(14, -14); c.lineTo(14, 6); c.lineTo(0, 10); c.closePath();
      outlinePath(c, '#fff6df', 2.2);
      c.strokeStyle = st.orb || '#c96eff'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-9, -6); c.lineTo(-4, -5); c.moveTo(4, -5); c.lineTo(9, -6); c.moveTo(-9, 1); c.lineTo(-4, 2); c.stroke();
      if (atkPose > 0 && atkPose < 0.65) {
        c.beginPath(); c.arc(0, -8, 10 + Math.sin(atkPose * Math.PI) * 8, 0, Math.PI * 2);
        c.fillStyle = (st.orb || '#c96eff') + '66'; c.fill();
      }
      c.restore();
    } else if (st.weapon === 'scytheStaff') {
      // Tall arcane staff topped with a glowing curved energy scythe blade
      c.strokeStyle = INK; c.lineWidth = 7.2;
      c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -34); c.stroke();
      c.strokeStyle = '#3f2c4a'; c.lineWidth = 3.5;
      c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -34); c.stroke();
      c.beginPath(); c.moveTo(0, -36); c.quadraticCurveTo(20, -40, 24, -18); c.quadraticCurveTo(10, -28, 0, -26); c.closePath();
      outlinePath(c, st.orb || '#ff5e9a', 2.4);
      c.beginPath(); c.arc(0, -36, 5.5, 0, Math.PI * 2); outlinePath(c, '#ffe066', 2);
    } else {
      c.strokeStyle = INK; c.lineWidth = 7.2;
      c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -32); c.stroke();
      c.strokeStyle = '#47304f'; c.lineWidth = 3.5;
      c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -32); c.stroke();
      c.beginPath(); c.arc(0, -38, 8.2, 0, Math.PI * 2); outlinePath(c, st.orb || '#5ef289', 2.6);
      if (atkPose > 0 && atkPose < 0.65) {
        c.beginPath(); c.arc(0, -38, 12 + Math.sin(atkPose * Math.PI) * 7, 0, Math.PI * 2);
        c.fillStyle = (st.orb || '#ff66f5') + '66'; c.fill();
      }
    }
    c.beginPath(); c.arc(0, 0, 5.5, 0, Math.PI * 2); outlinePath(c, st.skin, 2.6);
    c.restore();

    c.restore(); // undo mirror X

    // Green heal cross badge above enemy healers!
    if (kind === 'healer') {
      c.save();
      c.translate(0, -90);
      const pulse = 1 + Math.sin(t * 6) * 0.14;
      c.scale(pulse, pulse);
      c.fillStyle = '#5ef289'; c.strokeStyle = INK; c.lineWidth = 2.4;
      c.beginPath(); c.arc(0, 0, 9.5, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#ffffff'; c.fillRect(-5, -2, 10, 4); c.fillRect(-2, -5, 4, 10);
      c.restore();
    }

    if (flinch > 0.15) {
      c.save(); c.globalAlpha = Math.min(0.45, flinch * 0.9);
      c.fillStyle = '#fff9d6';
      c.beginPath(); c.ellipse(0, boss ? -42 : -36, boss ? 34 : 23, boss ? 46 : 36, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    c.restore();
  }

  // Classic Top Heroes cartoon bone-in MEAT / HAM drop!
  function drawMeat(c, x, y, t) {
    c.save();
    c.translate(x, y - 10 - Math.abs(Math.sin(t * 4.5 + x * 0.1)) * 5);
    c.rotate(-0.55 + Math.sin(t * 3 + x) * 0.08);
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath(); c.moveTo(4, -3); c.lineTo(15, -3); c.lineTo(15, 3); c.lineTo(4, 3); c.closePath();
    outlinePath(c, '#fff6df', 2.6);
    for (const [bx, by] of [[16, -3.5], [16, 3.5]]) {
      c.beginPath(); c.arc(bx, by, 3.6, 0, Math.PI * 2); outlinePath(c, '#fff6df', 2.4);
    }
    c.beginPath(); c.ellipse(-2, 0, 12.5, 9.5, 0, 0, Math.PI * 2); outlinePath(c, '#c9433a', 3);
    c.beginPath(); c.ellipse(-6, 0, 7.5, 7.8, 0, 0, Math.PI * 2); outlinePath(c, '#ff7366', 2.2);
    c.beginPath(); c.ellipse(-6, 0, 3.2, 3.6, 0, 0, Math.PI * 2); c.fillStyle = '#fff3d6'; c.fill();
    c.beginPath(); c.ellipse(2, -4.5, 4, 1.8, -0.3, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,0.65)'; c.fill();
    c.restore();
  }

  // ===== EXPLOSIVE CARTOON SKILL & COMBAT VFX =====
  function drawExplosion(c, x, y, t, outerCol, midCol, radius = 48) {
    if (t < 0 || t > 1) return;
    const grow = Math.min(1, t * 2.2);
    const fade = Math.max(0, 1 - Math.max(0, t - 0.3) / 0.7);
    c.save();
    c.globalAlpha = fade;
    c.translate(x, y);

    // Expanding comic shockwave ring on the ground
    c.strokeStyle = outerCol;
    c.lineWidth = Math.max(1, 6 * (1 - t));
    c.beginPath(); c.ellipse(0, 12, radius * 1.45 * grow, radius * 0.42 * grow, 0, 0, Math.PI * 2); c.stroke();

    // Jagged cartoon blast starburst!
    const spikes = 10;
    c.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i * Math.PI) / spikes + t * 0.8;
      const r = (i % 2 === 0 ? radius * 1.18 : radius * 0.52) * grow;
      const px = Math.cos(a) * r, py = Math.sin(a) * r * 0.85;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
    outlinePath(c, outerCol, 3);

    // Bright inner fireball core
    c.beginPath(); c.arc(0, 0, radius * 0.56 * grow, 0, Math.PI * 2);
    c.fillStyle = midCol; c.fill();
    c.beginPath(); c.arc(0, 0, radius * 0.28 * grow, 0, Math.PI * 2);
    c.fillStyle = '#fffef0'; c.fill();

    // Flying cartoon smoke puffs & sparks
    for (let i = 0; i < 6; i++) {
      const a = i * (Math.PI / 3) + 0.3;
      const d = radius * (0.45 + t * 1.15);
      const sx = Math.cos(a) * d, sy = Math.sin(a) * d * 0.72 - t * 16;
      const sr = (8 + (i % 2) * 5) * (1 - t * 0.55);
      if (sr > 1) {
        c.beginPath(); c.arc(sx, sy, sr, 0, Math.PI * 2);
        outlinePath(c, i % 2 ? 'rgba(255,245,215,0.88)' : outerCol, 2.2);
      }
    }
    c.restore();
  }

  function drawLightning(c, x, y, p, color = '#ffe84d') {
    c.save();
    c.globalAlpha = Math.max(0, 1 - Math.max(0, p - 0.55) / 0.45);
    const pts = [[x - 8, 0]];
    const steps = 8;
    const jSeed = Math.floor(p * 14);
    for (let i = 1; i < steps; i++) {
      const jitter = Math.sin(i * 19.3 + jSeed * 7.1 + x * 0.2) * 24;
      pts.push([x + jitter, y * (i / steps)]);
    }
    pts.push([x, y]);
    c.lineCap = 'round'; c.lineJoin = 'round';
    const trace = () => { c.beginPath(); pts.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)); };
    trace(); c.strokeStyle = 'rgba(255, 240, 80, 0.45)'; c.lineWidth = 24; c.stroke();
    trace(); c.strokeStyle = color; c.lineWidth = 10; c.stroke();
    trace(); c.strokeStyle = '#fffde8'; c.lineWidth = 4.2; c.stroke();
    // Branching mini arcs
    for (let b = 2; b < 6; b += 2) {
      const [bx, by] = pts[b];
      c.strokeStyle = color; c.lineWidth = 4;
      c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + (b === 2 ? -28 : 28), by + 18); c.lineTo(bx + (b === 2 ? -18 : 18), by + 34); c.stroke();
    }
    drawExplosion(c, x, y, Math.min(1, p * 1.4), color, '#fffef0', 34);
    c.restore();
  }

  function drawIceBlast(c, x, y, t) {
    const fade = Math.max(0, 1 - Math.max(0, t - 0.4) / 0.6);
    c.save(); c.globalAlpha = fade; c.translate(x, y);
    c.strokeStyle = '#b8f6ff'; c.lineWidth = 5 * (1 - t) + 1;
    c.beginPath(); c.ellipse(0, 10, 20 + t * 65, 6 + t * 20, 0, 0, Math.PI * 2); c.stroke();
    for (let i = -3; i <= 3; i++) {
      const h = (26 + Math.abs(i % 2) * 20) * Math.min(1, t * 4);
      const sx = i * (11 + t * 7);
      c.beginPath();
      c.moveTo(sx - 7, 10); c.lineTo(sx - 5, 10 - h * 0.7); c.lineTo(sx, 10 - h); c.lineTo(sx + 6, 10 - h * 0.65); c.lineTo(sx + 7, 10);
      c.closePath();
      outlinePath(c, i % 2 === 0 ? '#6ee8ff' : '#c9fbff', 2.4);
    }
    drawExplosion(c, 0, -4, t, '#66e2ff', '#ffffff', 36);
    c.restore();
  }

  function drawSlashBurst(c, x, y, t, color) {
    c.save(); c.globalAlpha = Math.max(0, (1 - t) * 0.42);
    c.translate(x, y);
    c.lineCap = 'round';
    // Subtle, crisp single crescent slash so melee warriors never obscure enemies
    c.strokeStyle = INK; c.lineWidth = 5 * (1 - t) + 1.5;
    c.beginPath(); c.arc(0, -14, 20 + t * 22, -1.25 + t * 1.6, 0.55 + t * 1.6); c.stroke();
    c.strokeStyle = color || '#fff4c2'; c.lineWidth = 3 * (1 - t) + 1;
    c.beginPath(); c.arc(0, -14, 20 + t * 22, -1.25 + t * 1.6, 0.55 + t * 1.6); c.stroke();
    c.restore();
  }

  function drawSkillFx(c, e, p, source, points) {
    c.save();
    c.globalAlpha *= (e.skill ? 0.72 : 0.56);
    try {
      drawSkillFxInner(c, e, p, source, points);
    } finally {
      c.restore();
    }
  }

  function drawSkillFxInner(c, e, p, source, points) {
    const fx = e.fx || 'melee';
    const hero = SP.heroes[e.hero] || {};
    const pos = points[0] || { x: source.x + 80, y: source.y };
    const cx = points.reduce((n, q) => n + q.x, 0) / Math.max(1, points.length);
    const cy = points.reduce((n, q) => n + q.y, 0) / Math.max(1, points.length);

    if (['lightning', 'chain', 'electric', 'thunder'].includes(fx) || (e.skill && hero.type === 'storm')) {
      if (p < 0.28) {
        // Charging storm orb over the mage before bolts crash down!
        const q = p / 0.28;
        drawExplosion(c, source.x + 12, source.y - 44, q * 0.45, '#ffe84d', '#fffef0', 18 + q * 10);
        return;
      }
      const sp = (p - 0.28) / 0.72;
      points.slice(0, 5).forEach(q => drawLightning(c, q.x, q.y - 10, sp, '#ffe84d'));
      if (points.length > 1 && sp > 0.15) {
        c.save(); c.strokeStyle = '#fff36e'; c.lineWidth = 4;
        for (let i = 1; i < Math.min(6, points.length); i++) {
          const a = points[i - 1], z = points[i];
          c.beginPath(); c.moveTo(a.x, a.y - 24);
          c.lineTo((a.x + z.x) / 2, (a.y + z.y) / 2 - 42);
          c.lineTo(z.x, z.y - 24); c.stroke();
        }
        c.restore();
      }
      return;
    }
    if (['fireball', 'ringfire', 'meteor', 'eruption'].includes(fx) || (e.skill && hero.type === 'fire')) {
      if (fx === 'meteor') {
        if (p < 0.28) {
          drawExplosion(c, source.x + 10, source.y - 44, p / 0.28 * 0.5, '#ff8533', '#fff070', 22);
          return;
        }
        const mp = (p - 0.28) / 0.72;
        for (let j = 0; j < 4; j++) {
          const q = Math.min(1, Math.max(0, mp * 1.45 - j * 0.12));
          const mx = cx - 55 + j * 38, my = cy - 170 * (1 - q);
          if (q < 0.85) {
            c.strokeStyle = '#ff8c33'; c.lineWidth = 12;
            c.beginPath(); c.moveTo(mx - 36, my - 62); c.lineTo(mx, my); c.stroke();
            c.beginPath(); c.arc(mx, my, 16, 0, Math.PI * 2); outlinePath(c, '#ffd85c', 3);
          } else {
            drawExplosion(c, mx, cy - 14, (q - 0.75) / 0.25, '#ff6833', '#fff070', 54);
          }
        }
        return;
      }
      // 3-phase FIREBALL: 1) charge on staff -> 2) HUGE blazing fireball flies -> 3) MASSIVE explosion on impact!
      if (p < 0.26) {
        const q = p / 0.26;
        const r = 10 + q * 16;
        c.save();
        c.beginPath(); c.arc(source.x + 18, source.y - 46, r + 9, 0, Math.PI * 2); c.fillStyle = 'rgba(255,130,36,0.35)'; c.fill();
        c.beginPath(); c.arc(source.x + 18, source.y - 46, r, 0, Math.PI * 2); outlinePath(c, '#ff6e2b', 3);
        c.beginPath(); c.arc(source.x + 18, source.y - 46, r * 0.52, 0, Math.PI * 2); c.fillStyle = '#fff599'; c.fill();
        c.restore();
      } else if (p < 0.60) {
        const q = (p - 0.26) / 0.34;
        const bx = source.x + 18 + (cx - source.x - 18) * q;
        const by = source.y - 46 + (cy - 18 - (source.y - 46)) * q - Math.sin(q * Math.PI) * 38;
        const fbR = e.skill ? 24 : 15;
        c.save();
        // Big fiery comet tail
        const dx = cx - (source.x + 18), dy = (cy - 18) - (source.y - 46);
        const len = Math.hypot(dx, dy) || 1;
        const tx = bx - (dx / len) * (fbR * 2.8), ty = by - (dy / len) * (fbR * 2.8);
        c.strokeStyle = 'rgba(255,110,36,0.45)'; c.lineWidth = fbR * 1.9; c.lineCap = 'round';
        c.beginPath(); c.moveTo(tx, ty); c.lineTo(bx, by); c.stroke();
        c.strokeStyle = '#ff9d36'; c.lineWidth = fbR * 1.2;
        c.beginPath(); c.moveTo(tx, ty); c.lineTo(bx, by); c.stroke();
        // Blazing fireball body
        c.beginPath(); c.arc(bx, by, fbR, 0, Math.PI * 2); outlinePath(c, '#ff5e24', 3.4);
        c.beginPath(); c.arc(bx + 2, by - 2, fbR * 0.62, 0, Math.PI * 2); c.fillStyle = '#ffcf40'; c.fill();
        c.beginPath(); c.arc(bx + 4, by - 4, fbR * 0.32, 0, Math.PI * 2); c.fillStyle = '#fffef0'; c.fill();
        c.restore();
      } else {
        const ep = (p - 0.58) / 0.42;
        drawExplosion(c, cx, cy - 16, ep, '#ff5a26', '#ffe85c', e.skill ? 72 : 44);
        if (e.skill) points.slice(1, 5).forEach(q => drawExplosion(c, q.x, q.y - 14, Math.min(1, ep * 1.15), '#ff8533', '#fff280', 38));
      }
      return;
    }
    if (['iceground', 'icenova', 'blizzard', 'glacier'].includes(fx) || (e.skill && hero.type === 'ice')) {
      if (p < 0.28) {
        drawExplosion(c, source.x + 14, source.y - 44, p / 0.28 * 0.45, '#66e2ff', '#ffffff', 16);
        return;
      }
      if (p < 0.58) {
        const q = (p - 0.28) / 0.30;
        const ix = source.x + 14 + (cx - source.x - 14) * q;
        const iy = source.y - 44 + (cy - 18 - (source.y - 44)) * q - Math.sin(q * Math.PI) * 26;
        c.strokeStyle = '#9ef2ff'; c.lineWidth = 10;
        c.beginPath(); c.moveTo(ix - 22, iy); c.lineTo(ix, iy); c.stroke();
        c.beginPath(); c.arc(ix, iy, e.skill ? 16 : 11, 0, Math.PI * 2); outlinePath(c, '#6be8ff', 2.6);
        return;
      }
      drawIceBlast(c, cx, cy - 14, (p - 0.58) / 0.42);
      return;
    }
    if (['spin', 'fury', 'quake', 'rupture'].includes(fx)) {
      drawSlashBurst(c, e.skill ? cx : source.x + 12, e.skill ? cy - 6 : source.y - 6, p, e.color || '#ffd959');
      if (['quake', 'rupture'].includes(fx)) {
        drawExplosion(c, cx, cy - 12, p, '#ffaa45', '#fff299', 58);
      }
      return;
    }
    if (['multishot', 'charged', 'arrowrain', 'volley', 'ranged', 'nature', 'roots'].includes(fx)) {
      if (fx === 'arrowrain' || fx === 'volley' || e.skill) {
        for (let j = 0; j < 7; j++) {
          const q = Math.min(1, Math.max(0, p * 1.4 - j * 0.05));
          const ax = cx + (j - 3) * 18, ay = cy - 140 * (1 - q);
          if (q < 0.9) {
            c.strokeStyle = INK; c.lineWidth = 5;
            c.beginPath(); c.moveTo(ax - 12, ay - 26); c.lineTo(ax, ay); c.stroke();
            c.strokeStyle = e.color || '#9eff6e'; c.lineWidth = 2.6;
            c.beginPath(); c.moveTo(ax - 12, ay - 26); c.lineTo(ax, ay); c.stroke();
          }
        }
        if (p > 0.35) drawExplosion(c, cx, cy - 14, (p - 0.35) / 0.65, e.color || '#7dff66', '#fffef0', 48);
      } else {
        const q = Math.min(1, p * 1.7);
        const ax = source.x + 28 + (pos.x - source.x - 28) * q;
        const ay = source.y - 42 + (pos.y - 26 - (source.y - 42)) * q;
        c.strokeStyle = INK; c.lineWidth = 5.5;
        c.beginPath(); c.moveTo(ax - 24, ay); c.lineTo(ax + 4, ay); c.stroke();
        c.strokeStyle = '#ffe85c'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(ax - 24, ay); c.lineTo(ax + 4, ay); c.stroke();
        if (q >= 0.85) drawExplosion(c, pos.x, pos.y - 20, (p - 0.45) / 0.55, '#ffe85c', '#ffffff', 22);
      }
      return;
    }
    // Crisp melee comic slash + hit burst!
    drawSlashBurst(c, source.x + 16, source.y - 8, p, e.color || '#ffe26a');
  }

  function drawMapleDamage(c, x, y, text, opts = {}) {
    const str = String(text);
    const style = opts.style || 'normal';
    const p = Math.max(0, Math.min(1, opts.p ?? 0.3));
    const baseSize = style === 'crit' ? 34 : style === 'normal' ? 28 : 22;
    const fontSize = Math.round(baseSize * (opts.scale || 1));
    // Pop-in bounce (0.55 -> 1.24 -> 1.0) & smooth late fade
    const bounce = p < 0.14 ? 0.55 + (p / 0.14) * 0.69 : p < 0.28 ? 1.24 - ((p - 0.14) / 0.14) * 0.24 : 1.0;
    const alpha = (p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1) * (opts.alpha ?? 0.78);
    if (alpha <= 0.02) return;

    const pal = style === 'crit'
      ? { top: '#ff2436', mid: '#ff2b78', bot: '#ff69d9', rim: '#ffffff', ink: '#29081c' }
      : style === 'heal'
      ? { top: '#e2ff99', mid: '#52f27a', bot: '#18a852', rim: '#ffffff', ink: '#0d2b18' }
      : style === 'enemy'
      ? { top: '#ffb0c4', mid: '#f03e5c', bot: '#9e1938', rim: '#ffe8ee', ink: '#240812' }
      : { top: '#fff89c', mid: '#ffbf24', bot: '#ff6d0a', rim: '#ffffff', ink: '#2b1204' };

    const advance = fontSize * 0.60;
    const totalW = (str.length - 1) * advance;

    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y);
    c.scale(bounce, bounce);

    // Classic MapleStory jagged crit starburst behind the first digit!
    if (style === 'crit') {
      c.save();
      c.translate(-totalW / 2 - fontSize * 0.24, -fontSize * 0.26);
      const spikes = 10, rOut = fontSize * 0.52, rIn = fontSize * 0.24;
      c.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const ang = (i * Math.PI) / spikes - 0.2;
        const r = i % 2 === 0 ? rOut : rIn;
        const sx = Math.cos(ang) * r, sy = Math.sin(ang) * r;
        if (i === 0) c.moveTo(sx, sy); else c.lineTo(sx, sy);
      }
      c.closePath();
      c.fillStyle = '#ff9d1c';
      c.strokeStyle = '#29081c';
      c.lineWidth = 3;
      c.fill();
      c.stroke();
      c.fillStyle = '#fff599';
      c.beginPath(); c.arc(0, 0, rIn * 0.65, 0, Math.PI * 2); c.fill();
      c.restore();
    }

    c.font = `900 ${fontSize}px "Arial Black", "Impact", "Trebuchet MS", system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';

    const grad = c.createLinearGradient(0, -fontSize * 0.48, 0, fontSize * 0.46);
    grad.addColorStop(0, pal.top);
    grad.addColorStop(0.52, pal.mid);
    grad.addColorStop(1, pal.bot);

    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      const dx = -totalW / 2 + i * advance;
      const dy = (i % 2 === 0 ? -2.2 : 2.2);
      const tilt = (i % 2 === 0 ? -0.055 : 0.055);
      c.save();
      c.translate(dx, dy);
      c.rotate(tilt);

      // 1. Thick dark outer 3D outline
      c.lineWidth = Math.max(5, fontSize * 0.28);
      c.strokeStyle = pal.ink;
      c.strokeText(ch, 0, 2.2);
      c.strokeText(ch, 0, 0);

      // 2. Signature MapleStory crisp white glossy rim
      c.lineWidth = Math.max(2.6, fontSize * 0.13);
      c.strokeStyle = pal.rim;
      c.strokeText(ch, 0, 0);

      // 3. Vivid vertical gradient fill
      c.fillStyle = grad;
      c.fillText(ch, 0, 0);

      c.restore();
    }
    c.restore();
  }

  function drawDamageText(c, x, y, text, color) {
    c.save();
    c.font = '900 18px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    c.textAlign = 'center';
    c.lineJoin = 'round';
    c.lineWidth = 4.8;
    c.strokeStyle = INK;
    c.strokeText(text, x, y);
    c.fillStyle = color;
    c.fillText(text, x, y);
    c.restore();
  }

  function drawHeroBars(c, x, y, hpRatio, manaRatio, stunned) {
    const w = 32;
    pill(c, '#23262e', x - w / 2, y + 3, w, 4.5, 2.2, INK, 1.5);
    if (hpRatio > 0) {
      pill(c, stunned ? '#ffca4f' : '#5ef26f', x - w / 2 + 1, y + 4, Math.max(2, (w - 2) * Math.min(1, hpRatio)), 2.5, 1.3, null, 0);
    }
    pill(c, '#23262e', x - w / 2, y + 8.5, w, 4, 2, INK, 1.4);
    if (manaRatio > 0) {
      pill(c, '#58c7ff', x - w / 2 + 1, y + 9.4, Math.max(2, (w - 2) * Math.min(1, manaRatio)), 2.2, 1.1, null, 0);
    }
  }

  function drawEnemyBar(c, x, y, w, ratio, isHealer) {
    if (ratio >= 0.999) return;
    pill(c, '#23262e', x - w / 2, y, w, 4.5, 2.2, INK, 1.4);
    if (ratio > 0) {
      pill(c, isHealer ? '#64f58c' : '#ff5252', x - w / 2 + 1, y + 1, Math.max(2, (w - 2) * Math.min(1, ratio)), 2.5, 1.2, null, 0);
    }
  }

  function drawSummon(c, x, y, id, t, sc = 1) {
    const sm = SP.summons[id] || SP.summons[0];
    const col = sm.color;
    const kind = sm.kind || 'heal';
    const flap = Math.sin(t * 7 + id) * 0.25;
    c.save();
    c.translate(x, y + Math.sin(t * 3.4 + id) * 5);
    c.scale(sc, sc);
    c.lineJoin = 'round'; c.lineCap = 'round';

    // Soft glowing elemental halo behind spirit
    const g = c.createRadialGradient(0, 0, 4, 0, 0, 26);
    g.addColorStop(0, col + '88'); g.addColorStop(1, col + '00');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 26, 0, Math.PI * 2); c.fill();

    if (kind === 'phoenix') {
      // Blazing golden-orange Phoenix with wide flame wings & tail crest!
      for (const side of [-1, 1]) {
        c.save(); c.scale(side, 1); c.rotate(flap);
        c.beginPath(); c.moveTo(4, -2); c.quadraticCurveTo(26, -22, 24, -2); c.quadraticCurveTo(18, 10, 4, 5); c.closePath();
        outlinePath(c, '#ff7a29', 2.4);
        c.beginPath(); c.moveTo(6, -1); c.quadraticCurveTo(18, -13, 17, -1); c.closePath();
        c.fillStyle = '#ffe566'; c.fill();
        c.restore();
      }
      c.beginPath(); c.moveTo(-6, 8); c.lineTo(0, 20); c.lineTo(6, 8); c.closePath(); outlinePath(c, '#ff5938', 2);
      c.beginPath(); c.arc(0, 0, 11.5, 0, Math.PI * 2); outlinePath(c, '#ffbe33', 2.6);
      c.beginPath(); c.moveTo(-4, -10); c.lineTo(0, -18); c.lineTo(4, -10); c.closePath(); outlinePath(c, '#ffe866', 2);
    } else if (kind === 'dragon') {
      // Winged Storm Dragonling with bat wings & lightning horns!
      for (const side of [-1, 1]) {
        c.save(); c.scale(side, 1); c.rotate(flap * 1.1);
        c.beginPath(); c.moveTo(5, -2); c.lineTo(24, -16); c.lineTo(22, 2); c.lineTo(14, 0); c.lineTo(12, 7); c.lineTo(5, 4); c.closePath();
        outlinePath(c, '#7a3ec4', 2.4);
        c.restore();
      }
      c.beginPath(); c.moveTo(-8, -9); c.lineTo(-14, -19); c.lineTo(-3, -11); c.closePath(); outlinePath(c, '#ffe266', 2);
      c.beginPath(); c.moveTo(8, -9); c.lineTo(14, -19); c.lineTo(3, -11); c.closePath(); outlinePath(c, '#ffe266', 2);
      c.beginPath(); c.arc(0, 0, 12, 0, Math.PI * 2); outlinePath(c, col, 2.6);
    } else if (kind === 'shield') {
      // Floating Runic Crystal Golem with orbiting stone plates!
      for (const side of [-1, 1]) {
        const ox = side * (16 + Math.sin(t * 4) * 2);
        c.beginPath(); c.roundRect(ox - 5, -8, 10, 16, 3); outlinePath(c, '#4f8db8', 2.2);
      }
      c.beginPath(); c.moveTo(0, -16); c.lineTo(13, -4); c.lineTo(10, 12); c.lineTo(0, 16); c.lineTo(-10, 12); c.lineTo(-13, -4); c.closePath();
      outlinePath(c, col, 2.6);
      c.fillStyle = '#e0fbff'; c.beginPath(); c.moveTo(0, -11); c.lineTo(6, -3); c.lineTo(0, 4); c.lineTo(-6, -3); c.closePath(); c.fill();
    } else if (kind === 'angel') {
      // Radiant 6-winged Celestial Guardian with golden crown halo!
      c.strokeStyle = '#ffe566'; c.lineWidth = 2.6;
      c.beginPath(); c.ellipse(0, -17, 10, 3.5, 0, 0, Math.PI * 2); c.stroke();
      for (const side of [-1, 1]) {
        for (const row of [-1, 0, 1]) {
          c.save(); c.scale(side, 1); c.rotate(flap + row * 0.28);
          c.beginPath(); c.moveTo(5, row * 3); c.quadraticCurveTo(24, -10 + row * 6, 20, 4 + row * 6); c.quadraticCurveTo(12, 8 + row * 5, 5, 4 + row * 3); c.closePath();
          outlinePath(c, row === 0 ? '#fff7e6' : '#ffd1e3', 2);
          c.restore();
        }
      }
      c.beginPath(); c.arc(0, 0, 11.5, 0, Math.PI * 2); outlinePath(c, col, 2.6);
    } else if (kind === 'mana') {
      // Water-Crystal Sprite with orbiting aqua droplets!
      for (let k = 0; k < 3; k++) {
        const a = t * 3 + (k * Math.PI * 2) / 3;
        c.beginPath(); c.arc(Math.cos(a) * 18, Math.sin(a) * 10, 3.5, 0, Math.PI * 2); outlinePath(c, '#a8f0ff', 1.6);
      }
      c.beginPath(); c.moveTo(0, -16); c.quadraticCurveTo(14, -2, 11, 8); c.quadraticCurveTo(0, 15, -11, 8); c.quadraticCurveTo(-14, -2, 0, -16); c.closePath();
      outlinePath(c, col, 2.6);
    } else {
      // Emerald Life Fairy with shimmering butterfly wings + crown leaf!
      for (const side of [-1, 1]) {
        c.save(); c.scale(side, 1); c.rotate(flap);
        c.beginPath(); c.moveTo(4, -2); c.quadraticCurveTo(24, -18, 20, 1); c.quadraticCurveTo(13, 9, 4, 3); c.closePath();
        outlinePath(c, '#e8fff0', 2.4);
        c.restore();
      }
      c.beginPath(); c.arc(0, 0, 11.5, 0, Math.PI * 2); outlinePath(c, col, 2.6);
      c.beginPath(); c.ellipse(0, -13, 4.5, 2.5, -0.3, 0, Math.PI * 2); outlinePath(c, '#a8ff78', 1.8);
    }

    // Cute expressive cartoon eyes & specular highlight
    c.beginPath(); c.arc(-4, -4, 2.8, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,0.78)'; c.fill();
    c.fillStyle = INK;
    c.beginPath(); c.arc(-3.6, -0.5, 2, 0, Math.PI * 2); c.arc(3.6, -0.5, 2, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(-4.2, -1.2, 0.8, 0, Math.PI * 2); c.arc(3, -1.2, 0.8, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  function drawKeyDrop(c, x, y, t, count = 1) {
    const beam = c.createLinearGradient(x, y - 72, x, y);
    beam.addColorStop(0, '#ffe06600');
    beam.addColorStop(1, '#ffd54d88');
    c.fillStyle = beam;
    c.fillRect(x - 8, y - 72, 16, 72);
    SpArt.glow(c, x, y - 14, 20, '#ffd84d88');

    const bob = Math.abs(Math.sin(t * 4.5 + x * 0.1)) * 4;
    c.save();
    c.translate(x, y - 15 - bob);
    c.rotate(-0.42);

    const goldGrad = c.createLinearGradient(-12, -8, 14, 8);
    goldGrad.addColorStop(0, '#ffe97d');
    goldGrad.addColorStop(0.55, '#ffd54a');
    goldGrad.addColorStop(1, '#e09618');

    // Shaft + two teeth (thick ink outline, cel-shaded gold fill)
    c.fillStyle = goldGrad;
    c.strokeStyle = INK;
    c.lineWidth = 2.6;
    c.lineJoin = 'round';
    c.beginPath();
    c.roundRect(-2, -3, 16, 6, 2.5);
    c.fill();
    c.stroke();

    c.beginPath();
    c.moveTo(6, 2.5);
    c.lineTo(6, 8.5);
    c.lineTo(9.5, 8.5);
    c.lineTo(9.5, 5.5);
    c.lineTo(11.5, 5.5);
    c.lineTo(11.5, 9.5);
    c.lineTo(14.5, 9.5);
    c.lineTo(14.5, 2.5);
    c.closePath();
    c.fill();
    c.stroke();

    // Ornate circular bow
    c.beginPath();
    c.arc(-7, 0, 7.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Inner cutout hole
    c.beginPath();
    c.arc(-7, 0, 2.8, 0, Math.PI * 2);
    c.fillStyle = '#3a240e';
    c.fill();
    c.lineWidth = 1.6;
    c.stroke();

    // Tiny crimson gem accent on bow top
    c.beginPath();
    c.arc(-11.8, -3.6, 2.1, 0, Math.PI * 2);
    c.fillStyle = '#ff4b5c';
    c.fill();
    c.lineWidth = 1.3;
    c.stroke();

    // Crisp white specular highlights
    c.strokeStyle = 'rgba(255,255,255,0.88)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(-7, 0, 5.2, -2.5, -1.1);
    c.stroke();
    c.beginPath();
    c.moveTo(1, -1.1);
    c.lineTo(11, -1.1);
    c.stroke();
    c.restore();

    // Two twinkling 4-point star sparkles
    for (let i = 0; i < 2; i++) {
      const ph = Math.sin(t * 6.5 + i * 2.4 + x * 0.2);
      if (ph <= -0.2) continue;
      const sx = x + (i === 0 ? -11 : 12);
      const sy = y - 16 - bob + (i === 0 ? -8 : -1);
      const r = 2.4 + (ph + 0.2) * 2.2;
      c.save();
      c.translate(sx, sy);
      c.fillStyle = '#fff7c2';
      c.beginPath();
      c.moveTo(0, -r); c.lineTo(r * 0.28, -r * 0.28);
      c.lineTo(r, 0); c.lineTo(r * 0.28, r * 0.28);
      c.lineTo(0, r); c.lineTo(-r * 0.28, r * 0.28);
      c.lineTo(-r, 0); c.lineTo(-r * 0.28, -r * 0.28);
      c.closePath();
      c.fill();
      c.restore();
    }

    drawDamageText(c, x, y - 34, count > 1 ? ('×' + count + ' Klucz') : 'Klucz', '#ffe36e');
  }

  function drawDrop(c, d, t, theme) {
    const y = d.y - 2;
    shadow(c, d.x, y, 16, 5, theme);
    if (d.keys > 0) { drawKeyDrop(c, d.x, y, t, d.keys); return; }
    if (!d.item) { drawMeat(c, d.x, y, t); return; }
    const col = SP.rarities[d.item.rarity].color;
    const high = d.item.rarity >= 2;
    if (high) {
      const beam = c.createLinearGradient(d.x, y - 92, d.x, y);
      beam.addColorStop(0, col + '00'); beam.addColorStop(1, col + '99');
      c.fillStyle = beam; c.fillRect(d.x - 9, y - 92, 18, 92);
    }
    SpArt.glow(c, d.x, y - 12, 18, col + '77');
    SpArt.groundItem(c, d.x, y - 12 - Math.abs(Math.sin(t * 4.5 + d.x)) * 4, d.item);
    if (high) drawDamageText(c, d.x, y - 34, itemName(d.item), col);
  }

  // ===== TOP-DOWN CARTOON REGION TERRAIN MAP (ONE MAIN INTERACTIVE MAP) =====
  const MAP_BIOMES = {
    ash:     { base:'#68be47', hill:'#7cd154', shade:'#4a9a35', cliff:'#8c9991', cliffDark:'#5e6963', moss:'#58b842', water:'#4eb8e8', waterEdge:'#d9c88c', tree:'#2e8738', treeHi:'#52bd48', road:'#d8b673', roadEdge:'#8c6d3e' },
    ruin:    { base:'#66b850', hill:'#7ecc62', shade:'#489438', cliff:'#9ea398', cliffDark:'#6a7066', moss:'#69bd4d', water:'#50b0db', waterEdge:'#cfc495', tree:'#348040', treeHi:'#5cb354', road:'#d4be8a', roadEdge:'#8a764c' },
    ice:     { base:'#d6ecfa', hill:'#eef8ff', shade:'#b2d3eb', cliff:'#8db4d1', cliffDark:'#5c7d99', moss:'#e8f6ff', water:'#49a8e6', waterEdge:'#bce2f7', tree:'#35758f', treeHi:'#65aec2', road:'#b8d6ed', roadEdge:'#6d91b0' },
    void:    { base:'#388c75', hill:'#47a88c', shade:'#266658', cliff:'#6d7087', cliffDark:'#47495e', moss:'#58c298', water:'#8e68db', waterEdge:'#534f78', tree:'#245e5e', treeHi:'#3b9187', road:'#a8a0c2', roadEdge:'#5c527a' },
    fire:    { base:'#d9aa5d', hill:'#ebbf73', shade:'#b3823d', cliff:'#bf764c', cliffDark:'#854a2b', moss:'#c9954b', water:'#f07b37', waterEdge:'#f5be73', tree:'#5e7d3b', treeHi:'#87a64b', road:'#e8cca0', roadEdge:'#996f3a' },
    eclipse: { base:'#559e4d', hill:'#6db85c', shade:'#3d7a39', cliff:'#7a828c', cliffDark:'#4f5761', moss:'#72c95b', water:'#489ad1', waterEdge:'#b8b07b', tree:'#2c6e3b', treeHi:'#4da153', road:'#cfb57c', roadEdge:'#7d6840' }
  };

  function mapRng(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  // Deterministic organic winding path: curves diagonally, sweeps & turns at varied angles (never a 90° grid!).
  function regionPoints(regionIndex) {
    const r = mapRng(regionIndex * 97 + 31);
    const pts = [];
    // Choose varied starting side & direction per region.
    let x = 90 + r() * 140;
    let y = 90 + r() * 260;
    let angle = (r() - 0.5) * 1.4; // start moving generally rightward with strong diagonal tilt
    pts.push([x, y]);

    const stepLen = 78;
    const minDist = 66;
    for (let i = 1; i < 20; i++) {
      let bestX = x, bestY = y, bestScore = -1e9, bestAng = angle;
      for (let attempt = 0; attempt < 28; attempt++) {
        // Sweep across varied turning angles for curvy diagonals & occasional sharp bends.
        const turn = (r() - 0.5) * 1.65;
        const candAng = angle + turn;
        const dist = stepLen * (0.85 + r() * 0.45);
        const nx = x + Math.cos(candAng) * dist;
        const ny = y + Math.sin(candAng) * dist;
        // Softly keep inside playable map bounds.
        if (nx < 74 || nx > 926 || ny < 62 || ny > 398) continue;
        let nearest = 1e9;
        for (let k = 0; k < pts.length; k++) {
          const d = Math.hypot(nx - pts[k][0], ny - pts[k][1]);
          if (d < nearest) nearest = d;
        }
        if (nearest < minDist) continue;
        // Prefer open space and steady progression across the whole map.
        const centerPull = -Math.hypot(nx - (140 + (i / 19) * 720), ny - 230) * 0.08;
        const score = nearest + centerPull + r() * 28;
        if (score > bestScore) { bestScore = score; bestX = nx; bestY = ny; bestAng = candAng; }
      }
      // Fallback steer toward open area if cornered.
      if (bestScore < -1e8) {
        const tx = 140 + (i / 19) * 720 + (r() - 0.5) * 180;
        const ty = 120 + r() * 220;
        bestAng = Math.atan2(ty - y, tx - x);
        bestX = Math.max(74, Math.min(926, x + Math.cos(bestAng) * stepLen));
        bestY = Math.max(62, Math.min(398, y + Math.sin(bestAng) * stepLen));
      }
      x = bestX; y = bestY; angle = bestAng;
      pts.push([Math.round(x), Math.round(y)]);
    }

    // Center & stretch slightly so every region's trail fills the map nicely.
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (const [px, py] of pts) {
      if (px < minX) minX = px; if (px > maxX) maxX = px;
      if (py < minY) minY = py; if (py > maxY) maxY = py;
    }
    const spanX = Math.max(1, maxX - minX), spanY = Math.max(1, maxY - minY);
    const padX = 86, padY = 66;
    return pts.map(([px, py]) => [
      Math.round(padX + ((px - minX) / spanX) * (1000 - padX * 2)),
      Math.round(padY + ((py - minY) / spanY) * (460 - padY * 2))
    ]);
  }

  function drawTopDownHill(c, cx, cy, rx, ry, rot, fill, hi, shade) {
    c.save();
    c.translate(cx, cy); c.rotate(rot);
    c.beginPath(); c.ellipse(4, 6, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = shade; c.fill();
    c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = fill; c.fill();
    c.beginPath(); c.ellipse(-rx * 0.14, -ry * 0.16, rx * 0.72, ry * 0.64, 0, 0, Math.PI * 2); c.fillStyle = hi; c.fill();
    c.restore();
  }

  function drawTopDownRock(c, x, y, r, pal) {
    c.save(); c.translate(x, y); c.lineJoin = 'round';
    c.fillStyle = 'rgba(20,30,20,0.22)';
    c.beginPath(); c.ellipse(4, 5, r * 1.05, r * 0.72, 0.1, 0, Math.PI * 2); c.fill();
    c.beginPath();
    c.moveTo(-r, -r * 0.15); c.lineTo(-r * 0.45, -r * 0.8); c.lineTo(r * 0.55, -r * 0.7);
    c.lineTo(r, -r * 0.05); c.lineTo(r * 0.7, r * 0.65); c.lineTo(-r * 0.55, r * 0.72);
    c.closePath();
    outlinePath(c, pal.cliffDark, 2.2);
    c.beginPath();
    c.moveTo(-r * 0.85, -r * 0.2); c.lineTo(-r * 0.4, -r * 0.72); c.lineTo(r * 0.48, -r * 0.62);
    c.lineTo(r * 0.75, -r * 0.1); c.lineTo(r * 0.2, r * 0.22); c.lineTo(-r * 0.62, r * 0.18);
    c.closePath();
    c.fillStyle = pal.cliff; c.fill();
    c.beginPath(); c.ellipse(-r * 0.22, -r * 0.3, r * 0.38, r * 0.22, -0.25, 0, Math.PI * 2);
    c.fillStyle = pal.moss; c.fill();
    c.restore();
  }

  function drawTopDownTree(c, x, y, r, pal) {
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(18,32,18,0.26)';
    c.beginPath(); c.ellipse(4, 6, r * 0.96, r * 0.68, 0, 0, Math.PI * 2); c.fill();
    // Star-like layered pine crown from above
    const drawLayer = (rad, col, offX, offY, lw) => {
      c.beginPath();
      const spikes = 7;
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i * Math.PI) / spikes;
        const rr = i % 2 === 0 ? rad : rad * 0.66;
        const px = offX + Math.cos(a) * rr, py = offY + Math.sin(a) * rr * 0.9;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath();
      if (lw) outlinePath(c, col, lw); else { c.fillStyle = col; c.fill(); }
    };
    drawLayer(r, pal.tree, 0, 0, 2.2);
    drawLayer(r * 0.66, pal.treeHi, -r * 0.12, -r * 0.14, 0);
    c.restore();
  }

  function drawRegionMap(canvas, theme, regionIndex) {
    if (!canvas) return;
    canvas.width = 1000; canvas.height = 460;
    const c = canvas.getContext('2d');
    const pal = MAP_BIOMES[theme] || MAP_BIOMES.ash;
    const r = mapRng(regionIndex * 131 + 19);
    const pts = regionPoints(regionIndex);

    // Rich sunlit base terrain gradient
    const g = c.createLinearGradient(0, 0, 1000, 460);
    g.addColorStop(0, pal.hill); g.addColorStop(0.5, pal.base); g.addColorStop(1, pal.shade);
    c.fillStyle = g; c.fillRect(0, 0, 1000, 460);

    // Organic elevation contour hills across the map
    for (let i = 0; i < 11; i++) {
      const hx = 60 + r() * 880, hy = 50 + r() * 360;
      drawTopDownHill(c, hx, hy, 85 + r() * 95, 48 + r() * 58, (r() - 0.5) * 0.8, pal.hill, 'rgba(255,255,230,0.12)', 'rgba(20,38,20,0.12)');
    }

    // Winding river/stream across the region
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    const riverStart = 210 + r() * 580;
    const riverPts = [
      [riverStart, -20],
      [riverStart + (r() - 0.5) * 180, 110],
      [riverStart + (r() - 0.5) * 220, 235],
      [riverStart + (r() - 0.5) * 200, 355],
      [riverStart + (r() - 0.5) * 180, 485]
    ];
    const traceRiver = () => {
      c.beginPath(); c.moveTo(riverPts[0][0], riverPts[0][1]);
      for (let i = 1; i < riverPts.length - 1; i++) {
        const mx = (riverPts[i][0] + riverPts[i + 1][0]) / 2;
        const my = (riverPts[i][1] + riverPts[i + 1][1]) / 2;
        c.quadraticCurveTo(riverPts[i][0], riverPts[i][1], mx, my);
      }
      const last = riverPts[riverPts.length - 1];
      c.lineTo(last[0], last[1]);
    };
    traceRiver(); c.strokeStyle = INK; c.lineWidth = 42; c.stroke();
    traceRiver(); c.strokeStyle = pal.waterEdge; c.lineWidth = 37; c.stroke();
    traceRiver(); c.strokeStyle = pal.water; c.lineWidth = 25; c.stroke();
    traceRiver(); c.setLineDash([18, 26]); c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 3.5; c.stroke();
    c.restore();

    // Sample smooth organic spline through all 20 nodes for tapered road rendering!
    const samples = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let k = 0; k < 10; k++) {
        const t = k / 10, t2 = t * t, t3 = t2 * t;
        const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        samples.push([x, y, t]);
      }
    }
    samples.push([pts[pts.length - 1][0], pts[pts.length - 1][1], 1]);

    // Variable-width tapered hand-painted adventure road!
    c.lineCap = 'round';
    for (let i = 0; i < samples.length - 1; i++) {
      const [ax, ay, ta] = samples[i], [bx, by] = samples[i + 1];
      // Swells slightly around milestones (ta≈0 or 1), tapers gracefully between them!
      const bulge = Math.cos(ta * Math.PI * 2) * 0.5 + 0.5;
      const w = 13 + bulge * 10 + Math.sin(i * 0.37) * 2.5;
      c.strokeStyle = pal.roadEdge; c.lineWidth = w + 5;
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    }
    for (let i = 0; i < samples.length - 1; i++) {
      const [ax, ay, ta] = samples[i], [bx, by] = samples[i + 1];
      const bulge = Math.cos(ta * Math.PI * 2) * 0.5 + 0.5;
      const w = 13 + bulge * 10 + Math.sin(i * 0.37) * 2.5;
      c.strokeStyle = pal.road; c.lineWidth = w;
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    }
    // Soft tapering dash trail dots along the road center
    for (let i = 2; i < samples.length - 2; i += 4) {
      const [ax, ay, ta] = samples[i];
      const rad = 1.8 + (Math.cos(ta * Math.PI * 2) * 0.5 + 0.5) * 1.4;
      c.fillStyle = 'rgba(255, 250, 224, 0.72)';
      c.beginPath(); c.arc(ax, ay, rad, 0, Math.PI * 2); c.fill();
    }

    // Place top-down rocks & lush pine trees safely away from numbered waypoints & road!
    const clearOfRoad = (x, y, minD) => {
      for (let i = 0; i < samples.length; i += 2) {
        if (Math.hypot(x - samples[i][0], y - samples[i][1]) < minD) return false;
      }
      return true;
    };
    for (let i = 0; i < 20; i++) {
      const x = 32 + r() * 936, y = 26 + r() * 408;
      if (clearOfRoad(x, y, 42)) drawTopDownRock(c, x, y, 12 + r() * 14, pal);
    }
    for (let i = 0; i < 58; i++) {
      const x = 22 + r() * 956, y = 20 + r() * 420;
      if (clearOfRoad(x, y, 36)) drawTopDownTree(c, x, y, 14 + r() * 13, pal);
    }

    // Tiny grass tufts & wildflowers for tactile cartoon richness
    c.strokeStyle = 'rgba(24, 48, 22, 0.35)'; c.lineWidth = 1.6;
    for (let i = 0; i < 42; i++) {
      const x = 25 + r() * 950, y = 25 + r() * 410;
      if (clearOfRoad(x, y, 22)) {
        c.beginPath(); c.moveTo(x - 4, y + 2); c.lineTo(x - 2, y - 3); c.moveTo(x, y + 2); c.lineTo(x + 2, y - 4); c.stroke();
      }
    }

    // Subtle crisp rounded vignette map border
    const vig = c.createRadialGradient(500, 230, 320, 500, 230, 620);
    vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(20,28,22,0.28)');
    c.fillStyle = vig; c.fillRect(0, 0, 1000, 460);
    c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(3, 3, 994, 454);
  }

  // Dark enemy floating healing summon spirit (mirrors player's summons!).
  function drawEnemySummon(c, x, y, id, t) {
    c.save();
    c.translate(x, y + Math.sin(t * 3.2 + id * 1.7) * 5);
    c.lineJoin = 'round'; c.lineCap = 'round';
    for (const side of [-1, 1]) {
      c.save(); c.scale(side, 1);
      c.beginPath(); c.moveTo(4, -2); c.quadraticCurveTo(23, -18, 19, 3); c.quadraticCurveTo(12, 9, 4, 3); c.closePath();
      outlinePath(c, '#49315e', 2.4); c.restore();
    }
    c.beginPath(); c.arc(0, 0, 11.5, 0, Math.PI * 2); outlinePath(c, '#5ef295', 2.8);
    c.beginPath(); c.arc(-3.5, -3.5, 3, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fill();
    // Slanted dark spirit eyes
    c.strokeStyle = INK; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(-6, -2); c.lineTo(-2, 0.5); c.moveTo(6, -2); c.lineTo(2, 0.5); c.stroke();
    c.restore();
  }

  return {
    drawBackground,
    drawTeamRing,
    drawBossRing,
    drawRarityAura,
    drawHero,
    drawPortrait,
    drawEnemy,
    drawMeat,
    drawDrop,
    drawExplosion,
    drawLightning,
    drawSkillFx,
    drawMapleDamage,
    drawDamageText,
    drawHeroBars,
    drawEnemyBar,
    drawSummon,
    drawEnemySummon,
    regionPoints,
    drawRegionMap
  };
})();
