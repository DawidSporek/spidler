// Top Heroes-inspired 2D cartoon battle, portrait, enemy, and explosive VFX renderer for SPidler.
const SpTopHeroes = (() => {
  const INK = '#16181f';
  const bgCache = new Map();

  // Distinct cartoon palettes for all 7 playable heroes.
  const HERO_STYLES = {
    Kael:  { hair:'#f08535', outfit:'#a66838', cape:'#de4f3f', trim:'#ffd15c', iris:'#3c7896', weapon:'sword', band:'#e64a3e' },
    Lyra:  { hair:'#f26847', outfit:'#cf4638', cape:'#ff983b', trim:'#ffe27a', iris:'#c95e2f', weapon:'staff', hat:'mage', orb:'#ff9a36' },
    Elynn: { hair:'#f2d45a', outfit:'#4c8f43', cape:'#387336', trim:'#ffd96e', iris:'#3d9652', weapon:'bow', elf:true },
    Neris: { hair:'#dcf2ff', outfit:'#3982d9', cape:'#2a5fa8', trim:'#9cebff', iris:'#2c87db', weapon:'staff', hat:'mage', beard:true, orb:'#6eeaff' },
    Vor:   { hair:'#4a3b52', outfit:'#9c3c36', cape:'#692329', trim:'#f2b355', iris:'#c94747', weapon:'axe', wild:true },
    Iris:  { hair:'#b17cf7', outfit:'#6e49c4', cape:'#4d3194', trim:'#ffe869', iris:'#7642d6', weapon:'staff', hat:'mage', orb:'#ffed59' },
    Sera:  { hair:'#f5e29e', outfit:'#62ad49', cape:'#3f8539', trim:'#b8ff85', iris:'#4f9c42', weapon:'bow', elf:true, leaf:true }
  };

  function getHeroStyle(h) {
    return HERO_STYLES[h?.name] || HERO_STYLES.Kael;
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

  function drawBackground(c, theme, offset, viewHeight) {
    const img = getBg(theme);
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
        if (theme === 'ice') { g.addColorStop(0, '#9bd0f2'); g.addColorStop(0.32, '#d8efff'); g.addColorStop(1, '#e8f6ff'); }
        else if (theme === 'fire') { g.addColorStop(0, '#d99e63'); g.addColorStop(0.35, '#e8c477'); g.addColorStop(1, '#d8b464'); }
        else if (theme === 'void') { g.addColorStop(0, '#3a6668'); g.addColorStop(0.35, '#3b9b7d'); g.addColorStop(1, '#2f826c'); }
        else { g.addColorStop(0, '#4f9c46'); g.addColorStop(0.3, '#6cc44a'); g.addColorStop(1, '#58b13d'); }
        c.fillStyle = g;
        c.fillRect(x, 0, tileW + 1, viewHeight);
      }
    }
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
    const fierce = st.weapon === 'sword' || st.weapon === 'axe';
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

  // Unified crisp Top Heroes chibi hero facing RIGHT! (Zoomed-out 60-enemy army scale + unique casting anims!)
  function drawHero(c, x, y, h, t, theme, scale, pose, walk, hurt, pickup, casting = false, castFx = '') {
    const s = scale * 0.72;
    const st = getHeroStyle(h);
    const castPhase = casting ? Math.max(0, 1 - pose / 0.42) : 0; // 1 -> 0 during windup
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
      // Dramatic cast hop / lean back / weapon raise!
      c.translate(h.role === 'Mag' ? -4 : 6, -Math.sin(castPhase * Math.PI) * 10);
      c.rotate(h.role === 'Mag' ? -0.10 : 0.08);
    } else if (pose > 0) {
      c.translate(Math.sin(pose * Math.PI) * 12, -Math.sin(pose * Math.PI) * 5);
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

    // Back arm (for archers, reaches across to grip & draw the bowstring during attack!)
    if (st.weapon !== 'bow') {
      c.beginPath(); c.arc(-15, -31, 6, 0, Math.PI * 2); outlinePath(c, '#ffd6b0', 2.8);
    }

    // Head
    c.save();
    c.translate(2, -55);
    drawHeroHead(c, h, st, hurt);
    c.restore();

    // Front hand + weapon (raises high & charges brightly when casting!)
    c.save();
    c.translate(15, -28);
    if (st.weapon === 'bow') {
      // Keep bow upright & steady while aiming, tiny recoil kick on release!
      c.rotate(pose >= 0.52 ? -0.14 * Math.sin(((pose - 0.52) / 0.48) * Math.PI) : 0.0);
    } else if (casting && pose < 0.42) {
      c.rotate(h.role === 'Mag' ? -0.95 : -1.05);
    } else {
      c.rotate(pose > 0 ? Math.sin(pose * Math.PI) * 1.15 - 0.25 : 0.12);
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
    } else if (st.weapon === 'bow') {
      const drawing = pose > 0 && pose < 0.52;
      const released = pose >= 0.52;
      const pull = drawing ? Math.min(1, pose / 0.45) * 14 : released ? Math.max(0, Math.sin(((pose - 0.52) / 0.48) * Math.PI * 2) * 3) : 2;
      const bend = drawing ? (pull / 14) * 5 : 0;
      // Bow limb flexes inward as the string pulls taut!
      c.beginPath(); c.moveTo(-1 - bend, -29); c.quadraticCurveTo(21, -2, -1 - bend, 25);
      c.strokeStyle = INK; c.lineWidth = 8.5; c.stroke();
      c.strokeStyle = '#c47b3d'; c.lineWidth = 4.2; c.stroke();
      // Animated taut V-shaped bowstring!
      const nockX = -4 - pull;
      c.strokeStyle = '#fff5d6'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-1 - bend, -27); c.lineTo(nockX, -2); c.lineTo(-1 - bend, 23); c.stroke();
      // Show arrow ONLY while nocked & drawing; hide right after release so it visibly flies off the bow!
      if (!released) {
        const tipX = 24 - pull * 0.7;
        c.strokeStyle = INK; c.lineWidth = 4;
        c.beginPath(); c.moveTo(nockX, -2); c.lineTo(tipX, -2); c.stroke();
        c.strokeStyle = pull > 6 ? '#fff485' : '#ffd85e'; c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(nockX, -2); c.lineTo(tipX, -2); c.stroke();
        // Crisp arrowhead
        c.fillStyle = pull > 6 ? '#ffffff' : '#e6eef7';
        c.strokeStyle = INK; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(tipX + 6, -2); c.lineTo(tipX - 1, -5.5); c.lineTo(tipX - 1, 1.5); c.closePath(); c.fill(); c.stroke();
      }
      // Second (drawing) forearm & hand physically grabbing & pulling the bowstring!
      const handX = released ? -18 : nockX;
      const handY = released ? -6 : -2;
      c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-26, -6); c.lineTo(handX, handY); c.stroke();
      c.strokeStyle = st.outfit; c.lineWidth = 4.2;
      c.beginPath(); c.moveTo(-26, -6); c.lineTo(handX, handY); c.stroke();
      c.beginPath(); c.arc(handX, handY, 5.2, 0, Math.PI * 2); outlinePath(c, '#ffd6b0', 2.4);
    } else {
      c.strokeStyle = INK; c.lineWidth = 7.5;
      c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -32); c.stroke();
      c.strokeStyle = '#9c6334'; c.lineWidth = 3.6;
      c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -32); c.stroke();
      c.beginPath(); c.arc(0, -38, 8.8, 0, Math.PI * 2); outlinePath(c, st.orb || '#ffe663', 2.8);
      c.beginPath(); c.arc(-2.5, -40.5, 3, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill();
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

  // Dark cartoon chibi enemy facing LEFT! (Zoomed-out 60-enemy army scale + attack/bow/cast anims!)
  function drawEnemy(c, x, y, boss, t, theme, scale, form, walk, kind, flinch, atkPose = 0) {
    const key = boss ? 'boss' : (ENEMY_STYLES[form] ? form : 'beast');
    const st = ENEMY_STYLES[key];
    const s = scale * (boss ? 0.96 : 0.68);
    const isBow = st.weapon === 'bow' || st.weapon === 'recurveBow';
    const isStaff = st.weapon === 'staff';
    const lunge = atkPose > 0 && !isBow && !isStaff ? (atkPose < 0.4 ? -atkPose * 14 : Math.sin(((atkPose - 0.4) / 0.6) * Math.PI) * 14) : 0;
    const castHop = atkPose > 0 && isStaff ? Math.sin(atkPose * Math.PI) * 6 : 0;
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

    // Glowing menacing villain eyes (crisp halo without expensive per-frame shadowBlur!).
    for (const [ex, ew] of [[0, 4.4], [11, 3.9]]) {
      c.fillStyle = st.eye;
      c.beginPath();
      c.moveTo(ex - ew, -0.5);
      c.lineTo(ex + ew, 2.2);
      c.lineTo(ex + ew * 0.6, 5.2);
      c.lineTo(ex - ew * 0.8, 4.2);
      c.closePath();
      c.fill();
      c.strokeStyle = INK; c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(ex - ew - 1, -3); c.lineTo(ex + ew + 1, 1.5); c.stroke();
    }

    // Grumpy sneer / fangs
    if (!st.hood && !st.mask) {
      c.strokeStyle = '#361c24'; c.lineWidth = 2.1;
      c.beginPath(); c.moveTo(3, 10.5); c.lineTo(10.5, 9); c.stroke();
      c.fillStyle = '#ffffff';
      c.beginPath(); c.moveTo(4.5, 10.2); c.lineTo(6, 13.5); c.lineTo(7.5, 10); c.closePath(); c.fill();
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
    c.save(); c.globalAlpha = Math.max(0, 1 - t * 0.9);
    c.translate(x, y);
    // Double comic sweeping crescent arcs
    for (let j = 0; j < 2; j++) {
      c.strokeStyle = INK; c.lineWidth = 14 * (1 - t) + 3;
      c.beginPath(); c.arc(0, -14, 34 + t * 48 + j * 14, -1.6 + t * 2.1, 0.9 + t * 2.1); c.stroke();
      c.strokeStyle = j === 0 ? color : '#fffef0'; c.lineWidth = 8 * (1 - t) + 2;
      c.beginPath(); c.arc(0, -14, 34 + t * 48 + j * 14, -1.6 + t * 2.1, 0.9 + t * 2.1); c.stroke();
    }
    if (t > 0.15) drawExplosion(c, 22, -16, (t - 0.15) / 0.85, color, '#fffef0', 30);
    c.restore();
  }

  function drawSkillFx(c, e, p, source, points) {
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

  function drawSummon(c, x, y, id, t) {
    const col = SP.summons[id].color;
    c.save();
    c.translate(x, y + Math.sin(t * 3 + id) * 5);
    c.lineJoin = 'round'; c.lineCap = 'round';
    for (const side of [-1, 1]) {
      c.save(); c.scale(side, 1);
      c.beginPath(); c.moveTo(4, -2); c.quadraticCurveTo(22, -16, 18, 2); c.quadraticCurveTo(12, 8, 4, 3); c.closePath();
      outlinePath(c, '#fffdf0', 2.4); c.restore();
    }
    c.beginPath(); c.arc(0, 0, 11, 0, Math.PI * 2); outlinePath(c, col, 2.8);
    c.beginPath(); c.arc(-3.5, -3.5, 3, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fill();
    c.fillStyle = INK;
    c.beginPath(); c.arc(-3.5, -0.5, 1.8, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(3.5, -0.5, 1.8, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  function drawDrop(c, d, t, theme) {
    const y = d.y - 2;
    shadow(c, d.x, y, 16, 5, theme);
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
    drawHero,
    drawPortrait,
    drawEnemy,
    drawMeat,
    drawDrop,
    drawExplosion,
    drawLightning,
    drawSkillFx,
    drawDamageText,
    drawHeroBars,
    drawEnemyBar,
    drawSummon,
    drawEnemySummon,
    regionPoints,
    drawRegionMap
  };
})();
