// Large 4-screen top-down isometric 3D fortified city with camera drag-pan, scroll zoom & viewport culling.
const SpVillage = (() => {
  const INK = '#1c1815';
  const WORLD_W = 3200;
  const WORLD_H = 2000;
  const PAD_X = 600;
  const PAD_Y = 480;
  const FULL_W = WORLD_W + PAD_X * 2;
  const FULL_H = WORLD_H + PAD_Y * 2;
  const CX = 1600;
  const CY = 1000;

  // Camera state (world coords at viewport center + zoom).
  const cam = {
    x: CX,
    y: CY,
    zoom: 0.92,
    minZoom: 0.42,
    maxZoom: 1.85,
  };

  // 20 spacious isometric plots: 12 urban inside the walls + 8 rural/resource outside the walls!
  const PLOTS = [
    // Citadel North (Inside walls)
    { key: 'ratusz',     label: 'Ratusz',           x: 1600, y: 665,  r: 112, always: true },
    { key: 'tech',       label: 'Ośrodek',          x: 1120, y: 625,  r: 86,  always: true },
    { key: 'koszary',    label: 'Karczma',          x: 2080, y: 625,  r: 88,  always: true },
    { key: 'stable',     label: 'Stajnia',          x: 720,  y: 595,  r: 68,  always: false },
    { key: 'chapel',     label: 'Kaplica',          x: 2480, y: 595,  r: 68,  always: false },
    // West & East Inner Wards (Inside walls)
    { key: 'smithy',     label: 'Kuźnia',           x: 1055, y: 915,  r: 68,  always: false },
    { key: 'watchtower', label: 'Wieża',            x: 640,  y: 1265, r: 64,  always: false },
    { key: 'market',     label: 'Targowisko',       x: 2145, y: 915,  r: 70,  always: false },
    { key: 'guildhall',  label: 'Sala Gildii',      x: 2480, y: 930,  r: 74,  always: false },
    { key: 'tavern',     label: 'Gospoda',          x: 2560, y: 1265, r: 70,  always: false },
    // South Inner Ward (Inside walls)
    { key: 'academy',    label: 'Akademia',         x: 1165, y: 1365, r: 70,  always: false },
    { key: 'treasury',   label: 'Skarbiec',         x: 1600, y: 1345, r: 74,  always: false },
    { key: 'alchemist',  label: 'Alchemik',         x: 2035, y: 1365, r: 70,  always: false },
    // Outer Countryside Resource Sites (Outside the fortress wall!)
    { key: 'goldmine',   label: 'Kopalnia',         x: 130,  y: 810,  r: 74,  always: false },
    { key: 'farm',       label: 'Farma',            x: 240,  y: 1410, r: 74,  always: false },
    { key: 'quarry',     label: 'Kamieniołom',      x: 3070, y: 790,  r: 74,  always: false },
    { key: 'lumber',     label: 'Tartak',           x: 2940, y: 1510, r: 72,  always: false },
    { key: 'deepmine',   label: 'Głęboka kopalnia', x: 540,  y: 175,  r: 74,  always: false },
    { key: 'sawmill2',   label: 'Leśny tartak',     x: 2660, y: 175,  r: 72,  always: false },
    { key: 'windmill',   label: 'Wiatrak',          x: 820,  y: 1815, r: 72,  always: false },
    { key: 'fishery',    label: 'Przystań rybacka', x: 2195, y: 1795, r: 72,  always: false },
  ];

  // Winding organic Bezier lanes [x0, y0, cx, cy, x1, y1] linking districts, gates & outer clearings.
  const ROAD_CURVES = [
    // North Plaza -> Ratusz stairs
    [1600, 898, 1590, 860, 1600, 825],
    // Upper Citadel Promenade (West -> Center -> East)
    [560, 1095, 505, 885, 655, 765],
    [655, 765, 880, 718, 1120, 780],
    [1120, 780, 1360, 838, 1600, 825],
    [1600, 825, 1840, 838, 2080, 780],
    [2080, 780, 2320, 718, 2545, 765],
    [2545, 765, 2695, 885, 2640, 1095],
    // West Winding Lane (Plaza -> West Postern Gate)
    [1370, 1015, 1190, 1112, 980, 1085],
    [980, 1085, 780, 1058, 560, 1095],
    [560, 1095, 405, 1065, 260, 1000],
    // East Winding Lane (Plaza -> East Postern Gate -> East Bridge)
    [1830, 1015, 2010, 1112, 2220, 1085],
    [2220, 1085, 2420, 1058, 2640, 1095],
    [2640, 1095, 2860, 1065, 3210, 1185],
    // South Split Lanes curving around the Treasury lawn island -> South Gate -> River Bridge
    [1530, 1100, 1395, 1215, 1415, 1365],
    [1415, 1365, 1425, 1485, 1600, 1555],
    [1670, 1100, 1805, 1215, 1785, 1365],
    [1785, 1365, 1775, 1485, 1600, 1555],
    [1600, 1555, 1622, 1745, 1600, 1955],
    // South Outer Winding Loop sweeping gently beneath the lower districts
    [560, 1095, 340, 1385, 655, 1475],
    [655, 1475, 920, 1545, 1165, 1525],
    [1165, 1525, 1320, 1515, 1440, 1475],
    [2640, 1095, 2860, 1385, 2545, 1475],
    [2545, 1475, 2280, 1545, 2035, 1525],
    [2035, 1525, 1880, 1515, 1760, 1475],
    // Gentle outer countryside trails approaching (never touching!) the outer resource plots
    [260, 1000, 120, 965, 35, 935],
    [260, 1000, 145, 1125, 115, 1275],
    [2920, 1095, 3035, 995, 3155, 945],
    [2920, 1095, 2975, 1235, 3095, 1370],
    [1600, 1780, 1295, 1790, 965, 1795],
    [1600, 1780, 1835, 1760, 2050, 1770],
  ];

  // 24 waypoints placed right along the winding lanes and central plaza for strolling heroes.
  const WAYPOINTS = [
    { x: 1475, y: 970 },  { x: 1600, y: 920 },  { x: 1725, y: 970 },
    { x: 1480, y: 1055 }, { x: 1600, y: 1085 }, { x: 1720, y: 1055 },
    { x: 1600, y: 825 },  { x: 1360, y: 816 },  { x: 1840, y: 816 },
    { x: 1120, y: 780 },  { x: 2080, y: 780 },  { x: 885,  y: 744 },
    { x: 2315, y: 744 },  { x: 1185, y: 1076 }, { x: 980,  y: 1085 },
    { x: 2015, y: 1076 }, { x: 2220, y: 1085 }, { x: 560,  y: 1095 },
    { x: 2640, y: 1095 }, { x: 1435, y: 1220 }, { x: 1765, y: 1220 },
    { x: 1415, y: 1365 }, { x: 1785, y: 1365 }, { x: 1600, y: 1555 },
  ];

  // Non-interactive medieval cottages, stalls & cypress clusters tucked cleanly on grass beside the lanes.
  const TOWN_PROPS = [
    { kind: 'cottage', x: 930,  y: 815,  roof: '#9e4736', wall: '#ebdcb8', sc: 0.90 },
    { kind: 'cottage', x: 2270, y: 815,  roof: '#3f6b9e', wall: '#e8dec8', sc: 0.90 },
    { kind: 'cottage', x: 1375, y: 690,  roof: '#8c532e', wall: '#e8d4b0', sc: 0.85 },
    { kind: 'cottage', x: 1825, y: 690,  roof: '#9e433a', wall: '#ece0c6', sc: 0.85 },
    { kind: 'cottage', x: 895,  y: 1140, roof: '#8f4c2f', wall: '#ebd6b0', sc: 0.86 },
    { kind: 'cottage', x: 2305, y: 1140, roof: '#3d7080', wall: '#e4dfd0', sc: 0.86 },
    { kind: 'cottage', x: 1310, y: 1440, roof: '#7c4e94', wall: '#e4dced', sc: 0.84 },
    { kind: 'cottage', x: 1890, y: 1440, roof: '#b07b30', wall: '#efe2c6', sc: 0.84 },
    { kind: 'stall',   x: 1360, y: 925,  col: '#d9483b' },
    { kind: 'stall',   x: 1840, y: 925,  col: '#2f78c4' },
    { kind: 'stall',   x: 1350, y: 1115, col: '#e09b2d' },
    { kind: 'stall',   x: 1850, y: 1115, col: '#3b9c5c' },
    { kind: 'well',    x: 1005, y: 1005 },
    { kind: 'well',    x: 2195, y: 1005 },
    { kind: 'cypress', x: 1495, y: 878,  sc: 0.92 },
    { kind: 'cypress', x: 1705, y: 878,  sc: 0.92 },
    { kind: 'cypress', x: 1515, y: 1205, sc: 0.90 },
    { kind: 'cypress', x: 1685, y: 1205, sc: 0.90 },
    { kind: 'cypress', x: 1515, y: 1455, sc: 0.92 },
    { kind: 'cypress', x: 1685, y: 1455, sc: 0.92 },
    { kind: 'lantern', x: 1450, y: 930 },
    { kind: 'lantern', x: 1750, y: 930 },
    { kind: 'lantern', x: 1450, y: 1090 },
    { kind: 'lantern', x: 1750, y: 1090 },
    { kind: 'lantern', x: 1535, y: 810 },
    { kind: 'lantern', x: 1665, y: 810 },
    { kind: 'lantern', x: 1465, y: 1170 },
    { kind: 'lantern', x: 1735, y: 1170 },
    { kind: 'lantern', x: 1545, y: 1565 },
    { kind: 'lantern', x: 1655, y: 1565 },
    { kind: 'lantern', x: 1190, y: 1052 },
    { kind: 'lantern', x: 2010, y: 1052 },
  ];

  const heroAgents = new Map();
  let lastT = 0;
  let lastViewH = 420;

  // Ambient soaring birds gliding gently across the fortress.
  const BIRDS = Array.from({ length: 8 }, (_, i) => ({
    bx: 500 + (i * 340) % 2400,
    by: 340 + (i * 210) % 1300,
    spd: 28 + (i % 4) * 9,
    phase: i * 1.15,
    sc: 0.8 + (i % 3) * 0.25,
  }));

  function clampCam(viewHeight = lastViewH) {
    lastViewH = viewHeight || lastViewH;
    cam.zoom = Math.max(cam.minZoom, Math.min(cam.maxZoom, cam.zoom));
    const halfW = 500 / cam.zoom;
    const halfH = (lastViewH / 2) / cam.zoom;
    const minX = -PAD_X + halfW + 10;
    const maxX = WORLD_W + PAD_X - halfW - 10;
    const minY = -PAD_Y + halfH + 10;
    const maxY = WORLD_H + PAD_Y - halfH - 10;
    cam.x = minX <= maxX ? Math.max(minX, Math.min(maxX, cam.x)) : CX;
    cam.y = minY <= maxY ? Math.max(minY, Math.min(maxY, cam.y)) : CY;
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
    cam.x = CX;
    cam.y = CY;
    cam.zoom = 0.92;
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
      const dx = (w.x - p.x) / (p.r * 1.05);
      const dy = (w.y - (p.y - 36)) / (p.r * 0.94);
      if (dx * dx + dy * dy <= 1.05) return p.key;
      const gdx = (w.x - p.x) / (p.r * 1.12);
      const gdy = (w.y - p.y) / (p.r * 0.56);
      if (gdx * gdx + gdy * gdy <= 1.0) return p.key;
    }
    return null;
  }

  const WORK_ICONS = {
    ratusz:'📜', tech:'⚗', koszary:'🍺', guildhall:'🛡', goldmine:'⛏', quarry:'🪨', farm:'🌾', lumber:'🪵',
    smithy:'⚒', market:'💰', watchtower:'🛡', tavern:'🍺', academy:'📚', alchemist:'🧪',
    stable:'🐎', chapel:'✨', treasury:'🪙', windmill:'🌬', deepmine:'💎', sawmill2:'🪓', fishery:'🎣',
  };
  const WALL_PTS = [
    [CX - 540, CY - 665], [CX + 540, CY - 665], [CX + 1220, CY - 320],
    [CX + 1280, CY - 90], [CX + 1280, CY + 90], [CX + 1230, CY + 340],
    [CX + 560, CY + 670], [CX + 110, CY + 690], [CX - 110, CY + 690],
    [CX - 560, CY + 670], [CX - 1230, CY + 340], [CX - 1280, CY + 90],
    [CX - 1280, CY - 90], [CX - 1220, CY - 320],
  ];
  // All 11 solid fortress wall segments (East 3-4, South 7-8, West 11-12 gates stay open!)
  const WALL_SEGS = [
    [0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7],
    [8, 9], [9, 10], [10, 11], [12, 13], [13, 0],
  ];
  const GATES = [
    { x: CX, y: CY + 690 },
    { x: CX - 1280, y: CY },
    { x: CX + 1280, y: CY },
  ];
  function isInsideWalls(x, y) {
    return Math.hypot((x - CX) / 1230, (y - CY) / 650) < 1;
  }
  function pushOutOfObstacles(a, s) {
    let hit = false;
    // 1. Solid fortress wall segments (34px clearance)
    for (const [ia, ib] of WALL_SEGS) {
      const p1 = WALL_PTS[ia], p2 = WALL_PTS[ib];
      const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
      const len2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((a.x - p1[0]) * dx + (a.y - p1[1]) * dy) / len2));
      const cx = p1[0] + dx * t, cy = p1[1] + dy * t;
      const ox = a.x - cx, oy = a.y - cy;
      const d = Math.hypot(ox, oy);
      if (d < 34) {
        const push = 34 - d + 1;
        if (d > 0.01) { a.x += (ox / d) * push; a.y += (oy / d) * push; }
        else { a.y += push; }
        hit = true;
      }
    }
    // 2. Central marble fountain
    const fx = (a.x - CX) / 102, fy = (a.y - CY) / 56;
    const fd = Math.hypot(fx, fy);
    if (fd < 1) {
      const k = 1.06 / (fd || 0.01);
      a.x = CX + (a.x - CX) * k; a.y = CY + (a.y - CY) * k;
      hit = true;
    }
    // 3. Built buildings & active construction scaffolds
    for (const p of PLOTS) {
      const built = p.always || (s.buildings?.[p.key] || 0) > 0 || !!s.buildingTimers?.[p.key];
      if (!built) continue;
      const rx = Math.max(54, p.r * 0.92), ry = Math.max(30, p.r * 0.48);
      const bx = p.x, by = p.y - 10;
      const ex = (a.x - bx) / rx, ey = (a.y - by) / ry;
      const ed = Math.hypot(ex, ey);
      if (ed < 1) {
        const ang = ed > 0.01 ? Math.atan2(ey, ex) : Math.PI * 0.5;
        a.x = bx + Math.cos(ang) * (rx + 4);
        a.y = by + Math.sin(ang) * (ry + 4);
        hit = true;
      }
    }
    return hit;
  }
  function isClearSpot(x, y, s) {
    return !pushOutOfObstacles({ x, y }, s);
  }
  function workSpotAround(plot, s) {
    const spreadX = Math.max(58, plot.r * 0.98);
    for (let k = 0; k < 10; k++) {
      const x = plot.x + (Math.random() * 2 - 1) * spreadX;
      const y = plot.y + Math.max(34, plot.r * 0.50) + Math.random() * 26;
      if (!s || isClearSpot(x, y, s)) return { x, y };
    }
    return { x: plot.x, y: plot.y + Math.max(48, plot.r * 0.62) };
  }
  function drawWorkerPill(ctx, x, y, count) {
    if (!count) return;
    const label = '👷 ' + count;
    ctx.save();
    ctx.font = '800 10.5px "Trebuchet MS","Segoe UI",system-ui,sans-serif';
    const w = Math.max(38, ctx.measureText(label).width + 12);
    ctx.beginPath(); ctx.roundRect(x - w / 2, y, w, 18, 9);
    ctx.fillStyle = 'rgba(18, 28, 44, 0.90)'; ctx.fill();
    ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#fff5cc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 9.5);
    ctx.restore();
  }
  function roamSpot(s) {
    for (let k = 0; k < 16; k++) {
      const x = 160 + Math.random() * (WORLD_W - 320);
      const y = 150 + Math.random() * (WORLD_H - 300);
      if (!s || isClearSpot(x, y, s)) return { x, y };
    }
    return { x: CX, y: CY + 160 };
  }
  function updateHeroes(s, t) {
    const dt = lastT ? Math.min(0.08, Math.max(0, t - lastT)) : 0.016;
    lastT = t;
    const heroes = s.roster || s.team || [];
    heroes.forEach((id, idx) => {
      const workKey = s.villageWorkers?.[id] || null;
      const plot = workKey ? PLOTS.find(p => p.key === workKey) : null;
      const pickSpot = () => plot ? workSpotAround(plot, s) : roamSpot(s);
      if (!heroAgents.has(id)) {
        const sp = pickSpot();
        heroAgents.set(id, {
          x: sp.x, y: sp.y, tx: sp.x, ty: sp.y, gx: null, gy: null,
          workKey, working: workKey ? 1 : 0,
          wait: 1.0 + Math.random() * 2.2,
          dir: idx % 2 === 0 ? 1 : -1,
          moving: 0, stuck: 0,
        });
      }
      const a = heroAgents.get(id);
      if (a.workKey !== workKey) {
        a.workKey = workKey;
        const sp = pickSpot();
        if (plot && Math.hypot(a.x - plot.x, a.y - plot.y) > 1200) { a.x = sp.x; a.y = sp.y; }
        a.tx = sp.x; a.ty = sp.y; a.gx = null; a.gy = null;
        a.wait = 0; a.working = 0;
      }
      if (a.wait > 0) {
        a.wait -= dt; a.moving = 0; a.working = workKey ? 1 : 0;
        if (a.wait <= 0) {
          const sp = pickSpot();
          a.tx = sp.x; a.ty = sp.y; a.working = 0; a.stuck = 0;
          if (isInsideWalls(a.x, a.y) !== isInsideWalls(sp.x, sp.y)) {
            let bestG = GATES[0], bestD = Infinity;
            for (const g of GATES) {
              const gd = Math.hypot(g.x - a.x, g.y - a.y) + Math.hypot(sp.x - g.x, sp.y - g.y);
              if (gd < bestD) { bestD = gd; bestG = g; }
            }
            a.gx = bestG.x; a.gy = bestG.y;
          } else {
            a.gx = null; a.gy = null;
          }
        }
      } else {
        const aimX = a.gx !== null ? a.gx : a.tx;
        const aimY = a.gy !== null ? a.gy : a.ty;
        const dx = aimX - a.x, dy = aimY - a.y;
        const d = Math.hypot(dx, dy);
        if (d < 10) {
          if (a.gx !== null) { a.gx = null; a.gy = null; }
          else { a.moving = 0; a.working = workKey ? 1 : 0; a.wait = 1.6 + Math.random() * 2.6; }
        } else {
          const speed = 56 + (id % 3) * 10;
          const prevX = a.x, prevY = a.y;
          a.x += (dx / d) * speed * dt;
          a.y += (dy / d) * speed * dt;
          const collided = pushOutOfObstacles(a, s);
          if (collided && Math.hypot(a.x - prevX, a.y - prevY) < speed * dt * 0.35) {
            a.stuck = (a.stuck || 0) + dt;
            if (a.stuck > 0.65) { a.gx = null; a.gy = null; a.wait = 0.2; a.stuck = 0; }
          } else {
            a.stuck = 0;
          }
          if (Math.abs(dx) > 1.5) a.dir = dx >= 0 ? 1 : -1;
          a.moving = 1; a.working = 0;
        }
      }
      pushOutOfObstacles(a, s);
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

  // ===== CACHED 4400 x 2960 ISOMETRIC TERRAIN LAYER (4-SCREEN CITY + COUNTRYSIDE) =====
  let terrainCanvas = null;
  function getTerrainCanvas() {
    if (terrainCanvas) return terrainCanvas;
    const cv = document.createElement('canvas');
    cv.width = FULL_W; cv.height = FULL_H;
    const c = cv.getContext('2d');
    c.translate(PAD_X, PAD_Y);

    // Lush sunlit meadow spanning the entire 4400x2960 map (no hard edge anywhere)
    const g = c.createRadialGradient(CX, CY, 260, CX, CY, 2600);
    g.addColorStop(0, '#78c94e');
    g.addColorStop(0.42, '#58a63d');
    g.addColorStop(0.72, '#3d7f32');
    g.addColorStop(1, '#245222');
    c.fillStyle = g;
    c.fillRect(-PAD_X, -PAD_Y, FULL_W, FULL_H);

    // Subtle isometric diamond lawn pattern
    const tileW = 128, tileH = 64;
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
        c.fillStyle = (row + col) % 2 === 0 ? 'rgba(208, 246, 128, 0.065)' : 'rgba(20, 52, 20, 0.055)';
        c.fill();
        c.strokeStyle = 'rgba(26, 60, 22, 0.065)';
        c.lineWidth = 1;
        c.stroke();
      }
    }

    // Outer rolling hills & boulders framing the fortress valley
    const hr = rng(9021);
    for (let i = 0; i < 64; i++) {
      const ang = (i / 64) * Math.PI * 2 + (hr() - 0.5) * 0.22;
      const dist = 1480 + hr() * 820;
      const hx = CX + Math.cos(ang) * dist;
      const hy = CY + Math.sin(ang) * dist * 0.64;
      const rx = 140 + hr() * 180, ry = 70 + hr() * 90;
      c.fillStyle = i % 2 === 0 ? 'rgba(130, 204, 88, 0.15)' : 'rgba(28, 66, 26, 0.2)';
      c.beginPath(); c.ellipse(hx, hy, rx, ry, (hr() - 0.5) * 0.45, 0, Math.PI * 2); c.fill();
    }
    for (let i = 0; i < 72; i++) {
      const ang = hr() * Math.PI * 2;
      const dist = 1380 + hr() * 820;
      const rx = CX + Math.cos(ang) * dist;
      const ry = CY + Math.sin(ang) * dist * 0.62;
      const rad = 16 + hr() * 24;
      c.fillStyle = 'rgba(16, 30, 16, 0.28)';
      c.beginPath(); c.ellipse(rx + 6, ry + 5, rad * 1.15, rad * 0.55, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#6f7980'; c.strokeStyle = INK; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(rx - rad, ry); c.lineTo(rx - rad * 0.3, ry - rad * 0.78); c.lineTo(rx + rad * 0.55, ry - rad * 0.5); c.lineTo(rx + rad, ry + rad * 0.2); c.lineTo(rx - rad * 0.4, ry + rad * 0.45); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#9aa5ad';
      c.beginPath(); c.moveTo(rx - rad * 0.78, ry - 1); c.lineTo(rx - rad * 0.25, ry - rad * 0.62); c.lineTo(rx + rad * 0.45, ry - rad * 0.42); c.lineTo(rx + rad * 0.12, ry + rad * 0.1); c.closePath(); c.fill();
    }

    // Outer golden plowed wheat fields west & south-west of the castle wall
    const drawWheatField = (fx, fy, fw, fh, rot) => {
      c.save(); c.translate(fx, fy); c.rotate(rot);
      c.fillStyle = '#8b6a38'; c.strokeStyle = '#4e391b'; c.lineWidth = 2.5;
      c.beginPath(); c.roundRect(-fw / 2, -fh / 2, fw, fh, 10); c.fill(); c.stroke();
      c.fillStyle = '#e0b84c';
      for (let ry = -fh / 2 + 12; ry < fh / 2 - 10; ry += 14) {
        c.fillRect(-fw / 2 + 10, ry, fw - 20, 8);
      }
      c.strokeStyle = '#6e4926'; c.lineWidth = 3;
      c.strokeRect(-fw / 2 - 4, -fh / 2 - 4, fw + 8, fh + 8);
      c.restore();
    };
    drawWheatField(80,  1340, 310, 145, -0.14);
    drawWheatField(140, 1525, 290, 130, -0.10);
    drawWheatField(460, 1790, 280, 125, 0.08);
    drawWheatField(2620, 1805, 290, 125, -0.12);

    // Wide winding sparkling river flowing south & curving east around the castle
    const traceRiver = () => {
      c.beginPath();
      c.moveTo(-640, 1980);
      c.bezierCurveTo(320, 1740, 1180, 2060, 1820, 1900);
      c.bezierCurveTo(2560, 1710, 3040, 1240, 3840, 960);
    };
    c.save(); c.lineCap = 'round';
    c.strokeStyle = '#38683e'; c.lineWidth = 152; traceRiver(); c.stroke();
    c.strokeStyle = '#d8c28c'; c.lineWidth = 128; traceRiver(); c.stroke();
    c.strokeStyle = '#2984bf'; c.lineWidth = 102; traceRiver(); c.stroke();
    c.strokeStyle = '#4fb5eb'; c.lineWidth = 60;  traceRiver(); c.stroke();
    c.strokeStyle = 'rgba(225, 250, 255, 0.36)'; c.lineWidth = 14; c.setLineDash([34, 42]);
    traceRiver(); c.stroke(); c.setLineDash([]);
    c.restore();

    // Wooden riverside pier near south-west bend
    c.save(); c.translate(2160, 1765); c.rotate(-0.28);
    c.fillStyle = '#8b5a34'; c.strokeStyle = INK; c.lineWidth = 2;
    c.fillRect(-16, -54, 32, 92); c.strokeRect(-16, -54, 32, 92);
    for (let py = -44; py < 34; py += 12) { c.beginPath(); c.moveTo(-16, py); c.lineTo(16, py); c.stroke(); }
    c.restore();

    // Raised isometric stone/turf terraces under the Citadel North buildings
    const drawTerrace = (cx, cy, rx, ry, h, topCol, sideCol) => {
      c.save();
      c.fillStyle = 'rgba(14, 30, 14, 0.34)';
      c.beginPath(); c.ellipse(cx + 10, cy + h + 10, rx + 10, ry + 7, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = sideCol; c.strokeStyle = INK; c.lineWidth = 2.6;
      c.beginPath(); c.ellipse(cx, cy + h, rx, ry, 0, 0, Math.PI); c.lineTo(cx - rx, cy); c.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true); c.closePath();
      c.fill(); c.stroke();
      c.fillStyle = topCol;
      c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.restore();
    };
    drawTerrace(1600, 705, 260, 126, 20, '#91cf5f', '#606d5e');
    drawTerrace(1120, 670, 174, 86,  14, '#7dc454', '#58675c');
    drawTerrace(2080, 670, 178, 88,  14, '#7dc454', '#58675c');

    // Light, winding organic cream-sandstone footpaths curving around every building plot!
    const traceRoads = () => {
      c.beginPath();
      for (const [x0, y0, cx, cy, x1, y1] of ROAD_CURVES) {
        c.moveTo(x0, y0);
        c.quadraticCurveTo(cx, cy, x1, y1);
      }
    };
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(68, 56, 36, 0.28)'; c.lineWidth = 30; traceRoads(); c.stroke();
    c.strokeStyle = '#d6c39a'; c.lineWidth = 22; traceRoads(); c.stroke();
    c.strokeStyle = 'rgba(246, 236, 206, 0.72)'; c.lineWidth = 10; c.setLineDash([12, 18]);
    traceRoads(); c.stroke();
    c.setLineDash([]); c.restore();

    // Stone staircase descending from Ratusz citadel terrace to upper promenade
    c.save();
    for (let i = 0; i < 6; i++) {
      const sy = 770 + i * 9.5;
      c.fillStyle = i % 2 === 0 ? '#c9c2b4' : '#b3ab9c';
      c.strokeStyle = INK; c.lineWidth = 1.6;
      c.fillRect(1552, sy, 96, 10); c.strokeRect(1552, sy, 96, 10);
    }
    c.fillStyle = '#9aa3ad';
    c.fillRect(1542, 766, 11, 64); c.strokeRect(1542, 766, 11, 64);
    c.fillRect(1647, 766, 11, 64); c.strokeRect(1647, 766, 11, 64);
    c.restore();

    // Central Plaza (1600, 1000) trimmed gently to blend softly with the winding paths
    c.save();
    c.fillStyle = 'rgba(130, 122, 108, 0.85)'; c.strokeStyle = 'rgba(82, 75, 65, 0.7)'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(CX, CY + 4, 248, 112, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#cfc7b8';
    c.beginPath(); c.ellipse(CX, CY, 238, 104, 0, 0, Math.PI * 2); c.fill();
    for (let ring = 0; ring < 4; ring++) {
      const rx = 54 + ring * 48, ry = 23 + ring * 20, cnt = 12 + ring * 8;
      for (let i = 0; i < cnt; i++) {
        const a = (i / cnt) * Math.PI * 2 + ring * 0.22;
        const px = CX + Math.cos(a) * rx, py = CY + Math.sin(a) * ry;
        c.fillStyle = (i + ring) % 3 === 0 ? '#e0dacd' : (i % 2 === 0 ? '#bab2a3' : '#cfc8ba');
        c.strokeStyle = 'rgba(72,66,56,0.3)'; c.lineWidth = 1;
        c.beginPath(); c.ellipse(px, py, 12, 5.5, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      }
    }
    // 4 manicured corner flowerbed gardens framing the plaza
    for (const [gx, gy] of [[CX - 148, CY - 46], [CX + 148, CY - 46], [CX - 148, CY + 46], [CX + 148, CY + 46]]) {
      c.fillStyle = '#387d33'; c.strokeStyle = '#1f4d1d'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(gx, gy, 30, 13, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#52ab44';
      c.beginPath(); c.ellipse(gx, gy - 2, 23, 9, 0, 0, Math.PI * 2); c.fill();
      for (let k = 0; k < 5; k++) {
        c.fillStyle = ['#ff6b7a', '#ffe45e', '#fff', '#a6d9ff'][k % 4];
        c.beginPath(); c.arc(gx - 12 + k * 6, gy - 2 + (k % 2 ? 2.5 : -2), 2.5, 0, Math.PI * 2); c.fill();
      }
    }
    c.restore();

    // 2 Stone arched bridges (main South Gate road bridge + East Trade bridge)
    const drawBridge = (bx, by, rot) => {
      c.save(); c.translate(bx, by); c.rotate(rot);
      c.fillStyle = 'rgba(12,24,18,0.32)';
      c.beginPath(); c.roundRect(-58, -58, 124, 126, 12); c.fill();
      c.fillStyle = '#bfb7aa'; c.strokeStyle = INK; c.lineWidth = 3;
      c.beginPath(); c.roundRect(-62, -62, 124, 124, 12); c.fill(); c.stroke();
      c.fillStyle = '#8b8376';
      c.fillRect(-62, -62, 14, 124); c.fillRect(48, -62, 14, 124);
      c.strokeRect(-62, -62, 14, 124); c.strokeRect(48, -62, 14, 124);
      c.restore();
    };
    drawBridge(1600, 1935, 0);
    drawBridge(3210, 1185, 1.05);

    // Wildflower & pebble clusters across the meadows
    const r = rng(404);
    for (let i = 0; i < 210; i++) {
      const fx = -280 + r() * (WORLD_W + 560), fy = -220 + r() * (WORLD_H + 440);
      if (Math.hypot(fx - CX, fy - CY) < 310) continue;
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
    const g = ctx.createRadialGradient(5, -19, 1, 5, -19, 15 * fl);
    g.addColorStop(0, 'rgba(255,232,140,0.85)'); g.addColorStop(1, 'rgba(255,190,70,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(5, -19, 15 * fl, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3ad'; ctx.strokeStyle = '#2c2f36'; ctx.lineWidth = 1.2;
    ctx.fillRect(2.5, -22, 5, 6); ctx.strokeRect(2.5, -22, 5, 6);
    ctx.restore();
  }

  function drawSmoke(ctx, x, y, t, seed, col = '242,245,250') {
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.34 + seed + i * 0.25) % 1;
      ctx.fillStyle = `rgba(${col},${(1 - p) * 0.5})`;
      ctx.beginPath(); ctx.arc(x + Math.sin(p * 6 + i) * 7 + p * 18, y - p * 44, 4 + p * 10, 0, Math.PI * 2); ctx.fill();
    }
  }

  // ===== ANIMATED CENTRAL MARBLE FOUNTAIN =====
  function drawFountain(ctx, x, y, t) {
    drawCastShadow(ctx, x, y + 6, 62, 26);
    ctx.save(); ctx.translate(x, y);
    // Outer marble basin
    ctx.fillStyle = '#a8b0b8'; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(0, 6, 56, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#cfd6de';
    ctx.beginPath(); ctx.ellipse(0, -2, 54, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Rippling turquoise water
    const wg = ctx.createRadialGradient(-8, -4, 4, 0, -2, 46);
    wg.addColorStop(0, '#8ff4ff'); wg.addColorStop(0.65, '#38a8d8'); wg.addColorStop(1, '#1d6c9e');
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.ellipse(0, -2, 45, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(220, 250, 255, 0.55)'; ctx.lineWidth = 1.5;
    for (let r = 0; r < 2; r++) {
      const rp = (t * 0.7 + r * 0.5) % 1;
      ctx.globalAlpha = 1 - rp;
      ctx.beginPath(); ctx.ellipse(0, -2, 10 + rp * 34, 4 + rp * 12, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Center tiered pedestal
    ctx.fillStyle = '#d8dee6'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.fillRect(-10, -34, 20, 32); ctx.strokeRect(-10, -34, 20, 32);
    ctx.beginPath(); ctx.ellipse(0, -34, 20, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5ee8ff';
    ctx.beginPath(); ctx.ellipse(0, -35, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
    // Animated arcing water jets
    ctx.strokeStyle = '#c8f8ff'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const dir = i < 2 ? -1 : 1;
      const spread = (i % 2 === 0 ? 28 : 16) + Math.sin(t * 6 + i) * 2;
      ctx.beginPath();
      ctx.moveTo(0, -38);
      ctx.quadraticCurveTo(dir * spread * 0.55, -62 - (i % 2) * 8, dir * spread, -4);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ===== DECORATIVE TOWN PROPS =====
  function drawTownProp(ctx, p, t) {
    if (p.kind === 'lantern') { drawLantern(ctx, p.x, p.y, t); return; }
    if (p.kind === 'cypress') {
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.sc || 1, p.sc || 1);
      ctx.fillStyle = 'rgba(14,28,14,0.28)';
      ctx.beginPath(); ctx.ellipse(6, 4, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5c3a22'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
      ctx.fillRect(-3, -10, 6, 12); ctx.strokeRect(-3, -10, 6, 12);
      ctx.fillStyle = '#256130';
      ctx.beginPath(); ctx.ellipse(0, -34, 11, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3c8f46';
      ctx.beginPath(); ctx.ellipse(-3, -38, 6, 20, -0.05, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }
    if (p.kind === 'well') {
      ctx.save(); ctx.translate(p.x, p.y);
      ctx.fillStyle = 'rgba(14,26,14,0.3)';
      ctx.beginPath(); ctx.ellipse(5, 4, 18, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9aa4ad'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, -4, 15, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3daee6';
      ctx.beginPath(); ctx.ellipse(0, -5, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6b4324'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-12, -4); ctx.lineTo(-12, -26); ctx.moveTo(12, -4); ctx.lineTo(12, -26); ctx.stroke();
      ctx.fillStyle = '#8c4429'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-18, -24); ctx.lineTo(0, -38); ctx.lineTo(18, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      return;
    }
    if (p.kind === 'stall') {
      ctx.save(); ctx.translate(p.x, p.y);
      ctx.fillStyle = 'rgba(14,26,14,0.28)';
      ctx.beginPath(); ctx.ellipse(6, 5, 24, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a5934'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
      ctx.fillRect(-20, -14, 40, 14); ctx.strokeRect(-20, -14, 40, 14);
      ctx.strokeStyle = '#5e3b20'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-18, -14); ctx.lineTo(-18, -32); ctx.moveTo(18, -14); ctx.lineTo(18, -32); ctx.stroke();
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? p.col : '#fff4db';
        ctx.fillRect(-22 + i * 11, -38, 11, 10);
      }
      ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.strokeRect(-22, -38, 44, 10);
      ctx.restore();
      return;
    }
    // Decorative medieval cottage
    const sc = p.sc || 0.9;
    drawCastShadow(ctx, p.x, p.y + 4, 42 * sc, 17 * sc);
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(sc, sc); ctx.lineJoin = 'round';
    ctx.fillStyle = p.wall; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.fillRect(-28, -38, 56, 38); ctx.strokeRect(-28, -38, 56, 38);
    ctx.strokeStyle = '#5e3a1f'; ctx.lineWidth = 3;
    ctx.strokeRect(-27, -37, 54, 36);
    drawShingledRoof(ctx, () => {
      ctx.beginPath(); ctx.moveTo(-36, -35); ctx.lineTo(0, -68); ctx.lineTo(36, -35); ctx.closePath();
    }, p.roof, 'rgba(255,230,195,0.28)', 'rgba(24,14,14,0.48)', -36, -68, 72, 33, 4);
    drawMullionWindow(ctx, -19, -28, 10, 11, '#ffe58c', false);
    drawMullionWindow(ctx, 9, -28, 10, 11, '#ffe58c', false);
    ctx.fillStyle = '#5e3a1f'; ctx.fillRect(-6, -16, 12, 16); ctx.strokeRect(-6, -16, 12, 16);
    ctx.restore();
  }

  // ===== 3D ISOMETRIC-EXTRUDED CORE & CUSTOM BUILDINGS =====
  function drawTownHall(ctx, x, y, lv, t) {
    drawCastShadow(ctx, x, y + 6, 122, 48);
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
    ctx.fillStyle = '#8b949e'; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-108, 2); ctx.lineTo(0, 34); ctx.lineTo(108, 2); ctx.lineTo(108, -16); ctx.lineTo(0, 16); ctx.lineTo(-108, -16); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b6bfc9';
    ctx.beginPath(); ctx.moveTo(-108, -16); ctx.lineTo(0, -46); ctx.lineTo(108, -16); ctx.lineTo(0, 16); ctx.closePath();
    ctx.fill(); ctx.stroke();
    for (const dir of [-1, 1]) {
      const tx = dir * 72;
      drawMasonry(ctx, tx - 21, -82, 42, 72, dir === -1 ? '#c5ced7' : '#a1adb8', 'rgba(42,48,58,0.28)', 'rgba(255,255,255,0.16)', 11, 7);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(tx - 21, -82, 42, 72);
      ctx.fillStyle = '#737c86'; ctx.fillRect(tx - 23, -87, 46, 7); ctx.strokeRect(tx - 23, -87, 46, 7);
      drawShingledRoof(ctx, () => {
        ctx.beginPath(); ctx.moveTo(tx - 29, -84); ctx.lineTo(tx, -126); ctx.lineTo(tx + 29, -84); ctx.closePath();
      }, '#a83c32', 'rgba(255,190,150,0.35)', 'rgba(72,18,16,0.55)', tx - 29, -126, 58, 42, 6);
      drawMullionWindow(ctx, tx - 6, -62, 12, 18, '#ffe58c', true);
      ctx.fillStyle = '#e5b94c'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(tx, -128, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    drawMasonry(ctx, -54, -98, 108, 90, '#cfd6de', 'rgba(42,48,58,0.26)', 'rgba(255,255,255,0.18)', 12, 7);
    ctx.fillStyle = 'rgba(22,30,44,0.18)'; ctx.fillRect(30, -98, 24, 90);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.strokeRect(-54, -98, 108, 90);
    ctx.fillStyle = '#e8dfc9'; ctx.fillRect(-54, -98, 108, 28);
    ctx.strokeStyle = '#633e22'; ctx.lineWidth = 4.2; ctx.strokeRect(-53, -97, 106, 26);
    ctx.beginPath(); ctx.moveTo(-53, -97); ctx.lineTo(-32, -71); ctx.moveTo(53, -97); ctx.lineTo(32, -71); ctx.stroke();
    drawShingledRoof(ctx, () => {
      ctx.beginPath(); ctx.moveTo(-68, -94); ctx.lineTo(0, -154); ctx.lineTo(68, -94); ctx.closePath();
    }, '#b84237', 'rgba(255,205,160,0.38)', 'rgba(72,18,16,0.55)', -68, -154, 136, 60, 7);
    ctx.strokeStyle = '#e5bd55'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-64, -95); ctx.lineTo(0, -150); ctx.lineTo(64, -95); ctx.stroke();
    ctx.fillStyle = '#f0c551'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -156, lv >= 3 ? 8.5 : 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const wave = Math.sin(t * 3.8) * 3;
    ctx.strokeStyle = '#3b2b1e'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(0, -160); ctx.lineTo(0, -186); ctx.stroke();
    ctx.fillStyle = '#256bb8'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, -185); ctx.quadraticCurveTo(18, -187 + wave, 34, -178 + wave); ctx.lineTo(24, -173 + wave * 0.5); ctx.lineTo(34, -167 + wave); ctx.lineTo(0, -167); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#633c20'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, -34, 18, Math.PI, 0); ctx.lineTo(18, -8); ctx.lineTo(-18, -8); ctx.closePath();
    ctx.fill(); ctx.stroke();
    drawMullionWindow(ctx, -35, -88, 13, 17, '#ffe58c', false);
    drawMullionWindow(ctx, 22, -88, 13, 17, '#ffe58c', false);
    drawMullionWindow(ctx, -7, -124, 14, 15, '#ffe89c', true);
    drawLantern(ctx, -34, 0, t); drawLantern(ctx, 34, 0, t);
    ctx.restore();
    drawBadge(ctx, x, y - 188, `Ratusz · Lv.${lv}`, '#ffda63');
  }

  function drawTechCenter(ctx, x, y, s, t) {
    drawCastShadow(ctx, x, y + 6, 82, 32);
    const researching = !!s.techResearch;
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
    ctx.fillStyle = '#8b9aab'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, 2, 64, 25, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    drawMasonry(ctx, -48, -66, 96, 64, '#d5dfe9', 'rgba(44,54,68,0.24)', 'rgba(255,255,255,0.22)', 11, 7);
    ctx.fillStyle = 'rgba(28,42,60,0.18)'; ctx.fillRect(20, -66, 28, 64);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(-48, -66, 96, 64);
    ctx.fillStyle = '#cfa042'; ctx.fillRect(-51, -71, 102, 7); ctx.strokeRect(-51, -71, 102, 7);
    drawMullionWindow(ctx, -33, -48, 12, 19, researching ? '#70f5ff' : '#94d9ff', true);
    drawMullionWindow(ctx, 21, -48, 12, 19, researching ? '#70f5ff' : '#94d9ff', true);
    ctx.fillStyle = '#57361f';
    ctx.beginPath(); ctx.arc(0, -22, 12, Math.PI, 0); ctx.lineTo(12, -2); ctx.lineTo(-12, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
    const dg = ctx.createRadialGradient(-16, -94, 6, 0, -70, 56);
    dg.addColorStop(0, '#5ba7f5'); dg.addColorStop(0.6, '#235eb0'); dg.addColorStop(1, '#143769');
    ctx.fillStyle = dg;
    ctx.beginPath(); ctx.arc(0, -68, 50, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#d4a94a'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, -118); ctx.quadraticCurveTo(-24, -92, -24, -68); ctx.moveTo(0, -118); ctx.quadraticCurveTo(24, -92, 24, -68); ctx.moveTo(0, -118); ctx.lineTo(0, -68); ctx.stroke();
    ctx.save(); ctx.translate(22, -90); ctx.rotate(-0.52);
    ctx.fillStyle = '#e0ae43'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.fillRect(0, -6, 28, 12); ctx.strokeRect(0, -6, 28, 12);
    ctx.fillStyle = '#9fe9ff'; ctx.fillRect(25, -5, 4, 10);
    ctx.restore();
    const bob = Math.sin(t * (researching ? 5.5 : 2.2)) * 4;
    ctx.fillStyle = researching ? '#68f6ff' : '#a8e6ff'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -138 + bob); ctx.lineTo(9, -124 + bob); ctx.lineTo(0, -110 + bob); ctx.lineTo(-9, -124 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
    drawLantern(ctx, -28, 2, t);
    ctx.restore();
    if (researching) {
      const rem = Math.max(0, s.techResearch.endsAt - Date.now());
      const prog = Math.min(1, Math.max(0, 1 - rem / (s.techResearch.totalMs || 1)));
      drawBadge(ctx, x, y - 146, 'Ośrodek', '#5ef2ff', fmtShort(rem));
      ctx.save();
      ctx.beginPath(); ctx.roundRect(x - 38, y - 142, 76, 8, 4); ctx.fillStyle = INK; ctx.fill();
      ctx.beginPath(); ctx.roundRect(x - 36, y - 140, 72 * prog, 4, 2); ctx.fillStyle = '#5ef2ff'; ctx.fill();
      ctx.restore();
    } else drawBadge(ctx, x, y - 144, 'Ośrodek', '#66d1ff');
  }

  function drawBarracks(ctx, x, y, s, t) {
    drawCastShadow(ctx, x, y + 6, 88, 34);
    const hasKeys = (s.heroKeys || 0) > 0 && SP.heroes.some((_, i) => !s.roster.includes(i));
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
    drawMasonry(ctx, -70, -14, 140, 20, '#878f96', 'rgba(34,38,44,0.34)', 'rgba(255,255,255,0.12)', 12, 6);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(-70, -14, 140, 20);
    ctx.fillStyle = '#d9c5a0'; ctx.fillRect(-60, -70, 120, 58);
    ctx.fillStyle = 'rgba(30,22,14,0.18)'; ctx.fillRect(26, -70, 34, 58);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(-60, -70, 120, 58);
    ctx.strokeStyle = '#5e3a1f'; ctx.lineWidth = 5.5;
    ctx.strokeRect(-58, -68, 116, 54);
    ctx.beginPath(); ctx.moveTo(-58, -40); ctx.lineTo(58, -40); ctx.moveTo(-58, -68); ctx.lineTo(-30, -40); ctx.moveTo(58, -68); ctx.lineTo(30, -40); ctx.stroke();
    drawShingledRoof(ctx, () => {
      ctx.beginPath(); ctx.moveTo(-72, -66); ctx.lineTo(-40, -108); ctx.lineTo(40, -108); ctx.lineTo(72, -66); ctx.closePath();
    }, '#9e3a30', 'rgba(255,190,150,0.34)', 'rgba(60,16,14,0.55)', -72, -108, 144, 42, 6);
    drawMasonry(ctx, 34, -120, 14, 26, '#8d969e', 'rgba(30,34,40,0.3)', 'rgba(255,255,255,0.14)', 8, 5);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.strokeRect(34, -120, 14, 26);
    ctx.fillStyle = '#e5bd50'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-14, -98); ctx.lineTo(14, -98); ctx.lineTo(12, -76); ctx.lineTo(0, -67); ctx.lineTo(-12, -76); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-7, -91); ctx.lineTo(7, -77); ctx.moveTo(7, -91); ctx.lineTo(-7, -77); ctx.stroke();
    ctx.fillStyle = '#472c18'; ctx.fillRect(-18, -36, 36, 26); ctx.strokeRect(-18, -36, 36, 26);
    drawMullionWindow(ctx, -46, -58, 13, 13, '#ffe58c', false);
    drawMullionWindow(ctx, 33, -58, 13, 13, '#ffe58c', false);
    ctx.strokeStyle = '#633e22'; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(66, -4); ctx.lineTo(66, -24); ctx.stroke();
    ctx.fillStyle = '#f2ede0'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(66, -26, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c93838'; ctx.beginPath(); ctx.arc(66, -26, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(66, -26, 2.8, 0, Math.PI * 2); ctx.fill();
    drawLantern(ctx, -28, -2, t);
    if (hasKeys) {
      const bob = Math.sin(t * 5.2) * 4;
      ctx.fillStyle = '#ffe259'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, -128 + bob, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = INK; ctx.fillText('🗝', 0, -127 + bob);
    }
    ctx.restore();
    drawSmoke(ctx, x + 41, y - 124, t, 0.7);
    drawBadge(ctx, x, y - (hasKeys ? 150 : 116), 'Karczma', hasKeys ? '#ffe259' : '#ff8e70', `🗝 ${s.heroKeys || 0}`);
  }

  function drawEmptyPlot(ctx, x, y, label, t, isHover) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = isHover ? '#cfb07a' : '#ad9060';
    ctx.strokeStyle = isHover ? '#ffe46a' : '#5e452a';
    ctx.lineWidth = isHover ? 3.5 : 2.5;
    ctx.beginPath(); ctx.ellipse(0, 0, 64, 29, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,248,210,0.85)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.ellipse(0, 0, 52, 21, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#6b4523'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
    for (const [sx, sy] of [[-44, -8], [44, -8], [-35, 12], [35, 12]]) {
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
    drawCastShadow(ctx, x, y + 6, 70, 29);
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
    ctx.fillStyle = '#6e737d'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-62, 6); ctx.lineTo(-46, -54); ctx.lineTo(-6, -70); ctx.lineTo(44, -56); ctx.lineTo(62, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8b919c';
    ctx.beginPath(); ctx.moveTo(-48, -6); ctx.lineTo(-38, -48); ctx.lineTo(-6, -62); ctx.lineTo(14, -34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1f1b20'; ctx.fillRect(-22, -40, 44, 42); ctx.strokeRect(-22, -40, 44, 42);
    ctx.fillStyle = '#784c27';
    ctx.fillRect(-28, -46, 56, 9); ctx.strokeRect(-28, -46, 56, 9);
    ctx.fillRect(-26, -37, 8, 39); ctx.strokeRect(-26, -37, 8, 39);
    ctx.fillRect(18, -37, 8, 39); ctx.strokeRect(18, -37, 8, 39);
    ctx.strokeStyle = '#3a4048'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-8, 2); ctx.lineTo(-48, 16); ctx.moveTo(8, 2); ctx.lineTo(-32, 18); ctx.stroke();
    ctx.fillStyle = '#5c3c24'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
    ctx.fillRect(-52, -10, 26, 14); ctx.strokeRect(-52, -10, 26, 14);
    ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(-39, -11, 8.5, Math.PI, 0); ctx.fill(); ctx.stroke();
    drawLantern(ctx, 30, 4, t);
    ctx.restore();
    drawBadge(ctx, x, y - 76, `Kopalnia · Lv.${lv}`, '#ffe059');
  }

  function drawQuarry(ctx, x, y, lv) {
    drawCastShadow(ctx, x, y + 6, 70, 29);
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
    drawMasonry(ctx, -54, -26, 58, 28, '#929ca8', 'rgba(30,36,44,0.34)', 'rgba(255,255,255,0.16)', 12, 7);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.strokeRect(-54, -26, 58, 28);
    drawMasonry(ctx, -2, -48, 58, 50, '#788390', 'rgba(30,36,44,0.38)', 'rgba(255,255,255,0.12)', 12, 7);
    ctx.strokeRect(-2, -48, 58, 50);
    ctx.strokeStyle = '#6e4626'; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(-30, -26); ctx.lineTo(-30, -76); ctx.lineTo(22, -82); ctx.stroke();
    ctx.strokeStyle = '#3b2b1e'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(15, -82); ctx.lineTo(15, -58); ctx.stroke();
    ctx.fillStyle = '#7ad4ff'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-22, -26); ctx.lineTo(-12, -46); ctx.lineTo(-2, -26); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    drawBadge(ctx, x, y - 88, `Kamieniołom · Lv.${lv}`, '#9ad5ff');
  }

  function drawWatchtower(ctx, x, y, lv, t) {
    drawCastShadow(ctx, x, y + 6, 48, 22);
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
    drawMasonry(ctx, -24, -96, 48, 96, '#b8c3ce', 'rgba(36,42,50,0.32)', 'rgba(255,255,255,0.16)', 11, 7);
    ctx.fillStyle = 'rgba(24,32,44,0.18)'; ctx.fillRect(8, -96, 16, 96);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(-24, -96, 48, 96);
    drawMasonry(ctx, -31, -114, 62, 20, '#c7d0da', 'rgba(36,42,50,0.3)', 'rgba(255,255,255,0.16)', 10, 6);
    ctx.strokeRect(-31, -114, 62, 20);
    for (const bx of [-29, -7, 15]) { ctx.fillStyle = '#cfd7e0'; ctx.fillRect(bx, -123, 14, 10); ctx.strokeRect(bx, -123, 14, 10); }
    ctx.fillStyle = '#252c36'; ctx.fillRect(-4, -76, 8, 18);
    ctx.fillStyle = '#633d20'; ctx.fillRect(-11, -26, 22, 26); ctx.strokeRect(-11, -26, 22, 26);
    const wv = Math.sin(t * 4.5) * 3;
    ctx.strokeStyle = '#3b2b1e'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, -123); ctx.lineTo(0, -148); ctx.stroke();
    ctx.fillStyle = '#c93838'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(0, -147); ctx.lineTo(24, -139 + wv); ctx.lineTo(0, -131); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    drawBadge(ctx, x, y - 152, `Wieża · Lv.${lv}`, '#ff9482');
  }

  function drawTavern(ctx, x, y, lv, t) {
    drawCastShadow(ctx, x, y + 6, 66, 27);
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
    drawMasonry(ctx, -46, -28, 92, 28, '#a6aeb5', 'rgba(34,38,44,0.32)', 'rgba(255,255,255,0.14)', 11, 6);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.strokeRect(-46, -28, 92, 28);
    ctx.fillStyle = '#ead8b6'; ctx.fillRect(-50, -56, 100, 30); ctx.strokeRect(-50, -56, 100, 30);
    ctx.strokeStyle = '#5e3a1f'; ctx.lineWidth = 4;
    ctx.strokeRect(-49, -55, 98, 28);
    ctx.beginPath(); ctx.moveTo(-49, -55); ctx.lineTo(-28, -27); ctx.moveTo(49, -55); ctx.lineTo(28, -27); ctx.stroke();
    drawShingledRoof(ctx, () => {
      ctx.beginPath(); ctx.moveTo(-58, -53); ctx.lineTo(0, -100); ctx.lineTo(58, -53); ctx.closePath();
    }, '#8c4429', 'rgba(255,195,145,0.3)', 'rgba(48,18,12,0.55)', -58, -100, 116, 47, 6);
    drawMasonry(ctx, 22, -94, 14, 28, '#8d969e', 'rgba(30,34,40,0.3)', 'rgba(255,255,255,0.14)', 8, 5);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.strokeRect(22, -94, 14, 28);
    drawMullionWindow(ctx, -34, -48, 14, 14, '#ffe582', false);
    drawMullionWindow(ctx, 20, -48, 14, 14, '#ffe582', false);
    ctx.fillStyle = '#613b20'; ctx.fillRect(-11, -24, 22, 24); ctx.strokeRect(-11, -24, 22, 24);
    drawLantern(ctx, 24, -2, t);
    ctx.fillStyle = '#754624'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(-34, -4, 7, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
    drawSmoke(ctx, x + 29, y - 98, t, 0.3);
    drawBadge(ctx, x, y - 106, `Karczma · Lv.${lv}`, '#ffcb77');
  }

  function drawLockedPlot(ctx, x, y, label, reqTh) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(72, 78, 86, 0.72)'; ctx.strokeStyle = '#363a42'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, 0, 54, 23, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(30, 34, 42, 0.78)'; ctx.strokeStyle = '#9aa6b5'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -18, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#d4dde8'; ctx.fillText('🔒', 0, -18);
    ctx.restore();
    drawBadge(ctx, x, y - 42, label, '#94a3b5', `Ratusz Lv.${reqTh}`);
  }

  // ===== 9 UNIQUE DETAILED ARCHITECTURAL MODELS =====
  function drawScaffolding(ctx, x, y, label, leftSec, progress, t) {
    drawCastShadow(ctx, x, y + 6, 66, 26);
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
    // Packed dirt construction base & stone foundation blocks
    ctx.fillStyle = '#9c7848'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 4, 58, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#a8a298';
    ctx.fillRect(-38, -14, 76, 18); ctx.strokeRect(-38, -14, 76, 18);
    ctx.fillStyle = '#c4beb2';
    ctx.fillRect(-30, -28, 30, 14); ctx.strokeRect(-30, -28, 30, 14);
    ctx.fillRect(4, -24, 24, 10); ctx.strokeRect(4, -24, 24, 10);

    // Timber vertical scaffolding poles + cross-braces + elevated planks
    ctx.strokeStyle = '#6e4320'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    for (const px of [-42, -14, 14, 42]) {
      ctx.beginPath(); ctx.moveTo(px, 8); ctx.lineTo(px, -64); ctx.stroke();
    }
    // Cross X braces
    ctx.strokeStyle = '#8f592c'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-42, 4); ctx.lineTo(-14, -56); ctx.moveTo(-14, 4); ctx.lineTo(-42, -56);
    ctx.moveTo(14, 4); ctx.lineTo(42, -56); ctx.moveTo(42, 4); ctx.lineTo(14, -56);
    ctx.stroke();
    // Wooden horizontal scaffold decks
    ctx.fillStyle = '#c98e4c'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.fillRect(-48, -32, 96, 7); ctx.strokeRect(-48, -32, 96, 7);
    ctx.fillRect(-46, -60, 92, 7); ctx.strokeRect(-46, -60, 92, 7);

    // Animated wooden crane arm & hammering spark
    const swing = Math.sin(t * 3.2) * 5;
    ctx.strokeStyle = '#5c3618'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(36, -60); ctx.lineTo(36, -86); ctx.lineTo(6, -80); ctx.stroke();
    ctx.strokeStyle = '#e8d8b0'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(12, -81); ctx.lineTo(12 + swing * 0.4, -44); ctx.stroke();
    // Spark burst
    const sp = Math.abs(Math.sin(t * 7));
    if (sp > 0.5) {
      ctx.fillStyle = '#ffe259';
      ctx.beginPath(); ctx.arc(-6, -34, 4 * sp, 0, Math.PI * 2); ctx.fill();
    }

    // Progress bar above scaffolding
    ctx.fillStyle = 'rgba(14, 20, 32, 0.88)'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-40, -96, 80, 10, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd84d';
    ctx.beginPath(); ctx.roundRect(-38, -94, Math.max(4, 76 * Math.max(0, Math.min(1, progress))), 6, 3); ctx.fill();

    ctx.restore();
    const m = Math.floor(leftSec / 60), sc = Math.max(0, Math.ceil(leftSec % 60));
    const tStr = m + ':' + (sc < 10 ? '0' : '') + sc;
    drawBadge(ctx, x, y - 114, label, '#ffd84d', '🔨 ' + tStr);
  }

  function drawCustomBuilding(ctx, x, y, key, label, lv, t) {
    drawCastShadow(ctx, x, y + 6, 62, 25);
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
    let badgeY = -98, accent = '#ffe16b';

    if (key === 'guildhall') {
      accent = '#6ecbff'; badgeY = -124;
      // Grand stone guild hall with royal blue-and-gold roof & heraldic crest!
      ctx.fillStyle = '#e8dec8'; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      ctx.fillRect(-46, -46, 92, 50); ctx.strokeRect(-46, -46, 92, 50);
      // Side stone pillars
      ctx.fillStyle = '#cfc4ad';
      ctx.fillRect(-52, -52, 12, 56); ctx.strokeRect(-52, -52, 12, 56);
      ctx.fillRect(40, -52, 12, 56); ctx.strokeRect(40, -52, 12, 56);
      // Royal blue shingled pitched roof
      drawShingledRoof(ctx, () => {
        ctx.beginPath(); ctx.moveTo(-56, -46); ctx.lineTo(0, -92); ctx.lineTo(56, -46); ctx.closePath();
      }, '#2c68bd', 'rgba(160,220,255,0.35)', 'rgba(14,32,70,0.52)', -56, -92, 112, 46, 5);
      // Golden roof spire & crest
      ctx.fillStyle = '#ffd84d'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-10, -84); ctx.lineTo(0, -104); ctx.lineTo(10, -84); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Arched oak guild doors
      ctx.fillStyle = '#5c361a';
      ctx.beginPath(); ctx.roundRect(-14, -22, 28, 26, [12, 12, 0, 0]); ctx.fill(); ctx.stroke();
      // Heraldic golden shield emblem above door
      ctx.fillStyle = '#ffd84d';
      ctx.beginPath(); ctx.moveTo(-9, -42); ctx.lineTo(9, -42); ctx.lineTo(9, -32); ctx.lineTo(0, -25); ctx.lineTo(-9, -32); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Fluttering guild banners on left & right
      const wv = Math.sin(t * 5) * 2.5;
      for (const bx of [-34, 34]) {
        ctx.fillStyle = '#e0483a';
        ctx.beginPath(); ctx.moveTo(bx - 6, -44); ctx.lineTo(bx + 6, -44); ctx.lineTo(bx + 6 + wv * 0.4, -20); ctx.lineTo(bx, -26); ctx.lineTo(bx - 6 + wv * 0.4, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else if (key === 'farm') {
      accent = '#ffe16b'; badgeY = -126;
      // Golden wheat patch
      ctx.fillStyle = '#8b6832'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
      ctx.fillRect(-58, -14, 42, 26); ctx.strokeRect(-58, -14, 42, 26);
      ctx.fillStyle = '#f2ca52';
      for (let i = 0; i < 3; i++) ctx.fillRect(-55, -10 + i * 8, 36, 4.5);
      // Rustic wooden windmill tower
      ctx.fillStyle = '#e8d5b2'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(10, -76); ctx.lineTo(38, -76); ctx.lineTo(54, 4); ctx.closePath();
      ctx.fill(); ctx.stroke();
      drawShingledRoof(ctx, () => {
        ctx.beginPath(); ctx.moveTo(4, -74); ctx.lineTo(24, -106); ctx.lineTo(44, -74); ctx.closePath();
      }, '#b85c2d', 'rgba(255,215,170,0.35)', 'rgba(60,24,10,0.5)', 4, -106, 40, 32, 4);
      ctx.fillStyle = '#5e3a1f'; ctx.fillRect(14, -22, 20, 24); ctx.strokeRect(14, -22, 20, 24);
      // Spinning windmill sails!
      ctx.save(); ctx.translate(24, -68); ctx.rotate(t * 0.9);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.strokeStyle = '#4a2e16'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -40); ctx.stroke();
        ctx.fillStyle = '#f5ecd2'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
        ctx.fillRect(2, -38, 12, 26); ctx.strokeRect(2, -38, 12, 26);
      }
      ctx.fillStyle = '#3b2412'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (key === 'lumber') {
      accent = '#e0ae78'; badgeY = -92;
      // Stacked log pile
      for (let r = 0; r < 2; r++) {
        for (let i = 0; i < 3 - r; i++) {
          const lx = -48 + i * 11 + r * 5, ly = -4 - r * 9;
          ctx.fillStyle = '#784c29'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
          ctx.fillRect(lx, ly - 6, 18, 9); ctx.strokeRect(lx, ly - 6, 18, 9);
          ctx.fillStyle = '#c49664'; ctx.beginPath(); ctx.arc(lx, ly - 1.5, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      }
      // Open-sided sawmill cabin
      ctx.fillStyle = '#cfa97a'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
      ctx.fillRect(-10, -48, 66, 48); ctx.strokeRect(-10, -48, 66, 48);
      drawShingledRoof(ctx, () => {
        ctx.beginPath(); ctx.moveTo(-20, -45); ctx.lineTo(23, -82); ctx.lineTo(66, -45); ctx.closePath();
      }, '#7c4c29', 'rgba(240,200,150,0.3)', 'rgba(42,20,10,0.5)', -20, -82, 86, 37, 5);
      // Animated spinning saw blade!
      ctx.save(); ctx.translate(22, -16); ctx.rotate(t * 5.2);
      ctx.fillStyle = '#d4dde6'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const rr = i % 2 === 0 ? 14 : 9.5;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (key === 'smithy') {
      accent = '#ff9252'; badgeY = -102;
      drawMasonry(ctx, -44, -52, 88, 52, '#9ca4ad', 'rgba(30,34,40,0.32)', 'rgba(255,255,255,0.14)', 11, 7);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(-44, -52, 88, 52);
      drawShingledRoof(ctx, () => {
        ctx.beginPath(); ctx.moveTo(-54, -49); ctx.lineTo(0, -86); ctx.lineTo(54, -49); ctx.closePath();
      }, '#4c5361', 'rgba(195,210,225,0.28)', 'rgba(16,20,28,0.55)', -54, -86, 108, 37, 5);
      drawMasonry(ctx, 20, -96, 16, 30, '#6e7682', 'rgba(22,26,32,0.3)', 'rgba(255,255,255,0.12)', 8, 5);
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(20, -96, 16, 30);
      // Glowing open forge hearth!
      const fl = 0.8 + Math.sin(t * 9) * 0.2;
      ctx.fillStyle = '#241818'; ctx.beginPath(); ctx.arc(-10, -18, 16, Math.PI, 0); ctx.lineTo(6, 0); ctx.lineTo(-26, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = `rgba(255,140,42,${fl})`;
      ctx.beginPath(); ctx.arc(-10, -6, 10 * fl, Math.PI, 0); ctx.fill();
      // Anvil outside
      ctx.fillStyle = '#49505c'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(36, 0); ctx.lineTo(32, -8); ctx.lineTo(40, -12); ctx.lineTo(14, -12); ctx.lineTo(20, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      drawSmoke(ctx, x + 28, y - 100, t, 0.2, '120,124,132');
      drawBadge(ctx, x, y + badgeY, `${label} · Lv.${lv}`, accent);
      return;
    } else if (key === 'market') {
      accent = '#ffd859'; badgeY = -88;
      // Stone base terrace + striped awnings
      ctx.fillStyle = '#c4baa8'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      ctx.fillRect(-52, -10, 104, 14); ctx.strokeRect(-52, -10, 104, 14);
      ctx.fillStyle = '#f2e4c4'; ctx.fillRect(-44, -46, 88, 36); ctx.strokeRect(-44, -46, 88, 36);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#d94538' : '#fff4db';
        ctx.fillRect(-52 + i * 13, -58, 13, 18);
      }
      ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.strokeRect(-52, -58, 104, 18);
      drawShingledRoof(ctx, () => {
        ctx.beginPath(); ctx.moveTo(-48, -56); ctx.lineTo(0, -82); ctx.lineTo(48, -56); ctx.closePath();
      }, '#c78c2e', 'rgba(255,235,175,0.34)', 'rgba(65,36,8,0.5)', -48, -82, 96, 26, 4);
      // Crates & barrels
      ctx.fillStyle = '#9c6838'; ctx.fillRect(-42, -22, 18, 14); ctx.strokeRect(-42, -22, 18, 14);
      ctx.fillStyle = '#ffd24c'; ctx.beginPath(); ctx.arc(28, -14, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5ec468'; ctx.beginPath(); ctx.arc(38, -14, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (key === 'academy') {
      accent = '#75e8ff'; badgeY = -126;
      drawMasonry(ctx, -46, -54, 92, 54, '#dde4f0', 'rgba(40,52,70,0.22)', 'rgba(255,255,255,0.24)', 11, 7);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(-46, -54, 92, 54);
      for (const tx of [-38, 38]) {
        drawMasonry(ctx, tx - 14, -84, 28, 84, '#cfd8e8', 'rgba(40,52,70,0.24)', 'rgba(255,255,255,0.2)', 9, 6);
        ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.strokeRect(tx - 14, -84, 28, 84);
        drawShingledRoof(ctx, () => {
          ctx.beginPath(); ctx.moveTo(tx - 19, -82); ctx.lineTo(tx, -118); ctx.lineTo(tx + 19, -82); ctx.closePath();
        }, '#2f56a8', 'rgba(180,210,255,0.34)', 'rgba(14,26,64,0.55)', tx - 19, -118, 38, 36, 5);
      }
      drawShingledRoof(ctx, () => {
        ctx.beginPath(); ctx.moveTo(-34, -52); ctx.lineTo(0, -82); ctx.lineTo(34, -52); ctx.closePath();
      }, '#3562bd', 'rgba(180,210,255,0.34)', 'rgba(14,26,64,0.55)', -34, -82, 68, 30, 4);
      // Golden rose window
      ctx.fillStyle = '#ffe580'; ctx.strokeStyle = '#d49d2a'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, -34, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5e3a1f'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.fillRect(-10, -18, 20, 18); ctx.strokeRect(-10, -18, 20, 18);
    } else if (key === 'alchemist') {
      accent = '#df85ff'; badgeY = -126;
      // Crooked purple wizard tower
      drawMasonry(ctx, -28, -76, 56, 76, '#d0c4de', 'rgba(42,32,58,0.28)', 'rgba(255,255,255,0.18)', 10, 7);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(-28, -76, 56, 76);
      drawShingledRoof(ctx, () => {
        ctx.beginPath(); ctx.moveTo(-38, -74); ctx.lineTo(10, -122); ctx.lineTo(38, -74); ctx.closePath();
      }, '#723aa1', 'rgba(230,190,255,0.34)', 'rgba(34,12,56,0.58)', -38, -122, 76, 48, 6);
      drawMullionWindow(ctx, -7, -56, 14, 18, '#75ff9e', true);
      // Bubbling emerald cauldron outside
      ctx.fillStyle = '#2d3038'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(36, -12, 13, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#54ff88';
      ctx.beginPath(); ctx.ellipse(36, -12, 11, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 3; i++) {
        const bp = (t * 0.9 + i * 0.33) % 1;
        ctx.fillStyle = `rgba(120,255,160,${1 - bp})`;
        ctx.beginPath(); ctx.arc(32 + i * 4, -15 - bp * 26, 3.2 - bp * 1.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      drawSmoke(ctx, x + 36, y - 22, t, 0.5, '160,255,190');
      drawBadge(ctx, x, y + badgeY, `${label} · Lv.${lv}`, accent);
      return;
    } else if (key === 'stable') {
      accent = '#ffc278'; badgeY = -92;
      // Timber paddock fence
      ctx.strokeStyle = '#6e4523'; ctx.lineWidth = 3.2;
      ctx.strokeRect(-58, -16, 44, 22);
      ctx.beginPath(); ctx.moveTo(-58, -5); ctx.lineTo(-14, -5); ctx.stroke();
      // Hay bale
      ctx.fillStyle = '#ebd059'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(-38, -2, 10, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Wide arched timber barn
      ctx.fillStyle = '#d4b588'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
      ctx.fillRect(-16, -50, 72, 50); ctx.strokeRect(-16, -50, 72, 50);
      drawShingledRoof(ctx, () => {
        ctx.beginPath(); ctx.moveTo(-24, -47); ctx.lineTo(20, -84); ctx.lineTo(64, -47); ctx.closePath();
      }, '#944a2a', 'rgba(255,205,155,0.3)', 'rgba(46,18,10,0.52)', -24, -84, 88, 37, 5);
      ctx.fillStyle = '#472c18';
      ctx.beginPath(); ctx.arc(20, -22, 16, Math.PI, 0); ctx.lineTo(36, 0); ctx.lineTo(4, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (key === 'chapel') {
      accent = '#fff08c'; badgeY = -140;
      // White marble sanctuary + tall bell tower steeple
      drawMasonry(ctx, -44, -50, 88, 50, '#eef2f5', 'rgba(70,80,96,0.2)', 'rgba(255,255,255,0.3)', 11, 7);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(-44, -50, 88, 50);
      drawShingledRoof(ctx, () => {
        ctx.beginPath(); ctx.moveTo(-50, -48); ctx.lineTo(0, -76); ctx.lineTo(50, -48); ctx.closePath();
      }, '#327b8a', 'rgba(180,240,250,0.34)', 'rgba(16,44,54,0.52)', -50, -76, 100, 28, 4);
      drawMasonry(ctx, -15, -104, 30, 56, '#f4f7f9', 'rgba(70,80,96,0.2)', 'rgba(255,255,255,0.3)', 9, 6);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.strokeRect(-15, -104, 30, 56);
      drawShingledRoof(ctx, () => {
        ctx.beginPath(); ctx.moveTo(-19, -102); ctx.lineTo(0, -130); ctx.lineTo(19, -102); ctx.closePath();
      }, '#286470', 'rgba(180,240,250,0.34)', 'rgba(16,44,54,0.52)', -19, -130, 38, 28, 4);
      ctx.strokeStyle = '#ffd94f'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(0, -142); ctx.lineTo(0, -126); ctx.moveTo(-6, -136); ctx.lineTo(6, -136); ctx.stroke();
      drawMullionWindow(ctx, -6, -34, 12, 22, '#99f0ff', true);
    } else if (key === 'treasury') {
      accent = '#ffe459'; badgeY = -104;
      // Reinforced marble & golden domed bank vault
      drawMasonry(ctx, -48, -56, 96, 56, '#dce1e8', 'rgba(42,48,58,0.28)', 'rgba(255,255,255,0.24)', 12, 7);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.strokeRect(-48, -56, 96, 56);
      const dg = ctx.createRadialGradient(-12, -74, 4, 0, -56, 48);
      dg.addColorStop(0, '#fff29e'); dg.addColorStop(0.55, '#f0ba30'); dg.addColorStop(1, '#a67414');
      ctx.fillStyle = dg;
      ctx.beginPath(); ctx.arc(0, -54, 44, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Heavy vault door & gold bullion stacks
      ctx.fillStyle = '#48515e'; ctx.strokeStyle = '#e5ba45'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -24, 16, Math.PI, 0); ctx.lineTo(16, 0); ctx.lineTo(-16, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd84d'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
      for (const bx of [-36, 22]) {
        ctx.fillRect(bx, -10, 14, 7); ctx.strokeRect(bx, -10, 14, 7);
        ctx.fillRect(bx + 3, -17, 14, 7); ctx.strokeRect(bx + 3, -17, 14, 7);
      }
    } else if (key === 'windmill') {
      accent = '#ffe378'; badgeY = -142;
      // Stone-base medieval grain windmill + huge spinning sails + grain sacks
      drawMasonry(ctx, -28, -26, 56, 28, '#9ea7b0', 'rgba(34,40,48,0.3)', 'rgba(255,255,255,0.16)', 10, 6);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(-28, -26, 56, 28);
      ctx.fillStyle = '#efe0be';
      ctx.beginPath(); ctx.moveTo(-26, -24); ctx.lineTo(-14, -90); ctx.lineTo(14, -90); ctx.lineTo(26, -24); ctx.closePath();
      ctx.fill(); ctx.stroke();
      drawShingledRoof(ctx, () => {
        ctx.beginPath(); ctx.moveTo(-22, -88); ctx.lineTo(0, -122); ctx.lineTo(22, -88); ctx.closePath();
      }, '#a84f2a', 'rgba(255,215,170,0.36)', 'rgba(54,20,10,0.52)', -22, -122, 44, 34, 5);
      ctx.fillStyle = '#5c3a1f'; ctx.fillRect(-9, -22, 18, 22); ctx.strokeRect(-9, -22, 18, 22);
      // Grain sacks outside
      ctx.fillStyle = '#d9c08a'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(-34, -4, 9, 10, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(-24, -2, 8, 9, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Large spinning 4-blade timber sails
      ctx.save(); ctx.translate(0, -78); ctx.rotate(t * 0.78);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.strokeStyle = '#4a2e16'; ctx.lineWidth = 3.6;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -52); ctx.stroke();
        ctx.fillStyle = '#f8f0d8'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
        ctx.fillRect(3, -50, 14, 35); ctx.strokeRect(3, -50, 14, 35);
      }
      ctx.fillStyle = '#3b2412'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (key === 'deepmine') {
      accent = '#70f5ff'; badgeY = -124;
      // Rocky ridge mound + reinforced deep shaft + timber headframe pulley tower + ore cart
      ctx.fillStyle = '#606875'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-64, 8); ctx.lineTo(-42, -32); ctx.lineTo(0, -40); ctx.lineTo(44, -28); ctx.lineTo(64, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#181a22'; ctx.fillRect(-18, -22, 36, 26); ctx.strokeRect(-18, -22, 36, 26);
      // Tall timber headframe tower
      ctx.strokeStyle = '#6e4522'; ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-22, 2); ctx.lineTo(-8, -94); ctx.lineTo(8, -94); ctx.lineTo(22, 2);
      ctx.moveTo(-16, -42); ctx.lineTo(16, -42);
      ctx.moveTo(-12, -70); ctx.lineTo(12, -70);
      ctx.stroke();
      // Spinning pulley wheel at top
      ctx.save(); ctx.translate(0, -94); ctx.rotate(t * 2.2);
      ctx.fillStyle = '#48505c'; ctx.strokeStyle = '#cfd8e2'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.moveTo(0, -13); ctx.lineTo(0, 13); ctx.stroke();
      ctx.restore();
      // Ore cart filled with glowing blue crystals & gold
      ctx.fillStyle = '#5c4028'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
      ctx.fillRect(-52, -12, 26, 14); ctx.strokeRect(-52, -12, 26, 14);
      ctx.fillStyle = '#6ef2ff';
      ctx.beginPath(); ctx.moveTo(-48, -12); ctx.lineTo(-42, -24); ctx.lineTo(-36, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd84d';
      ctx.beginPath(); ctx.arc(-33, -13, 6, Math.PI, 0); ctx.fill(); ctx.stroke();
    } else if (key === 'sawmill2') {
      accent = '#98f590'; badgeY = -104;
      // Twin stacked pine log piles + forestry lodge + animated frame saw & waterwheel
      for (let r = 0; r < 2; r++) {
        for (let i = 0; i < 3 - r; i++) {
          const lx = -56 + i * 11 + r * 5, ly = -4 - r * 9;
          ctx.fillStyle = '#694020'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
          ctx.fillRect(lx, ly - 6, 20, 9); ctx.strokeRect(lx, ly - 6, 20, 9);
          ctx.fillStyle = '#cfa06e'; ctx.beginPath(); ctx.arc(lx, ly - 1.5, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      }
      ctx.fillStyle = '#bfa074'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
      ctx.fillRect(-16, -54, 72, 54); ctx.strokeRect(-16, -54, 72, 54);
      drawShingledRoof(ctx, () => {
        ctx.beginPath(); ctx.moveTo(-26, -51); ctx.lineTo(20, -90); ctx.lineTo(66, -51); ctx.closePath();
      }, '#356e3a', 'rgba(180,245,175,0.32)', 'rgba(16,42,18,0.55)', -26, -90, 92, 39, 5);
      // Spinning side waterwheel
      ctx.save(); ctx.translate(58, -16); ctx.rotate(t * 1.4);
      ctx.strokeStyle = '#633c1e'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 18); ctx.stroke(); }
      ctx.restore();
      // Animated horizontal saw blade
      const sx = Math.sin(t * 7) * 6;
      ctx.fillStyle = '#d4dde6'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.fillRect(2 + sx, -22, 30, 5); ctx.strokeRect(2 + sx, -22, 30, 5);
    } else if (key === 'fishery') {
      accent = '#7ad4ff'; badgeY = -100;
      // Stilt wooden riverside boathouse + nets + bobbing rowboat
      ctx.fillStyle = '#633e20'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      for (const px of [-36, -12, 12, 36]) { ctx.fillRect(px - 3, -18, 6, 26); ctx.strokeRect(px - 3, -18, 6, 26); }
      ctx.fillStyle = '#8d623b';
      ctx.fillRect(-48, -20, 96, 8); ctx.strokeRect(-48, -20, 96, 8);
      ctx.fillStyle = '#d9c5a2';
      ctx.fillRect(-36, -54, 58, 34); ctx.strokeRect(-36, -54, 58, 34);
      drawShingledRoof(ctx, () => {
        ctx.beginPath(); ctx.moveTo(-44, -52); ctx.lineTo(-7, -86); ctx.lineTo(30, -52); ctx.closePath();
      }, '#2c6896', 'rgba(180,225,255,0.34)', 'rgba(14,36,58,0.55)', -44, -86, 74, 34, 5);
      // Hanging fishing net
      ctx.strokeStyle = 'rgba(240,235,215,0.85)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(22, -48); ctx.quadraticCurveTo(38, -32, 42, -16); ctx.moveTo(30, -48); ctx.quadraticCurveTo(36, -34, 30, -16); ctx.stroke();
      // Gently bobbing moored wooden boat
      const bob = Math.sin(t * 2.8) * 2.5;
      ctx.save(); ctx.translate(36, 10 + bob);
      ctx.fillStyle = '#8b4e29'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(22, 0); ctx.lineTo(15, 10); ctx.lineTo(-15, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d9b589'; ctx.fillRect(-8, -2, 16, 4);
      ctx.restore();
    }

    ctx.restore();
    drawBadge(ctx, x, y + badgeY, `${label} · Lv.${lv}`, accent);
  }

  // ===== GRAND 4-SCREEN FORTIFIED CASTLE WALL, 12 BASTIONS & 3 GATEHOUSES =====
  function drawFortressWall(ctx, t) {
    const rx = 1280, ry = 690;
    const pts = [
      [CX - 540, CY - ry + 25],   // 0 NW corner
      [CX + 540, CY - ry + 25],   // 1 NE corner
      [CX + rx - 60, CY - 320],   // 2 ENE
      [CX + rx, CY - 90],         // 3 E gate north
      [CX + rx, CY + 90],         // 4 E gate south
      [CX + rx - 50, CY + 340],   // 5 ESE
      [CX + 560, CY + ry - 20],   // 6 SE
      [CX + 110, CY + ry],        // 7 S gate east
      [CX - 110, CY + ry],        // 8 S gate west
      [CX - 560, CY + ry - 20],   // 9 SW
      [CX - rx + 50, CY + 340],   // 10 WSW
      [CX - rx, CY + 90],         // 11 W gate south
      [CX - rx, CY - 90],         // 12 W gate north
      [CX - rx + 60, CY - 320],   // 13 WNW
    ];
    const drawSeg = (a, b) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      const wallH = 44;
      ctx.save();
      ctx.fillStyle = 'rgba(12, 24, 12, 0.34)';
      ctx.beginPath();
      ctx.moveTo(a[0] + 8, a[1] + 10); ctx.lineTo(b[0] + 8, b[1] + 10);
      ctx.lineTo(b[0] + 8, b[1] + 26); ctx.lineTo(a[0] + 8, a[1] + 26); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#9aa4ad'; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      ctx.lineTo(b[0], b[1] - wallH); ctx.lineTo(a[0], a[1] - wallH); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c9d1da';
      ctx.beginPath();
      ctx.moveTo(a[0], a[1] - wallH); ctx.lineTo(b[0], b[1] - wallH);
      ctx.lineTo(b[0], b[1] - wallH - 10); ctx.lineTo(a[0], a[1] - wallH - 10); ctx.closePath();
      ctx.fill(); ctx.stroke();
      const steps = Math.max(2, Math.floor(len / 48));
      ctx.fillStyle = '#d6dde6';
      for (let i = 0; i <= steps; i++) {
        const k = i / steps;
        const mx = a[0] + dx * k, my = a[1] + dy * k - wallH - 13;
        ctx.fillRect(mx - 6, my - 4, 12, 11); ctx.strokeRect(mx - 6, my - 4, 12, 11);
      }
      ctx.restore();
    };
    const drawBastion = (bx, by, bannerCol = '#256bb8') => {
      ctx.save(); ctx.translate(bx, by);
      ctx.fillStyle = 'rgba(12, 24, 12, 0.36)';
      ctx.beginPath(); ctx.ellipse(6, 7, 34, 16, 0, 0, Math.PI * 2); ctx.fill();
      drawMasonry(ctx, -28, -74, 56, 76, '#b4bec7', 'rgba(34,40,48,0.34)', 'rgba(255,255,255,0.16)', 11, 7);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.strokeRect(-28, -74, 56, 76);
      drawShingledRoof(ctx, () => {
        ctx.beginPath(); ctx.moveTo(-34, -72); ctx.lineTo(0, -110); ctx.lineTo(34, -72); ctx.closePath();
      }, '#a83c32', 'rgba(255,195,155,0.34)', 'rgba(55,18,16,0.52)', -34, -110, 68, 38, 5);
      const wv = Math.sin(t * 3.8 + bx * 0.01) * 2.5;
      ctx.strokeStyle = '#3b2b1e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -110); ctx.lineTo(0, -130); ctx.stroke();
      ctx.fillStyle = bannerCol; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, -129); ctx.lineTo(18, -123 + wv); ctx.lineTo(0, -117); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    };
    const drawBrazier = (bx, by) => {
      const fl = 0.8 + Math.sin(t * 8.5 + bx) * 0.2;
      ctx.fillStyle = '#3a3e46'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
      ctx.fillRect(bx - 6, by - 14, 12, 14); ctx.strokeRect(bx - 6, by - 14, 12, 14);
      ctx.fillStyle = `rgba(255,168,52,${fl})`;
      ctx.beginPath(); ctx.arc(bx, by - 19, 8 * fl, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff59c';
      ctx.beginPath(); ctx.arc(bx, by - 18, 4 * fl, 0, Math.PI * 2); ctx.fill();
    };
    const drawGatehouse = () => {
      ctx.save(); ctx.translate(CX, CY + ry + 2);
      for (const dir of [-1, 1]) {
        const gx = dir * 82;
        drawMasonry(ctx, gx - 28, -82, 56, 84, '#bcc6cf', 'rgba(34,40,48,0.34)', 'rgba(255,255,255,0.18)', 11, 7);
        ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.strokeRect(gx - 28, -82, 56, 84);
        drawShingledRoof(ctx, () => {
          ctx.beginPath(); ctx.moveTo(gx - 34, -80); ctx.lineTo(gx, -122); ctx.lineTo(gx + 34, -80); ctx.closePath();
        }, '#2d68b8', 'rgba(180,220,255,0.35)', 'rgba(16,32,62,0.55)', gx - 34, -122, 68, 42, 6);
      }
      ctx.fillStyle = '#aeb8c2'; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      ctx.fillRect(-54, -64, 108, 24); ctx.strokeRect(-54, -64, 108, 24);
      ctx.fillStyle = '#2d2320';
      ctx.beginPath(); ctx.arc(0, -18, 32, Math.PI, 0); ctx.lineTo(32, 2); ctx.lineTo(-32, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Iron portcullis bars
      ctx.strokeStyle = '#5c6670'; ctx.lineWidth = 2.5;
      for (let ix = -22; ix <= 22; ix += 11) {
        ctx.beginPath(); ctx.moveTo(ix, -46); ctx.lineTo(ix, -16); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(-28, -32); ctx.lineTo(28, -32); ctx.stroke();
      drawBrazier(-52, 4); drawBrazier(52, 4);
      ctx.restore();
    };

    return {
      back: () => {
        drawSeg(pts[13], pts[0]); drawSeg(pts[0], pts[1]); drawSeg(pts[1], pts[2]);
        drawBastion(pts[0][0], pts[0][1]); drawBastion(pts[1][0], pts[1][1]);
        drawBastion(pts[13][0], pts[13][1], '#c93838'); drawBastion(pts[2][0], pts[2][1], '#c93838');
        // Side postern arches (west/east gate gap markers)
        drawBastion(pts[12][0], pts[12][1]); drawBastion(pts[3][0], pts[3][1]);
      },
      front: () => {
        drawSeg(pts[10], pts[11]); drawSeg(pts[4], pts[5]);
        drawSeg(pts[9], pts[10]);  drawSeg(pts[5], pts[6]);
        drawSeg(pts[8], pts[9]);   drawSeg(pts[6], pts[7]);
        drawBastion(pts[11][0], pts[11][1]); drawBastion(pts[4][0], pts[4][1]);
        drawBastion(pts[10][0], pts[10][1], '#c93838'); drawBastion(pts[5][0], pts[5][1], '#c93838');
        drawBastion(pts[9][0], pts[9][1]); drawBastion(pts[6][0], pts[6][1]);
        drawGatehouse();
      }
    };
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

  // Dense 4-ring outer forest surrounding the expanded 4-screen castle city!
  const FOREST = [];
  (() => {
    const r = rng(777);
    for (let ring = 0; ring < 4; ring++) {
      const cnt = 72 + ring * 24;
      const baseRx = 1360 + ring * 245;
      const baseRy = 760 + ring * 165;
      for (let i = 0; i < cnt; i++) {
        const ang = (i / cnt) * Math.PI * 2 + (r() - 0.5) * 0.15;
        const radX = baseRx + (r() - 0.35) * 150;
        const radY = baseRy + (r() - 0.35) * 105;
        const x = CX + Math.cos(ang) * radX;
        const y = CY + Math.sin(ang) * radY;
        // Keep main south/west/east road approaches and every outer plot clearing free of trees!
        if (Math.abs(x - CX) < 95 && y > CY + 620) continue;
        if (Math.abs(y - CY) < 80 && Math.abs(x - CX) > 1180) continue;
        if (PLOTS.some(p => Math.hypot(x - p.x, y - p.y) < 128)) continue;
        FOREST.push({ x, y, sc: 0.88 + r() * 0.58, kind: (i + ring) % 3 === 0 ? 'o' : 'p' });
      }
    }
  })();

  function render(ctx, s, viewHeight, t, selectedPlot, hoverPlot) {
    updateHeroes(s, t);
    clampCam(viewHeight);

    const halfW = 500 / cam.zoom;
    const halfH = (viewHeight / 2) / cam.zoom;
    const minVx = cam.x - halfW - 180;
    const maxVx = cam.x + halfW + 180;
    const minVy = cam.y - halfH - 220;
    const maxVy = cam.y + halfH + 200;

    ctx.fillStyle = '#245222';
    ctx.fillRect(0, 0, 1000, viewHeight);

    ctx.save();
    ctx.translate(500, viewHeight / 2);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    // Draw cached 4400x2960 isometric terrain
    ctx.drawImage(getTerrainCanvas(), -PAD_X, -PAD_Y);

    // Collect Y-sorted visible items for crisp 3-band 3D depth sorting around north/south walls!
    const wall = drawFortressWall(ctx, t);
    const items = [];

    // Animated central marble fountain
    if (CX >= minVx && CX <= maxVx && CY >= minVy && CY <= maxVy) {
      items.push({ y: CY, draw: () => drawFountain(ctx, CX, CY, t) });
    }

    // 16 Interactive plots
    for (const p of PLOTS) {
      if (p.x < minVx || p.x > maxVx || p.y < minVy || p.y > maxVy) continue;
      const lv = levelOf(s, p.key);
      const def = typeof SpCore !== 'undefined' ? SpCore.buildingDefs.find(b => b.key === p.key) : null;
      const reqTh = def?.reqTh || 1;
      const locked = !p.always && (s.townHall || 1) < reqTh;
      const bTimer = s.buildingTimers?.[p.key];
      drawSelectionRing(ctx, p.x, p.y, p.r * 1.02, p.r * 0.46, selectedPlot === p.key, hoverPlot === p.key, t);
      items.push({
        y: p.y,
        draw: () => {
          if (p.key === 'ratusz') drawTownHall(ctx, p.x, p.y, lv, t);
          else if (p.key === 'tech') drawTechCenter(ctx, p.x, p.y, s, t);
          else if (p.key === 'koszary') drawBarracks(ctx, p.x, p.y, s, t);
          else if (bTimer && bTimer.endsAt > Date.now()) {
            const leftSec = Math.max(0, (bTimer.endsAt - Date.now()) / 1000);
            const prog = 1 - leftSec / Math.max(1, bTimer.totalSec || 15);
            drawScaffolding(ctx, p.x, p.y, p.label, leftSec, prog, t);
          }
          else if (locked && lv <= 0) drawLockedPlot(ctx, p.x, p.y, p.label, reqTh);
          else if (lv <= 0) drawEmptyPlot(ctx, p.x, p.y, p.label, t, hoverPlot === p.key);
          else if (p.key === 'goldmine') drawGoldMine(ctx, p.x, p.y, lv, t);
          else if (p.key === 'quarry') drawQuarry(ctx, p.x, p.y, lv);
          else if (p.key === 'watchtower') drawWatchtower(ctx, p.x, p.y, lv, t);
          else if (p.key === 'tavern') drawTavern(ctx, p.x, p.y, lv, t);
          else drawCustomBuilding(ctx, p.x, p.y, p.key, p.label, lv, t);
          const wCnt = typeof SpCore !== 'undefined' && SpCore.workersAt ? SpCore.workersAt(s, p.key).length : 0;
          if (wCnt > 0 && (p.always || lv > 0) && !(bTimer && bTimer.endsAt > Date.now())) drawWorkerPill(ctx, p.x, p.y + 12, wCnt);
        },
      });
    }

    // Decorative cottages, market stalls, wells, cypresses & lanterns (culled!)
    for (const pr of TOWN_PROPS) {
      if (pr.x < minVx || pr.x > maxVx || pr.y < minVy || pr.y > maxVy) continue;
      items.push({ y: pr.y, draw: () => drawTownProp(ctx, pr, t) });
    }

    // Assigned heroes walk around their buildings; unassigned new heroes stroll freely around the village!
    (s.roster || s.team || []).forEach((id, j) => {
      const a = heroAgents.get(id);
      const h = SP.heroes[id];
      if (!a || !h || typeof SpTopHeroes === 'undefined') return;
      if (a.x < minVx || a.x > maxVx || a.y < minVy || a.y > maxVy) return;
      items.push({
        y: a.y,
        draw: () => {
          ctx.save();
          if (a.dir < 0) {
            ctx.translate(a.x, a.y); ctx.scale(-1, 1);
            SpTopHeroes.drawHero(ctx, 0, 0, h, t + j, 'meadow', 0.96, a.working ? Math.abs(Math.sin(t * 4.5 + j)) * 0.25 : 0, a.moving, false, 0, false, '');
          } else {
            SpTopHeroes.drawHero(ctx, a.x, a.y, h, t + j, 'meadow', 0.96, a.working ? Math.abs(Math.sin(t * 4.5 + j)) * 0.25 : 0, a.moving, false, 0, false, '');
          }
          ctx.restore();
          if (a.working) {
            const ico = WORK_ICONS[a.workKey] || '⚒';
            const bob = Math.sin(t * 5.2 + j) * 2.5;
            ctx.save();
            ctx.fillStyle = 'rgba(20, 28, 44, 0.82)'; ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.arc(a.x, a.y - 68 + bob, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(ico, a.x, a.y - 67.5 + bob);
            ctx.restore();
          }
        },
      });
    });

    // Multi-ring outer forest (culled!)
    for (const tr of FOREST) {
      if (tr.x < minVx || tr.x > maxVx || tr.y < minVy || tr.y > maxVy) continue;
      items.push({
        y: tr.y,
        draw: () => (tr.kind === 'o' ? drawOak : drawPine)(ctx, tr.x, tr.y, tr.sc),
      });
    }

    const wallBackY = CY - 690 + 25;
    const wallFrontY = CY + 690 + 18;
    items.sort((a, b) => a.y - b.y);
    for (const it of items) { if (it.y < wallBackY) it.draw(); }
    wall.back();
    for (const it of items) { if (it.y >= wallBackY && it.y <= wallFrontY) it.draw(); }
    wall.front();
    for (const it of items) { if (it.y > wallFrontY) it.draw(); }

    // Ambient soaring birds gliding gently over the city
    ctx.strokeStyle = 'rgba(28, 28, 34, 0.72)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const b of BIRDS) {
      const bx = ((b.bx + t * b.spd) % (WORLD_W + 400)) - 200;
      const by = b.by + Math.sin(t * 0.7 + b.phase) * 32;
      if (bx < minVx || bx > maxVx || by < minVy || by > maxVy) continue;
      const flap = Math.sin(t * 7.2 + b.phase) * 5.5 * b.sc;
      ctx.beginPath();
      ctx.moveTo(bx - 9 * b.sc, by + flap);
      ctx.quadraticCurveTo(bx - 3 * b.sc, by - 4 * b.sc, bx, by);
      ctx.quadraticCurveTo(bx + 3 * b.sc, by - 4 * b.sc, bx + 9 * b.sc, by + flap);
      ctx.stroke();
    }

    ctx.restore();
  }

  function plotScreenPos(key, viewHeight) {
    const p = PLOTS.find(x => x.key === key);
    if (!p) return null;
    const cx = 500, cy = viewHeight / 2;
    return {
      lx: (p.x - cam.x) * cam.zoom + cx,
      ly: (p.y - 78 - cam.y) * cam.zoom + cy,
    };
  }

  return { WORLD_W, WORLD_H, PLOTS, render, hitTest, plotScreenPos, panBy, zoomAt, resetCamera };
})();
