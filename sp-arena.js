// Live 2D Top-Heroes-style PvP Arena simulation & Colosseum renderer!
const SpArena = (() => {
  const INK = '#16181f';

  const BOT_NAMES = [
    'MrocznyRycerz', 'ZłotyŁuk', 'AetherMag', 'CzarnyKruk',
    'BurzaStali', 'SrebrnaStrzała', 'RunicznyWilk', 'PłomieńDolin',
    'ValeriaPL', 'KrólewskiStrażnik', 'WędrowiecNocy', 'SmoczyCień',
  ];

  function rankOf(rating) {
    if (rating >= 1600) return { name: 'Mistrz', color: '#ff96ff' };
    if (rating >= 1350) return { name: 'Platyna', color: '#70f5ff' };
    if (rating >= 1150) return { name: 'Złoto', color: '#ffd859' };
    if (rating >= 950)  return { name: 'Srebro', color: '#cfe0f2' };
    return { name: 'Brąz', color: '#e6a66a' };
  }

  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  function generateOpponents(s, seedBoost = 0) {
    const myRating = s.arenaRating || 1000;
    const myPower = typeof SpCore !== 'undefined' ? SpCore.power(s) : 600;
    const myAvgLv = Math.max(1, Math.round((s.team || [0]).reduce((a, id) => a + (s.levels?.[id] || 1), 0) / Math.max(1, (s.team || []).length)));
    const r = rng(Math.floor(myRating) * 31 + seedBoost * 197 + 13);
    const pool = [...BOT_NAMES];
    const opps = [];

    for (let i = 0; i < 6; i++) {
      const idx = Math.floor(r() * pool.length);
      const name = pool.splice(idx, 1)[0] || ('Wojownik#' + (i + 1));
      const ratingDelta = Math.round((i - 2.5) * 42 + (r() - 0.5) * 36);
      const rating = Math.max(400, myRating + ratingDelta);
      const count = Math.max(3, Math.min(6, (s.team?.length || 4) + (i > 3 ? 0 : (r() > 0.5 ? 0 : -1))));
      const heroIds = [];
      const avail = SP.heroes.map((_, id) => id);
      while (heroIds.length < count && avail.length) {
        const pick = Math.floor(r() * avail.length);
        heroIds.push(avail.splice(pick, 1)[0]);
      }
      const mult = Math.max(0.72, Math.min(1.28, rating / Math.max(500, myRating)));
      const levels = heroIds.map(() => Math.max(1, Math.round(myAvgLv * mult + (r() - 0.5) * 1.5)));
      const power = Math.round(myPower * (0.82 + mult * 0.18 + (r() - 0.5) * 0.16));
      opps.push({ id: 'bot-' + seedBoost + '-' + i, name, rating, power, team: heroIds, levels });
    }
    return opps.sort((a, b) => Math.abs(a.rating - myRating) - Math.abs(b.rating - myRating));
  }

  function buildUnit(heroId, level, side, idx, total, myBonusMult = 1) {
    const h = SP.heroes[heroId] || SP.heroes[0];
    const isMelee = h.role === 'Wojownik';
    const isArcher = h.role === 'Łucznik';
    const laneY = 235 + (idx / Math.max(1, total - 1)) * 145;
    const colOff = (idx % 2) * (isMelee ? 16 : 36);
    const x = side === 'left'
      ? (isMelee ? 305 - colOff : isArcher ? 185 - colOff : 130 - colOff)
      : (isMelee ? 695 + colOff : isArcher ? 815 + colOff : 870 + colOff);
    const maxHp = Math.round((isMelee ? 310 : isArcher ? 205 : 190) * (1 + level * 0.16) * myBonusMult);
    const dmg = Math.round((isMelee ? 28 : isArcher ? 34 : 38) * (1 + level * 0.14) * myBonusMult);
    const range = isMelee ? 68 : isArcher ? 380 : 325;
    const cd = isMelee ? 0.95 : isArcher ? 0.85 : 1.15;

    return {
      key: side + '-' + heroId + '-' + idx,
      side, heroId, h, level,
      x, y: laneY, baseX: x, baseY: laneY,
      hp: maxHp, maxHp, dmg, range, cd,
      timer: 0.25 + idx * 0.12,
      pose: 0, moving: 0, flinch: 0,
      alive: true,
    };
  }

  function startMatch(s, opp) {
    const team = (s.team && s.team.length ? s.team : [0]).slice(0, 6);
    const techAtk = 1 + (s.tech?.atk || 0) * 0.08;
    const techHp = 1 + (s.tech?.hp || 0) * 0.10 + (s.buildings?.watchtower || 0) * 0.06;
    const left = team.map((id, i) => {
      const u = buildUnit(id, s.levels?.[id] || 1, 'left', i, team.length, techHp);
      u.dmg = Math.round(u.dmg * techAtk);
      return u;
    });
    const right = opp.team.map((id, i) => buildUnit(id, opp.levels[i] || 1, 'right', i, opp.team.length, 1));
    return {
      opp,
      units: [...left, ...right],
      projectiles: [],
      texts: [],
      t: 0,
      done: false,
      winner: null,
      rewardGold: 0,
      ratingDelta: 0,
    };
  }

  function tickMatch(m, dt) {
    if (!m || m.done) return null;
    m.t += dt;

    for (const u of m.units) {
      if (!u.alive) continue;
      if (u.flinch > 0) u.flinch = Math.max(0, u.flinch - dt);
      if (u.pose > 0) u.pose = Math.max(0, u.pose - dt * 2.2);
      u.timer -= dt;

      const foes = m.units.filter(f => f.alive && f.side !== u.side);
      if (!foes.length) continue;
      // Pick closest enemy (prefer melee tank if close)
      foes.sort((a, b) => {
        const da = Math.hypot(a.x - u.x, a.y - u.y) - (a.h.role === 'Wojownik' ? 25 : 0);
        const db = Math.hypot(b.x - u.x, b.y - u.y) - (b.h.role === 'Wojownik' ? 25 : 0);
        return da - db;
      });
      const target = foes[0];
      const dx = target.x - u.x, dy = target.y - u.y;
      const dist = Math.hypot(dx, dy);

      if (dist > u.range) {
        const spd = u.h.role === 'Wojownik' ? 92 : 66;
        u.x += (dx / dist) * spd * dt;
        u.y += (dy / dist) * spd * dt;
        u.moving = 1;
      } else {
        u.moving = 0;
        if (u.timer <= 0) {
          u.timer = u.cd;
          u.pose = 1;
          const isCrit = Math.random() < 0.16;
          const dmg = Math.round(u.dmg * (isCrit ? 1.55 : 1) * (0.9 + Math.random() * 0.2));
          if (u.h.role === 'Wojownik') {
            applyHit(m, target, dmg, isCrit);
          } else {
            m.projectiles.push({
              x: u.x, y: u.y - 34,
              tx: target.x, ty: target.y - 30,
              target, dmg, isCrit,
              side: u.side,
              kind: u.h.role === 'Łucznik' ? 'arrow' : 'bolt',
              color: u.side === 'left' ? '#5ef2ff' : '#ff6b8b',
              life: 0.34, dur: 0.34,
            });
          }
        }
      }
    }

    // Update projectiles
    for (let i = m.projectiles.length - 1; i >= 0; i--) {
      const p = m.projectiles[i];
      p.life -= dt;
      if (p.life <= 0) {
        if (p.target && p.target.alive) applyHit(m, p.target, p.dmg, p.isCrit);
        m.projectiles.splice(i, 1);
      }
    }

    // Update floating damage texts
    for (let i = m.texts.length - 1; i >= 0; i--) {
      const ft = m.texts[i];
      ft.y -= 34 * dt;
      ft.life -= dt;
      if (ft.life <= 0) m.texts.splice(i, 1);
    }

    const leftAlive = m.units.some(u => u.side === 'left' && u.alive);
    const rightAlive = m.units.some(u => u.side === 'right' && u.alive);
    if (!leftAlive || !rightAlive) {
      m.done = true;
      m.winner = leftAlive ? 'left' : 'right';
      return m.winner;
    }
    return null;
  }

  function applyHit(m, target, dmg, isCrit) {
    target.hp = Math.max(0, target.hp - dmg);
    target.flinch = 0.2;
    if (target.hp <= 0) target.alive = false;
    m.texts.push({
      x: target.x + (Math.random() - 0.5) * 18,
      y: target.y - 62,
      text: (isCrit ? '✦' : '') + dmg,
      color: isCrit ? '#ffe45e' : (target.side === 'left' ? '#ff7d7d' : '#ffffff'),
      life: 0.72,
    });
  }

  function drawBackground(ctx, vh, t) {
    // Rich sunlit Colosseum Arena background!
    const topWall = vh * 0.34;

    // Warm sky above arena rim
    const sky = ctx.createLinearGradient(0, 0, 0, topWall);
    sky.addColorStop(0, '#3a84cf'); sky.addColorStop(1, '#9ad6f7');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 1000, topWall);

    // Curved terraced stone Colosseum spectator stands
    ctx.fillStyle = '#8b8274'; ctx.fillRect(0, vh * 0.14, 1000, topWall - vh * 0.14);
    for (let r = 0; r < 4; r++) {
      const y = vh * (0.16 + r * 0.044);
      ctx.fillStyle = r % 2 === 0 ? '#a89e8c' : '#968b7a';
      ctx.fillRect(0, y, 1000, vh * 0.044);
      ctx.strokeStyle = 'rgba(30,24,18,0.45)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1000, y); ctx.stroke();
      // Cheering little colored spectators!
      for (let i = 0; i < 40; i++) {
        const sx = 12 + i * 25 + (r % 2) * 10;
        const bob = Math.sin(t * 5 + i * 1.7 + r) * 1.8;
        ctx.fillStyle = ['#e84c4c', '#3c8be0', '#f0c848', '#5cc464', '#c26ee8'][(i + r * 3) % 5];
        ctx.beginPath(); ctx.arc(sx, y + 6 + bob, 4, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Thick inner Arena balustrade wall
    ctx.fillStyle = '#c4baa8'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.fillRect(0, topWall - 12, 1000, 18); ctx.strokeRect(-4, topWall - 12, 1008, 18);

    // Fluttering red & blue banners separating the two sides!
    for (let i = 0; i < 8; i++) {
      const bx = 65 + i * 124;
      const isLeft = bx < 500;
      const wv = Math.sin(t * 4 + i) * 2.5;
      ctx.fillStyle = isLeft ? '#2c7ee6' : '#d63e3e';
      ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx - 12, topWall + 6); ctx.lineTo(bx + 12, topWall + 6);
      ctx.lineTo(bx + 12 + wv, topWall + 40); ctx.lineTo(bx + wv, topWall + 32); ctx.lineTo(bx - 12 + wv, topWall + 40); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // Warm sunlit sandy gladiator floor
    const sand = ctx.createLinearGradient(0, topWall, 0, vh);
    sand.addColorStop(0, '#ebd39e');
    sand.addColorStop(0.55, '#dfc080');
    sand.addColorStop(1, '#c49d5a');
    ctx.fillStyle = sand; ctx.fillRect(0, topWall + 6, 1000, vh - topWall);

    // Center duel circle & dividing line
    const cy = topWall + (vh - topWall) * 0.50;
    ctx.save();
    ctx.strokeStyle = 'rgba(130, 88, 42, 0.35)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(500, cy, 170, 58, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(500, topWall + 14); ctx.lineTo(500, vh - 10); ctx.stroke();
    ctx.restore();
  }

  function renderMatch(ctx, m, vh) {
    if (!m) return;
    drawBackground(ctx, vh, m.t);

    const sy = y => (y - 190) * ((vh - vh * 0.38) / 210) + vh * 0.42;

    // Sort living units by Y for natural overlap
    const sorted = m.units.filter(u => u.alive).sort((a, b) => a.y - b.y);
    for (const u of sorted) {
      const y = sy(u.y);
      ctx.save();
      // Team ground ring
      ctx.strokeStyle = u.side === 'left' ? 'rgba(84,240,120,0.65)' : 'rgba(255,90,90,0.72)';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(u.x, y + 2, 22, 8, 0, 0, Math.PI * 2); ctx.stroke();

      if (typeof SpTopHeroes !== 'undefined') {
        if (u.side === 'right') {
          ctx.translate(u.x, y); ctx.scale(-1, 1);
          SpTopHeroes.drawHero(ctx, 0, 0, u.h, m.t + u.heroId, 'meadow', 0.94, u.pose > 0 ? 1 - u.pose : 0, u.moving, u.flinch > 0, 0, false, '', u.h.rarity || 0);
        } else {
          SpTopHeroes.drawHero(ctx, u.x, y, u.h, m.t + u.heroId, 'meadow', 0.94, u.pose > 0 ? 1 - u.pose : 0, u.moving, u.flinch > 0, 0, false, '', u.h.rarity || 0);
        }
      }
      ctx.restore();

      // Compact HP bar
      const ratio = u.hp / u.maxHp;
      ctx.fillStyle = INK; ctx.fillRect(u.x - 21, y - 62, 42, 6);
      ctx.fillStyle = u.side === 'left' ? '#5ef27a' : '#ff5e6c';
      ctx.fillRect(u.x - 20, y - 61, 40 * ratio, 4);
    }

    // Projectiles
    for (const p of m.projectiles) {
      const k = 1 - p.life / p.dur;
      const px = p.x + (p.tx - p.x) * k;
      const py = sy(p.y + 34) - 34 + (sy(p.ty + 30) - sy(p.y + 34)) * k - Math.sin(k * Math.PI) * 28;
      if (p.kind === 'arrow') {
        ctx.save(); ctx.strokeStyle = '#fff5cc'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(px - (p.side === 'left' ? 10 : -10), py); ctx.lineTo(px + (p.side === 'left' ? 10 : -10), py); ctx.stroke();
        ctx.restore();
      } else {
        ctx.fillStyle = p.color; ctx.strokeStyle = INK; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }

    // Floating damage numbers
    for (const ft of m.texts) {
      ctx.save();
      ctx.font = '900 15px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, sy(ft.y + 62) - 62);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, sy(ft.y + 62) - 62);
      ctx.restore();
    }
  }

  function startCustomMatch(atkSpec, defSpec, isReplay = false) {
    const aTeam = (atkSpec.team && atkSpec.team.length ? atkSpec.team : [0]).slice(0, 6);
    const dTeam = (defSpec.team && defSpec.team.length ? defSpec.team : [0]).slice(0, 6);
    const aMult = atkSpec.bonusMult || 1;
    const dMult = defSpec.bonusMult || 1;
    const left = aTeam.map((id, i) => buildUnit(id, atkSpec.levels?.[i] || 1, 'left', i, aTeam.length, aMult));
    const right = dTeam.map((id, i) => buildUnit(id, defSpec.levels?.[i] || 1, 'right', i, dTeam.length, dMult));
    return {
      opp: { name: defSpec.name || 'Obrońca', rating: 0, power: defSpec.power || 0, team: dTeam, levels: defSpec.levels || [] },
      attackerName: atkSpec.name || 'Atakujący',
      isReplay,
      units: [...left, ...right],
      projectiles: [],
      texts: [],
      t: 0,
      done: false,
      winner: null,
      rewardGold: 0,
      ratingDelta: 0,
    };
  }

  function simulateRaid(atkSpec, defSpec) {
    const m = startCustomMatch(atkSpec, defSpec, true);
    let guard = 0;
    while (!m.done && guard < 1200) {
      tickMatch(m, 0.05);
      guard++;
    }
    const leftAlive = m.units.filter(u => u.side === 'left' && u.alive).length;
    const rightAlive = m.units.filter(u => u.side === 'right' && u.alive).length;
    const won = m.winner === 'left' || (m.winner === null && leftAlive >= rightAlive);
    return { won, duration: Math.round(m.t), leftAlive, rightAlive };
  }

  return { rankOf, generateOpponents, startMatch, startCustomMatch, simulateRaid, tickMatch, renderMatch };
})();
