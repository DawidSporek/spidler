// Large top-down isometric 3D village with camera drag-pan & scroll zoom (no sky — pure isometric world!).
const SpVillage = (() => {
  const INK = '#1c1815';
  const WORLD_W = 2000;
  const WORLD_H = 1260;

  // Camera state (world coords at viewport center + zoom).
  const cam = {
    x: 1000,
    y: 620,
    zoom: 1.0,
    minZoom: 0.58,
    maxZoom: 1.75,
  };

  // Spacious isometric village plots across the 2000x1260 valley.
  const PLOTS = [
    { key: 'ratusz',     label: 'Ratusz',       x: 1000, y: 560, r: 108, always: true },
    { key: 'tech',       label: 'Ośrodek',      x: 610,  y: 520, r: 86,  always: true },
    { key: 'koszary',    label: 'Koszary',      x: 1390, y: 520, r: 90,  always: true },
    { key: 'watchtower', label: 'Wieża',        x: 380,  y: 740, r: 68,  always: false },
    { key: 'tavern',     label: 'Karczma',      x: 1620, y: 745, r: 74,  always: false },
    { key: 'goldmine',   label: 'Kopalnia',     x: 640,  y: 890, r: 78,  always: false },
    { key: 'quarry',     label: 'Kamieniołom',  x: 1360, y: 895, r: 78,  always: false },
  ];

  // Scenic avenues & plaza waypoints for wandering heroes.
  const WAYPOINTS = [
    { x: 920, y: 660 }, { x: 1000, y: 645 }, { x: 1080, y: 660 },
    { x: 800, y: 625 }, { x: 1200, y: 625 }, { x: 740, y: 740 },
    { x: 1260, y: 740 }, { x: 1000, y: 760 }, { x: 840, y: 815 },
    { x: 1160, y: 815 }, { x: 690, y: 595 }, { x: 1310, y: 595 },
    { x: 1000, y: 855 }, { x: 520, y: 660 }, { x: 1480, y: 660 },
  ];

  const heroAgents = new Map();
  let lastT = 0;

  const PAD_X = 700;
  const PAD_Y = 560;
  const FULL_W = WORLD_W + PAD_X * 2;
  const FULL_H = WORLD_H + PAD_Y * 2;
  let lastViewH = 420;

  function clampCam(viewHeight = lastViewH) {
    lastViewH = viewHeight || lastViewH;
    cam.zoom = Math.max(cam.minZoom, Math.min(cam.maxZoom, cam.zoom));
    const halfW = 500 / cam.zoom;
    const halfH = (lastViewH / 2) / cam.zoom;
    const minX = -PAD_X + halfW + 10;
    const maxX = WORLD_W + PAD_X - halfW - 10;
    const minY = -PAD_Y + halfH + 10;
    const maxY = WORLD_H + PAD_Y - halfH - 10;
    cam.x = minX <= maxX ? Math.max(minX, Math.min(maxX, cam.x)) : WORLD_W / 2;
    cam.y = minY <= maxY ? Math.max(minY, Math.min(maxY, cam.y)) : WORLD_H / 2;
  }

  function panBy(dxLogical, dyLogical) {
    cam.x -= dxLogical / cam.zoom;
    cam.y -= dyLogical / cam.zoom;
    clampCam();
  }

  function zoomAt(factor) {
    cam.zoom *= factor;
    clampCam();
  }

  function resetCamera() {
    cam.x = 1000;
    cam.y = 620;
    cam.zoom = 1.0;
  }

  function screenToWorld(lx, ly, viewHeight) {
    const cx = 500, cy = viewHeight / 2;
    return {
      x: (lx - cx) / cam.zoom + cam.x,
      y: (ly - cy) / cam.zoom + cam.y,
    };
  }

  function hitTest(lx, ly, viewHeight) {
    const w = screenToWorld(lx, ly, viewHeight);
    const sorted = [...PLOTS].sort((a, b) => b.y - a.y);
    for (const p of sorted) {
      // Hit test building footprint + elevated 3D roof silhouette
      const dx = (w.x - p.x) / (p.r * 1.05);
      const dy = (w.y - (p.y - 34)) / (p.r * 0.92);
      if (dx * dx + dy * dy <= 1.05) return p.key;
      const gdx = (w.x - p.x) / (p.r * 1.1);
      const gdy = (w.y - p.y) / (p.r * 0.56);
      if (gdx * gdx + gdy * gdy <= 1.0) return p.key;
    }
    return null;
  }

  function updateHeroes(s, t) {
    const dt = lastT ? Math.min(0.08, Math.max(0, t - lastT)) : 0.016;
    lastT = t;
    const team = s.team || [];
    team.forEach((id, idx) => {
      if (!heroAgents.has(id)) {
        const wp = WAYPOINTS[idx % WAYPOINTS.length];
        heroAgents.set(id, {
          x: wp.x + (Math.random() - 0.5) * 44,
          y: wp.y + (Math.random() - 0.5) * 26,
          tx: wp.x, ty: wp.y,
          wait: 0.4 + Math.random() * 1.8,
          dir: idx % 2 === 0 ? 1 : -1,
          moving: 0,
        });
      }
      const a = heroAgents.get(id);
      if (a.wait > 0) {
        a.wait -= dt; a.moving = 0;
        if (a.wait <= 0) {
          const wp = WAYPOINTS[Math.floor(Math.random() * WAYPOINTS.length)];
          a.tx = wp.x + (Math.random() - 0.5) * 48;
          a.ty = wp.y + (Math.random() - 0.5) * 24;
        }
      } else {
        const dx = a.tx - a.x, dy = a.ty - a.y;
        const d = Math.hypot(dx, dy);
        if (d < 5) { a.moving = 0; a.wait = 1.4 + Math.random() * 2.8; }
        else {
          const speed = 44 + (id % 3) * 8;
          a.x += (dx / d) * speed * dt;
          a.y += (dy / d) * speed * dt;
          if (Math.abs(dx) > 1.5) a.dir = dx >= 0 ? 1 : -1;
          a.moving = 1;
        }
      }
    });
  }

  function levelOf(s, key) {
    if (key === 'ratusz') return s.townHall || 1;
    if (key === 'tech') return Math.max(1, Object.values(s.tech || {}).reduce((a, b) => a + b, 0));
    if (key === 'koszary') return s.roster ? s.roster.length : 1;
    return s.buildings?.[key] || 0;
  }

  function fmtShort(ms) {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(sec / 60), r = sec % 60;
    if (m >= 60) return Math.floor(m / 60) + 'g ' + (m % 60) + 'm';
    return m + ':' + String(r).padStart(2, '0');
  }

  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  // ===== CACHED ISOMETRIC TERRAIN LAYER (3400 x 2380 seamless countryside!) =====
  let terrainCanvas = null;
  function getTerrainCanvas() {
    if (terrainCanvas) return terrainCanvas;
    const cv = document.createElement('canvas');
    cv.width = FULL_W; cv.height = FULL_H;
    const c = cv.getContext('2d');
    c.translate(PAD_X, PAD_Y);

    // Rich top-down meadow gradient spanning the ENTIRE outer countryside
    const g = c.createRadialGradient(1000, 620, 140, 1000, 620, 1850);
    g.addColorStop(0, '#72c24a');
    g.addColorStop(0.45, '#55a13c');
    g.addColorStop(0.75, '#3b7d31');
    g.addColorStop(1, '#265624');
    c.fillStyle = g;
    c.fillRect(-PAD_X, -PAD_Y, FULL_W, FULL_H);

    // Subtle isometric diamond lawn pattern across the ENTIRE canvas (no cutoff!)
    const tileW = 104, tileH = 52;
    for (let row = Math.floor(-PAD_Y / (tileH / 2)) - 2; row < Math.ceil((WORLD_H + PAD_Y) / (tileH / 2)) + 2; row++) {
      for (let col = Math.floor(-PAD_X / tileW) - 2; col < Math.ceil((WORLD_W + PAD_X) / tileW) + 2; col++) {
        const cx = col * tileW + (row % 2 ? tileW / 2 : 0);
        const cy = row * (tileH / 2);
        c.beginPath();
        c.moveTo(cx, cy - tileH / 2);
        c.lineTo(cx + tileW / 2, cy);
        c.lineTo(cx, cy + tileH / 2);
        c.lineTo(cx - tileW / 2, cy);
        c.closePath();
        c.fillStyle = (row + col) % 2 === 0 ? 'rgba(204, 244, 120, 0.07)' : 'rgba(20, 52, 20, 0.06)';
        c.fill();
        c.strokeStyle = 'rgba(26, 60, 22, 0.075)';
        c.lineWidth = 1;
        c.stroke();
      }
    }

    // Outer rolling grassy hills & rocky boulders blending into the countryside
    const hr = rng(9021);
    for (let i = 0; i < 48; i++) {
      const ang = (i / 48) * Math.PI * 2 + (hr() - 0.5) * 0.25;
      const dist = 940 + hr() * 680;
      const hx = 1000 + Math.cos(ang) * dist;
      const hy = 620 + Math.sin(ang) * dist * 0.72;
      const rx = 120 + hr() * 140, ry = 60 + hr() * 80;
      c.fillStyle = i % 2 === 0 ? 'rgba(130, 204, 88, 0.16)' : 'rgba(30, 68, 28, 0.2)';
      c.beginPath(); c.ellipse(hx, hy, rx, ry, (hr() - 0.5) * 0.5, 0, Math.PI * 2); c.fill();
    }
    for (let i = 0; i < 55; i++) {
      const ang = hr() * Math.PI * 2;
      const dist = 850 + hr() * 720;
      const rx = 1000 + Math.cos(ang) * dist;
      const ry = 620 + Math.sin(ang) * dist * 0.68;
      const rad = 14 + hr() * 20;
      c.fillStyle = 'rgba(16, 30, 16, 0.28)';
      c.beginPath(); c.ellipse(rx + 6, ry + 5, rad * 1.1, rad * 0.55, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#6f7980'; c.strokeStyle = INK; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(rx - rad, ry); c.lineTo(rx - rad * 0.3, ry - rad * 0.75); c.lineTo(rx + rad * 0.55, ry - rad * 0.5); c.lineTo(rx + rad, ry + rad * 0.2); c.lineTo(rx - rad * 0.4, ry + rad * 0.45); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#9aa5ad';
      c.beginPath(); c.moveTo(rx - rad * 0.78, ry - 1); c.lineTo(rx - rad * 0.25, ry - rad * 0.62); c.lineTo(rx + rad * 0.45, ry - rad * 0.42); c.lineTo(rx + rad * 0.12, ry + rad * 0.1); c.closePath(); c.fill();
    }

    // Winding sparkling river extending far past the edges of the valley!
    c.save(); c.lineCap = 'round';
    c.strokeStyle = '#3b6a42'; c.lineWidth = 112;
    c.beginPath(); c.moveTo(-720, 1220); c.bezierCurveTo(180, 960, 920, 1180, 1460, 1080); c.bezierCurveTo(1920, 990, 2240, 740, 2760, 620); c.stroke();
    c.strokeStyle = '#d4bc88'; c.lineWidth = 96;
    c.stroke();
    c.strokeStyle = '#2d8ac4'; c.lineWidth = 76;
    c.stroke();
    c.strokeStyle = '#53b7eb'; c.lineWidth = 44;
    c.stroke();
    c.strokeStyle = 'rgba(220, 248, 255, 0.35)'; c.lineWidth = 12; c.setLineDash([28, 36]);
    c.stroke();
    c.setLineDash([]);
    c.restore();

    // Raised isometric dirt/stone terrace plateaus under the three core districts
    const drawTerrace = (cx, cy, rx, ry, h, topCol, sideCol) => {
      c.save();
      // Drop shadow
      c.fillStyle = 'rgba(14, 30, 14, 0.32)';
      c.beginPath(); c.ellipse(cx + 8, cy + h + 8, rx + 8, ry + 6, 0, 0, Math.PI * 2); c.fill();
      // Side cliff extrusion
      c.fillStyle = sideCol; c.strokeStyle = INK; c.lineWidth = 2.5;
      c.beginPath(); c.ellipse(cx, cy + h, rx, ry, 0, 0, Math.PI); c.lineTo(cx - rx, cy); c.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true); c.closePath();
      c.fill(); c.stroke();
      // Top surface
      c.fillStyle = topCol;
      c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.restore();
    };
    drawTerrace(1000, 560, 210, 108, 16, '#8ac959', '#627060');
    drawTerrace(610,  520, 148, 76,  12, '#78be52', '#5c6b5f');
    drawTerrace(1390, 520, 152, 78,  12, '#78be52', '#5c6b5f');

    // Cobblestone avenues linking every plot smoothly across the entire isometric valley
    const links = [
      [1000, 620, 610, 565], [1000, 620, 1390, 565],
      [610, 565, 380, 745], [1390, 565, 1620, 750],
      [910, 680, 640, 895], [1090, 680, 1360, 900],
      [640, 895, 380, 745], [1360, 900, 1620, 750],
      [1000, 620, 1000, 1085],
    ];
    c.save(); c.lineCap = 'round';
    c.strokeStyle = 'rgba(54, 42, 28, 0.5)'; c.lineWidth = 48;
    for (const [x1, y1, x2, y2] of links) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
    c.strokeStyle = '#c8af7e'; c.lineWidth = 38;
    for (const [x1, y1, x2, y2] of links) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
    c.strokeStyle = '#e0cfa4'; c.lineWidth = 18; c.setLineDash([16, 20]);
    for (const [x1, y1, x2, y2] of links) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
    c.setLineDash([]); c.restore();

    // Central grand isometric stone plaza
    c.save();
    c.fillStyle = '#999286'; c.strokeStyle = '#5c5449'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(1000, 668, 224, 96, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#bdb5a6';
    c.beginPath(); c.ellipse(1000, 665, 212, 88, 0, 0, Math.PI * 2); c.fill();
    for (let ring = 0; ring < 4; ring++) {
      const rx = 56 + ring * 44, ry = 22 + ring * 18, cnt = 12 + ring * 8;
      for (let i = 0; i < cnt; i++) {
        const a = (i / cnt) * Math.PI * 2 + ring * 0.25;
        const px = 1000 + Math.cos(a) * rx, py = 665 + Math.sin(a) * ry;
        c.fillStyle = (i + ring) % 3 === 0 ? '#d2cbbd' : (i % 2 === 0 ? '#aba496' : '#c0b9ab');
        c.strokeStyle = 'rgba(72,66,56,0.42)'; c.lineWidth = 1;
        c.beginPath(); c.ellipse(px, py, 12, 5.5, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      }
    }
    c.fillStyle = '#d9c284'; c.strokeStyle = '#735e36'; c.lineWidth = 2.4;
    c.beginPath(); c.ellipse(1000, 665, 42, 18, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.restore();

    // Stone arched footbridge across the southern river
    c.save(); c.translate(1000, 1085);
    c.fillStyle = '#b4aca0'; c.strokeStyle = INK; c.lineWidth = 2.5;
    c.beginPath(); c.roundRect(-52, -46, 104, 92, 12); c.fill(); c.stroke();
    c.fillStyle = '#8b8276';
    c.fillRect(-52, -46, 12, 92); c.fillRect(40, -46, 12, 92);
    c.restore();

    // Wildflowers & pebble clusters across the meadow
    const r = rng(404);
    for (let i = 0; i < 95; i++) {
      const fx = 140 + r() * (WORLD_W - 280), fy = 120 + r() * (WORLD_H - 280);
      if (Math.hypot(fx - 1000, fy - 640) < 230) continue;
      c.fillStyle = ['#ffe866', '#fff', '#ff9aa2', '#a8f08a'][i % 4];
      c.beginPath(); c.arc(fx, fy, 3.2, 0, Math.PI * 2); c.fill();
    }

    terrainCanvas = cv;
    return cv;
  }

  // ===== SHARED 3D ISOMETRIC BUILDING HELPERS =====
  function drawMasonry(ctx, x, y, w, h, base, mortar, hi, bw = 13, bh = 7) {
    ctx.save();
    ctx.fillStyle = base; ctx.fillRect(x, y, w, h);
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.strokeStyle = mortar; ctx.lineWidth = 0.85;
    const rows = Math.ceil(h / bh);
    for (let r = 0; r < rows; r++) {
      const yy = y + r * bh, off = (r % 2) * (bw / 2);
      ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke();
      for (let xx = x - off; xx < x + w; xx += bw) {
        const hash = (r * 31 + Math.round(xx) * 17) & 7;
        if (hash === 0 || hash === 3) { ctx.fillStyle = hi; ctx.fillRect(xx + 1, yy + 1, bw - 2, bh - 2); }
        else if (hash === 5) { ctx.fillStyle = 'rgba(20,26,36,0.14)'; ctx.fillRect(xx + 1, yy + 1, bw - 2, bh - 2); }
        ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx, yy + bh); ctx.stroke();
      }
    }
    const sh = ctx.createLinearGradient(0, y, 0, y + 14);
    sh.addColorStop(0, 'rgba(18,16,22,0.34)'); sh.addColorStop(1, 'rgba(18,16,22,0)');
    ctx.fillStyle = sh; ctx.fillRect(x, y, w, 14);
    ctx.restore();
  }

  function drawShingledRoof(ctx, buildPath, base, hi, dark, x, y, w, h, rows = 6) {
    ctx.save();
    buildPath(); ctx.fillStyle = base; ctx.fill();
    ctx.save(); ctx.clip();
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, 'rgba(255,238,205,0.22)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(20,10,12,0.34)');
    ctx.fillStyle = grad; ctx.fillRect(x, y, w, h);
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const yy = y + r * rh;
      ctx.strokeStyle = dark; ctx.lineWidth = 1.1;
      for (let xx = x - 8; xx < x + w + 8; xx += 11) {
        ctx.beginPath(); ctx.arc(xx + (r % 2) * 5.5, yy, 5.5, 0, Math.PI); ctx.stroke();
      }
      ctx.strokeStyle = hi; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(x, yy + 1); ctx.lineTo(x + w, yy + 1); ctx.stroke();
    }
    ctx.restore();
    buildPath(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
  }

  function drawMullionWindow(ctx, x, y, w, h, glow = '#ffe38c', arched = true) {
    ctx.save();
    ctx.fillStyle = '#6f7782'; ctx.fillRect(x - 2, y + h - 1, w + 4, 4);
    ctx.beginPath();
    if (arched) { ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); }
    else ctx.rect(x, y, w, h);
    ctx.closePath();
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#fff7cc'); g.addColorStop(0.5, glow); g.addColorStop(1, '#c9882c');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#3b2b1e'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h * 0.55); ctx.lineTo(x + w, y + h * 0.55);
    ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();
  }

  function drawCastShadow(ctx, x, y, rx, ry) {
    ctx.save();
    ctx.fillStyle = 'rgba(14, 26, 14, 0.36)';
    ctx.beginPath(); ctx.ellipse(x + 18, y + 8, rx, ry, 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawSelectionRing(ctx, x, y, rx, ry, isSelected, isHover, t) {
    if (!isSelected && !isHover) return;
    ctx.save();
    const pulse = 1 + Math.sin(t * 5) * 0.03;
    ctx.strokeStyle = isSelected ? '#ffe46a' : 'rgba(255,255,255,0.9)';
    ctx.lineWidth = isSelected ? 4.5 : 3.2;
    ctx.setLineDash(isSelected ? [] : [10, 7]);
    ctx.beginPath(); ctx.ellipse(x, y, rx * pulse, ry * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]); ctx.restore();
  }

  function drawBadge(ctx, x, y, text, accent = '#ffda63', sub = '') {
    ctx.save();
    ctx.font = '800 12px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    const w = Math.max(76, ctx.measureText(text).width + 20);
    const h = sub ? 30 : 22;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h, w, h, 8);
    ctx.fillStyle = 'rgba(18, 22, 30, 0.88)'; ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff6d9'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y - h + (sub ? 10.5 : h / 2 + 0.5));
    if (sub) { ctx.font = '800 10px "Trebuchet MS", "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = accent; ctx.fillText(sub, x, y - 7); }
    ctx.restore();
  }

  function drawLantern(ctx, x, y, t) {
    const fl = 0.86 + Math.sin(t * 6.5 + x) * 0.14;
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = '#2c2f36'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(0, -24); ctx.lineTo(5, -24); ctx.stroke();
    const g = ctx.createRadialGradient(5, -19, 1, 5, -19, 14 * fl);
    g.addColorStop(0, 'rgba(255,232,140,0.85)'); g.addColorStop(1, 'rgba(255,190,70,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(5, -19, 14 * fl, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3ad'; ctx.strokeStyle = '#2c2f36'; ctx.lineWidth = 1.2;
    ctx.fillRect(2.5, -22, 5, 6); ctx.strokeRect(2.5, -22, 5, 6);
    ctx.restore();
  }

  function drawSmoke(ctx, x, y, t, seed) {
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.34 + seed + i * 0.25) % 1;
      ctx.fillStyle = `rgba(242,245,250,${(1 - p) * 0.5})`;
      ctx.beginPath(); ctx.arc(x + Math.sin(p * 6 + i) * 7 + p * 18, y - p * 42, 4 + p * 10, 0, Math.PI * 2); ctx.fill();
    }
  }

  // ===== 3D ISOMETRIC-EXTRUDED BUILDINGS =====
  function drawTownHall(ctx, x, y, lv, t) {
    drawCastShadow(ctx, x, y + 6, 114, 46);
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';

    // Isometric 3D terrace plinth
    ctx.fillStyle = '#8b949e'; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-102, 2); ctx.lineTo(0, 32); ctx.lineTo(102, 2); ctx.lineTo(102, -16); ctx.lineTo(0, 14); ctx.lineTo(-102, -16); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b6bfc9';
    ctx.beginPath(); ctx.moveTo(-102, -16); ctx.lineTo(0, -44); ctx.lineTo(102, -16); ctx.lineTo(0, 14); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Side cylindrical watch turrets
    for (const dir of [-1, 1]) {
      const tx = dir * 68;
      drawMasonry(ctx, tx - 20, -78, 40, 68, dir === -1 ? '#c5ced7' : '#a1adb8', 'rgba(42,48,58,0.28)', 'rgba(255,255,255,0.16)', 11, 7);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(tx - 20, -78, 40, 68);
      ctx.fillStyle = '#737c86'; ctx.fillRect(tx - 22, -83, 44, 7); ctx.strokeRect(tx - 22, -83, 44, 7);
      drawShingledRoof(ctx, () => {
        ctx.beginPath(); ctx.moveTo(tx - 27, -80); ctx.lineTo(tx, -120); ctx.lineTo(tx + 27, -80); ctx.closePath();
      }, '#a83c32', 'rgba(255,190,150,0.35)', 'rgba(72,18,16,0.55)', tx - 27, -120, 54, 40, 6);
      drawMullionWindow(ctx, tx - 6, -60, 12, 18, '#ffe58c', true);
      ctx.fillStyle = '#e5b94c'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(tx, -122, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Main stone keep with right isometric shadow plane
    drawMasonry(ctx, -50, -94, 100, 86, '#cfd6de', 'rgba(42,48,58,0.26)', 'rgba(255,255,255,0.18)', 12, 7);
    ctx.fillStyle = 'rgba(22,30,44,0.18)'; ctx.fillRect(28, -94, 22, 86);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.strokeRect(-50, -94, 100, 86);

    // Timber-framed upper hall
    ctx.fillStyle = '#e8dfc9'; ctx.fillRect(-50, -94, 100, 28);
    ctx.strokeStyle = '#633e22'; ctx.lineWidth = 4.2; ctx.strokeRect(-49, -93, 98, 26);
    ctx.beginPath(); ctx.moveTo(-49, -93); ctx.lineTo(-30, -67); ctx.moveTo(49, -93); ctx.lineTo(30, -67); ctx.stroke();

    // Steep terracotta shingled roof
    drawShingledRoof(ctx, () => {
      ctx.beginPath(); ctx.moveTo(-64, -90); ctx.lineTo(0, -146); ctx.lineTo(64, -90); ctx.closePath();
    }, '#b84237', 'rgba(255,205,160,0.38)', 'rgba(72,18,16,0.55)', -64, -146, 128, 56, 7);
    ctx.strokeStyle = '#e5bd55'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-60, -91); ctx.lineTo(0, -143); ctx.lineTo(60, -91); ctx.stroke();
    ctx.fillStyle = '#f0c551'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -148, lv >= 3 ? 8 : 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Waving banner
    const wave = Math.sin(t * 3.8) * 3;
    ctx.strokeStyle = '#3b2b1e'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(0, -152); ctx.lineTo(0, -176); ctx.stroke();
    ctx.fillStyle = '#256bb8'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, -175); ctx.quadraticCurveTo(16, -177 + wave, 30, -169 + wave); ctx.lineTo(22, -164 + wave * 0.5); ctx.lineTo(30, -158 + wave); ctx.lineTo(0, -158); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Arched oak double gate + windows + lanterns
    ctx.fillStyle = '#633c20'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, -32, 16, Math.PI, 0); ctx.lineTo(16, -8); ctx.lineTo(-16, -8); ctx.closePath();
    ctx.fill(); ctx.stroke();
    drawMullionWindow(ctx, -32, -84, 13, 17, '#ffe58c', false);
    drawMullionWindow(ctx, 19, -84, 13, 17, '#ffe58c', false);
    drawMullionWindow(ctx, -7, -118, 14, 15, '#ffe89c', true);
    drawLantern(ctx, -32, 0, t); drawLantern(ctx, 32, 0, t);
    ctx.restore();
    drawBadge(ctx, x, y - 178, `Ratusz · Lv.${lv}`, '#ffda63');
  }

  function drawTechCenter(ctx, x, y, s, t) {
    drawCastShadow(ctx, x, y + 6, 80, 32);
    const researching = !!s.techResearch;
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
    ctx.fillStyle = '#8b9aab'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, 2, 62, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    drawMasonry(ctx, -46, -64, 92, 62, '#d5dfe9', 'rgba(44,54,68,0.24)', 'rgba(255,255,255,0.22)', 11, 7);
    ctx.fillStyle = 'rgba(28,42,60,0.18)'; ctx.fillRect(20, -64, 26, 62);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(-46, -64, 92, 62);
    ctx.fillStyle = '#cfa042'; ctx.fillRect(-49, -69, 98, 7); ctx.strokeRect(-49, -69, 98, 7);
    drawMullionWindow(ctx, -32, -46, 12, 19, researching ? '#70f5ff' : '#94d9ff', true);
    drawMullionWindow(ctx, 20, -46, 12, 19, researching ? '#70f5ff' : '#94d9ff', true);
    ctx.fillStyle = '#57361f';
    ctx.beginPath(); ctx.arc(0, -22, 12, Math.PI, 0); ctx.lineTo(12, -2); ctx.lineTo(-12, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
    const dg = ctx.createRadialGradient(-16, -92, 6, 0, -68, 54);
    dg.addColorStop(0, '#5ba7f5'); dg.addColorStop(0.6, '#235eb0'); dg.addColorStop(1, '#143769');
    ctx.fillStyle = dg;
    ctx.beginPath(); ctx.arc(0, -66, 48, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#d4a94a'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, -114); ctx.quadraticCurveTo(-24, -90, -24, -66); ctx.moveTo(0, -114); ctx.quadraticCurveTo(24, -90, 24, -66); ctx.moveTo(0, -114); ctx.lineTo(0, -66); ctx.stroke();
    ctx.save(); ctx.translate(22, -88); ctx.rotate(-0.52);
    ctx.fillStyle = '#e0ae43'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.fillRect(0, -6, 28, 12); ctx.strokeRect(0, -6, 28, 12);
    ctx.fillStyle = '#9fe9ff'; ctx.fillRect(25, -5, 4, 10);
    ctx.restore();
    const bob = Math.sin(t * (researching ? 5.5 : 2.2)) * 4;
    ctx.fillStyle = researching ? '#68f6ff' : '#a8e6ff'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -134 + bob); ctx.lineTo(9, -120 + bob); ctx.lineTo(0, -106 + bob); ctx.lineTo(-9, -120 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
    drawLantern(ctx, -26, 2, t);
    ctx.restore();
    if (researching) {
      const rem = Math.max(0, s.techResearch.endsAt - Date.now());
      const prog = Math.min(1, Math.max(0, 1 - rem / (s.techResearch.totalMs || 1)));
      drawBadge(ctx, x, y - 142, 'Ośrodek', '#5ef2ff', fmtShort(rem));
      ctx.save();
      ctx.beginPath(); ctx.roundRect(x - 38, y - 138, 76, 8, 4); ctx.fillStyle = INK; ctx.fill();
      ctx.beginPath(); ctx.roundRect(x - 36, y - 136, 72 * prog, 4, 2); ctx.fillStyle = '#5ef2ff'; ctx.fill();
      ctx.restore();
    } else drawBadge(ctx, x, y - 140, 'Ośrodek', '#66d1ff');
  }

  function drawBarracks(ctx, x, y, s, t) {
    drawCastShadow(ctx, x, y + 6, 86, 34);
    const hasKeys = (s.heroKeys || 0) > 0 && SP.heroes.some((_, i) => !s.roster.includes(i));
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
    drawMasonry(ctx, -68, -14, 136, 20, '#878f96', 'rgba(34,38,44,0.34)', 'rgba(255,255,255,0.12)', 12, 6);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(-68, -14, 136, 20);
    ctx.fillStyle = '#d9c5a0'; ctx.fillRect(-58, -68, 116, 56);
    ctx.fillStyle = 'rgba(30,22,14,0.18)'; ctx.fillRect(26, -68, 32, 56);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(-58, -68, 116, 56);
    ctx.strokeStyle = '#5e3a1f'; ctx.lineWidth = 5.5;
    ctx.strokeRect(-56, -66, 112, 52);
    ctx.beginPath(); ctx.moveTo(-56, -40); ctx.lineTo(56, -40); ctx.moveTo(-56, -66); ctx.lineTo(-30, -40); ctx.moveTo(56, -66); ctx.lineTo(30, -40); ctx.stroke();
    drawShingledRoof(ctx, () => {
      ctx.beginPath(); ctx.moveTo(-70, -64); ctx.lineTo(-38, -106); ctx.lineTo(38, -106); ctx.lineTo(70, -64); ctx.closePath();
    }, '#9e3a30', 'rgba(255,190,150,0.34)', 'rgba(60,16,14,0.55)', -70, -106, 140, 42, 6);
    drawMasonry(ctx, 32, -118, 14, 26, '#8d969e', 'rgba(30,34,40,0.3)', 'rgba(255,255,255,0.14)', 8, 5);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.strokeRect(32, -118, 14, 26);
    ctx.fillStyle = '#e5bd50'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-14, -96); ctx.lineTo(14, -96); ctx.lineTo(12, -74); ctx.lineTo(0, -65); ctx.lineTo(-12, -74); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-7, -89); ctx.lineTo(7, -75); ctx.moveTo(7, -89); ctx.lineTo(-7, -75); ctx.stroke();
    ctx.fillStyle = '#472c18'; ctx.fillRect(-18, -36, 36, 26); ctx.strokeRect(-18, -36, 36, 26);
    drawMullionWindow(ctx, -45, -56, 13, 13, '#ffe58c', false);
    drawMullionWindow(ctx, 32, -56, 13, 13, '#ffe58c', false);
    ctx.strokeStyle = '#633e22'; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(64, -4); ctx.lineTo(64, -24); ctx.stroke();
    ctx.fillStyle = '#f2ede0'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(64, -26, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c93838'; ctx.beginPath(); ctx.arc(64, -26, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(64, -26, 2.8, 0, Math.PI * 2); ctx.fill();
    drawLantern(ctx, -28, -2, t);
    if (hasKeys) {
      const bob = Math.sin(t * 5.2) * 4;
      ctx.fillStyle = '#ffe259'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, -126 + bob, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = INK; ctx.fillText('🗝', 0, -125 + bob);
    }
    ctx.restore();
    drawSmoke(ctx, x + 39, y - 122, t, 0.7);
    drawBadge(ctx, x, y - (hasKeys ? 148 : 114), 'Koszary', hasKeys ? '#ffe259' : '#ff8e70', `🗝 ${s.heroKeys || 0}`);
  }

  function drawEmptyPlot(ctx, x, y, label, t, isHover) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = isHover ? '#cfb07a' : '#ad9060';
    ctx.strokeStyle = isHover ? '#ffe46a' : '#5e452a';
    ctx.lineWidth = isHover ? 3.5 : 2.5;
    ctx.beginPath(); ctx.ellipse(0, 0, 62, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,248,210,0.85)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.ellipse(0, 0, 50, 20, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#6b4523'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
    for (const [sx, sy] of [[-42, -8], [42, -8], [-34, 12], [34, 12]]) {
      ctx.fillRect(sx - 3, sy - 16, 6, 17); ctx.strokeRect(sx - 3, sy - 16, 6, 17);
    }
    const bob = Math.sin(t * 4.2 + x * 0.05) * 4;
    ctx.fillStyle = isHover ? '#ffea75' : '#ffda63'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, -28 + bob, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = INK; ctx.fillText('+', 0, -28 + bob);
    ctx.restore();
    drawBadge(ctx, x, y - 54, label, '#b4e89a', 'Zbuduj');
  }

  function drawGoldMine(ctx, x, y, lv, t) {
    drawCastShadow(ctx, x, y + 6, 68, 28);
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
    ctx.fillStyle = '#6e737d'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-60, 6); ctx.lineTo(-44, -52); ctx.lineTo(-6, -68); ctx.lineTo(42, -54); ctx.lineTo(60, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8b919c';
    ctx.beginPath(); ctx.moveTo(-46, -6); ctx.lineTo(-36, -46); ctx.lineTo(-6, -60); ctx.lineTo(14, -32); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1f1b20'; ctx.fillRect(-22, -40, 44, 42); ctx.strokeRect(-22, -40, 44, 42);
    ctx.fillStyle = '#784c27';
    ctx.fillRect(-28, -46, 56, 9); ctx.strokeRect(-28, -46, 56, 9);
    ctx.fillRect(-26, -37, 8, 39); ctx.strokeRect(-26, -37, 8, 39);
    ctx.fillRect(18, -37, 8, 39); ctx.strokeRect(18, -37, 8, 39);
    ctx.strokeStyle = '#3a4048'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-8, 2); ctx.lineTo(-48, 16); ctx.moveTo(8, 2); ctx.lineTo(-32, 18); ctx.stroke();
    ctx.fillStyle = '#5c3c24'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
    ctx.fillRect(-50, -10, 26, 14); ctx.strokeRect(-50, -10, 26, 14);
    ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(-37, -11, 8.5, Math.PI, 0); ctx.fill(); ctx.stroke();
    drawLantern(ctx, 30, 4, t);
    ctx.restore();
    drawBadge(ctx, x, y - 74, `Kopalnia · Lv.${lv}`, '#ffe059');
  }

  function drawQuarry(ctx, x, y, lv) {
    drawCastShadow(ctx, x, y + 6, 68, 28);
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
    drawMasonry(ctx, -52, -26, 56, 28, '#929ca8', 'rgba(30,36,44,0.34)', 'rgba(255,255,255,0.16)', 12, 7);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.strokeRect(-52, -26, 56, 28);
    drawMasonry(ctx, -2, -46, 56, 48, '#788390', 'rgba(30,36,44,0.38)', 'rgba(255,255,255,0.12)', 12, 7);
    ctx.strokeRect(-2, -46, 56, 48);
    ctx.strokeStyle = '#6e4626'; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(-30, -26); ctx.lineTo(-30, -72); ctx.lineTo(20, -78); ctx.stroke();
    ctx.strokeStyle = '#3b2b1e'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(14, -78); ctx.lineTo(14, -56); ctx.stroke();
    ctx.fillStyle = '#7ad4ff'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-22, -26); ctx.lineTo(-12, -44); ctx.lineTo(-2, -26); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    drawBadge(ctx, x, y - 84, `Kamieniołom · Lv.${lv}`, '#9ad5ff');
  }

  function drawWatchtower(ctx, x, y, lv, t) {
    drawCastShadow(ctx, x, y + 6, 48, 22);
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
    drawMasonry(ctx, -24, -88, 48, 88, '#b8c3ce', 'rgba(36,42,50,0.32)', 'rgba(255,255,255,0.16)', 11, 7);
    ctx.fillStyle = 'rgba(24,32,44,0.18)'; ctx.fillRect(8, -88, 16, 88);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(-24, -88, 48, 88);
    drawMasonry(ctx, -30, -104, 60, 18, '#c7d0da', 'rgba(36,42,50,0.3)', 'rgba(255,255,255,0.16)', 10, 6);
    ctx.strokeRect(-30, -104, 60, 18);
    for (const bx of [-28, -7, 14]) { ctx.fillStyle = '#cfd7e0'; ctx.fillRect(bx, -113, 14, 10); ctx.strokeRect(bx, -113, 14, 10); }
    ctx.fillStyle = '#252c36'; ctx.fillRect(-4, -72, 8, 18);
    ctx.fillStyle = '#633d20'; ctx.fillRect(-11, -26, 22, 26); ctx.strokeRect(-11, -26, 22, 26);
    const wv = Math.sin(t * 4.5) * 3;
    ctx.strokeStyle = '#3b2b1e'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, -113); ctx.lineTo(0, -136); ctx.stroke();
    ctx.fillStyle = '#c93838'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(0, -135); ctx.lineTo(22, -128 + wv); ctx.lineTo(0, -121); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    drawBadge(ctx, x, y - 140, `Wieża · Lv.${lv}`, '#ff9482');
  }

  function drawTavern(ctx, x, y, lv, t) {
    drawCastShadow(ctx, x, y + 6, 62, 26);
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
    drawMasonry(ctx, -44, -28, 88, 28, '#a6aeb5', 'rgba(34,38,44,0.32)', 'rgba(255,255,255,0.14)', 11, 6);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.strokeRect(-44, -28, 88, 28);
    ctx.fillStyle = '#ead8b6'; ctx.fillRect(-48, -54, 96, 28); ctx.strokeRect(-48, -54, 96, 28);
    ctx.strokeStyle = '#5e3a1f'; ctx.lineWidth = 4;
    ctx.strokeRect(-47, -53, 94, 26);
    ctx.beginPath(); ctx.moveTo(-47, -53); ctx.lineTo(-28, -27); ctx.moveTo(47, -53); ctx.lineTo(28, -27); ctx.stroke();
    drawShingledRoof(ctx, () => {
      ctx.beginPath(); ctx.moveTo(-56, -51); ctx.lineTo(0, -96); ctx.lineTo(56, -51); ctx.closePath();
    }, '#8c4429', 'rgba(255,195,145,0.3)', 'rgba(48,18,12,0.55)', -56, -96, 112, 45, 6);
    drawMasonry(ctx, 22, -92, 14, 28, '#8d969e', 'rgba(30,34,40,0.3)', 'rgba(255,255,255,0.14)', 8, 5);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.strokeRect(22, -92, 14, 28);
    drawMullionWindow(ctx, -32, -46, 14, 14, '#ffe582', false);
    drawMullionWindow(ctx, 18, -46, 14, 14, '#ffe582', false);
    ctx.fillStyle = '#613b20'; ctx.fillRect(-11, -24, 22, 24); ctx.strokeRect(-11, -24, 22, 24);
    drawLantern(ctx, 22, -2, t);
    ctx.restore();
    drawSmoke(ctx, x + 29, y - 96, t, 0.3);
    drawBadge(ctx, x, y - 102, `Karczma · Lv.${lv}`, '#ffcb77');
  }

  function drawPine(ctx, x, y, sc) {
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(14,28,14,0.32)';
    ctx.beginPath(); ctx.ellipse(10, 6, 22, 9, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5e3b22'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
    ctx.fillRect(-5, -14, 10, 18); ctx.strokeRect(-5, -14, 10, 18);
    for (const [x1, y1, x2, y2, tx, ty, dark, lit] of [
      [-26, -8, 26, -8, 0, -40, '#245d2c', '#337d3d'],
      [-21, -24, 21, -24, 0, -56, '#2c7036', '#3f9649'],
      [-16, -40, 16, -40, 0, -72, '#368740', '#51b058'],
    ]) {
      ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(tx, ty); ctx.lineTo(x2, y2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = lit; ctx.beginPath(); ctx.moveTo(x1 + 3, y1 - 1); ctx.lineTo(tx, ty + 2); ctx.lineTo(0, y1 - 1); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawOak(ctx, x, y, sc) {
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(14,28,14,0.3)';
    ctx.beginPath(); ctx.ellipse(10, 6, 24, 10, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#694327'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
    ctx.fillRect(-5, -26, 10, 28); ctx.strokeRect(-5, -26, 10, 28);
    for (const [px, py, r, col] of [[-14, -34, 16, '#2e6e31'], [14, -32, 15, '#265c29'], [0, -46, 19, '#3f8c3d'], [-8, -48, 14, '#59ab4a'], [10, -40, 13, '#337a35']]) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Dense multi-ring decorative forest stretching across the entire outer countryside!
  const FOREST = [];
  (() => {
    const r = rng(777);
    for (let ring = 0; ring < 3; ring++) {
      const cnt = 62 + ring * 26;
      const baseRx = 820 + ring * 260;
      const baseRy = 500 + ring * 185;
      for (let i = 0; i < cnt; i++) {
        const ang = (i / cnt) * Math.PI * 2 + (r() - 0.5) * 0.16;
        const radX = baseRx + (r() - 0.3) * 160;
        const radY = baseRy + (r() - 0.3) * 110;
        const x = 1000 + Math.cos(ang) * radX;
        const y = 620 + Math.sin(ang) * radY;
        FOREST.push({ x, y, sc: 0.88 + r() * 0.55, kind: (i + ring) % 3 === 0 ? 'o' : 'p' });
      }
    }
  })();

  function render(ctx, s, viewHeight, t, selectedPlot, hoverPlot) {
    updateHeroes(s, t);
    clampCam(viewHeight);

    ctx.fillStyle = '#265624';
    ctx.fillRect(0, 0, 1000, viewHeight);

    ctx.save();
    ctx.translate(500, viewHeight / 2);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    // Draw cached 3400x2380 seamless isometric countryside
    ctx.drawImage(getTerrainCanvas(), -PAD_X, -PAD_Y);

    // Collect Y-sorted objects for crisp 3D isometric overlap!
    const items = [];

    for (const p of PLOTS) {
      const lv = levelOf(s, p.key);
      drawSelectionRing(ctx, p.x, p.y, p.r * 1.02, p.r * 0.46, selectedPlot === p.key, hoverPlot === p.key, t);
      items.push({
        y: p.y,
        draw: () => {
          if (p.key === 'ratusz') drawTownHall(ctx, p.x, p.y, lv, t);
          else if (p.key === 'tech') drawTechCenter(ctx, p.x, p.y, s, t);
          else if (p.key === 'koszary') drawBarracks(ctx, p.x, p.y, s, t);
          else if (lv <= 0) drawEmptyPlot(ctx, p.x, p.y, p.label, t, hoverPlot === p.key);
          else if (p.key === 'goldmine') drawGoldMine(ctx, p.x, p.y, lv, t);
          else if (p.key === 'quarry') drawQuarry(ctx, p.x, p.y, lv);
          else if (p.key === 'watchtower') drawWatchtower(ctx, p.x, p.y, lv, t);
          else if (p.key === 'tavern') drawTavern(ctx, p.x, p.y, lv, t);
        },
      });
    }

    (s.team || []).forEach((id, j) => {
      const a = heroAgents.get(id);
      const h = SP.heroes[id];
      if (!a || !h || typeof SpTopHeroes === 'undefined') return;
      items.push({
        y: a.y,
        draw: () => {
          ctx.save();
          if (a.dir < 0) {
            ctx.translate(a.x, a.y); ctx.scale(-1, 1);
            SpTopHeroes.drawHero(ctx, 0, 0, h, t + j, 'meadow', 0.96, 0, a.moving, false, 0, false, '');
          } else {
            SpTopHeroes.drawHero(ctx, a.x, a.y, h, t + j, 'meadow', 0.96, 0, a.moving, false, 0, false, '');
          }
          ctx.restore();
        },
      });
    });

    for (const tr of FOREST) {
      items.push({
        y: tr.y,
        draw: () => (tr.kind === 'o' ? drawOak : drawPine)(ctx, tr.x, tr.y, tr.sc),
      });
    }

    items.sort((a, b) => a.y - b.y).forEach(it => it.draw());
    ctx.restore();
  }

  return { WORLD_W, WORLD_H, PLOTS, render, hitTest, panBy, zoomAt, resetCamera };
})();
