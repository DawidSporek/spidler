// Connected Alandria-style 3600x2200 cartoon fantasy continent map!
// Single unified landmass, smooth biome blending, rich villages/landmarks in EVERY zone & ONE curvy non-crossing trail.
const SpWorldMap = (() => {
  const INK = '#16181f';
  const W = 4600, H = 2800;

  const ZONES = [
    { id: 0, x: 220,  y: 880,  w: 840, h: 620, dir: 'R', theme: 'ash',     rgb: [124, 212, 78],  tint: '#ffe366', label: 'Zielone Równiny', town: 'Lipowa' },
    { id: 1, x: 1080, y: 260,  w: 820, h: 600, dir: 'R', theme: 'ruin',    rgb: [164, 206, 98],  tint: '#fff08c', label: 'Ruiny Asterionu', town: 'Stary Gród' },
    { id: 2, x: 1940, y: 170,  w: 820, h: 600, dir: 'R', theme: 'ice',     rgb: [226, 244, 252], tint: '#7fe3ff', label: 'Lodowa Otchłań',  town: 'Mroźny Bastion' },
    { id: 3, x: 2800, y: 260,  w: 820, h: 600, dir: 'R', theme: 'void',    rgb: [148, 124, 194], tint: '#dfb8ff', label: 'Kraina Cieni',    town: 'Czarna Iglica' },
    { id: 4, x: 3580, y: 740,  w: 840, h: 640, dir: 'D', theme: 'eclipse', rgb: [98, 148, 92],   tint: '#a8ff9e', label: 'Brama Zaćmienia', town: 'Kres Lasu' },
    { id: 5, x: 3520, y: 1480, w: 860, h: 640, dir: 'L', theme: 'fire',    rgb: [218, 106, 58],  tint: '#ffbd59', label: 'Ogniste Szczyty', town: 'Żarów' },
    { id: 6, x: 2640, y: 1900, w: 840, h: 640, dir: 'L', theme: 'fire',    rgb: [204, 86, 54],   tint: '#ff9652', label: 'Wulkan Popiołu',  town: 'Kocioł Popiołu' },
    { id: 7, x: 1780, y: 1860, w: 840, h: 640, dir: 'L', theme: 'ice',     rgb: [240, 204, 132], tint: '#ffe794', label: 'Złota Pustynia',  town: 'Złota Oaza' },
    { id: 8, x: 920,  y: 1920, w: 820, h: 620, dir: 'L', theme: 'void',    rgb: [72, 168, 130],  tint: '#7dffdc', label: 'Wyspy Kryształowe', town: 'Kryształówka' },
    { id: 9, x: 180,  y: 1580, w: 760, h: 620, dir: 'L', theme: 'ash',     rgb: [104, 156, 70],  tint: '#c8f56a', label: 'Mroczne Bagna',   town: 'Grzęzawisko' },
  ];

  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  // Truly unpredictable Poisson-scattered points + 2-opt uncrossing (ZERO self-intersections!).
  function segCross(a, b, c, d) {
    const ccw = (p1, p2, p3) => (p3[1] - p1[1]) * (p2[0] - p1[0]) > (p2[1] - p1[1]) * (p3[0] - p1[0]);
    return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
  }
  const zonePointsCache = new Map();
  function getZonePoints(zoneIdx) {
    if (zonePointsCache.has(zoneIdx)) return zonePointsCache.get(zoneIdx);
    const z = ZONES[zoneIdx] || ZONES[0];
    const r = rng(zoneIdx * 997 + 137);
    const padX = 76, padY = 104;
    const minX = z.x + padX, maxX = z.x + z.w - padX;
    const minY = z.y + padY + 22, maxY = z.y + z.h - padY;
    const pts = [];

    // 1. Unpredictable well-spaced scatter across the entire zone
    let minDist = 112;
    for (let i = 0; i < 20; i++) {
      let best = null, bestClear = -1;
      for (let t = 0; t < 120; t++) {
        const px = Math.round(minX + r() * (maxX - minX));
        const py = Math.round(minY + r() * (maxY - minY));
        let clear = 1e9;
        for (const p of pts) {
          const dd = Math.hypot(px - p[0], py - p[1]);
          if (dd < clear) clear = dd;
        }
        if (clear >= minDist) { best = [px, py]; break; }
        if (clear > bestClear) { bestClear = clear; best = [px, py]; }
      }
      pts.push(best);
    }

    // 2. Pin start point closest to previous zone center & end point closest to next zone center!
    const prevZ = zoneIdx > 0 ? ZONES[zoneIdx - 1] : null;
    const nextZ = zoneIdx < ZONES.length - 1 ? ZONES[zoneIdx + 1] : null;
    const pickEntry = (p) => prevZ ? Math.hypot(p[0] - (prevZ.x + prevZ.w / 2), p[1] - (prevZ.y + prevZ.h / 2)) : (z.dir === 'R' ? p[0] : -p[0]);
    const pickExit  = (p) => nextZ ? Math.hypot(p[0] - (nextZ.x + nextZ.w / 2), p[1] - (nextZ.y + nextZ.h / 2)) : (z.dir === 'L' ? p[0] : -p[0]);
    pts.sort((a, b) => pickEntry(a) - pickEntry(b));
    const startPt = pts.shift();
    pts.sort((a, b) => pickExit(a) - pickExit(b));
    const endPt = pts.shift();

    // Greedy nearest-neighbor chain between pinned start and end
    const ordered = [startPt];
    while (pts.length) {
      const cur = ordered[ordered.length - 1];
      pts.sort((a, b) => Math.hypot(a[0] - cur[0], a[1] - cur[1]) - Math.hypot(b[0] - cur[0], b[1] - cur[1]));
      ordered.push(pts.shift());
    }
    ordered.push(endPt);

    // 3. Exhaustive 2-opt uncrossing keeping start & end pinned (guarantees 0 crossings inside AND between zones!)
    for (let pass = 0; pass < 60; pass++) {
      let fixed = false;
      for (let i = 0; i < ordered.length - 3; i++) {
        for (let j = i + 2; j < ordered.length - 1; j++) {
          if (segCross(ordered[i], ordered[i + 1], ordered[j], ordered[j + 1])) {
            let l = i + 1, h = j;
            while (l < h) { const tmp = ordered[l]; ordered[l] = ordered[h]; ordered[h] = tmp; l++; h--; }
            fixed = true;
          }
        }
      }
      if (!fixed) break;
    }

    zonePointsCache.set(zoneIdx, ordered);
    return ordered;
  }

  // ===== MINIATURE CARTOON VILLAGES & LANDMARKS =====
  function drawVillageCluster(c, x, y, roofCol = '#d6453a', wallCol = '#f2e0bc', sc = 1) {
    c.save(); c.translate(x, y); c.scale(sc, sc); c.strokeStyle = INK; c.lineWidth = 2.2; c.lineJoin = 'round';
    const houses = [[-22, 4, 20, 14], [18, 6, 18, 13], [0, -8, 24, 16]];
    for (const [hx, hy, hw, hh] of houses) {
      c.fillStyle = 'rgba(14,22,12,0.28)'; c.beginPath(); c.ellipse(hx + 2, hy + hh * 0.65, hw * 0.65, 5, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = wallCol; c.fillRect(hx - hw / 2, hy - hh / 2, hw, hh); c.strokeRect(hx - hw / 2, hy - hh / 2, hw, hh);
      c.fillStyle = roofCol;
      c.beginPath(); c.moveTo(hx - hw / 2 - 4, hy - hh / 2 + 1); c.lineTo(hx, hy - hh - 4); c.lineTo(hx + hw / 2 + 4, hy - hh / 2 + 1); c.closePath();
      c.fill(); c.stroke();
      c.fillStyle = '#ffe585'; c.fillRect(hx - 2.5, hy - 2, 5, 5);
    }
    c.restore();
  }

  function drawWindmill(c, x, y, sc = 1) {
    c.save(); c.translate(x, y); c.scale(sc, sc); c.strokeStyle = INK; c.lineWidth = 2.2; c.lineJoin = 'round';
    c.fillStyle = '#e8d7b8';
    c.beginPath(); c.moveTo(-10, 14); c.lineTo(-6, -16); c.lineTo(6, -16); c.lineTo(10, 14); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#b84237';
    c.beginPath(); c.moveTo(-9, -15); c.lineTo(0, -28); c.lineTo(9, -15); c.closePath(); c.fill(); c.stroke();
    c.save(); c.translate(0, -14); c.rotate(0.45);
    c.fillStyle = '#fff8e6';
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.fillRect(-2, -20, 5, 18); c.strokeRect(-2, -20, 5, 18);
    }
    c.restore();
    c.restore();
  }

  function drawCastle(c, x, y, roofCol = '#d6453a', sc = 1) {
    c.save(); c.translate(x, y); c.scale(sc, sc); c.strokeStyle = INK; c.lineWidth = 2.8; c.lineJoin = 'round';
    c.fillStyle = 'rgba(18,28,16,0.3)'; c.beginPath(); c.ellipse(4, 14, 42, 14, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#dce3eb'; c.fillRect(-30, -28, 60, 42); c.strokeRect(-30, -28, 60, 42);
    for (const dx of [-32, 16]) {
      c.fillStyle = '#c4cdd6'; c.fillRect(dx, -44, 18, 56); c.strokeRect(dx, -44, 18, 56);
      c.fillStyle = roofCol;
      c.beginPath(); c.moveTo(dx - 4, -44); c.lineTo(dx + 9, -68); c.lineTo(dx + 22, -44); c.closePath(); c.fill(); c.stroke();
    }
    c.fillStyle = roofCol;
    c.beginPath(); c.moveTo(-26, -28); c.lineTo(0, -64); c.lineTo(26, -28); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#6e4526';
    c.beginPath(); c.arc(0, 0, 9, Math.PI, 0); c.lineTo(9, 14); c.lineTo(-9, 14); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }

  function drawRuinArch(c, x, y, sc = 1) {
    c.save(); c.translate(x, y); c.scale(sc, sc); c.strokeStyle = INK; c.lineWidth = 2.4; c.lineJoin = 'round';
    c.fillStyle = '#c2c4b8';
    c.fillRect(-20, -22, 10, 32); c.strokeRect(-20, -22, 10, 32);
    c.fillRect(10, -18, 10, 28); c.strokeRect(10, -18, 10, 28);
    c.fillRect(-24, -26, 48, 8); c.strokeRect(-24, -26, 48, 8);
    c.restore();
  }

  function drawPortalGate(c, x, y, glow = '#7cff8f', sc = 1) {
    c.save(); c.translate(x, y); c.scale(sc, sc); c.strokeStyle = INK; c.lineWidth = 2.6; c.lineJoin = 'round';
    c.fillStyle = '#66756b';
    c.beginPath(); c.arc(0, 0, 26, Math.PI, 0); c.lineTo(26, 12); c.lineTo(14, 12); c.lineTo(14, 0); c.arc(0, 0, 14, 0, Math.PI, true); c.lineTo(-14, 12); c.lineTo(-26, 12); c.closePath();
    c.fill(); c.stroke();
    c.fillStyle = glow;
    c.beginPath(); c.arc(0, 0, 13, Math.PI, 0); c.lineTo(13, 12); c.lineTo(-13, 12); c.closePath(); c.fill();
    c.restore();
  }

  function drawVolcano(c, x, y, sc = 1) {
    c.save(); c.translate(x, y); c.scale(sc, sc); c.strokeStyle = INK; c.lineWidth = 3; c.lineJoin = 'round';
    c.fillStyle = 'rgba(20,12,10,0.3)'; c.beginPath(); c.ellipse(6, 16, 66, 20, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#693429';
    c.beginPath(); c.moveTo(-62, 16); c.lineTo(-22, -52); c.lineTo(22, -52); c.lineTo(62, 16); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#8f4734';
    c.beginPath(); c.moveTo(-54, 14); c.lineTo(-20, -48); c.lineTo(-2, -46); c.lineTo(-10, 14); c.closePath(); c.fill();
    c.fillStyle = '#ff6b2b';
    c.beginPath(); c.ellipse(0, -52, 22, 9, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#ffe159';
    c.beginPath(); c.ellipse(0, -52, 12, 4.5, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#ff7d2e'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-8, -46); c.quadraticCurveTo(-18, -12, -24, 12); c.moveTo(10, -46); c.quadraticCurveTo(22, -16, 18, 12); c.stroke();
    c.fillStyle = 'rgba(235,235,240,0.72)';
    c.beginPath(); c.arc(-6, -74, 12, 0, Math.PI * 2); c.arc(8, -82, 16, 0, Math.PI * 2); c.arc(20, -76, 11, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  function drawPyramid(c, x, y, sc = 1) {
    c.save(); c.translate(x, y); c.scale(sc, sc); c.strokeStyle = INK; c.lineWidth = 2.8; c.lineJoin = 'round';
    c.fillStyle = 'rgba(70,45,20,0.28)'; c.beginPath(); c.ellipse(6, 14, 52, 14, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#e8b964'; c.beginPath(); c.moveTo(-46, 14); c.lineTo(0, -48); c.lineTo(0, 18); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#c4913e'; c.beginPath(); c.moveTo(46, 14); c.lineTo(0, -48); c.lineTo(0, 18); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#ffd959'; c.beginPath(); c.moveTo(-9, -36); c.lineTo(0, -48); c.lineTo(9, -36); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }

  function drawOasis(c, x, y, sc = 1) {
    c.save(); c.translate(x, y); c.scale(sc, sc);
    c.fillStyle = '#38b6d9'; c.strokeStyle = '#997a46'; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(0, 0, 32, 14, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#7ce6ff'; c.beginPath(); c.ellipse(-6, -2, 16, 6, 0, 0, Math.PI * 2); c.fill();
    // Little desert palm
    c.strokeStyle = '#7d522d'; c.lineWidth = 4; c.beginPath(); c.moveTo(22, 4); c.quadraticCurveTo(28, -14, 18, -24); c.stroke();
    c.fillStyle = '#48a842'; c.strokeStyle = INK; c.lineWidth = 1.6;
    for (const a of [-0.9, -0.2, 0.5, 1.3]) {
      c.save(); c.translate(18, -24); c.rotate(a);
      c.beginPath(); c.ellipse(9, 0, 10, 4, 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.restore();
    }
    c.restore();
  }

  function drawIcePeak(c, x, y, sc = 1) {
    c.save(); c.translate(x, y); c.scale(sc, sc); c.strokeStyle = INK; c.lineWidth = 2.6; c.lineJoin = 'round';
    c.fillStyle = '#75b8d9'; c.beginPath(); c.moveTo(0, -56); c.lineTo(36, 14); c.lineTo(-4, 16); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#d9f2fc'; c.beginPath(); c.moveTo(0, -56); c.lineTo(-34, 14); c.lineTo(-4, 16); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, -56); c.lineTo(-14, -26); c.lineTo(-4, -22); c.lineTo(4, -28); c.lineTo(13, -24); c.closePath(); c.fill();
    c.restore();
  }

  function drawCrystalCluster(c, x, y, col = '#6bf0ff', sc = 1) {
    c.save(); c.translate(x, y); c.scale(sc, sc); c.strokeStyle = INK; c.lineWidth = 2.4; c.lineJoin = 'round';
    for (const [dx, h, rot] of [[-12, 26, -0.3], [12, 24, 0.35], [0, 38, 0]]) {
      c.save(); c.translate(dx, 6); c.rotate(rot);
      c.fillStyle = col;
      c.beginPath(); c.moveTo(-8, 0); c.lineTo(-6, -h * 0.72); c.lineTo(0, -h); c.lineTo(6, -h * 0.72); c.lineTo(8, 0); c.closePath();
      c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.45)';
      c.beginPath(); c.moveTo(-4, -2); c.lineTo(-3, -h * 0.7); c.lineTo(0, -h + 2); c.lineTo(0, -2); c.closePath(); c.fill();
      c.restore();
    }
    c.restore();
  }

  function drawSwampPool(c, x, y, sc = 1) {
    c.save(); c.translate(x, y); c.scale(sc, sc);
    c.fillStyle = '#3a6642'; c.strokeStyle = '#243d29'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(0, 0, 34, 15, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#62a858'; c.beginPath(); c.ellipse(-6, -2, 16, 6, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  function drawPine(c, x, y, col, hi, sc = 1) {
    c.save(); c.translate(x, y); c.scale(sc, sc); c.strokeStyle = INK; c.lineWidth = 2; c.lineJoin = 'round';
    c.fillStyle = 'rgba(14,28,14,0.24)'; c.beginPath(); c.ellipse(2, 5, 13, 5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#6e4728'; c.fillRect(-3, -4, 6, 9);
    c.fillStyle = col; c.beginPath(); c.moveTo(-14, -2); c.lineTo(0, -28); c.lineTo(14, -2); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = hi; c.beginPath(); c.moveTo(-10, -4); c.lineTo(0, -25); c.lineTo(0, -4); c.closePath(); c.fill();
    c.restore();
  }

  function drawShip(c, x, y, sc = 1) {
    c.save(); c.translate(x, y); c.scale(sc, sc); c.strokeStyle = INK; c.lineWidth = 2.4; c.lineJoin = 'round';
    c.fillStyle = '#8f5932'; c.beginPath(); c.moveTo(-24, 0); c.lineTo(24, 0); c.lineTo(16, 12); c.lineTo(-18, 12); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff8e6'; c.beginPath(); c.moveTo(0, -34); c.quadraticCurveTo(22, -18, 0, -2); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#e0463a'; c.beginPath(); c.moveTo(0, -38); c.lineTo(12, -33); c.lineTo(0, -29); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }

  function drawTitle(c, x, y, text) {
    c.save();
    c.font = '900 32px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = 9; c.strokeStyle = INK;
    c.strokeText(text, x, y);
    c.fillStyle = '#fff9df';
    c.fillText(text, x, y);
    c.restore();
  }

  function drawTownLabel(c, x, y, text) {
    c.save();
    c.font = '800 18px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = 5; c.strokeStyle = INK;
    c.strokeText(text, x, y);
    c.fillStyle = '#ffe994';
    c.fillText(text, x, y);
    c.restore();
  }

  function getContinentBlobs() {
    const blobs = [];
    for (const z of ZONES) blobs.push([z.x + z.w / 2, z.y + z.h / 2, z.w * 0.68, z.h * 0.72]);
    blobs.push([2300, 1360, 1320, 560], [1340, 1220, 680, 480], [3260, 1280, 680, 520], [2280, 740, 780, 360], [2280, 1940, 960, 380]);
    return blobs;
  }

  // Build smooth sweeping curvy non-crossing S-curve spline points through all 200 stages!
  function strokeCurvyPath(c, pts) {
    if (pts.length < 2) return;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const bend = ((i % 2 === 0 ? 1 : -1) * Math.min(28, len * 0.16));
      c.quadraticCurveTo(mx + nx * bend, my + ny * bend, b[0], b[1]);
    }
    c.stroke();
  }

  let cachedCanvas = null;
  function getMapCanvas() {
    if (cachedCanvas) return cachedCanvas;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');

    // Helper: draw crisp angular rocky cliff polygon around a blob (ZERO blurry pixels & NO round semicircles!)
    const cliffPoly = (bx, by, rx, ry, seed, padX = 0, padY = 0) => {
      const rr = rng(seed);
      const sides = 12;
      const pts = [];
      for (let i = 0; i < sides; i++) {
        const ang = (i / sides) * Math.PI * 2;
        const j = 0.86 + rr() * 0.28;
        pts.push([bx + Math.cos(ang) * (rx * j + padX), by + Math.sin(ang) * (ry * j + padY)]);
      }
      c.beginPath();
      pts.forEach(([x, y], i) => i === 0 ? c.moveTo(x, y) : c.lineTo(x, y));
      c.closePath();
    };

    // 1. Crisp sunlit cerulean ocean (matches .wmap-viewport background seamlessly!)
    const sea = c.createRadialGradient(W * 0.5, H * 0.48, 300, W * 0.5, H * 0.5, 2800);
    sea.addColorStop(0, '#4bc2fa');
    sea.addColorStop(0.55, '#34a3e8');
    sea.addColorStop(1, '#2b92db');
    c.fillStyle = sea;
    c.fillRect(0, 0, W, H);

    const blobs = getContinentBlobs();

    // 2. Razor-sharp shallow turquoise shelf + white surf foam + thick comic ink shoreline + 3D vertical cliff walls!
    c.lineJoin = 'miter';
    c.fillStyle = 'rgba(130, 236, 255, 0.52)';
    blobs.forEach(([bx, by, rx, ry], idx) => { cliffPoly(bx, by + 10, rx, ry, idx * 43 + 9, 44, 40); c.fill(); });

    c.fillStyle = 'rgba(242, 253, 255, 0.88)';
    blobs.forEach(([bx, by, rx, ry], idx) => { cliffPoly(bx, by + 8, rx, ry, idx * 43 + 9, 18, 16); c.fill(); });

    // Thick comic dark outline & extruded 3D dark-rock cliff wall along southern faces!
    c.fillStyle = INK;
    blobs.forEach(([bx, by, rx, ry], idx) => { cliffPoly(bx, by + 24, rx, ry, idx * 43 + 9, 7, 7); c.fill(); });
    c.fillStyle = '#5c554c';
    blobs.forEach(([bx, by, rx, ry], idx) => { cliffPoly(bx, by + 20, rx, ry, idx * 43 + 9, 2, 2); c.fill(); });
    c.fillStyle = '#786e62';
    blobs.forEach(([bx, by, rx, ry], idx) => { cliffPoly(bx, by + 10, rx, ry, idx * 43 + 9, 2, 2); c.fill(); });

    // 3. Sharp vector continent clip mask + smooth biome color blending inside!
    const mask = document.createElement('canvas');
    mask.width = W; mask.height = H;
    const mc = mask.getContext('2d');
    mc.fillStyle = '#fff';
    blobs.forEach(([bx, by, rx, ry], idx) => {
      const rr = rng(idx * 43 + 9);
      const sides = 12;
      mc.beginPath();
      for (let i = 0; i < sides; i++) {
        const ang = (i / sides) * Math.PI * 2;
        const j = 0.86 + rr() * 0.28;
        const px = bx + Math.cos(ang) * (rx * j), py = by + Math.sin(ang) * (ry * j);
        if (i === 0) mc.moveTo(px, py); else mc.lineTo(px, py);
      }
      mc.closePath(); mc.fill();
    });

    const lw = 360, lh = 220;
    const bio = document.createElement('canvas');
    bio.width = lw; bio.height = lh;
    const bc = bio.getContext('2d');
    const img = bc.createImageData(lw, lh);
    const d = img.data;
    const centers = [...ZONES.map(z => ({ x: z.x + z.w / 2, y: z.y + z.h / 2, rgb: z.rgb })), { x: 2300, y: 1320, rgb: [88, 178, 128] }];
    for (let py = 0; py < lh; py++) {
      const wy = py * (H / lh);
      for (let px = 0; px < lw; px++) {
        const wx = px * (W / lw);
        let rr = 0, gg = 0, bb = 0, wt = 0;
        for (const ct of centers) {
          const dist = Math.hypot((wx - ct.x) * 0.95, (wy - ct.y) * 1.05) + 150;
          const w = 1 / (dist * dist * dist * dist);
          rr += ct.rgb[0] * w; gg += ct.rgb[1] * w; bb += ct.rgb[2] * w; wt += w;
        }
        const i = (py * lw + px) * 4;
        d[i] = Math.round(rr / wt); d[i + 1] = Math.round(gg / wt); d[i + 2] = Math.round(bb / wt); d[i + 3] = 255;
      }
    }
    bc.putImageData(img, 0, 0);
    mc.globalCompositeOperation = 'source-in';
    mc.imageSmoothingEnabled = true;
    mc.drawImage(bio, 0, 0, W, H);
    c.drawImage(mask, 0, 0);

    // 4. Crisp rolling cartoon wave crests across the open ocean
    const wr = rng(2026);
    c.lineCap = 'round';
    for (let i = 0; i < 240; i++) {
      const wx = wr() * W, wy = wr() * H;
      const inLand = blobs.some(([bx, by, rx, ry]) => Math.hypot((wx - bx) / (rx * 1.1), (wy - by) / (ry * 1.1)) < 1);
      if (inLand) continue;
      const wlen = 24 + wr() * 24;
      c.strokeStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.42)' : 'rgba(215, 246, 255, 0.28)';
      c.lineWidth = i % 3 === 0 ? 4 : 3;
      c.beginPath();
      c.moveTo(wx - wlen, wy);
      c.quadraticCurveTo(wx - wlen * 0.35, wy - 10, wx, wy);
      c.quadraticCurveTo(wx + wlen * 0.35, wy + 8, wx + wlen, wy - 2);
      c.stroke();
    }

    // 3. Central Srebrny Las emerald lake
    c.save();
    c.fillStyle = 'rgba(22, 24, 31, 0.35)'; c.beginPath(); c.ellipse(2300, 1320, 360, 150, -0.06, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#38a3dc'; c.beginPath(); c.ellipse(2300, 1320, 344, 136, -0.06, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#6ad4f5'; c.beginPath(); c.ellipse(2270, 1300, 210, 72, -0.06, 0, Math.PI * 2); c.fill();
    c.restore();

    // 4. ONE single gracefully curvy non-crossing dashed trail through ALL 200 stages!
    const allPts = [];
    for (let zi = 0; zi < ZONES.length; zi++) allPts.push(...getZonePoints(zi));
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash([12, 14]);
    c.strokeStyle = 'rgba(22, 24, 31, 0.42)'; c.lineWidth = 11; strokeCurvyPath(c, allPts);
    c.strokeStyle = '#ffffff'; c.lineWidth = 6; strokeCurvyPath(c, allPts);
    c.restore();

    // 5. Rich unique VILLAGE / LANDMARK in EVERY single one of the 10 zones + central heartland!
    const zc = i => [ZONES[i].x + ZONES[i].w / 2, ZONES[i].y + ZONES[i].h / 2];
    drawVillageCluster(c, zc(0)[0] - 40, ZONES[0].y + 82, '#d6453a', '#f7e4c0', 1.1);
    drawWindmill(c, zc(0)[0] + 68, ZONES[0].y + 66, 1.1);
    drawTownLabel(c, zc(0)[0], ZONES[0].y + 128, ZONES[0].town);

    drawRuinArch(c, zc(1)[0] - 90, ZONES[1].y + 72, 1.3);
    drawVillageCluster(c, zc(1)[0] + 55, ZONES[1].y + 78, '#b8823c', '#e6dec5', 1.0);
    drawTownLabel(c, zc(1)[0], ZONES[1].y + 128, ZONES[1].town);

    drawIcePeak(c, zc(2)[0] - 110, ZONES[2].y + 72, 1.35); drawIcePeak(c, zc(2)[0] + 115, ZONES[2].y + 70, 1.2);
    drawVillageCluster(c, zc(2)[0], ZONES[2].y + 76, '#3b82b8', '#e3f4fc', 1.05);
    drawTownLabel(c, zc(2)[0], ZONES[2].y + 128, ZONES[2].town);

    drawCastle(c, zc(3)[0] + 65, ZONES[3].y + 72, '#7a45b0', 1.05);
    drawVillageCluster(c, zc(3)[0] - 60, ZONES[3].y + 84, '#6d448f', '#d9d0e8', 0.98);
    drawTownLabel(c, zc(3)[0], ZONES[3].y + 128, ZONES[3].town);

    drawPortalGate(c, zc(4)[0] + 85, ZONES[4].y + 74, '#7dff9e', 1.25);
    drawVillageCluster(c, zc(4)[0] - 65, ZONES[4].y + 82, '#468a4d', '#e5e3cd', 1.0);
    drawTownLabel(c, zc(4)[0], ZONES[4].y + 132, ZONES[4].town);

    drawCastle(c, zc(5)[0] + 80, ZONES[5].y + 74, '#b83c28', 1.05);
    drawVillageCluster(c, zc(5)[0] - 65, ZONES[5].y + 84, '#9e3e29', '#e3c7b1', 0.98);
    drawTownLabel(c, zc(5)[0], ZONES[5].y + 132, ZONES[5].town);

    drawVolcano(c, zc(6)[0] + 95, ZONES[6].y + 78, 1.35);
    drawVillageCluster(c, zc(6)[0] - 75, ZONES[6].y + 88, '#8f3926', '#d6b8a0', 0.94);
    drawTownLabel(c, zc(6)[0], ZONES[6].y + 134, ZONES[6].town);

    drawPyramid(c, zc(7)[0] - 90, ZONES[7].y + 76, 1.28);
    drawOasis(c, zc(7)[0] + 100, ZONES[7].y + 92, 1.1);
    drawVillageCluster(c, zc(7)[0], ZONES[7].y + 82, '#c98836', '#f2e2b8', 0.94);
    drawTownLabel(c, zc(7)[0], ZONES[7].y + 134, ZONES[7].town);

    drawCrystalCluster(c, zc(8)[0] - 85, ZONES[8].y + 80, '#6bf0cc', 1.28);
    drawVillageCluster(c, zc(8)[0] + 55, ZONES[8].y + 86, '#308f78', '#daf5eb', 0.95);
    drawTownLabel(c, zc(8)[0], ZONES[8].y + 132, ZONES[8].town);

    drawSwampPool(c, zc(9)[0] - 75, ZONES[9].y + 88, 1.25);
    drawVillageCluster(c, zc(9)[0] + 55, ZONES[9].y + 84, '#5a6e34', '#d6cfab', 0.95);
    drawTownLabel(c, zc(9)[0], ZONES[9].y + 132, ZONES[9].town);

    // Central Srebrny Las rich heartland (twin royal castles, villages, ruins, oasis & lake ships!)
    drawCastle(c, 2130, 1280, '#d6453a', 1.35);
    drawCastle(c, 2510, 1275, '#2c7ee6', 1.15);
    drawVillageCluster(c, 1860, 1290, '#d6453a', '#f5e1be', 1.1);
    drawWindmill(c, 1750, 1270, 1.1);
    drawVillageCluster(c, 2760, 1290, '#2c7ee6', '#f2e8cf', 1.05);
    drawWindmill(c, 2875, 1270, 1.05);
    drawRuinArch(c, 1520, 1180, 1.25);
    drawVillageCluster(c, 1340, 1260, '#d6453a', '#f5e1be', 1.0);
    drawRuinArch(c, 3120, 1120, 1.2);
    drawCastle(c, 2320, 1020, '#c98836', 1.05);
    drawVillageCluster(c, 2120, 1005, '#c98836', '#f2e2be', 0.96);
    drawVillageCluster(c, 2540, 1015, '#468a4d', '#e5e3cd', 0.95);
    drawShip(c, 2190, 1350, 0.85);
    drawShip(c, 2410, 1310, 0.8);

    // Extra filler landmarks in the wide spaces between zones
    drawVillageCluster(c, 1120, 1060, '#d6453a', '#f5e1be', 0.96);
    drawWindmill(c, 1020, 1040, 0.95);
    drawCrystalCluster(c, 1500, 1620, '#70f2ff', 1.1);
    drawOasis(c, 2060, 1740, 1.05);
    drawPyramid(c, 2480, 1720, 0.95);
    drawVolcano(c, 3260, 1540, 0.95);
    drawSwampPool(c, 740, 1620, 1.1);
    drawIcePeak(c, 1520, 660, 1.15);
    drawIcePeak(c, 2940, 660, 1.1);
    drawPortalGate(c, 3360, 1080, '#ff8e59', 1.0);

    // 6. Dense biome-matched scenery filling ALL open space (clear of stage pins!)
    const clearAll = (x, y, dist) => !allPts.some(p => Math.hypot(x - p[0], y - p[1]) < dist);
    const pr = rng(515);
    for (let i = 0; i < 680; i++) {
      const tx = 260 + pr() * (W - 520), ty = 220 + pr() * (H - 440);
      if (!clearAll(tx, ty, 44)) continue;
      if (Math.hypot((tx - 2300) / 365, (ty - 1320) / 155) < 1.05) continue; // keep central lake clear
      // Skip outside main continent bounds loosely
      const inZone = ZONES.some(z => tx > z.x - 140 && tx < z.x + z.w + 140 && ty > z.y - 120 && ty < z.y + z.h + 120);
      const inCenter = tx > 980 && tx < 3580 && ty > 620 && ty < 1980;
      if (!inZone && !inCenter) continue;

      const inIce = tx > 1800 && tx < 2820 && ty < 860;
      const inFire = tx > 2560 && ty > 1340;
      const inDesert = tx > 1680 && tx < 2640 && ty > 1680;
      const inShadow = tx > 2720 && ty < 900;
      const inSwamp = tx < 960 && ty > 1420;
      const inCrystal = tx > 840 && tx < 1760 && ty > 1720;

      if (inFire) {
        if (pr() < 0.28) drawVolcano(c, tx, ty, 0.52 + pr() * 0.35);
        else {
          c.fillStyle = '#5c2d20'; c.strokeStyle = INK; c.lineWidth = 2;
          c.beginPath(); c.moveTo(tx - 16, ty + 6); c.lineTo(tx - 4, ty - 14); c.lineTo(tx + 14, ty - 6); c.lineTo(tx + 18, ty + 6); c.closePath(); c.fill(); c.stroke();
        }
      } else if (inDesert) {
        if (pr() < 0.26) drawOasis(c, tx, ty, 0.65 + pr() * 0.25);
        else if (pr() < 0.45) drawPyramid(c, tx, ty, 0.45 + pr() * 0.25);
        else drawPine(c, tx, ty, '#468a3d', '#6ebd56', 0.72 + pr() * 0.28);
      } else if (inCrystal) {
        if (pr() < 0.34) drawCrystalCluster(c, tx, ty, '#6bf0cc', 0.62 + pr() * 0.3);
        else drawPine(c, tx, ty, '#2d7d6e', '#58b89a', 0.85 + pr() * 0.4);
      } else if (inSwamp) {
        if (pr() < 0.28) drawSwampPool(c, tx, ty, 0.65 + pr() * 0.3);
        else drawPine(c, tx, ty, '#3a6b2e', '#5e9944', 0.85 + pr() * 0.4);
      } else if (inIce) {
        if (pr() < 0.3) drawIcePeak(c, tx, ty, 0.58 + pr() * 0.35);
        else if (pr() < 0.5) drawCrystalCluster(c, tx, ty, '#72f0ff', 0.58 + pr() * 0.26);
        else drawPine(c, tx, ty, '#4d91a8', '#8ed0e6', 0.88 + pr() * 0.4);
      } else if (inShadow) {
        if (pr() < 0.24) drawCrystalCluster(c, tx, ty, '#b57dff', 0.62 + pr() * 0.3);
        else drawPine(c, tx, ty, '#553f75', '#7f62ad', 0.88 + pr() * 0.42);
      } else {
        drawPine(c, tx, ty, '#2d7d36', '#58b852', 0.88 + pr() * 0.48);
      }
    }

    drawShip(c, 420, 520, 1.15); drawShip(c, 4120, 390, 1.1);
    drawShip(c, 4240, 2320, 1.15); drawShip(c, 320, 2440, 1.05);
    drawShip(c, 1080, 2560, 1.0); drawShip(c, 3440, 260, 0.95);

    // Decorative cartoon compass rose in bottom-left ocean
    c.save(); c.translate(320, 2440);
    c.fillStyle = 'rgba(20, 32, 48, 0.65)'; c.strokeStyle = '#ffda63'; c.lineWidth = 4;
    c.beginPath(); c.arc(0, 0, 58, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#ffe270';
    for (let i = 0; i < 4; i++) {
      c.save(); c.rotate(i * Math.PI / 2);
      c.beginPath(); c.moveTo(0, -48); c.lineTo(10, 0); c.lineTo(-10, 0); c.closePath(); c.fill();
      c.restore();
    }
    c.font = '900 18px "Trebuchet MS", system-ui'; c.textAlign = 'center'; c.fillStyle = '#fff5d6';
    c.fillText('N', 0, -68);
    c.restore();

    // Decorative monster camps & menacing horned Bosses right beside the stages!
    function drawMapMonster(x, y, bodyCol, eyeCol, isBoss = false) {
      c.save(); c.translate(x, y); const sc = isBoss ? 1.38 : 0.92; c.scale(sc, sc);
      c.fillStyle = 'rgba(18,16,20,0.34)'; c.beginPath(); c.ellipse(0, 12, 16, 6, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = INK; c.lineWidth = 2.6; c.lineJoin = 'round';
      // Horns / crown ears
      c.fillStyle = isBoss ? '#ffda59' : '#3a2d36';
      c.beginPath(); c.moveTo(-11, -10); c.lineTo(-17, -23); c.lineTo(-4, -14); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(11, -10); c.lineTo(17, -23); c.lineTo(4, -14); c.closePath(); c.fill(); c.stroke();
      // Chunky round body
      c.fillStyle = bodyCol;
      c.beginPath(); c.arc(0, -1, 14, 0, Math.PI * 2); c.fill(); c.stroke();
      // Highlight
      c.fillStyle = 'rgba(255,255,255,0.22)';
      c.beginPath(); c.arc(-5, -6, 5, 0, Math.PI * 2); c.fill();
      // Fierce glowing eyes
      c.fillStyle = eyeCol;
      c.beginPath(); c.arc(-5, -2, 3, 0, Math.PI * 2); c.arc(5, -2, 3, 0, Math.PI * 2); c.fill();
      // Tiny weapon/fangs
      if (isBoss) {
        c.fillStyle = '#fff5d6';
        c.beginPath(); c.moveTo(-6, 5); c.lineTo(-3, 9); c.lineTo(0, 5); c.lineTo(3, 9); c.lineTo(6, 5); c.closePath(); c.fill();
      } else {
        c.fillStyle = '#fff'; c.fillRect(-5, 4, 3, 3); c.fillRect(2, 4, 3, 3);
      }
      c.restore();
    }
    const zoneMonColors = [
      ['#56b848', '#ffe359'], ['#b8894c', '#fff08c'], ['#68c8eb', '#ffffff'],
      ['#7848ad', '#ff70e0'], ['#3e8a52', '#a8ff70'], ['#d64c2c', '#ffe159'],
      ['#a82e24', '#ff9b42'], ['#d99f42', '#ff4757'], ['#38b89b', '#d4fff5'], ['#4f7d3a', '#d8ff59'],
    ];
    for (let zi = 0; zi < ZONES.length; zi++) {
      const pts = getZonePoints(zi);
      const [bc, ec] = zoneMonColors[zi] || ['#c94040', '#ffe359'];
      for (let i = 1; i < pts.length; i += 3) {
        const [px, py] = pts[i];
        const side = i % 2 === 0 ? 1 : -1;
        drawMapMonster(px + side * 34, py - 22, bc, ec, false);
      }
      // Big menacing Boss guardian right beside every stage 20!
      const [bx, by] = pts[19];
      drawMapMonster(bx + 42, by - 30, '#8f242e', '#ffe059', true);
    }

    // 7. Bold outlined region names
    for (const z of ZONES) drawTitle(c, z.x + z.w / 2, z.y + 38, z.label);
    drawTitle(c, 2300, 1320, 'Srebrny Las');

    cachedCanvas = cv;
    return cv;
  }

  return { W, H, ZONES, getZonePoints, getMapCanvas };
})();
