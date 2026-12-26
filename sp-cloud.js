// Zero-dependency Supabase REST multiplayer client for SPidler (Cloud Save, Global Ranking & Real PvP Arena!).
const SpCloud = (() => {
  const SUPABASE_URL = 'https://olxziofqzopawbmjnqrz.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_IEQM80uLOWEr-MmWo5raHg_xAiJBg-G';
  const ID_KEY = 'spidler-player-id';

  let playerId = null;
  let lastSync = 0;
  let syncing = false;
  let online = true;
  let cachedPlayers = [];

  function getPlayerId() {
    if (playerId) return playerId;
    try {
      playerId = localStorage.getItem(ID_KEY);
      if (!playerId || playerId.length < 8) {
        playerId = 'sp-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
        localStorage.setItem(ID_KEY, playerId);
      }
    } catch (e) {
      playerId = 'sp-temp-' + Math.random().toString(36).slice(2, 10);
    }
    return playerId;
  }

  function headers(extra = {}) {
    return {
      apikey: SUPABASE_KEY,
      Authorization: 'Bearer ' + SUPABASE_KEY,
      'Content-Type': 'application/json',
      ...extra,
    };
  }

  async function syncPlayer(s, force = false) {
    if (!s || syncing) return false;
    const now = Date.now();
    if (!force && now - lastSync < 10000) return false;
    syncing = true;
    lastSync = now;
    try {
      const compactSave = {
        version: s.version,
        name: s.name,
        gold: s.gold,
        gems: s.gems,
        ore: s.ore,
        essence: s.essence,
        keys: s.keys,
        heroKeys: s.heroKeys,
        townHall: s.townHall,
        stage: s.stage,
        unlocked: s.unlocked,
        wave: s.wave,
        cleared: s.cleared,
        roster: s.roster,
        team: s.team,
        levels: s.levels,
        tech: s.tech,
        buildings: s.buildings,
        arenaRating: s.arenaRating || 1000,
        arenaWins: s.arenaWins || 0,
        arenaLosses: s.arenaLosses || 0,
        avatar: s.avatar || ('hero:' + (s.team?.[0] ?? 0)),
        kingdomPos: s.kingdomPos || { x: 1200, y: 800 },
        guildId: s.guildId || null,
      };
      const row = {
        id: getPlayerId(),
        name: String(s.name || 'Podróżnik').trim().slice(0, 24) || 'Podróżnik',
        power: Math.max(0, Math.round(SpCore.power(s))),
        stage: Math.max(0, Math.floor(s.stage || 0)),
        town_hall: Math.max(1, Math.floor(s.townHall || 1)),
        arena_rating: Math.max(100, Math.floor(s.arenaRating || 1000)),
        arena_wins: Math.max(0, Math.floor(s.arenaWins || 0)),
        arena_losses: Math.max(0, Math.floor(s.arenaLosses || 0)),
        team: Array.isArray(s.kingdomDefTeam) && s.kingdomDefTeam.length ? s.kingdomDefTeam.slice(0, 6) : (Array.isArray(s.team) ? s.team.slice(0, 6) : [0, 1, 2]),
        levels: Array.isArray(s.levels) ? s.levels.slice(0, 50) : [1, 1, 1],
        avatar: s.avatar || ('hero:' + (s.team?.[0] ?? 0)),
        kingdom_x: Math.round(s.kingdomPos?.x || 1200),
        kingdom_y: Math.round(s.kingdomPos?.y || 800),
        guild_id: s.guildId || null,
        save_data: compactSave,
        updated_at: new Date().toISOString(),
      };
      const res = await fetch(SUPABASE_URL + '/rest/v1/players?on_conflict=id', {
        method: 'POST',
        headers: headers({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
        body: JSON.stringify(row),
      });
      online = res.ok;
      return res.ok;
    } catch (e) {
      online = false;
      return false;
    } finally {
      syncing = false;
    }
  }

  async function fetchLeaderboard() {
    try {
      const res = await fetch(
        SUPABASE_URL + '/rest/v1/players_public?select=*&order=power.desc&limit=50',
        { headers: headers() }
      );
      if (!res.ok) return null;
      const rows = await res.json();
      if (Array.isArray(rows)) {
        cachedPlayers = rows;
        online = true;
        return rows.map(r => ({
          id: r.id,
          name: r.name,
          power: r.power,
          stage: r.stage,
          townHall: r.town_hall,
          arenaRating: r.arena_rating,
          arenaWins: r.arena_wins,
          arenaLosses: r.arena_losses,
          team: Array.isArray(r.team) ? r.team : [0, 1, 2],
          levels: Array.isArray(r.levels) ? r.levels : [1, 1, 1],
          avatar: r.avatar || ('hero:' + ((Array.isArray(r.team) && r.team.length ? r.team[0] : 0))),
          kingdomX: Number.isFinite(r.kingdom_x) ? r.kingdom_x : (220 + (Math.abs(String(r.id).split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7)) % 1960)),
          kingdomY: Number.isFinite(r.kingdom_y) ? r.kingdom_y : (200 + (Math.abs(String(r.id).split('').reduce((a, c) => a * 17 + c.charCodeAt(0), 13)) % 1200)),
          guildId: r.guild_id || null,
          guildName: r.guild_name || '',
          guildTag: r.guild_tag || '',
          guildBanner: r.guild_banner || '',
          isMe: r.id === getPlayerId(),
          updatedAt: r.updated_at,
        }));
      }
      return null;
    } catch (e) {
      online = false;
      return null;
    }
  }

  async function fetchArenaOpponents(s, seed = 0) {
    const myId = getPlayerId();
    const myRating = s.arenaRating || 1000;
    try {
      const res = await fetch(
        SUPABASE_URL + '/rest/v1/players_public?select=*&id=neq.' + encodeURIComponent(myId) + '&order=arena_rating.desc&limit=40',
        { headers: headers() }
      );
      if (!res.ok) return [];
      const rows = await res.json();
      if (!Array.isArray(rows)) return [];
      const matched = rows
        .sort((a, b) => Math.abs((a.arena_rating || 1000) - myRating) - Math.abs((b.arena_rating || 1000) - myRating))
        .slice(0, 18);
      // Deterministically shuffle the closest-rating pool using seed so refresh actually rotates opponents.
      let x = (seed * 2654435761 + Math.floor(myRating) * 31 + 17) >>> 0;
      const rand = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
      for (let i = matched.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const tmp = matched[i]; matched[i] = matched[j]; matched[j] = tmp;
      }
      return matched
        .slice(0, 6)
        .map(r => {
          const team = Array.isArray(r.team) && r.team.length ? r.team.slice(0, 6) : [0, 1, 2];
          const allLv = Array.isArray(r.levels) ? r.levels : [];
          return {
            id: 'real-' + r.id,
            name: r.name + ' 🌐',
            rating: r.arena_rating || 1000,
            power: r.power || 500,
            team,
            levels: team.map(hid => Math.max(1, allLv[hid] || 1)),
            isReal: true,
          };
        });
    } catch (e) {
      return [];
    }
  }

  async function fetchKingdomVillages(s) {
    const rows = (await fetchLeaderboard()) || [];
    const list = rows.slice();
    const myId = getPlayerId();
    if (!list.some(r => r.isMe)) {
      list.unshift({
        id: myId,
        name: s.name || 'Podróżnik',
        power: Math.round(SpCore.power(s)),
        stage: s.stage || 0,
        townHall: s.townHall || 1,
        arenaRating: s.arenaRating || 1000,
        team: s.team.slice(0, 6),
        levels: s.levels.slice(0, 12),
        avatar: s.avatar || ('hero:' + (s.team?.[0] ?? 0)),
        kingdomX: Math.round(s.kingdomPos?.x || 1200),
        kingdomY: Math.round(s.kingdomPos?.y || 800),
        guildId: s.guildId || null,
        guildName: s.guildName || '',
        guildTag: s.guildTag || '',
        guildBanner: '#3b82d6',
        isMe: true,
      });
    }
    // Guarantee lively raidable neighbor villages spread across the 5200x3600 Kingdom
    const npcTemplates = [
      { id: 'npc-v1', name: 'Baron Kaelen',    x: 820,  y: 740,  th: 1, mult: 0.72, tag: 'SMOK', banner: '#d9483b', av: 'hero:0' },
      { id: 'npc-v2', name: 'Księżna Mira',    x: 1960, y: 580,  th: 2, mult: 0.88, tag: 'SWIT', banner: '#3b82d6', av: 'hero:1' },
      { id: 'npc-v3', name: 'Hrabia Draven',   x: 3480, y: 760,  th: 2, mult: 1.05, tag: 'SMOK', banner: '#d9483b', av: 'hero:9' },
      { id: 'npc-v4', name: 'Wódz Ragnar',     x: 4320, y: 1580, th: 3, mult: 1.22, tag: 'WILK', banner: '#2d8f5e', av: 'hero:4' },
      { id: 'npc-v5', name: 'Lady Seraphina',  x: 3120, y: 2740, th: 2, mult: 0.96, tag: 'SWIT', banner: '#3b82d6', av: 'hero:5' },
      { id: 'npc-v6', name: 'Lord Vexor',      x: 1180, y: 2680, th: 3, mult: 1.38, tag: 'CIEN', banner: '#7b42b8', av: 'hero:8' },
      { id: 'npc-v7', name: 'Paladyn Alaric',  x: 2480, y: 1780, th: 2, mult: 0.92, tag: 'SWIT', banner: '#3b82d6', av: 'hero:7' },
      { id: 'npc-v8', name: 'Wiedźma Morwen',  x: 4460, y: 2940, th: 4, mult: 1.55, tag: 'CIEN', banner: '#7b42b8', av: 'hero:15' },
    ];
    const basePow = Math.max(450, Math.round(SpCore.power(s)));
    for (const n of npcTemplates) {
      if (list.length >= 16) break;
      if (list.some(r => r.id === n.id)) continue;
      list.push({
        id: n.id,
        name: n.name,
        power: Math.round(basePow * n.mult),
        stage: Math.max(0, (s.stage || 0) + (n.mult > 1 ? 1 : 0)),
        townHall: n.th,
        arenaRating: 1000,
        team: [0, 1, 2, 3, 4, 5],
        levels: [1, 1, 1, 1, 1, 1],
        avatar: n.av,
        kingdomX: n.x,
        kingdomY: n.y,
        guildId: null,
        guildName: '',
        guildTag: n.tag,
        guildBanner: n.banner,
        isMe: false,
        isNpc: true,
      });
    }
    return list;
  }

  async function fetchGuilds() {
    try {
      const [gRes, pRes] = await Promise.all([
        fetch(SUPABASE_URL + '/rest/v1/guilds?select=*&order=created_at.desc&limit=50', { headers: headers() }),
        fetch(SUPABASE_URL + '/rest/v1/players_public?select=id,name,power,town_hall,avatar,guild_id&guild_id=not.is.null&limit=200', { headers: headers() }),
      ]);
      if (!gRes.ok) return [];
      const guilds = await gRes.json();
      const members = pRes.ok ? await pRes.json() : [];
      return (Array.isArray(guilds) ? guilds : []).map(g => {
        const mems = (Array.isArray(members) ? members : []).filter(m => m.guild_id === g.id);
        return {
          ...g,
          memberCount: mems.length,
          totalPower: mems.reduce((a, m) => a + (m.power || 0), 0),
          members: mems.sort((a, b) => (b.power || 0) - (a.power || 0)),
        };
      }).sort((a, b) => b.totalPower - a.totalPower || b.memberCount - a.memberCount);
    } catch (e) {
      return [];
    }
  }

  async function createGuild(s, { name, tag, banner, emblem, description }) {
    const id = 'g-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    const row = {
      id,
      name: String(name || '').trim().slice(0, 24),
      tag: String(tag || '').trim().toUpperCase().slice(0, 4),
      banner: banner || '#d9483b',
      emblem: emblem || '🛡',
      description: String(description || '').trim().slice(0, 120),
      leader_id: getPlayerId(),
      leader_name: s.name || 'Podróżnik',
    };
    try {
      const res = await fetch(SUPABASE_URL + '/rest/v1/guilds', {
        method: 'POST',
        headers: headers({ Prefer: 'return=representation' }),
        body: JSON.stringify(row),
      });
      if (!res.ok) return { ok: false, error: 'Nazwa gildii jest już zajęta lub błąd sieci.' };
      s.guildId = id;
      s.guildName = row.name;
      s.guildTag = row.tag;
      await syncPlayer(s, true);
      return { ok: true, guild: row };
    } catch (e) {
      return { ok: false, error: 'Brak połączenia z serwerem.' };
    }
  }

  async function joinGuild(s, guild) {
    if (!guild || !guild.id) return false;
    s.guildId = guild.id;
    s.guildName = guild.name || '';
    s.guildTag = guild.tag || '';
    return await syncPlayer(s, true);
  }

  async function leaveGuild(s) {
    s.guildId = null;
    s.guildName = '';
    s.guildTag = '';
    return await syncPlayer(s, true);
  }

  async function recordRaid(raid) {
    try {
      await fetch(SUPABASE_URL + '/rest/v1/kingdom_raids', {
        method: 'POST',
        headers: headers({ Prefer: 'return=minimal' }),
        body: JSON.stringify({
          id: 'r-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
          attacker_id: getPlayerId(),
          attacker_name: raid.attackerName || 'Podróżnik',
          defender_id: raid.defenderId,
          defender_name: raid.defenderName,
          won: !!raid.won,
          loot_gold: Math.round(raid.lootGold || 0),
          loot_ore: Math.round(raid.lootOre || 0),
        }),
      });
    } catch (e) {}
  }

  async function fetchMyRaids() {
    const myId = getPlayerId();
    try {
      const res = await fetch(
        SUPABASE_URL + '/rest/v1/kingdom_raids?select=*&or=(attacker_id.eq.' + encodeURIComponent(myId) + ',defender_id.eq.' + encodeURIComponent(myId) + ')&order=created_at.desc&limit=12',
        { headers: headers() }
      );
      if (!res.ok) return [];
      const rows = await res.json();
      return Array.isArray(rows) ? rows : [];
    } catch (e) {
      return [];
    }
  }

  function isOnline() { return online; }
  function getCached() { return cachedPlayers; }

  return {
    getPlayerId, syncPlayer, fetchLeaderboard, fetchArenaOpponents,
    fetchKingdomVillages, fetchGuilds, createGuild, joinGuild, leaveGuild,
    recordRaid, fetchMyRaids, isOnline, getCached
  };
})();
