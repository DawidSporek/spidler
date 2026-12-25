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
        team: Array.isArray(s.team) ? s.team.slice(0, 6) : [0, 1, 2],
        levels: Array.isArray(s.levels) ? s.levels.slice(0, 12) : [1, 1, 1],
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

  function isOnline() { return online; }
  function getCached() { return cachedPlayers; }

  return { getPlayerId, syncPlayer, fetchLeaderboard, fetchArenaOpponents, isOnline, getCached };
})();
