// Advanced 5200x3600 Kingshot-style Kingdom Map: 5 named multi-biome provinces, royal roads, bridges, evolving castles & timed Bosses!
const SpKingdom = (() => {
  const W = 5200, H = 3600;
  const INK = '#16181f';
  let terrainCache = null;

  const REGIONS = [
    { id: 'frost',   name: 'MROŹNA KORONA',   sub: 'Północne Szczyty',     cx: 2550, cy: 520,  rgb: [212, 238, 252], accent: '#7fe3ff' },
    { id: 'steppe',  name: 'ZŁOTE STEPY',     sub: 'Zachodnie Równiny',    cx: 820,  cy: 2100, rgb: [222, 192, 114], accent: '#ffe17a' },
    { id: 'valley',  name: 'DOLINA KRÓLÓW',   sub: 'Serce Królestwa',      cx: 2560, cy: 1850, rgb: [110, 192, 86],  accent: '#a8ff8a' },
    { id: 'twilight',name: 'MROCZNY LAS',     sub: 'Kraina Runów',         cx: 4320, cy: 820,  rgb: [122, 102, 168], accent: '#d8a8ff' },
    { id: 'ember',   name: 'ZIEMIE ŻARU',     sub: 'Wulkaniczne Pustkowia',cx: 4220, cy: 2780, rgb: [188, 96, 62],   accent: '#ff9652' },
  ];

  // Deterministic global-clock respawn intervals:
  // Common Boss: every 5 min (300s), Elite Boss: every 20 min (1200s), World Boss: every 60 min (3600s)
  const BOSS_TIERS = {
    world:  { intervalMs: 3600000, label: 'World Boss',    color: '#ff4252', glow: '#ffd84d', powerMult: 2.2,  gold: 1800, ore: 45, essence: 18, keys: 2, heroKeys: 1, count: 1 },
    elite:  { intervalMs: 1200000, label: 'Mniejszy Boss', color: '#c86bff', glow: '#ff9842', powerMult: 1.35, gold: 720,  ore: 18, essence: 8,  keys: 1, heroKeys: 0, count: 2 },
    common: { intervalMs:  300000, label: 'Common Boss',   color: '#ffae38', glow: '#7cff9e', powerMult: 0.85, gold: 260,  ore: 7,  essence: 3,  keys: 0, heroKeys: 0, count: 4 },
  };

  const BOSS_NAMES = {
    world:  ['Pradawny Smok Zaćmienia', 'Tytan Popiołów', 'Władca Otchłani'],
    elite:  ['Lodowy Gigant', 'Król Nekromantów', 'Płomienny Behemot', 'Golem Bastionu'],
    common: ['Herszt Bandytów', 'Szaman Orków', 'Dowódca Wilków', 'Rycerz Cienia', 'Kapitan Najemników', 'Troll Mostowy'],
  };

  function rng(seed) {
    let n = seed >>> 0;
    return () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
  }

  function getActiveBosses(s, now = Date.now()) {
    const basePow = Math.max(500, typeof SpCore !== 'undefined' ? Math.round(SpCore.power(s)) : 800);
    const defeated = s.defeatedBosses || {};
    const out = [];
    for (const tier of ['world', 'elite', 'common']) {
      const cfg = BOSS_TIERS[tier];
      const cycle = Math.floor(now / cfg.intervalMs);
      const nextSpawnAt = (cycle + 1) * cfg.intervalMs;
      const r = rng(cycle * 7919 + (tier === 'world' ? 11 : tier === 'elite' ? 29 : 53));
      const names = BOSS_NAMES[tier];
      for (let i = 0; i < cfg.count; i++) {
        const instKey = tier + '-' + cycle + '-' + i;
        const x = Math.round(380 + r() * (W - 760));
        const y = Math.round(320 + r() * (H - 640));
        const name = names[(cycle + i) % names.length];
        const power = Math.round(basePow * cfg.powerMult * (0.92 + r() * 0.16));
        const team = tier === 'world' ? [9, 10, 11, 5, 7, 4] : tier === 'elite' ? [4, 7, 9, 1, 3] : [0, 2, 4, 1];
        const lvBase = Math.max(2, Math.round((s.levels?.[0] || 1) * (tier === 'world' ? 1.35 : tier === 'elite' ? 1.05 : 0.85)));
        out.push({
          id: instKey,
          isBoss: true,
          tier,
          tierLabel: cfg.label,
          name,
          x, y,
          kingdomX: x, kingdomY: y,
          power,
          color: cfg.color,
          glow: cfg.glow,
          rewards: { gold: cfg.gold, ore: cfg.ore, essence: cfg.essence, keys: cfg.keys, heroKeys: cfg.heroKeys },
          team,
          levels: team.map(() => lvBase),
          nextSpawnAt,
          defeated: !!defeated[instKey],
        });
      }
    }
    return out;
  }

  function getNextSpawnMs(tier, now = Date.now()) {
    const ms = BOSS_TIERS[tier]?.intervalMs || 300000;
    return ((Math.floor(now / ms) + 1) * ms) - now;
  }

  function drawMountain(c, x, y, sc, mode) {
    c.save(); c.translate(x, y); c.scale(sc, sc);
    c.strokeStyle = INK; c.lineWidth = 2.4; c.lineJoin = 'round';
    c.fillStyle = 'rgba(14, 22, 18, 0.25)';
    c.beginPath(); c.ellipse(4, 12, 34, 11, 0, 0, Math.PI * 2); c.fill();
    const dark = mode === 'ice' ? '#7eb2cf' : mode === 'ember' ? '#5e2f24' : mode === 'twilight' ? '#4d3b6b' : mode === 'steppe' ? '#9e7a48' : '#65756b';
    const lit  = mode === 'ice' ? '#d8f1fc' : mode === 'ember' ? '#8c4430' : mode === 'twilight' ? '#765e9e' : mode === 'steppe' ? '#cfa668' : '#90a396';
    c.fillStyle = dark;
    c.beginPath(); c.moveTo(0, -44); c.lineTo(32, 12); c.lineTo(-4, 14); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = lit;
    c.beginPath(); c.moveTo(0, -44); c.lineTo(-30, 12); c.lineTo(-4, 14); c.closePath(); c.fill(); c.stroke();
    if (mode === 'ice') {
      c.fillStyle = '#ffffff';
      c.beginPath(); c.moveTo(0, -44); c.lineTo(-12, -20); c.lineTo(-3, -17); c.lineTo(4, -22); c.lineTo(12, -19); c.closePath(); c.fill();
    } else if (mode === 'ember') {
      c.fillStyle = '#ff6b2b';
      c.beginPath(); c.ellipse(0, -40, 8, 3.5, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffe159';
      c.beginPath(); c.ellipse(0, -40, 4, 1.8, 0, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  function drawTree(c, x, y, sc, mode) {
    c.save(); c.translate(x, y); c.scale(sc, sc);
    c.fillStyle = 'rgba(12, 24, 14, 0.24)'; c.beginPath(); c.ellipse(2, 5, 12, 5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#6b4224'; c.fillRect(-2.5, -3, 5, 8);
    const col = mode === 'ice' ? '#4d92ab' : mode === 'ember' ? '#5e3628' : mode === 'twilight' ? '#543c7a' : mode === 'steppe' ? '#6fa13f' : '#2d7d36';
    const hi  = mode === 'ice' ? '#95d6ed' : mode === 'ember' ? '#8c4c34' : mode === 'twilight' ? '#8162b3' : mode === 'steppe' ? '#9ed15c' : '#58b852';
    c.strokeStyle = INK; c.lineWidth = 1.9; c.lineJoin = 'round';
    c.fillStyle = col;
    c.beginPath(); c.moveTo(-13, -1); c.lineTo(0, -26); c.lineTo(13, -1); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = hi;
    c.beginPath(); c.moveTo(-9, -3); c.lineTo(0, -23); c.lineTo(0, -3); c.closePath(); c.fill();
    c.restore();
  }

  function drawCrystal(c, x, y, col, sc) {
    c.save(); c.translate(x, y); c.scale(sc, sc);
    c.strokeStyle = INK; c.lineWidth = 2; c.lineJoin = 'round';
    for (const [dx, h, rot] of [[-9, 20, -0.3], [9, 18, 0.35], [0, 29, 0]]) {
      c.save(); c.translate(dx, 4); c.rotate(rot);
      c.fillStyle = col;
      c.beginPath(); c.moveTo(-6, 0); c.lineTo(-4, -h * 0.7); c.lineTo(0, -h); c.lineTo(4, -h * 0.7); c.lineTo(6, 0); c.closePath();
      c.fill(); c.stroke();
      c.restore();
    }
    c.restore();
  }

  function drawBridge(c, x, y, ang) {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.fillStyle = 'rgba(16, 28, 36, 0.35)';
    c.beginPath(); c.roundRect(-48, -24, 96, 54, 10); c.fill();
    c.fillStyle = '#c4baa8'; c.strokeStyle = INK; c.lineWidth = 2.6;
    c.beginPath(); c.roundRect(-46, -24, 92, 48, 8); c.fill(); c.stroke();
    c.fillStyle = '#e0d6c2';
    c.fillRect(-40, -16, 80, 32);
    c.fillStyle = '#8f8575';
    c.fillRect(-46, -24, 92, 7); c.strokeRect(-46, -24, 92, 7);
    c.fillRect(-46, 17, 92, 7); c.strokeRect(-46, 17, 92, 7);
    c.restore();
  }

  function regionAt(wx, wy) {
    let best = REGIONS[2], bestD = Infinity;
    for (const rg of REGIONS) {
      const d = Math.hypot((wx - rg.cx) * 0.9, (wy - rg.cy) * 1.15);
      if (d < bestD) { bestD = d; best = rg; }
    }
    return best;
  }

  function getTerrain() {
    if (terrainCache) return terrainCache;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const r = rng(90210);

    // 1. Smooth pixel-blended 5-province biome canvas (crisp natural transitions!)
    const lw = 340, lh = 236;
    const bio = document.createElement('canvas');
    bio.width = lw; bio.height = lh;
    const bc = bio.getContext('2d');
    const img = bc.createImageData(lw, lh);
    const d = img.data;
    for (let py = 0; py < lh; py++) {
      const wy = py * (H / lh);
      for (let px = 0; px < lw; px++) {
        const wx = px * (W / lw);
        let rr = 0, gg = 0, bb = 0, wt = 0;
        for (const rg of REGIONS) {
          const dist = Math.hypot((wx - rg.cx) * 0.9, (wy - rg.cy) * 1.15) + 220;
          const w = 1 / (dist * dist * dist * dist);
          rr += rg.rgb[0] * w; gg += rg.rgb[1] * w; bb += rg.rgb[2] * w; wt += w;
        }
        const idx = (py * lw + px) * 4;
        d[idx] = Math.round(rr / wt); d[idx + 1] = Math.round(gg / wt); d[idx + 2] = Math.round(bb / wt); d[idx + 3] = 255;
      }
    }
    bc.putImageData(img, 0, 0);
    c.imageSmoothingEnabled = true;
    c.drawImage(bio, 0, 0, W, H);

    // Subtle sunlit topographic contour ovals for rich depth
    for (let i = 0; i < 42; i++) {
      const px = r() * W, py = r() * H;
      const rx = 160 + r() * 260, ry = 90 + r() * 150;
      c.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 235, 0.07)' : 'rgba(16, 28, 18, 0.07)';
      c.beginPath(); c.ellipse(px, py, rx, ry, (r() - 0.5) * 0.6, 0, Math.PI * 2); c.fill();
    }

    // 2. Crisp dashed province borders between the 5 Kingdom regions!
    c.save();
    c.strokeStyle = 'rgba(255, 240, 186, 0.42)';
    c.lineWidth = 4;
    c.setLineDash([18, 16]);
    c.lineCap = 'round';
    const borderCurves = [
      // Frostlands southern border
      [[100, 1080], [1500, 1020], [2600, 1140], [3480, 980]],
      // Golden Steppes eastern border
      [[1520, 1020], [1660, 1940], [1540, 2900], [1480, 3540]],
      // Twilight Woods southern & western border
      [[3480, 980], [3440, 1660], [4280, 1740], [5140, 1680]],
      // Ember Lands western border
      [[3440, 1660], [3320, 2560], [3220, 3540]],
    ];
    for (const pts of borderCurves) {
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
        c.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
      c.stroke();
    }
    c.setLineDash([]);
    c.restore();

    // 3. Cobblestone Royal Highways connecting Dolina Królów to all 4 outer provinces
    c.save();
    c.lineCap = 'round';
    const roads = [
      [[2560, 1850], [2540, 1180], [2550, 560]],
      [[2560, 1850], [1680, 1980], [820, 2100]],
      [[2560, 1850], [3460, 1340], [4320, 820]],
      [[2560, 1850], [3400, 2340], [4220, 2780]],
    ];
    for (const [a, m, b] of roads) {
      c.strokeStyle = 'rgba(72, 54, 34, 0.36)'; c.lineWidth = 34;
      c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(m[0], m[1], b[0], b[1]); c.stroke();
      c.strokeStyle = 'rgba(222, 200, 152, 0.72)'; c.lineWidth = 22;
      c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(m[0], m[1], b[0], b[1]); c.stroke();
    }
    c.restore();

    // 4. Sweeping sparkling blue river + stone arched bridges!
    c.save();
    c.lineCap = 'round';
    const traceRiver = () => {
      c.beginPath();
      c.moveTo(-60, 620);
      c.bezierCurveTo(1180, 1120, 1960, 460, 2740, 1680);
      c.bezierCurveTo(3420, 2640, 4240, 2120, W + 60, 2940);
    };
    c.strokeStyle = 'rgba(20, 56, 52, 0.46)'; c.lineWidth = 92; traceRiver(); c.stroke();
    c.strokeStyle = '#38a6db'; c.lineWidth = 66; traceRiver(); c.stroke();
    c.strokeStyle = 'rgba(175, 242, 255, 0.52)'; c.lineWidth = 20; c.setLineDash([34, 42]); traceRiver(); c.stroke();
    c.setLineDash([]);
    c.restore();

    // Stone bridges at road-river crossings
    drawBridge(c, 2545, 1380, -0.32);
    drawBridge(c, 3380, 2320, 0.45);

    // Subtle strategy grid
    c.strokeStyle = 'rgba(255, 255, 240, 0.045)';
    c.lineWidth = 1;
    for (let x = 0; x <= W; x += 160) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    for (let y = 0; y <= H; y += 160) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }

    // 5. Biome-matched scenery: mountains, forests, crystals & glowing lava pools!
    for (let i = 0; i < 640; i++) {
      const tx = 70 + r() * (W - 140), ty = 70 + r() * (H - 140);
      // Keep region title spots clear
      if (REGIONS.some(rg => Math.hypot(tx - rg.cx, ty - rg.cy) < 165)) continue;
      const rg = regionAt(tx, ty);
      const roll = r();
      if (roll < 0.16) {
        drawMountain(c, tx, ty, 0.85 + r() * 0.55, rg.id === 'frost' ? 'ice' : rg.id);
      } else if (roll < 0.24 && (rg.id === 'frost' || rg.id === 'twilight')) {
        drawCrystal(c, tx, ty, rg.id === 'frost' ? '#70efff' : '#c485ff', 0.8 + r() * 0.4);
      } else if (roll < 0.24 && rg.id === 'ember') {
        c.fillStyle = '#ff6b2b'; c.strokeStyle = '#4a1d14'; c.lineWidth = 2;
        c.beginPath(); c.ellipse(tx, ty, 24 + r() * 14, 10 + r() * 6, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#ffe066'; c.beginPath(); c.ellipse(tx - 4, ty - 1, 10, 4, 0, 0, Math.PI * 2); c.fill();
      } else {
        drawTree(c, tx, ty, 0.85 + r() * 0.45, rg.id === 'frost' ? 'ice' : rg.id);
      }
    }

    // 6. Grand outlined Province Banners & Region Titles!
    for (const rg of REGIONS) {
      c.save();
      c.translate(rg.cx, rg.cy);
      c.font = '900 40px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.lineWidth = 10; c.strokeStyle = 'rgba(18, 20, 28, 0.86)';
      c.strokeText(rg.name, 0, 0);
      c.fillStyle = '#fff9e6';
      c.fillText(rg.name, 0, 0);
      c.font = '800 18px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
      c.lineWidth = 6;
      c.strokeText(rg.sub, 0, 34);
      c.fillStyle = rg.accent;
      c.fillText(rg.sub, 0, 34);
      c.restore();
    }

    terrainCache = cv;
    return cv;
  }

  function drawBossMarker(c, b, selected, t) {
    if (b.defeated) return;
    const x = b.x, y = b.y;
    const sc = b.tier === 'world' ? 1.48 : b.tier === 'elite' ? 1.18 : 0.94;
    const pulse = 1 + Math.sin(t * 4.5 + x) * 0.08;

    c.save();
    c.translate(x, y);

    c.strokeStyle = selected ? '#ffffff' : b.color;
    c.lineWidth = (b.tier === 'world' ? 5 : 3.5);
    c.beginPath(); c.ellipse(0, 14, 48 * sc * pulse, 22 * sc * pulse, 0, 0, Math.PI * 2); c.stroke();
    c.fillStyle = b.color + '33';
    c.beginPath(); c.ellipse(0, 14, 46 * sc * pulse, 20 * sc * pulse, 0, 0, Math.PI * 2); c.fill();

    c.save();
    c.scale(sc, sc);
    const bob = Math.sin(t * 3.8 + x) * 3;
    c.translate(0, bob);
    c.strokeStyle = INK; c.lineWidth = 2.8; c.lineJoin = 'round';

    if (b.tier === 'world') {
      for (const side of [-1, 1]) {
        c.save(); c.scale(side, 1);
        c.fillStyle = '#8f1d2c';
        c.beginPath(); c.moveTo(10, -14); c.lineTo(42, -44); c.lineTo(38, -8); c.lineTo(24, -12); c.lineTo(14, 0); c.closePath();
        c.fill(); c.stroke();
        c.restore();
      }
    }
    c.fillStyle = b.glow;
    c.beginPath(); c.moveTo(-14, -22); c.lineTo(-26, -44); c.lineTo(-6, -28); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(14, -22); c.lineTo(26, -44); c.lineTo(6, -28); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = b.color;
    c.beginPath(); c.arc(0, -12, 22, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#fff685';
    c.beginPath(); c.arc(-7, -14, 4, 0, Math.PI * 2); c.arc(7, -14, 4, 0, Math.PI * 2); c.fill();
    if (b.tier === 'world') {
      c.fillStyle = '#ffd84d';
      c.beginPath(); c.moveTo(-12, -32); c.lineTo(-9, -46); c.lineTo(0, -38); c.lineTo(9, -46); c.lineTo(12, -32); c.closePath(); c.fill(); c.stroke();
    }
    c.restore();

    const tag = (b.tier === 'world' ? '👑 ' : b.tier === 'elite' ? '🔥 ' : '⚔ ') + b.name;
    c.font = '900 ' + (b.tier === 'world' ? '14px' : '12.5px') + ' "Trebuchet MS", system-ui, sans-serif';
    c.textAlign = 'center';
    const tw = Math.max(96, c.measureText(tag).width + 20);
    c.fillStyle = 'rgba(24, 10, 14, 0.92)';
    c.strokeStyle = b.color; c.lineWidth = 2.4;
    c.beginPath(); c.roundRect(-tw / 2, 22, tw, 24, 8); c.fill(); c.stroke();
    c.fillStyle = b.tier === 'world' ? '#ffe266' : '#fff2df';
    c.fillText(tag, 0, 38);

    c.restore();
  }

  // Detailed multi-tier Town Hall / Castle architecture that visibly evolves with Town Hall level!
  function drawCastle(c, v, selected, t) {
    const x = v.kingdomX, y = v.kingdomY;
    const isMe = !!v.isMe;
    const th = Math.max(1, v.townHall || 1);
    const roof = isMe ? '#e8a825' : (v.guildBanner || (v.isNpc ? '#c94c3d' : '#3a7ad9'));
    const roofHi = isMe ? '#ffe47a' : '#ffffff55';
    const trim = isMe || th >= 3 ? '#ffd84d' : '#b8c4d0';

    c.save();
    c.translate(x, y);

    // Pulsing golden/crimson territory ring
    if (isMe || selected) {
      const pulse = 1 + Math.sin(t * 4) * 0.05;
      c.strokeStyle = isMe ? '#ffe26a' : '#ff6b6b';
      c.lineWidth = selected ? 4.5 : 3.5;
      c.beginPath(); c.ellipse(0, 14, 58 * pulse, 26 * pulse, 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = isMe ? 'rgba(255, 224, 96, 0.14)' : 'rgba(255, 96, 96, 0.14)';
      c.beginPath(); c.ellipse(0, 14, 56 * pulse, 24 * pulse, 0, 0, Math.PI * 2); c.fill();
    }

    // Soft cast ground shadow + stone plaza foundation
    c.fillStyle = 'rgba(12, 20, 14, 0.38)';
    c.beginPath(); c.ellipse(3, 16, 52, 21, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#b5ab9a'; c.strokeStyle = INK; c.lineWidth = 2.4;
    c.beginPath(); c.ellipse(0, 13, 46, 17, 0, 0, Math.PI * 2); c.fill(); c.stroke();

    c.lineJoin = 'round';
    // Rear twin turrets (visible at Lv.2+)
    if (th >= 2) {
      for (const tx of [-38, 22]) {
        c.fillStyle = '#d4cbb8'; c.strokeStyle = INK; c.lineWidth = 2.4;
        c.fillRect(tx, -46, 16, 46); c.strokeRect(tx, -46, 16, 46);
        c.fillStyle = roof;
        c.beginPath(); c.moveTo(tx - 4, -46); c.lineTo(tx + 8, -66); c.lineTo(tx + 20, -46); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#ffe58f'; c.fillRect(tx + 5, -34, 6, 8);
      }
    }

    // Main fortified curtain wall with battlements
    c.fillStyle = '#dcd3c2'; c.strokeStyle = INK; c.lineWidth = 2.6;
    c.beginPath(); c.roundRect(-40, -16, 80, 30, 5); c.fill(); c.stroke();
    // Battlement crenels along top of wall
    for (let bx = -36; bx <= 28; bx += 16) {
      c.fillStyle = '#ede5d5';
      c.fillRect(bx, -22, 10, 7); c.strokeRect(bx, -22, 10, 7);
    }

    // Central Grand Town Hall Keep (grows taller & more ornate with Lv!)
    const kw = th >= 3 ? 44 : 36;
    const kh = 38 + Math.min(24, (th - 1) * 7);
    c.fillStyle = '#f2ead9'; c.strokeStyle = INK; c.lineWidth = 2.6;
    c.fillRect(-kw / 2, -kh, kw, kh + 10); c.strokeRect(-kw / 2, -kh, kw, kh + 10);
    // Warm glowing arched windows on keep
    c.fillStyle = '#ffe278'; c.strokeStyle = INK; c.lineWidth = 1.6;
    for (const wx of [-9, 9]) {
      c.beginPath(); c.roundRect(wx - 4, -kh + 10, 8, 12, [4, 4, 0, 0]); c.fill(); c.stroke();
    }
    // Pitched royal shingle roof + golden ridge trim
    c.fillStyle = roof; c.strokeStyle = INK; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(-kw / 2 - 7, -kh); c.lineTo(0, -kh - 28); c.lineTo(kw / 2 + 7, -kh); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = roofHi;
    c.beginPath(); c.moveTo(-kw / 2 - 2, -kh - 2); c.lineTo(0, -kh - 24); c.lineTo(0, -kh - 2); c.closePath(); c.fill();
    // Golden spire pinnacle for Lv.3+ or player's own castle
    if (isMe || th >= 3) {
      c.fillStyle = '#ffd84d'; c.strokeStyle = INK; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-6, -kh - 24); c.lineTo(0, -kh - 38); c.lineTo(6, -kh - 24); c.closePath(); c.fill(); c.stroke();
    }

    // Grand arched oak gatehouse + glowing twin braziers
    c.fillStyle = '#5c361a'; c.strokeStyle = INK; c.lineWidth = 2.4;
    c.beginPath(); c.roundRect(-11, -6, 22, 20, [10, 10, 0, 0]); c.fill(); c.stroke();
    c.strokeStyle = trim; c.lineWidth = 2;
    c.beginPath(); c.arc(0, 4, 11, Math.PI, 0); c.stroke();
    // Tiny flickering torches flanking the gate
    const flick = 2.6 + Math.sin(t * 10 + x) * 0.7;
    for (const fx of [-16, 16]) {
      c.fillStyle = '#ff7b29'; c.beginPath(); c.arc(fx, 4, flick, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff599'; c.beginPath(); c.arc(fx, 3.5, flick * 0.5, 0, Math.PI * 2); c.fill();
    }

    // Fluttering royal banner on top
    const wave = Math.sin(t * 6 + x) * 3;
    const topY = -kh - (isMe || th >= 3 ? 38 : 28);
    c.strokeStyle = INK; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(0, topY); c.lineTo(0, topY - 18); c.stroke();
    c.fillStyle = roof;
    c.beginPath(); c.moveTo(0, topY - 18); c.lineTo(18, topY - 13 + wave); c.lineTo(0, topY - 8); c.closePath(); c.fill(); c.stroke();

    // Sleek nameplate pill + [Guild Tag]
    const label = (v.guildTag ? '[' + v.guildTag + '] ' : '') + v.name;
    c.font = '900 13px "Trebuchet MS", system-ui, sans-serif';
    c.textAlign = 'center';
    const tw = Math.max(82, c.measureText(label).width + 22);
    c.fillStyle = isMe ? 'rgba(38, 26, 8, 0.94)' : 'rgba(14, 22, 36, 0.90)';
    c.strokeStyle = isMe ? '#ffd84d' : (v.guildBanner || '#4c6a92');
    c.lineWidth = 2.2;
    c.beginPath(); c.roundRect(-tw / 2, 22, tw, 24, 8); c.fill(); c.stroke();
    c.fillStyle = isMe ? '#ffe87a' : '#f4f9ff';
    c.fillText(label, 0, 38);

    // Town Hall Lv shield badge
    c.fillStyle = isMe ? '#ffd84d' : '#7dd3fc';
    c.strokeStyle = INK; c.lineWidth = 2;
    c.beginPath(); c.roundRect(-24, topY + 2, 48, 17, 7); c.fill(); c.stroke();
    c.fillStyle = '#141822'; c.font = '900 10.5px "Trebuchet MS", system-ui, sans-serif';
    c.fillText('Lv.' + th, 0, topY + 14);

    c.restore();
  }

  function render(canvas, villages, bosses, marches, selectedId, t) {
    if (!canvas) return;
    const c = canvas.getContext('2d');
    c.drawImage(getTerrain(), 0, 0);

    const now = Date.now();
    for (const m of (marches || [])) {
      const p = Math.max(0, Math.min(1, (now - m.startedAt) / Math.max(1000, m.endsAt - m.startedAt)));
      c.save();
      c.setLineDash([12, 10]);
      c.lineDashOffset = -t * 48;
      c.strokeStyle = 'rgba(22, 24, 31, 0.6)'; c.lineWidth = 7;
      c.beginPath(); c.moveTo(m.fromX, m.fromY); c.lineTo(m.toX, m.toY); c.stroke();
      c.strokeStyle = m.isBoss ? '#ffd84d' : '#ff6b57'; c.lineWidth = 3.5;
      c.beginPath(); c.moveTo(m.fromX, m.fromY); c.lineTo(m.toX, m.toY); c.stroke();
      c.setLineDash([]);

      const mx = m.fromX + (m.toX - m.fromX) * p;
      const my = m.fromY + (m.toY - m.fromY) * p;
      c.fillStyle = m.isBoss ? '#f59e0b' : '#ff5947'; c.strokeStyle = INK; c.lineWidth = 2.6;
      c.beginPath(); c.arc(mx, my, 16, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#fff9e6'; c.font = '900 14px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('⚔', mx, my + 1);
      const secLeft = Math.max(0, Math.ceil((m.endsAt - now) / 1000));
      c.font = '900 11px "Trebuchet MS", system-ui';
      c.fillStyle = '#ffe270'; c.strokeStyle = INK; c.lineWidth = 3;
      c.strokeText(secLeft + 's', mx, my - 22);
      c.fillText(secLeft + 's', mx, my - 22);
      c.restore();
    }

    const entities = [
      ...(villages || []).map(v => ({ y: v.kingdomY || 0, draw: () => drawCastle(c, v, v.id === selectedId, t) })),
      ...(bosses || []).filter(b => !b.defeated).map(b => ({ y: b.y || 0, draw: () => drawBossMarker(c, b, b.id === selectedId, t) })),
    ];
    entities.sort((a, b) => a.y - b.y);
    for (const e of entities) e.draw();
  }

  function hitTest(villages, bosses, wx, wy) {
    for (let i = (bosses || []).length - 1; i >= 0; i--) {
      const b = bosses[i];
      if (b.defeated) continue;
      if (Math.hypot(wx - b.x, wy - b.y) <= (b.tier === 'world' ? 76 : 58)) return b;
    }
    for (let i = (villages || []).length - 1; i >= 0; i--) {
      const v = villages[i];
      if (Math.hypot(wx - v.kingdomX, wy - v.kingdomY) <= 58) return v;
    }
    return null;
  }

  return { W, H, REGIONS, BOSS_TIERS, getActiveBosses, getNextSpawnMs, render, hitTest };
})();
